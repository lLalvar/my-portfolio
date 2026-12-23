import * as THREE from 'three'

import type { PlacedDots } from './placeDots'
import type { DeskView } from './stops'

/** Seconds: the dots fly in, then they grow together into the solid desk. */
const FLY = 1.5
const SOLID = [0.95, 2.35] as const
const END = 2.4

/** No dots over the text and the menu. */
const CLEAR = {
  wide: `smoothstep(-0.28, -0.08, screen.x) *
      (1.0 - smoothstep(0.68, 0.8, screen.y))`,
  tall: '1.0 - smoothstep(0.42, 0.54, screen.y)',
}

const vertexShader = (view: DeskView) => /* glsl */ `
  uniform float uTime;
  uniform float uForm;
  uniform float uShown;
  uniform float uPixels;
  attribute vec3 aFacing;
  attribute vec3 aColor;
  attribute float aDelay;
  varying vec4 vColor;

  float random(float n) {
    return fract(sin(n * 12.9898 + float(gl_VertexID % 7919) * 0.7311) * 43758.5453);
  }

  void main() {
    // a little earlier near the floor, but not in a line
    float turnToGo = mix(random(5.0), aDelay, 0.4);
    float own = clamp(uForm * 1.6 - turnToGo * 0.6, 0.0, 1.0);
    float form = 1.0 - pow(1.0 - own, 3.0);

    vec3 from = vec3(
      mix(position.x, (random(1.0) - 0.5) * 2.8, 0.75),
      random(2.0) * 2.1,
      position.z + random(3.0) * 1.1
    );
    float turn = random(4.0) * 6.2832 + uTime * 1.4;
    from += 0.12 * vec3(cos(turn), sin(turn), 0.0);
    vec3 at = mix(from, position + aFacing * 0.001, form);

    vec4 view = modelViewMatrix * vec4(at, 1.0);
    gl_Position = projectionMatrix * view;

    vec3 facing = normalize((modelViewMatrix * vec4(aFacing, 0.0)).xyz);
    float front = smoothstep(0.0, 0.3, dot(facing, normalize(-view.xyz)));
    // it goes when the surface under it is there
    float wanted = 1.0 - smoothstep(0.35, 0.85, uShown);
    vec2 screen = gl_Position.xy / gl_Position.w;
    float clear = ${CLEAR[view]};
    float shown = mix(0.7 * clear, front, smoothstep(0.8, 1.0, form));
    vColor = vec4(aColor, wanted * shown);
    gl_PointSize = max(uPixels * (mix(0.0045, 0.0065, form) + 0.004 * uShown) / -view.z, 1.5);
  }
`

const fragmentShader = /* glsl */ `
  varying vec4 vColor;
  void main() {
    float edge = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vColor.rgb, vColor.a * (1.0 - smoothstep(0.32, 0.5, edge)));
    #include <colorspace_fragment>
  }
`

/** Size of the spots a surface grows from, in metres. About one dot. */
const SPOT = 0.007

const spots = /* glsl */ `
  uniform float uShown;
  uniform float uLead;
  varying vec3 vAt;

  vec3 spotIn(vec3 cell) {
    return fract(sin(vec3(
      dot(cell, vec3(127.1, 311.7, 74.7)),
      dot(cell, vec3(269.5, 183.3, 246.1)),
      dot(cell, vec3(113.5, 271.9, 124.6))
    )) * 43758.5453);
  }

  /** True where no spot has reached yet. */
  bool isBare() {
    vec3 at = vAt / ${SPOT};
    vec3 first = floor(at - 0.5);
    for (int i = 0; i < 8; i++) {
      vec3 cell = first + vec3(i & 1, (i >> 1) & 1, i >> 2);
      vec3 spot = spotIn(cell);
      float grown = clamp(uShown * uLead - spot.x * 0.8, 0.0, 1.0) * 1.35;
      if (distance(at, cell + 0.2 + 0.6 * spot) < grown) return false;
    }
    return true;
  }
`

/** Shows a surface as spots that grow until they cover it. */
function growing<T extends THREE.Material>(
  material: T,
  uShown: { value: number },
  lead: number
) {
  const compile = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, gl) => {
    compile.call(material, shader, gl)
    shader.uniforms.uShown = uShown
    shader.uniforms.uLead = { value: lead }
    shader.vertexShader = `varying vec3 vAt;
      ${shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vAt = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      )}`
    shader.fragmentShader = `${spots}
      ${shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        'if (uShown < 1.0 && isBare()) discard;'
      )}`
  }
  material.customProgramCacheKey = () => `growing-${key}`
  return material
}

/** Dots fly in and build the desk, once, when the page opens. */
export function createIntro(view: DeskView) {
  const uniforms = {
    uTime: { value: 0 },
    uForm: { value: 0 },
    uShown: { value: 1 },
    uPixels: { value: 1 },
  }
  const material = new THREE.ShaderMaterial({
    vertexShader: vertexShader(view),
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
  })
  const dots = new THREE.Points(new THREE.BufferGeometry(), material)
  dots.frustumCulled = false
  dots.visible = false

  /** How much of the desk's shadow is on the wall. */
  const there = { value: 1 }
  let time = 0
  let state: 'off' | 'waiting' | 'playing' = 'off'

  const show = () => {
    uniforms.uTime.value = time
    uniforms.uForm.value = Math.min(time / FLY, 1)
    uniforms.uShown.value = THREE.MathUtils.clamp(
      THREE.MathUtils.inverseLerp(...SOLID, time),
      0,
      1
    )
    there.value = THREE.MathUtils.smoothstep(time, 0.5, SOLID[1])
  }
  const finish = () => {
    state = 'off'
    dots.visible = false
    dots.geometry.dispose()
    uniforms.uShown.value = 1
    there.value = 1
  }

  return {
    dots,
    /**
     * Makes a material of the desk grow out of the dots. Above 1.8 it is done
     * before the rest.
     */
    growing<T extends THREE.Material>(material: T, lead = 1.8) {
      return growing(material, uniforms.uShown, lead)
    },
    there,
    /** Shows the empty room. */
    prepare({ target, facing, color, delay }: PlacedDots) {
      const { geometry } = dots
      geometry.setAttribute('position', new THREE.BufferAttribute(target, 3))
      geometry.setAttribute('aFacing', new THREE.BufferAttribute(facing, 3))
      geometry.setAttribute('aColor', new THREE.BufferAttribute(color, 3))
      geometry.setAttribute('aDelay', new THREE.BufferAttribute(delay, 1))
      dots.visible = true
      state = 'waiting'
      time = 0
      show()
    },
    play() {
      if (state === 'waiting') state = 'playing'
    },
    /** True as long as there is more to see. */
    advance(seconds: number, camera: THREE.PerspectiveCamera, height: number) {
      if (state !== 'playing') return false
      time += seconds
      const half = THREE.MathUtils.degToRad(camera.getEffectiveFOV() / 2)
      uniforms.uPixels.value = height / (2 * Math.tan(half))
      if (time < END) show()
      else finish()
      return true
    },
    finish,
  }
}

export type Intro = ReturnType<typeof createIntro>
