'use client'

import { type RefObject, Suspense, useEffect, useRef, useState } from 'react'

import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, addAfterEffect, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

import Desk, { type EarlyScreen } from './Desk'
import { FOV, STOPS, type StopId, poseFor } from './stops'

/** Follows the page: each section owns a stop, scrolling moves between them. */
function CameraRig({
  sections,
  onPanel,
  onRest,
  onNear,
}: {
  sections: RefObject<Map<StopId, HTMLElement>>
  onPanel: (shown: number) => void
  /** The stop the camera rests at, or null on the way to the next one. */
  onRest: (stop: StopId | null) => void
  /** The stop the camera is closest to. */
  onNear: (stop: StopId) => void
}) {
  const invalidate = useThree((s) => s.invalidate)
  const target = useRef(new THREE.Vector3())
  const shift = useRef(0)
  const placed = useRef(false)

  useEffect(() => {
    const onScroll = () => invalidate()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [invalidate])

  useFrame(({ camera, size }, delta) => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return
    const aspect = size.width / size.height

    const stops = [...sections.current].map(([id, el]) => {
      const box = el.getBoundingClientRect()
      return { id, offset: box.top + box.height / 2 - size.height / 2 }
    })
    const next = stops.findIndex((s) => s.offset > 0)
    const to = stops[next === -1 ? stops.length - 1 : next]
    const from = stops[next === -1 ? stops.length - 1 : Math.max(next - 1, 0)]
    if (!to || !from) return

    // rest on each stop, travel in the middle of the gap between two
    const gap = to.offset - from.offset
    const way = gap > 0 ? -from.offset / gap : 0
    const a = poseFor(STOPS[from.id], aspect)
    const b = poseFor(STOPS[to.id], aspect)
    // leaving the panel, the camera goes first: the next text has no panel
    // behind it, so the wall has to be there when it comes in
    const t =
      b.panel < a.panel
        ? THREE.MathUtils.smoothstep(way, 0.1, 0.5)
        : THREE.MathUtils.smoothstep(way, 0.25, 0.75)
    onNear(t < 0.5 ? from.id : to.id)
    onRest(t < 0.01 ? from.id : t > 0.99 ? to.id : null)
    const position = a.position.lerp(b.position, t)
    const look = a.target.lerp(b.target, t)
    const side = THREE.MathUtils.lerp(a.shift, b.shift, t)
    // the panel is there before its text arrives and stays until it has left
    const slide =
      b.panel > a.panel
        ? THREE.MathUtils.smoothstep(way, 0.1, 0.35)
        : THREE.MathUtils.smoothstep(way, 0.54, 0.68)
    onPanel(THREE.MathUtils.lerp(a.panel, b.panel, slide))

    // the frame loop sleeps between scrolls, so the first delta can be huge
    // the last step lands exactly, or a later redraw would nudge the picture
    const moving =
      placed.current &&
      (camera.position.distanceTo(position) > 0.0005 ||
        target.current.distanceTo(look) > 0.0005 ||
        Math.abs(side - shift.current) > 0.0005)
    const k = moving ? 1 - Math.exp(-7 * Math.min(delta, 0.05)) : 1
    placed.current = true
    camera.position.lerp(position, k)
    target.current.lerp(look, k)
    shift.current += (side - shift.current) * k

    camera.lookAt(target.current)
    camera.setViewOffset(
      size.width,
      size.height,
      -shift.current * size.width,
      0,
      size.width,
      size.height
    )

    if (moving) invalidate()
  })

  return null
}

function Contents({
  onReady,
  ...desk
}: {
  early: EarlyScreen
  aiLive: boolean
  rulerLive: boolean
  onReady: () => void
}) {
  // Some OpenGL drivers put a frame on screen before it is finished. While
  // drawing on demand nothing would replace it, so parts would stay missing.
  const gl = useThree((s) => s.gl)
  useEffect(() => addAfterEffect(() => gl.getContext().finish()), [gl])

  const drawn = useRef(0)
  useFrame(({ invalidate }) => {
    if (drawn.current > 2) return
    drawn.current += 1
    if (drawn.current > 2) onReady()
    else invalidate()
  })

  return <Desk {...desk} />
}

export default function DeskScene({
  sections,
  onPanel,
  eventSource,
  ...contents
}: {
  sections: RefObject<Map<StopId, HTMLElement>>
  /** How visible the plain wall behind the text is, 0 to 1. */
  onPanel: (shown: number) => void
  eventSource: RefObject<HTMLElement | null>
  early: EarlyScreen
  onReady: () => void
}) {
  const [stop, setStop] = useState<StopId | null>(null)
  const [near, setNear] = useState<StopId>('hero')
  return (
    <Canvas
      // little moves on its own, so only draw when something changed
      frameloop='demand'
      dpr={[1, 2]}
      camera={{ fov: FOV, near: 0.1, far: 30 }}
      gl={{ antialias: true, toneMapping: THREE.NoToneMapping }}
      eventSource={eventSource as RefObject<HTMLElement>}
      eventPrefix='client'
    >
      <color attach='background' args={['#ece8e4']} />
      {/* what dark plastic and metal reflect: a window on the left, a ceiling */}
      <Environment resolution={128} frames={1} environmentIntensity={0.9}>
        <color attach='background' args={['#b4b6ba']} />
        <Lightformer
          intensity={5}
          position={[-5, 3, 3]}
          rotation-y={Math.PI / 2}
          scale={[5, 4, 1]}
        />
        <Lightformer
          intensity={2.5}
          position={[0, 5, 2]}
          rotation-x={Math.PI / 2}
          scale={[8, 4, 1]}
        />
      </Environment>
      <CameraRig
        sections={sections}
        onPanel={onPanel}
        onRest={setStop}
        onNear={setNear}
      />
      <Suspense fallback={null}>
        <Contents
          {...contents}
          aiLive={near === 'ai'}
          rulerLive={stop === 'ruler'}
        />
      </Suspense>
    </Canvas>
  )
}
