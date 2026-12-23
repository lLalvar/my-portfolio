'use client'

import { useEffect, useState } from 'react'

/** Phones and tablets with little memory or a costly connection. */
export function isLightDevice() {
  if ('deviceMemory' in navigator && Number(navigator.deviceMemory) < 4)
    return true
  if (!('connection' in navigator)) return false
  const { connection } = navigator
  if (typeof connection !== 'object' || connection === null) return false
  return (
    ('saveData' in connection && connection.saveData === true) ||
    // a fast phone far from the server is called 3g too
    ('effectiveType' in connection &&
      /2g/.test(String(connection.effectiveType)))
  )
}

/**
 * Mounts the WebGL scene only when it can actually run well: waits for the
 * browser to go idle (so it never competes with the initial page load), then
 * verifies hardware-accelerated WebGL is available. Headless/software
 * renderers (SwiftShader, llvmpipe) and reduced-motion users get still
 * pictures instead. Null until it is known.
 */
export function useCanRun3D() {
  const [ok, setOk] = useState<boolean | null>(null)

  useEffect(() => {
    let cancelled = false
    const canRun = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        return false
      try {
        const canvas = document.createElement('canvas')
        const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
        if (!gl) return false
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        const renderer = ext
          ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
          : ''
        return !/swiftshader|llvmpipe|software|basic render/i.test(renderer)
      } catch {
        // no WebGL at all
        return false
      }
    }
    const check = () => {
      if (!cancelled) setOk(canRun())
    }

    const hasIdle = typeof window.requestIdleCallback === 'function'
    const idleId = hasIdle
      ? window.requestIdleCallback(check, { timeout: 3000 })
      : window.setTimeout(check, 1500)

    return () => {
      cancelled = true
      if (hasIdle) window.cancelIdleCallback(idleId)
      else window.clearTimeout(idleId)
    }
  }, [])

  return ok
}
