'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

import {
  type ThreeElements,
  type ThreeEvent,
  useFrame,
  useThree,
} from '@react-three/fiber'
import * as THREE from 'three'

import AiScreens from './ai/AiScreens'
import { withBakedLight } from './bakedLight'
import { type Intro, createIntro } from './intro'
import { DESK_TEXT } from './panel'
import { SKIRTING, placeDots as placeAllDots } from './placeDots'
import { createRuler } from './ruler'
import type { DeskView } from './stops'
import { type Textures, useDeskFiles } from './useDeskFiles'
import { useWarmUp } from './useWarmUp'

export type EarlyScreen = 'calculator' | 'store' | 'dashboard'

function isMesh(o: THREE.Object3D): o is THREE.Mesh {
  return o instanceof THREE.Mesh
}

/** The skirting board has no picture of its light without the desk. */
function evenLight() {
  const light = new THREE.DataTexture(
    new Uint8Array([188, 186, 185, 255]),
    1,
    1
  )
  light.colorSpace = THREE.SRGBColorSpace
  light.needsUpdate = true
  return light
}

/** Swaps the plain materials from the file for lit and textured ones. */
function dress(scene: THREE.Object3D, textures: Textures, intro: Intro) {
  const surfaces = new Map<string, THREE.Texture>(
    (['mat', 'pad', 'vent', 'parquet'] as const).map((n) => [n, textures[n]])
  )
  const light = { room: textures.lightRoom, desk: textures.lightDesk }
  for (const tiled of [textures.parquet, textures.vent])
    tiled.wrapS = tiled.wrapT = THREE.RepeatWrapping
  // the baked light has its own coordinates
  light.desk.channel = light.room.channel = 1
  const arrival = { before: textures.lightRoomEmpty, there: intro.there }
  const skirtingArrival = { before: evenLight(), there: intro.there }

  const root = new THREE.Group()
  for (const group of ['room', 'desk', 'ink'] as const) {
    const source = scene.getObjectByName(group)
    if (!source) throw new Error(`The model has no "${group}"`)
    const part = source.clone()
    part.traverse((o) => {
      if (!isMesh(o)) return
      const from = o.material
      if (!(from instanceof THREE.MeshStandardMaterial)) return
      if (group === 'ink') {
        o.material = intro.growing(
          new THREE.MeshBasicMaterial({ color: from.color })
        )
        return
      }
      const { name } = from
      if (name === 'diffuser') {
        // the fill light is on, so nothing shades it
        o.material = intro.growing(
          new THREE.MeshBasicMaterial({ color: '#fbf9f5' })
        )
        return
      }
      // a screen that is off should look black, not like a grey sheet
      const reflection = name === 'glass' ? 0.12 : 1
      const material = withBakedLight(
        from.clone(),
        light[group],
        reflection,
        group === 'room'
          ? arrival
          : name === SKIRTING
            ? skirtingArrival
            : undefined
      )
      if (group === 'desk' && name !== SKIRTING) intro.growing(material)
      const surface = surfaces.get(name)
      if (surface) {
        material.map = surface
        material.color.set('#ffffff')
      }
      o.material = material
    })
    root.add(part)
  }
  return root
}

type ScreenProps = {
  mesh: THREE.Object3D | undefined
  map: THREE.Texture
  intro: Intro
}

