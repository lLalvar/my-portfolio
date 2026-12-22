import * as THREE from 'three'
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js'

import { createCanvas } from './canvas'

/** Same shape as the main monitor. */
const SIZE = [1280, 536] as const
const DESK_DOTS = 60000
const FLOOR_DOTS = 11000

/** Milliseconds of work at a time, so scrolling stays smooth. */
const SLICE = 6

/** Seconds: waves, the desk rises, it stays, it falls back into the waves. */
const RISE = [2, 6] as const
const FALL = [15, 18] as const
const CYCLE = 19

const ORANGE = new Set(['copper', 'wood', 'red', 'switch'])
const SCREENS = [
  'screen_main',
  'screen_top',
  'screen_side',
  'screen_tablet',
] as const

/** Pictures by the material they are on. */
export type DotPictures = Record<
  'mat' | (typeof SCREENS)[number],
  THREE.Texture<ImageBitmap>
>

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uForm;
  uniform float uSize;
  attribute vec3 aDesk;
  attribute vec3 aFacing;
  attribute vec3 aColor;
  attribute float aDelay;
  attribute float aFloor;
  varying vec4 vColor;

  void main() {
    float own = clamp(uForm * 1.7 - aDelay * 0.7, 0.0, 1.0);
    float form = own * own * (3.0 - 2.0 * own) * (1.0 - aFloor);

    vec3 wave = position;
    float swell =
      sin(wave.x * 1.7 + uTime * 0.9) * 0.5 +
      sin(wave.z * 2.3 - uTime * 0.7 + wave.x * 0.6) * 0.5;
    // the floor is calm while the desk stands on it
    wave.y += swell * mix(0.2, 0.025, uForm) + mix(0.3, 0.0, uForm);

    // a little off the surface, so the solid copy does not hide its own dots
    vec3 at = mix(wave, aDesk + aFacing * 0.004, form);
    float lift = sin(form * 3.14159);
    at.x += lift * 0.22 * sin(aDelay * 40.0);
    at.z += lift * 0.22 * cos(aDelay * 40.0);

    vec4 view = modelViewMatrix * vec4(at, 1.0);
    gl_Position = projectionMatrix * view;

    // dots on the far side of a part would show through it
    vec3 facing = normalize((modelViewMatrix * vec4(aFacing, 0.0)).xyz);
    float front = smoothstep(0.0, 0.3, dot(facing, normalize(-view.xyz)));
    float light = 0.72 + 0.28 * max(dot(aFacing, normalize(vec3(-0.5, 0.7, 0.6))), 0.0);
    // more dots wait in the waves than are needed to see them
    float crest = max(0.24 + 0.3 * swell * (1.0 - uForm), 0.08);
    float far = 1.0 - smoothstep(3.6, 7.5, -view.z);

    vColor = vec4(
      mix(vec3(0.84, 0.81, 0.77), aColor * light, form),
      mix(crest * far, front, form)
    );
    gl_PointSize = uSize * mix(1.0, 0.55, form) / -view.z;
  }
`

const fragmentShader = /* glsl */ `
  varying vec4 vColor;
  void main() {
    float edge = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vColor.rgb, vColor.a * (1.0 - smoothstep(0.32, 0.5, edge)));
  }
