'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

import { useGLTF, useTexture } from '@react-three/drei'
import {
  type ThreeElements,
  type ThreeEvent,
  useThree,
} from '@react-three/fiber'
import * as THREE from 'three'

import AiScreens from './ai/AiScreens'
import { withBakedLight } from './bakedLight'
import { DESK_TEXT } from './panel'
import { createRuler } from './ruler'

const MODEL = '/desk/desk.glb'

const SURFACES = {
  mat: '/desk/mat.webp',
  pad: '/desk/pad.webp',
  vent: '/desk/vent.webp',
  parquet: '/desk/parquet.webp',
}

const LIGHT = {
  desk: '/desk/light-desk.webp',
  room: '/desk/light-room.webp',
}

const PICTURES = {
  calculator: '/desk/screen-calculator.webp',
  store: '/desk/screen-store.webp',
  dashboard: '/desk/screen-dashboard.webp',
  ruler: '/desk/screen-ruler.webp',
  rulerBlank: '/desk/screen-ruler-blank.webp',
  steadyReps: '/desk/screen-steady-reps.webp',
  edgePanels: '/desk/screen-edge-panels.webp',
}

export type EarlyScreen = 'calculator' | 'store' | 'dashboard'

/** glTF texture coordinates start at the top, three's at the bottom. */
function forModel(texture: THREE.Texture) {
  texture.flipY = false
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
}

const prepareAll = (textures: Record<string, THREE.Texture>) =>
  Object.values(textures).forEach(forModel)

function isMesh(o: THREE.Object3D): o is THREE.Mesh {
  return o instanceof THREE.Mesh
}

/** Swaps the plain materials from the file for lit and textured ones. */
function dress(
  scene: THREE.Object3D,
  surfaces: Record<keyof typeof SURFACES, THREE.Texture>,
  light: Record<keyof typeof LIGHT, THREE.Texture>
) {
  prepareAll(surfaces)
  prepareAll(light)
  for (const tiled of [surfaces.parquet, surfaces.vent])
    tiled.wrapS = tiled.wrapT = THREE.RepeatWrapping
  // the baked light has its own coordinates
  light.desk.channel = light.room.channel = 1

  const root = new THREE.Group()
  for (const group of ['room', 'desk', 'ink'] as const) {
    const source = scene.getObjectByName(group)
    if (!source) throw new Error(`${MODEL} has no "${group}"`)
    const part = source.clone()
    part.traverse((o) => {
      if (!isMesh(o)) return
      const from = o.material
      if (!(from instanceof THREE.MeshStandardMaterial)) return
      if (group === 'ink') {
        o.material = new THREE.MeshBasicMaterial({ color: from.color })
        return
      }
      const { name } = from
      if (name === 'diffuser') {
        // the fill light is on, so nothing shades it
        o.material = new THREE.MeshBasicMaterial({ color: '#fbf9f5' })
        return
      }
      // a screen that is off should look black, not like a grey sheet
      const reflection = name === 'glass' ? 0.12 : 1
      const material = withBakedLight(from.clone(), light[group], reflection)
      if (name in surfaces) {
        material.map = surfaces[name as keyof typeof SURFACES]
        material.color.set('#ffffff')
      }
      o.material = material
    })
    root.add(part)
  }
  return root
}

type ScreenProps = { mesh: THREE.Object3D | undefined; map: THREE.Texture }

function Screen({
  mesh,
  map,
  ...handlers
}: ScreenProps &
  Pick<ThreeElements['mesh'], 'onPointerMove' | 'onPointerOut'>) {
  if (!mesh || !isMesh(mesh)) return null
  return (
    <mesh
      geometry={mesh.geometry}
      position={mesh.position}
      quaternion={mesh.quaternion}
      scale={mesh.scale}
      {...handlers}
    >
      <meshBasicMaterial map={map} toneMapped={false} side={THREE.DoubleSide} />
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
}: ScreenProps & { live: boolean; blank: THREE.Texture }) {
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
  early,
  aiLive,
  rulerLive,
}: {
  early: EarlyScreen
  /** Plays the animations about AI on the three monitors. */
  aiLive: boolean
  /** Lets the pointer measure things on the main monitor. */
  rulerLive: boolean
}) {
  // no Draco file to fetch, the model uses meshopt
  const { scene, nodes } = useGLTF(MODEL, false, true)
  const surfaces = useTexture(SURFACES)
  const light = useTexture(LIGHT)
  const pictures = useTexture(PICTURES, prepareAll)
  const model = useMemo(
    () => dress(scene, surfaces, light),
    [scene, surfaces, light]
  )
  const dotPictures = useMemo(
    () => ({
      mat: surfaces.mat,
      screen_main: pictures.ruler,
      screen_top: pictures.dashboard,
      screen_side: pictures.steadyReps,
      screen_tablet: pictures.edgePanels,
    }),
    [surfaces, pictures]
  )

  return (
    <>
      <primitive
        object={model}
        // a speaker in front of the monitor keeps the pointer off it
        onPointerMove={
          rulerLive
            ? (e: ThreeEvent<PointerEvent>) => e.stopPropagation()
            : undefined
        }
      />
      <Screen mesh={nodes.screen_top} map={pictures[early]} />
      <RulerScreen
        mesh={nodes.screen_main}
        map={pictures.ruler}
        blank={pictures.rulerBlank}
        live={rulerLive}
      />
      <Screen mesh={nodes.screen_side} map={pictures.steadyReps} />
      <Screen mesh={nodes.screen_tablet} map={pictures.edgePanels} />
      <AiScreens model={scene} pictures={dotPictures} live={aiLive} />
    </>
  )
}
