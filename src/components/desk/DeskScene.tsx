'use client'

import {
  type ComponentProps,
  type RefObject,
  Suspense,
  useEffect,
  useRef,
  useState,
} from 'react'

import { Canvas, addAfterEffect, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

import Desk, { type EarlyScreen } from './Desk'
import { useSharpness, useSlowFrames } from './quality'
import { useReflections } from './reflections'
import {
  DESK_DOWN,
  DESK_HEADER,
  type DeskView,
  FOV,
  STOPS,
  type StopId,
  poseFor,
  zoomFor,
} from './stops'

type Sections = Map<StopId, HTMLElement>

/** The way from one stop to the next, `t` and `slide` go from 0 to 1. */
type Way = {
  from: StopId
  to: StopId
  /** How far the camera is. */
  t: number
  /** How far the panel is. */
  slide: number
}

/** Rests while a section is in the middle, travels between two of them. */
function wayWide(sections: Sections, height: number): Way | null {
  const stops = [...sections].map(([id, el]) => {
    const box = el.getBoundingClientRect()
    return { id, offset: box.top + box.height / 2 - height / 2 }
  })
  const next = stops.findIndex((s) => s.offset > 0)
  const to = stops[next === -1 ? stops.length - 1 : next]
  const from = stops[next === -1 ? stops.length - 1 : Math.max(next - 1, 0)]
  if (!to || !from) return null

  const { smoothstep } = THREE.MathUtils
  const gap = to.offset - from.offset
  const way = gap > 0 ? -from.offset / gap : 0
  const panelComes = !STOPS.wide[from.id].panel && STOPS.wide[to.id].panel
  const panelGoes = STOPS.wide[from.id].panel && !STOPS.wide[to.id].panel
  return {
    from: from.id,
    to: to.id,
    // leaving the panel, the camera goes first: the next text has no panel
    // behind it, so the wall has to be there when it comes in
    t: panelGoes ? smoothstep(way, 0.1, 0.5) : smoothstep(way, 0.25, 0.75),
    // the panel is there before its text arrives and stays until it has left
    slide: panelComes
      ? smoothstep(way, 0.1, 0.35)
      : smoothstep(way, 0.54, 0.68),
  }
}

/** Travels while the start of a section rises through the text area. */
function wayTall(sections: Sections, height: number): Way | null {
  const textTop = height - DESK_HEADER
  const text = window.innerHeight - textTop
  const start = textTop + text * 0.8
  const end = textTop + text * 0.25
  let from: StopId | null = null
  for (const [id, el] of sections) {
    const { top } = el.getBoundingClientRect()
    if (from && top > end) {
      const t = 1 - THREE.MathUtils.smoothstep(top, end, start)
      return { from, to: id, t, slide: t }
    }
    from = id
  }
  return from && { from, to: from, t: 1, slide: 1 }
}

const WAYS = { wide: wayWide, tall: wayTall }

/** Follows the page: each section owns a stop, scrolling moves between them. */
function CameraRig({
  view,
  sections,
  onPanel,
  onRest,
  onNear,
}: {
  view: DeskView
  sections: RefObject<Sections>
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

    const zoom = zoomFor(view, aspect)

    const way = WAYS[view](sections.current, size.height)
    if (!way) return
    const { from, to, t, slide } = way
    const a = poseFor(STOPS[view][from], aspect, zoom)
    const b = poseFor(STOPS[view][to], aspect, zoom)
    onNear(t < 0.5 ? from : to)
    onRest(t < 0.01 ? from : t > 0.99 ? to : null)
    const position = a.position.lerp(b.position, t)
    const look = a.target.lerp(b.target, t)
    const side = THREE.MathUtils.lerp(a.shift, b.shift, t)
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
    camera.zoom = zoom
    camera.setViewOffset(
      size.width,
      size.height,
      -shift.current * size.width,
      view === 'tall' ? -DESK_DOWN : 0,
      size.width,
      size.height
    )

    if (moving) invalidate()
  })

  return null
}

/** Milliseconds after coming back in which the page can still hear about it. */
const JUST_BACK = 2000

/**
 * Phones take the graphics chip away from pages in the background, then the
 * desk can start again. While somebody looks at it, it was too much.
 */
function useLostGraphics(onLost: () => void, onTooSlow: () => void) {
  const canvas = useThree((s) => s.gl.domElement)
  useEffect(() => {
    let lost = false
    let back = -Infinity
    const lose = () => {
      if (document.hidden) lost = true
      else if (performance.now() - back < JUST_BACK) onLost()
      else onTooSlow()
    }
    const turnTo = () => {
      if (document.hidden) return
      back = performance.now()
      if (lost) onLost()
    }
    canvas.addEventListener('webglcontextlost', lose)
    document.addEventListener('visibilitychange', turnTo)
    return () => {
      canvas.removeEventListener('webglcontextlost', lose)
      document.removeEventListener('visibilitychange', turnTo)
    }
  }, [canvas, onLost, onTooSlow])
}

function Contents({
  onSlow,
  onLost,
  ...desk
}: ComponentProps<typeof Desk> & { onSlow: () => void; onLost: () => void }) {
  const { view, onTooSlow } = desk
  // Some OpenGL drivers put a frame on screen before it is finished. While
  // drawing on demand nothing would replace it, so parts would stay missing.
  const gl = useThree((s) => s.gl)
  // Only seen on computers, and phones would lose time.
  useEffect(() => {
    if (view === 'wide') return addAfterEffect(() => gl.getContext().finish())
  }, [gl, view])

  useReflections()
  useSlowFrames(onSlow)
  useLostGraphics(onLost, onTooSlow)

  return <Desk {...desk} />
}

export default function DeskScene({
  view,
  sections,
  onPanel,
  eventSource,
  ...contents
}: {
  view: DeskView
  sections: RefObject<Sections>
  /** How visible the plain wall behind the text is, 0 to 1. */
  onPanel: (shown: number) => void
  eventSource: RefObject<HTMLElement | null>
  early: EarlyScreen
  canPlayIntro: () => boolean
  onReady: (withIntro: boolean) => void
  onTooSlow: () => void
  /** The desk has to be started again. */
  onLost: () => void
}) {
  const [stop, setStop] = useState<StopId | null>(null)
  const [near, setNear] = useState<StopId>('hero')
  const { dpr, onSlow } = useSharpness(view)
  return (
    <Canvas
      // little moves on its own, so only draw when something changed
      frameloop='demand'
      dpr={dpr}
      // it is always at the top of the window
      resize={{ scroll: false }}
      camera={{ fov: FOV, near: 0.1, far: 30 }}
      gl={{
        antialias: true,
        toneMapping: THREE.NoToneMapping,
      }}
      eventSource={eventSource as RefObject<HTMLElement>}
      eventPrefix='client'
    >
      <color attach='background' args={['#ece8e4']} />
      <CameraRig
        view={view}
        sections={sections}
        onPanel={onPanel}
        onRest={setStop}
        onNear={setNear}
      />
      <Suspense fallback={null}>
        <Contents
          {...contents}
          view={view}
          onSlow={onSlow}
          aiLive={near === 'ai'}
          rulerLive={view === 'wide' && stop === 'ruler'}
        />
      </Suspense>
    </Canvas>
  )
}
