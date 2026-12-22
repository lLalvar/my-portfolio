import { useCallback, useRef, useState, useSyncExternalStore } from 'react'

import { useFrame } from '@react-three/fiber'

/** More pixels than this cost time and can't be told apart. */
const MOST_PIXELS = 6_000_000
/** Below this many frames a second the picture gets fewer pixels. */
const SMOOTH = 45
const FRAMES = 24

function onResize(changed: () => void) {
  window.addEventListener('resize', changed)
  return () => window.removeEventListener('resize', changed)
}

const wantedSharpness = () => {
  const { devicePixelRatio, innerWidth, innerHeight } = window
  const most = Math.sqrt(MOST_PIXELS / (innerWidth * innerHeight))
  return Math.min(devicePixelRatio, 2, most)
}

/**
 * How sharp the desk is drawn: as sharp as the monitor, unless that is more
 * than the graphics card can keep up with while things move.
 */
export function useSharpness() {
  const wanted = useSyncExternalStore(onResize, wantedSharpness)
  const [share, setShare] = useState(1)
  const onSlow = useCallback(() => setShare((s) => Math.max(s * 0.8, 0.5)), [])
  // less than one dot for each dot of the monitor looks blurry
  return { dpr: Math.max(wanted * share, Math.min(wanted, 1)), onSlow }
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