`

function findMeshes(root: THREE.Object3D | undefined) {
  const found: THREE.Mesh[] = []
  root?.traverse((o) => {
    if (o instanceof THREE.Mesh) found.push(o)
  })
  return found
}

type Look = (uv: THREE.Vector2, color: THREE.Color) => void

/** Reads the colour of a dot from the picture on that part. */
function lookOfPicture(picture: THREE.Texture<ImageBitmap>): Look {
  const width = 512
  const { ctx, texture } = createCanvas(width, width)
  texture.dispose()
  ctx.drawImage(picture.image, 0, 0, width, width)
  const { data } = ctx.getImageData(0, 0, width, width)
  const pixel = (n: number) =>
    THREE.MathUtils.clamp(Math.floor(n * width), 0, width - 1)
  return (uv, color) => {
    const i = (pixel(uv.y) * width + pixel(uv.x)) * 4
    const at = (n: number) => (data[i + n] ?? 0) / 255
    color.setRGB(at(0), at(1), at(2), THREE.SRGBColorSpace)
  }
}

/** Black parts turn grey, or their dots would be lost on a dark screen. */
function lookOfMaterial(material: THREE.Material | THREE.Material[]): Look {
  const own = new THREE.Color('#77757a')
  if (material instanceof THREE.MeshStandardMaterial) {
    if (ORANGE.has(material.name)) own.set('#ff7a45')
    else if (material.color.g > 0.4) own.set('#f4eee6')
  }
  return (_, color) => color.copy(own)
}

/** Hides the dots behind each part, up to the height it has solidified to. */
function createSolid(meshes: THREE.Mesh[]) {
  const uniforms = { uHeight: { value: 0 } }
  const material = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying float vHeight;
      void main() {
        vec4 at = modelMatrix * vec4(position, 1.0);
        vHeight = at.y;
        gl_Position = projectionMatrix * viewMatrix * at;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uHeight;
      varying float vHeight;
      void main() {
        if (vHeight > uHeight) discard;
        gl_FragColor = vec4(0.0);
      }
    `,
    uniforms,
    colorWrite: false,
    side: THREE.DoubleSide,
  })
  const solid = new THREE.Group()
  for (const mesh of meshes) {
    const copy = new THREE.Mesh(mesh.geometry, material)
    mesh.matrixWorld.decompose(copy.position, copy.quaternion, copy.scale)
    solid.add(copy)
  }
  return { solid, material, uniforms }
}

const deskMeshes = (model: THREE.Object3D) => [
  ...findMeshes(model.getObjectByName('desk')),
  ...SCREENS.flatMap((name) => findMeshes(model.getObjectByName(name))),
]

/** Lets the page do its own work when a slice has taken long enough. */
function createPauses() {
  let since = performance.now()
  return async () => {
    if (performance.now() - since < SLICE) return
    await new Promise((resolve) => setTimeout(resolve))
    since = performance.now()
  }
}

/** Where every dot waits in the waves and where it goes on the desk. */
async function placeDots(model: THREE.Object3D, pictures: DotPictures) {
  const { random } = Math
  const pause = createPauses()
  model.updateWorldMatrix(true, true)
  const looks = new Map<string, Look>()
  for (const [name, picture] of Object.entries(pictures)) {
    looks.set(name, lookOfPicture(picture))
    await pause()
  }

  const parts = []
  for (const mesh of deskMeshes(model)) {
    const { material } = mesh
    const look = Array.isArray(material) ? undefined : looks.get(material.name)
    const sampler = new MeshSurfaceSampler(mesh).build()
    const scale = mesh.getWorldScale(new THREE.Vector3()).x
    const area = (sampler.distribution?.at(-1) ?? 0) * scale * scale
    // small devices and pictures get more than their share of the dots
    const share = Math.pow(area, 0.6) * (look ? 3 : 1)
    parts.push({ mesh, sampler, share, look: look ?? lookOfMaterial(material) })
    await pause()
  }
  const total = parts.reduce((sum, part) => sum + part.share, 0)

  const count = DESK_DOTS + FLOOR_DOTS
  const wave = new Float32Array(count * 3)
  const target = new Float32Array(count * 3)
  const facing = new Float32Array(count * 3)
  const color = new Float32Array(count * 3)
  const delay = new Float32Array(count)
  const floor = new Float32Array(count).fill(1)
  const at = new THREE.Vector3()
  const normal = new THREE.Vector3()
  const uv = new THREE.Vector2()
  const tint = new THREE.Color()

  let i = 0
  let share = 0
  for (const { mesh, sampler, look, share: own } of parts) {
    share += own
    for (const end = Math.round((share / total) * DESK_DOTS); i < end; i++) {
      sampler.sample(at, normal, undefined, uv)
      at.applyMatrix4(mesh.matrixWorld).toArray(target, i * 3)
      normal.transformDirection(mesh.matrixWorld).toArray(facing, i * 3)
      look(uv, tint)
      tint.toArray(color, i * 3)
      floor[i] = 0
      // grows from the floor up
      delay[i] = THREE.MathUtils.clamp(at.y / 1.6, 0, 1) * 0.7 + random() * 0.3
      if (i % 500 === 0) await pause()
    }
  }
  for (let n = 0; n < count; n++) {
    wave[n * 3] = (random() - 0.5) * 9
    wave[n * 3 + 2] = 2.2 - random() * 6
  }
  return { wave, target, facing, color, delay, floor }
}

