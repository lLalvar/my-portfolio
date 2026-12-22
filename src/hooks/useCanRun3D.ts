'use client'

import { useEffect, useState } from 'react'

/**
 * Mounts the WebGL scene only when it can actually run well: waits for the
 * browser to go idle (so it never competes with the initial page load), then
 * verifies hardware-accelerated WebGL is available. Headless/software
 * renderers (SwiftShader, llvmpipe) and reduced-motion users get the static
 * CSS glow instead.
 */
export function useCanRun3D() {
  const [ok, setOk] = useState(false)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let cancelled = false
    const check = () => {
      if (cancelled) return
      try {
        const canvas = document.createElement('canvas')
        const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
        if (!gl) return
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        const renderer = ext
          ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
          : ''
        if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) return
        setOk(true)
      } catch {
        // no WebGL at all — keep the CSS fallback
      }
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
