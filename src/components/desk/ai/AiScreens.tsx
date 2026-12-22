'use client'

import { useEffect, useMemo, useRef } from 'react'

import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

import { createCode } from './code'
import { type DotPictures, createDots } from './dots'
import { createLayout } from './layout'

const FADE = 0.7

/**
 * Three animations over the projects on the monitors, for the section about
 * AI. Outside of it they are invisible and nothing is drawn.
 */
export default function AiScreens({
  model,
  pictures,
  live,
}: {
  model: THREE.Object3D
  pictures: DotPictures
  live: boolean
}) {
  const invalidate = useThree((s) => s.invalidate)
  const group = useRef<THREE.Group>(null)
  const time = useRef(0)
  const shown = useRef(0)
  const warmUp = useRef(2)

  const screens = useMemo(
    () => [
      { name: 'screen_main', ...createDots(model, pictures) },
      { name: 'screen_top', ...createCode() },
      { name: 'screen_side', ...createLayout(pictures.screen_side) },
    ],
    [model, pictures]
  )
  useEffect(() => () => screens.forEach((s) => s.dispose()), [screens])
  useEffect(() => invalidate(), [live, invalidate])

  useFrame(({ gl }, delta) => {
    if (!group.current) return
    // the first draw of all this takes a moment, so it happens while loading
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
