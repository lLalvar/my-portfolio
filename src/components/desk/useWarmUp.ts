import { useEffect, useState } from 'react'

import { useThree } from '@react-three/fiber'
import type * as THREE from 'three'

const nextFrame = () => new Promise(requestAnimationFrame)

/**
 * Hands everything to the graphics card a piece at a time while the page still
 * shows a picture of the desk. The first draw would do it all in one go and
 * stop the page. True once the desk can be drawn.
 */
export function useWarmUp(
  textures: Record<string, THREE.Texture>,
  onReady: () => void
) {
  const [warm, setWarm] = useState(false)
  const get = useThree((s) => s.get)

  useEffect(() => {
    let stopped = false
    const warmUp = async () => {
      const { gl, scene, camera, invalidate } = get()
      await gl.compileAsync(scene, camera)
      for (const texture of Object.values(textures)) {
        if (stopped) return
        gl.initTexture(texture)
        await nextFrame()
      }
      if (stopped) return
      setWarm(true)
      // the page fades to the 3D desk when it has really been drawn
      for (let i = 0; i < 3; i++) {
        invalidate()
        await nextFrame()
      }
      if (!stopped) onReady()
    }
    void warmUp()
    return () => {
      stopped = true
    }
  }, [get, textures, onReady])

  return warm
}
