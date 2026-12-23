import * as THREE from 'three'

/**
 * A picture for a screen of the model, painted with the 2D canvas. Phones copy
 * it to the graphics chip slowly, so a small one stays out of the chip until
 * it is finished.
 */
export function createCanvas(width: number, height: number, scale = 1) {
  const canvas = document.createElement('canvas')
  canvas.width = width * scale
  canvas.height = height * scale
  const ctx = canvas.getContext('2d', { willReadFrequently: scale < 1 })
  if (!ctx) throw new Error('The AI screens need a 2D canvas')
  ctx.scale(scale, scale)
  const texture = new THREE.CanvasTexture(canvas)
  texture.flipY = false
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return { ctx, texture }
}
