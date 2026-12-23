import { useCallback, useRef, useState, useSyncExternalStore } from 'react'

import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'

import type { DeskView } from './stops'

/** More pixels than this cost time and can't be told apart. */
const MOST_PIXELS = 6_000_000
/** Phones and tablets have smaller graphics chips. */
const MOST_PIXELS_TOUCH = 2_500_000

const isTouch = () => window.matchMedia('(pointer: coarse)').matches
/** Dots for each CSS pixel. With fewer it looks blurry. */
const LEAST = { wide: 1, tall: 1.5 }
/** Below this many frames a second the picture gets fewer pixels. */
const SMOOTH = 45
const FRAMES = 24

/** Milliseconds a phone or tablet may need for one picture of the desk. */
const LONGEST_FRAME = 16

function onResize(changed: () => void) {
  window.addEventListener('resize', changed)
  return () => window.removeEventListener('resize', changed)
}

const wantedSharpness = () => {
  const { devicePixelRatio, innerWidth, innerHeight } = window
  const pixels = isTouch() ? MOST_PIXELS_TOUCH : MOST_PIXELS
  const most = Math.sqrt(pixels / (innerWidth * innerHeight))
  return Math.min(devicePixelRatio, 2, most)
}

/**
 * How sharp the desk is drawn: as sharp as the monitor, unless that is more
 * than the graphics card can keep up with while things move.
 */
export function useSharpness(view: DeskView) {
  const wanted = useSyncExternalStore(onResize, wantedSharpness)
  const [share, setShare] = useState(1)
  const onSlow = useCallback(() => setShare((s) => Math.max(s * 0.8, 0.5)), [])
  return {
    dpr: Math.max(wanted * share, Math.min(wanted, LEAST[view])),
    onSlow,
  }
}

/**
 * Draws the desk a few times out of sight and measures it, because the name of
 * a phone or its graphics chip says little about how fast it is. Computers get
 * a less sharp desk instead.
 */
export function isTooSlow(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera
) {
  if (!isTouch()) return false
  const context = gl.getContext()
  // without enough memory the browser quietly makes the picture smaller
  if (context.drawingBufferWidth < gl.domElement.width) return true
  const pixel = new Uint8Array(4)
  const measure = () => {
    const start = performance.now()
    gl.render(scene, camera)
    // asking for a pixel waits until the graphics chip is done
    context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, pixel)
    return performance.now() - start
  }
  // the chip was asleep, so the first ones are always slow
  const times = Array.from({ length: 8 }, measure).slice(3)
  return Math.min(...times) > LONGEST_FRAME
}

/** Tells when things move but the graphics card can't keep up. */
export function useSlowFrames(onSlow: () => void) {
  const run = useRef({ frames: 0, seconds: 0 })
  const slowBefore = useRef(false)
  useFrame((_, delta) => {
    // a long gap means that nothing was moving
    if (delta > 0.2) run.current = { frames: 0, seconds: 0 }
    else {
      run.current.frames += 1
      run.current.seconds += delta
    }
    const { frames, seconds } = run.current
    if (frames < FRAMES) return
    run.current = { frames: 0, seconds: 0 }
    // twice in a row, one hiccup is no reason
    const slow = frames / seconds < SMOOTH
    if (slow && slowBefore.current) onSlow()
    slowBefore.current = slow && !slowBefore.current
  })
}