function Screen({
  mesh,
  map,
  intro,
  ...handlers
}: ScreenProps &
  Pick<ThreeElements['mesh'], 'onPointerMove' | 'onPointerOut'>) {
  const [material] = useState(() =>
    intro.growing(
      new THREE.MeshBasicMaterial({
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
      // the black monitor behind it would show through
      2.6
    )
  )
  if (!mesh || !isMesh(mesh)) return null
  return (
    <mesh
      geometry={mesh.geometry}
      position={mesh.position}
      quaternion={mesh.quaternion}
      scale={mesh.scale}
      {...handlers}
    >
      <primitive object={material} attach='material' map={map} />
    </mesh>
  )
}

/**
 * The monitor with Linux Screen Ruler on it. The cross is painted into the
 * monitor's own picture, so it stays on the screen and behind what is in front.
 */
function RulerScreen({
  live,
  blank,
  ...screen
}: ScreenProps & { live: boolean; blank: THREE.Texture<ImageBitmap> }) {
  const invalidate = useThree((s) => s.invalidate)
  const [measured, setMeasured] = useState<THREE.Texture | null>(null)
  const painter = useRef<ReturnType<typeof createRuler>>(null)
  useEffect(() => () => painter.current?.texture.dispose(), [])

  if (!live) return <Screen {...screen} />

  const measure = (e: ThreeEvent<PointerEvent>) => {
    const { target } = e.nativeEvent
    const onText = target instanceof Element && target.closest(`[${DESK_TEXT}]`)
    if (!e.uv || onText) return setMeasured(null)
    painter.current ??= createRuler(blank)
    if (!painter.current.measureAt(e.uv.x, e.uv.y)) return
    setMeasured(painter.current.texture)
    invalidate()
  }

  return (
    <Screen
      {...screen}
      map={measured ?? screen.map}
      onPointerMove={measure}
      onPointerOut={() => setMeasured(null)}
    />
  )
}

/** The desk from tools/desk, with a project on every screen. */
export default function Desk({
  view,
  early,
  aiLive,
  rulerLive,
  canPlayIntro,
  onReady,
  onTooSlow,
}: {
  view: DeskView
  early: EarlyScreen
  /** Plays the animations about AI on the three monitors. */
  aiLive: boolean
  /** Lets the pointer measure things on the main monitor. */
  rulerLive: boolean
  canPlayIntro: () => boolean
  onReady: (withIntro: boolean) => void
  onTooSlow: () => void
}) {
  const { scene, textures } = useDeskFiles(view)
  const [intro] = useState(() => createIntro(view))
  const model = useMemo(
    () => dress(scene, textures, intro),
    [scene, textures, intro]
  )
  const placeDots = useMemo(() => {
    let placed: ReturnType<typeof placeAllDots> | undefined
    return () =>
      (placed ??= placeAllDots(
        scene,
        {
          mat: textures.mat,
          screen_main: textures.ruler,
          screen_top: textures.dashboard,
          screen_side: textures.steadyReps,
          screen_tablet: textures.edgePanels,
        },
        view
      ))
  }, [scene, textures, view])
  const warm = useWarmUp({
    textures,
    intro,
    placeDots,
    canPlayIntro,
    onReady,
    onTooSlow,
  })
  useFrame(({ camera, gl, invalidate }, delta) => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return
    const { height } = gl.domElement
    if (intro.advance(Math.min(delta, 0.05), camera, height)) invalidate()
  })

  return (
    <group visible={warm}>
      <primitive object={intro.dots} />
      <primitive
        object={model}
        // a speaker in front of the monitor keeps the pointer off it
        onPointerMove={
          rulerLive
            ? (e: ThreeEvent<PointerEvent>) => e.stopPropagation()
            : undefined
        }
      />
      <Screen
        intro={intro}
        mesh={scene.getObjectByName('screen_top')}
        map={textures[early]}
      />
      <RulerScreen
        intro={intro}
        mesh={scene.getObjectByName('screen_main')}
        map={textures.ruler}
        blank={textures.rulerBlank}
        live={rulerLive}
      />
      <Screen
        intro={intro}
        mesh={scene.getObjectByName('screen_side')}
        map={textures.steadyReps}
      />
      <Screen
        intro={intro}
        mesh={scene.getObjectByName('screen_tablet')}
        map={textures.edgePanels}
      />
      <AiScreens
        view={view}
        model={scene}
        placeDots={placeDots}
        steadyReps={textures.steadyReps}
        live={aiLive}
      />
    </group>
  )
}
