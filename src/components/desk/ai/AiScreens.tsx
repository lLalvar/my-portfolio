'use client'

import { useEffect, useRef, useState } from 'react'

import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

import type { PlacedDots } from '../placeDots'
import type { DeskView } from '../stops'
import { createCode } from './code'
import { createDots } from './dots'
import { createLayout } from './layout'

const FADE = 0.7
/** Size of the painted screens. They are only finger-wide on a phone. */
const SCALE = { wide: 1, tall: 0.5 }

type Screen = {
  name: string
  texture: THREE.Texture
  draw: (time: number, gl: THREE.WebGLRenderer) => void
  dispose: () => void
}

/**
 * Three animations over the projects on the monitors, for the section about
 * AI. Outside of it they are invisible and nothing is drawn.
 */
export default function AiScreens({
  view,
  model,
  placeDots,
  steadyReps,
  live,
}: {
  view: DeskView
  model: THREE.Object3D
  placeDots: () => Promise<PlacedDots>
  steadyReps: THREE.Texture<ImageBitmap>
  live: boolean
}) {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const group = useRef<THREE.Group>(null)
  const time = useRef(0)
  const shown = useRef(0)
  const warmUp = useRef(2)

  const [screens, setScreens] = useState<Screen[]>([])
  useEffect(() => {
    let stopped = false
    let made: Screen[] = []
    const make = async () => {
      made = [
        {
          name: 'screen_main',
          ...(await createDots(model, await placeDots(), gl)),
        },
        { name: 'screen_top', ...createCode(SCALE[view]) },
        { name: 'screen_side', ...createLayout(steadyReps, SCALE[view]) },
      ]
      if (stopped) made.forEach((s) => s.dispose())
      else setScreens(made)
    }
    void make()
    return () => {
      stopped = true
      made.forEach((s) => s.dispose())
    }
  }, [view, model, placeDots, steadyReps, gl])
  useEffect(() => invalidate(), [live, screens, invalidate])

  useFrame((_, delta) => {
    if (!group.current || screens.length === 0) return
    // the first draw takes a moment, so it happens before it is needed
    const warming = warmUp.current > 0
    if (warming) warmUp.current -= 1

    // the frame loop sleeps between scrolls, so the first delta can be huge
    const step = Math.min(delta, 0.05)
    if (live && shown.current === 0) time.current = 0
    shown.current = THREE.MathUtils.clamp(
      shown.current + (live ? step : -step) / FADE,
      0,
      1
    )
    const visible = shown.current > 0 || warming
    group.current.visible = visible
    if (!visible) return

    time.current += step
    for (const screen of screens) screen.draw(time.current, gl)
    for (const mesh of group.current.children)
      if (
        mesh instanceof THREE.Mesh &&
        mesh.material instanceof THREE.MeshBasicMaterial
      )
        mesh.material.opacity = shown.current
    invalidate()
  })

  return (
    <group ref={group}>
      {screens.map(({ name, texture }) => {
        const mesh = model.getObjectByName(name)
        if (!(mesh instanceof THREE.Mesh)) return null
        return (
          <mesh
            key={name}
            geometry={mesh.geometry}
            position={mesh.position}
            quaternion={mesh.quaternion}
            scale={mesh.scale}
          >
            <meshBasicMaterial
              map={texture}
              toneMapped={false}
              side={THREE.DoubleSide}
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>
        )
      })}
    </group>
  )
}