/** A field of dots that rises into a copy of the desk it is shown on. */
export async function createDots(
  model: THREE.Object3D,
  pictures: DotPictures,
  gl: THREE.WebGLRenderer
) {
  const dots = await placeDots(model, pictures)
  const { wave, target, facing, color, delay, floor } = dots
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(wave, 3))
  geometry.setAttribute('aDesk', new THREE.BufferAttribute(target, 3))
  geometry.setAttribute('aFacing', new THREE.BufferAttribute(facing, 3))
  geometry.setAttribute('aColor', new THREE.BufferAttribute(color, 3))
  geometry.setAttribute('aDelay', new THREE.BufferAttribute(delay, 1))
  geometry.setAttribute('aFloor', new THREE.BufferAttribute(floor, 1))
  const uniforms = {
    uTime: { value: 0 },
    uForm: { value: 0 },
    uSize: { value: 15 },
  }
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#141416')
  const solid = createSolid(deskMeshes(model))
  scene.add(points, solid.solid)

  const camera = new THREE.PerspectiveCamera(28, SIZE[0] / SIZE[1], 0.1, 20)
  // the model's texture coordinates start at the top, so draw upside down
  camera.projectionMatrix.elements[5] *= -1
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()

  const target2d = new THREE.WebGLRenderTarget(...SIZE, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    anisotropy: 8,
  })

  // the shader is made ready in the background, for the picture it draws to
  const before = gl.getRenderTarget()
  gl.setRenderTarget(target2d)
  const compiled = gl.compileAsync(scene, camera)
  gl.setRenderTarget(before)
  await compiled

  return {
    texture: target2d.texture,
    draw(time: number, gl: THREE.WebGLRenderer) {
      const t = time % CYCLE
      uniforms.uTime.value = time
      uniforms.uForm.value =
        THREE.MathUtils.smoothstep(t, ...RISE) -
        THREE.MathUtils.smoothstep(t, ...FALL)
      const height =
        THREE.MathUtils.smoothstep(t, RISE[1] - 0.6, RISE[1] + 1.4) -
        THREE.MathUtils.smoothstep(t, FALL[0] - 1, FALL[0] + 0.2)
      solid.solid.visible = height > 0
      solid.uniforms.uHeight.value = height * 1.8
      // moves in while the desk rises, because the monitor is wide and low
      const near = uniforms.uForm.value
      const angle = -0.1 + Math.sin((time / CYCLE) * Math.PI * 2) * 0.45
      const away = THREE.MathUtils.lerp(3.7, 2.35, near)
      camera.position.set(
        Math.sin(angle) * away,
        THREE.MathUtils.lerp(1.5, 1.6, near),
        Math.cos(angle) * away
      )
      camera.lookAt(0, THREE.MathUtils.lerp(0.8, 1.08, near), 0)
      const before = gl.getRenderTarget()
      gl.setRenderTarget(target2d)
      gl.render(scene, camera)
      gl.setRenderTarget(before)
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      solid.material.dispose()
      target2d.dispose()
    },
  }
}
