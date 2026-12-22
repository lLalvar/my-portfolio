import * as THREE from 'three'

/** Brightest light the baked pictures can hold. Set in tools/desk/pack.py. */
const LIGHT_RANGE = 2

/** The light before the desk was there, and how much of the desk is, 0 to 1. */
export type Arrival = { before: THREE.Texture; there: { value: number } }

/**
 * Lights a material with the picture Blender baked: all the light and shadow
 * is in there, so the scene needs no lamps. Reflections still come from the
 * environment, dimmed where the bake is dark so shaded corners don't shine.
 */
export function withBakedLight(
  material: THREE.MeshStandardMaterial,
  light: THREE.Texture,
  reflection = 1,
  arrival?: Arrival
) {
  material.lightMap = light
  // three expects irradiance, Blender bakes it divided by pi
  material.lightMapIntensity = LIGHT_RANGE * Math.PI
  material.onBeforeCompile = (shader) => {
    let read = 'texture2D( lightMap, vLightMapUv )'
    if (arrival) {
      shader.uniforms.uBefore = { value: arrival.before }
      shader.uniforms.uThere = arrival.there
      shader.fragmentShader = `uniform sampler2D uBefore;
        uniform float uThere;
        ${shader.fragmentShader}`
      read = `mix( texture2D( uBefore, vLightMapUv ), ${read}, uThere )`
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_maps>',
      THREE.ShaderChunk.lights_fragment_maps
        .replace('texture2D( lightMap, vLightMapUv )', read)
        .replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')
        .replace(
          'radiance += iblRadiance;',
          'radiance += iblRadiance * smoothstep( 0.0, 1.6, lightMapIrradiance.g ) * ' +
            reflection.toFixed(2) +
            ';'
        )
    )
  }
  material.customProgramCacheKey = () =>
    `baked-light-${reflection}-${Boolean(arrival)}`
  return material
}
