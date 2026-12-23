import * as THREE from 'three'

import { BLACK, type PlacedDots, deskMeshes } from '../placeDots'

/** Same shape as the main monitor. */
const SIZE = [1280, 536] as const
const FLOOR_DOTS = 11000

/** Seconds: waves, the desk rises, it stays, it falls back into the waves. */
const RISE = [2, 6] as const
const FALL = [15, 18] as const
const CYCLE = 19

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uForm;
  uniform float uSize;
  uniform vec3 uBlack;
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

    // black parts turn grey, or they would be lost on a dark screen
    vec3 tint = distance(aColor, uBlack) < 0.001 ? vec3(0.18, 0.176, 0.195) : aColor;
    vColor = vec4(
      mix(vec3(0.84, 0.81, 0.77), tint * light, form),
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

/** A field of dots that rises into a copy of the desk it is shown on. */
export async function createDots(
  model: THREE.Object3D,
  placed: PlacedDots,
  gl: THREE.WebGLRenderer
) {
  const { random } = Math
  const deskDots = placed.delay.length
  const count = deskDots + FLOOR_DOTS
  const wave = new Float32Array(count * 3)
  for (let n = 0; n < count; n++) {
    wave[n * 3] = (random() - 0.5) * 9
    wave[n * 3 + 2] = 2.2 - random() * 6
  }
  /** The dots that stay in the waves come after the ones of the desk. */
  const withFloor = (values: Float32Array, size: number, floor = 0) => {
    const all = new Float32Array(count * size).fill(floor)
    all.set(values)
    return new THREE.BufferAttribute(all, size)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(wave, 3))
  geometry.setAttribute('aDesk', withFloor(placed.target, 3))
  geometry.setAttribute('aFacing', withFloor(placed.facing, 3))
  geometry.setAttribute('aColor', withFloor(placed.color, 3))
  geometry.setAttribute('aDelay', withFloor(placed.delay, 1))
  geometry.setAttribute('aFloor', withFloor(new Float32Array(deskDots), 1, 1))
  const uniforms = {
    uTime: { value: 0 },
    uForm: { value: 0 },
    uSize: { value: 15 },
    uBlack: { value: BLACK },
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
