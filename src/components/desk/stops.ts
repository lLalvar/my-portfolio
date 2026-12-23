import * as THREE from 'three'

import { CM, type ScreenId, screenBox } from './layout'

/**
 * Beside the text in wide windows. On phones and upright tablets it stays at
 * the top while the text scrolls below.
 */
export type DeskView = 'wide' | 'tall'

/** Where the camera rests while a section of the page is being read. */
export type Stop =
  | {
      kind: 'view'
      position: [number, number, number]
      target: [number, number, number]
      /** Moves the picture sideways, as a share of the viewport width. */
      shift: number
      /** Fades a plain wall in behind the text on the left. */
      panel?: boolean
    }
  | {
      kind: 'screen'
      screen: ScreenId
      shift: number
      /** Most of the viewport the screen may fill, across and down. */
      fill: [number, number]
      /** Looks from above, and from the side, in degrees. */
      above?: number
      aside?: number
      panel?: boolean
    }

export const FOV = 30

const WIDE_STOPS = {
  hero: {
    kind: 'view',
    position: [-120, 158, 318],
    target: [4, 92, 0],
    shift: 0.19,
  },
  projects: {
    kind: 'screen',
    screen: 'top',
    shift: 0.205,
    fill: [0.46, 0.62],
    above: 4,
    aside: 12,
    panel: true,
  },
  client: {
    kind: 'view',
    position: [15, 140, 82],
    target: [2, 77, 11],
    shift: 0.22,
    panel: true,
  },
  ai: {
    kind: 'view',
    position: [70, 150, 250],
    target: [2, 92, 0],
    shift: 0.2,
    panel: true,
  },
  ruler: {
    kind: 'screen',
    screen: 'main',
    shift: 0.205,
    fill: [0.5, 0.6],
    above: 16,
    aside: 14,
    panel: true,
  },
  steadyReps: {
    kind: 'screen',
    screen: 'side',
    shift: -0.19,
    fill: [0.22, 0.8],
    above: 18,
    aside: 1,
  },
  edgePanels: {
    kind: 'screen',
    screen: 'tablet',
    shift: 0.12,
    fill: [0.4, 0.68],
  },
  contact: {
    kind: 'view',
    position: [96, 150, 350],
    target: [2, 90, 0],
    shift: 0.19,
  },
} satisfies Record<string, Stop>

export type StopId = keyof typeof WIDE_STOPS

const TALL_STOPS: Record<StopId, Stop> = {
  hero: {
    kind: 'view',
    position: [-115, 158, 338],
    target: [3, 95, 0],
    shift: 0,
  },
  projects: {
    kind: 'screen',
    screen: 'top',
    shift: 0,
    fill: [0.76, 0.56],
    above: 4,
    aside: 12,
  },
  client: {
    kind: 'view',
    position: [14, 160, 112],
    target: [4, 76, 14],
    shift: 0,
  },
  ai: {
    kind: 'view',
    position: [54, 154, 262],
    target: [4, 115, 0],
    shift: 0,
  },
  ruler: {
    kind: 'screen',
    screen: 'main',
    shift: 0,
    fill: [0.84, 0.58],
    above: 12,
    aside: 12,
  },
  steadyReps: {
    kind: 'screen',
    screen: 'side',
    shift: 0,
    fill: [0.6, 0.6],
    above: 6,
    aside: -8,
  },
  edgePanels: {
    kind: 'screen',
    screen: 'tablet',
    shift: 0,
    fill: [0.6, 0.58],
  },
  contact: {
    kind: 'view',
    position: [100, 154, 345],
    target: [3, 101, 0],
    shift: 0,
  },
}

export const STOPS: Record<DeskView, Record<StopId, Stop>> = {
  wide: WIDE_STOPS,
  tall: TALL_STOPS,
}

/**
 * Height of the page's menu over the upright view, in pixels. In step with
 * --desk-header in globals.css, like the one below with --desk-down.
 */
export const DESK_HEADER = 80

/** How far below the middle of the upright view the camera looks, in pixels. */
export const DESK_DOWN = 24

/**
 * Makes the upright view as wide as the window, or a bit less when that would
 * leave no room for the desk's legs. In step with --desk-unit in globals.css,
 * so the picture of the desk is exactly as large.
 */
export const zoomFor = (view: DeskView, aspect: number) =>
  view === 'tall' ? Math.min(aspect, 1.2) : 1

export type Pose = {
  position: THREE.Vector3
  target: THREE.Vector3
  shift: number
  panel: number
}

/** Camera pose in scene units. Screens are framed to fit any viewport shape. */
export function poseFor(stop: Stop, aspect: number, zoom: number): Pose {
  if (stop.kind === 'view') {
    return {
      position: new THREE.Vector3(...stop.position).multiplyScalar(CM),
      target: new THREE.Vector3(...stop.target).multiplyScalar(CM),
      shift: stop.shift,
      panel: stop.panel ? 1 : 0,
    }
  }
  const { center, normal, width, height } = screenBox(stop.screen)
  const view = (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / zoom
  const [across, down] = stop.fill
  const distance = Math.max(
    height / (down * view),
    width / (across * aspect * view)
  )
  const out = new THREE.Spherical().setFromVector3(normal)
  out.phi -= THREE.MathUtils.degToRad(stop.above ?? 0)
  out.theta += THREE.MathUtils.degToRad(stop.aside ?? 0)
  out.radius = distance
  return {
    position: new THREE.Vector3()
      .setFromSpherical(out)
      .add(center)
      .multiplyScalar(CM),
    target: center.clone().multiplyScalar(CM),
    shift: stop.shift,
    panel: stop.panel ? 1 : 0,
  }
}
