'use client'

import { useEffect, useRef, useState } from 'react'

import { Float, MeshDistortMaterial, Sparkles } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import * as THREE from 'three'

function EmberOrb() {
  const meshRef = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    if (!meshRef.current) return
    const t = state.clock.elapsedTime
    meshRef.current.rotation.y = t * 0.12
    meshRef.current.rotation.z = Math.sin(t * 0.2) * 0.1
  })

  return (
    <Float speed={1.4} rotationIntensity={0.4} floatIntensity={0.9}>
      <mesh ref={meshRef}>
        {/* detail 20 ≈ 8.8k tris — visually identical to 48 (48k tris) once distorted */}
        <icosahedronGeometry args={[1.7, 20]} />
        <MeshDistortMaterial
          color='#241512'
          emissive='#ff5c1f'
          emissiveIntensity={0.42}
          roughness={0.18}
          metalness={0.85}
          distort={0.42}
          speed={1.6}
        />
      </mesh>
      {/* wireframe shell */}
      <mesh scale={1.25}>
        <icosahedronGeometry args={[1.7, 2]} />
        <meshBasicMaterial
          color='#ff7a3d'
          wireframe
          transparent
          opacity={0.06}
        />
      </mesh>
    </Float>
  )
}

/**
 * Drives the orb on a journey down the page: it weaves side to side,
 * dives deeper and shrinks through the middle sections, then swells
 * back up as you reach the footer. Mouse adds parallax on top.
 */
function usePointer() {
  const pointer = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = -(e.clientY / window.innerHeight) * 2 + 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  return pointer
}

const pageProgress = () => {
  const maxScroll = Math.max(
    document.documentElement.scrollHeight - window.innerHeight,
    1
  )
  return Math.min(window.scrollY / maxScroll, 1)
}

/**
 * Slow-drifting ember dust. Lives outside the orb's rig on purpose:
 * the rig rotates with scroll/mouse, and particles far from the pivot
 * would get slung around like a swarm. This layer only translates,
 * gently and heavily damped.
 */
function ParticleField({ isMobile }: { isMobile: boolean }) {
  const groupRef = useRef<THREE.Group>(null)
  const pointer = usePointer()

  useFrame((_, delta) => {
    const g = groupRef.current
    if (!g) return
    const p = pageProgress()

    g.position.x = THREE.MathUtils.damp(
      g.position.x,
      pointer.current.x * 0.25,
      1,
      delta
    )
    // particles rise slowly relative to the content as you scroll down
    g.position.y = THREE.MathUtils.damp(
      g.position.y,
      pointer.current.y * 0.15 + p * 1.2,
      1,
      delta
    )
  })

  return (
    <group ref={groupRef}>
      <Sparkles
        count={isMobile ? 35 : 70}
        scale={[12, 8, 5]}
        size={3.2}
        speed={0.12}
        noise={0.4}
        opacity={0.4}
        color='#ffb37a'
      />
    </group>
  )
}

function Rig({
  children,
  baseX,
  baseY,
  size,
}: {
  children: React.ReactNode
  baseX: number
  baseY: number
  size: number
}) {
  const groupRef = useRef<THREE.Group>(null)
  const pointer = usePointer()

  useFrame((_, delta) => {
    const g = groupRef.current
    if (!g) return

    const p = pageProgress()

    // serpentine path that ends dead-center: cos(2.5π) = 0
    const tx = baseX * Math.cos(p * Math.PI * 2.5) + pointer.current.x * 0.35
    // weaves vertically, then sinks so it ends as a sunrise behind the footer
    const ty =
      baseY * (1 - p) +
      Math.sin(p * Math.PI * 3) * 1.0 -
      2.1 * p * p +
      pointer.current.y * 0.2
    const tz = -1.6 * Math.sin(p * Math.PI)

    g.position.x = THREE.MathUtils.damp(g.position.x, tx, 2.5, delta)
    g.position.y = THREE.MathUtils.damp(g.position.y, ty, 2.5, delta)
    g.position.z = THREE.MathUtils.damp(g.position.z, tz, 2.5, delta)

    // full size at top, shrinks mid-page, comes back a bit smaller at the end
    const targetScale =
      size * (0.72 + 0.28 * Math.cos(p * Math.PI * 2)) * (1 - 0.18 * p)
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, targetScale, 2.5, delta))

    // spins up a full turn over the journey
    g.rotation.y = THREE.MathUtils.damp(
      g.rotation.y,
      pointer.current.x * 0.45 + p * Math.PI * 2,
      2.5,
      delta
    )
    g.rotation.x = THREE.MathUtils.damp(
      g.rotation.x,
      -pointer.current.y * 0.25 + p * 1.2,
      2.5,
      delta
    )
  })

  return (
    <group ref={groupRef} position={[baseX, baseY, 0]} scale={size}>
      {children}
    </group>
  )
}

export default function HeroScene() {
  const [isMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  )

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 6], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ background: 'transparent', pointerEvents: 'none' }}
    >
      <ambientLight intensity={0.25} />
      <pointLight position={[4, 3, 4]} intensity={40} color='#ff8a4d' />
      <pointLight position={[-5, -2, -3]} intensity={25} color='#4d7dff' />
      <Rig
        baseX={isMobile ? 0 : 1.9}
        baseY={isMobile ? -1.35 : 0}
        size={isMobile ? 0.5 : 1}
      >
        <EmberOrb />
      </Rig>
      <ParticleField isMobile={isMobile} />
      {!isMobile && (
        <EffectComposer>
          <Bloom
            intensity={0.9}
            luminanceThreshold={0.18}
            luminanceSmoothing={0.9}
            mipmapBlur
          />
        </EffectComposer>
      )}
    </Canvas>
  )
}
