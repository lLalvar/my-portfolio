import { useEffect, useState } from 'react'

import { useThree } from '@react-three/fiber'
import type * as THREE from 'three'

import type { Intro } from './intro'
import type { PlacedDots } from './placeDots'
import { isTooSlow } from './quality'

const nextFrame = () => new Promise(requestAnimationFrame)

/**
 * Hands everything to the graphics card a piece at a time while the page still
 * shows a picture. The first draw would do it all in one go and stop the page.
 * True once the desk can be drawn.
 */
export function useWarmUp({
  textures,
  intro,
  placeDots,
  canPlayIntro,
  onReady,
  onTooSlow,
}: {
  textures: Record<string, THREE.Texture>
  intro: Intro
  placeDots: () => Promise<PlacedDots>
  /** False once the visitor has seen the desk or scrolled on. */
  canPlayIntro: () => boolean
  onReady: (withIntro: boolean) => void
  /** The device would not show it smoothly. Nobody has seen it yet. */
  onTooSlow: () => void
}) {
  const [warm, setWarm] = useState(false)
  const get = useThree((s) => s.get)

  useEffect(() => {
    let stopped = false
    const warmUp = async () => {
      const { gl, scene, camera, invalidate } = get()
      const dots = canPlayIntro() ? placeDots() : null
      await gl.compileAsync(scene, camera)
      for (const texture of Object.values(textures)) {
        if (stopped) return
        gl.initTexture(texture)
        await nextFrame()
      }
      const placed = await dots
      if (stopped) return
      const withIntro = placed !== null && canPlayIntro()
      if (withIntro) intro.prepare(placed)
      setWarm(true)
      // the page fades to the 3D desk when it has really been drawn
      for (let i = 0; i < 3; i++) {
        invalidate()
        await nextFrame()
      }
      if (stopped) return
      if (isTooSlow(gl, scene, camera)) return onTooSlow()
      onReady(withIntro)
      intro.play()
      invalidate()
    }
    void warmUp()
    return () => {
      stopped = true
      intro.finish()
    }
  }, [get, textures, intro, placeDots, canPlayIntro, onReady, onTooSlow])

  return warm
}
