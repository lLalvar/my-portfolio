import * as THREE from 'three'

import screens from './screens.json'

/** The model is in metres, its measurements in centimetres. */
export const CM = 0.01

const SCREENS = {
  top: screens.screen_top,
  main: screens.screen_main,
  side: screens.screen_side,
  tablet: screens.screen_tablet,
}

export type ScreenId = keyof typeof SCREENS

export function screenBox(id: ScreenId) {
  const { center, normal, width, height } = SCREENS[id]
  return {
    center: new THREE.Vector3().fromArray(center),
    normal: new THREE.Vector3().fromArray(normal),
    width,
    height,
  }
}
