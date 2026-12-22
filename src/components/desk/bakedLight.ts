import * as THREE from 'three'

/** Brightest light the baked pictures can hold. Set in tools/desk/pack.py. */
const LIGHT_RANGE = 2

/**
 * Lights a material with the picture Blender baked: all the light and shadow
 * is in there, so the scene needs no lamps. Reflections still come from the
 * environment, dimmed where the bake is dark so shaded corners don't shine.
 */
export function withBakedLight(
  material: THREE.MeshStandardMaterial,
  light: THREE.Texture,
  reflection = 1
) {
  material.lightMap = light
  // three expects irradiance, Blender bakes it divided by pi
  material.lightMapIntensity = LIGHT_RANGE * Math.PI
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_maps>',
      THREE.ShaderChunk.lights_fragment_maps
        .replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')
        .replace(
          'radiance += iblRadiance;',
          'radiance += iblRadiance * smoothstep( 0.0, 1.6, lightMapIrradiance.g ) * ' +
            reflection.toFixed(2) +
            ';'
        )
    )
  }
  material.customProgramCacheKey = () => `baked-light-${reflection}`
  return material
}
