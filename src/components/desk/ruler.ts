import * as THREE from 'three'

/** How different a colour has to be to count as an edge, summed over RGB. */
const TOLERANCE = 40

/** Paints Linux Screen Ruler's cross and size label into a screen's picture. */
export function createRuler(picture: THREE.Texture) {
  const image = picture.image
  if (!(image instanceof HTMLImageElement))
    throw new Error('The ruler needs a loaded picture')
  const { naturalWidth: width, naturalHeight: height } = image

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('The ruler needs a 2D canvas')
  ctx.drawImage(image, 0, 0)
  const { data } = ctx.getImageData(0, 0, width, height)

  const texture = new THREE.CanvasTexture(canvas)
  texture.flipY = picture.flipY
  texture.colorSpace = picture.colorSpace
  texture.anisotropy = picture.anisotropy

  const differs = (a: number, b: number) =>
    [0, 1, 2].reduce(
      (sum, c) => sum + Math.abs((data[a + c] ?? 0) - (data[b + c] ?? 0)),
      0
    ) > TOLERANCE

  /** Steps away from the pointer until the colour changes. */
  const reach = (x: number, y: number, dx: number, dy: number) => {
    const start = (y * width + x) * 4
    let steps = 0
    for (;;) {
      const nx = x + dx * (steps + 1)
      const ny = y + dy * (steps + 1)
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) return steps
      if (differs(start, (ny * width + nx) * 4)) return steps
      steps += 1
    }
  }

  return {
    texture,
    /**
     * Takes a point on the screen, 0 to 1 from its top left corner. False when
     * there is nothing worth measuring there, like the soft edge of a letter.
     */
    measureAt(u: number, v: number) {
      const x = THREE.MathUtils.clamp(Math.floor(u * width), 0, width - 1)
      const y = THREE.MathUtils.clamp(Math.floor(v * height), 0, height - 1)
      const left = x - reach(x, y, -1, 0)
      const right = x + reach(x, y, 1, 0) + 1
      const top = y - reach(x, y, 0, -1)
      const bottom = y + reach(x, y, 0, 1) + 1

      if (right - left < 4 && bottom - top < 4) return false

      ctx.drawImage(image, 0, 0)
      ctx.fillStyle = 'rgb(255 74 10 / 0.35)'
      ctx.fillRect(0, y, width, 1)
      ctx.fillRect(x, 0, 1, height)
      ctx.fillStyle = '#e63c00'
      ctx.fillRect(left, y - 1, right - left, 3)
      ctx.fillRect(x - 1, top, 3, bottom - top)
      ctx.fillRect(left, y - 8, 3, 17)
      ctx.fillRect(right - 3, y - 8, 3, 17)
      ctx.fillRect(x - 8, top, 17, 3)
      ctx.fillRect(x - 8, bottom - 3, 17, 3)

      const text = `${right - left} × ${bottom - top} px`
      ctx.font = '500 26px system-ui, sans-serif'
      const box = { width: ctx.measureText(text).width + 28, height: 46 }
      // flips to the other side of the cross near the right and bottom edges
      const bx = x + 18 + box.width > width ? x - 18 - box.width : x + 18
      const by = y + 18 + box.height > height ? y - 18 - box.height : y + 18
      ctx.fillStyle = '#232425'
      ctx.beginPath()
      ctx.roundRect(bx, by, box.width, box.height, 8)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, bx + 14, by + box.height / 2 + 1)
      texture.needsUpdate = true
      return true
    },
  }
}
