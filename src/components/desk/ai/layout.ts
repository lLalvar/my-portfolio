import * as THREE from 'three'

import { createCanvas } from './canvas'

type Box = [x: number, y: number, width: number, height: number, round: number]
type Block = { box: Box; parts?: Box[] }

const WIDTH = 864
const HEIGHT = 2048
/** The monitor is small on the page, a smaller picture is enough. */
const SCALE = 0.625

const row = (y: number): Block => ({
  box: [42, y, 780, 142, 34],
  parts: [
    [67, y + 25, 92, 92, 26],
    [185, y + 32, 280, 30, 8],
    [185, y + 84, 240, 22, 8],
  ],
})

/** Where things are in the Steady Reps screenshot. */
const BLOCKS: Block[] = [
  { box: [42, 122, 250, 118, 10] },
  {
    box: [42, 290, 377, 142, 34],
    parts: [
      [76, 320, 156, 22, 8],
      [76, 358, 84, 36, 8],
    ],
  },
  {
    box: [445, 290, 377, 142, 34],
    parts: [
      [478, 320, 138, 22, 8],
      [478, 358, 60, 36, 8],
    ],
  },
  {
    box: [42, 483, 780, 377, 50],
    parts: [
      [84, 530, 354, 22, 8],
      [84, 574, 350, 46, 8],
      [690, 536, 90, 46, 8],
      [84, 666, 696, 18, 9],
      [84, 717, 696, 100, 50],
    ],
  },
  { box: [42, 914, 290, 54, 10] },
  row(994),
  row(1162),
  row(1330),
  row(1498),
  { box: [42, 1692, 780, 60, 10] },
  { box: [42, 1772, 625, 50, 10] },
  {
    box: [0, 1836, 864, 112, 0],
    parts: [64, 280, 496, 712].map((x) => [x, 1856, 88, 78, 12]),
  },
]

/** Seconds: outlines, then the finished parts, then back to outlines. */
const STEP = 0.32
const FILL = 4.6
const EMPTY = 15
const CYCLE = 17.5

const ramp = (time: number, start: number, length: number) =>
  THREE.MathUtils.smoothstep(time, start, start + length)

/** A page of Steady Reps going from outlines to the finished screen. */
export function createLayout(picture: THREE.Texture) {
  const { image } = picture
  if (!(image instanceof HTMLImageElement))
    throw new Error('The layout needs a loaded picture')
  const { ctx, texture } = createCanvas(WIDTH * SCALE, HEIGHT * SCALE)
  ctx.scale(SCALE, SCALE)
  let drawn = ''

  const outline = ([x, y, width, height, round]: Box, shown: number) => {
    const length = 2 * (width + height)
    ctx.setLineDash([length * shown, length])
    ctx.beginPath()
    ctx.roundRect(x, y, width, height, round)
    ctx.stroke()
  }

  return {
    texture,
    draw(time: number) {
      const t = time % CYCLE
      const states = BLOCKS.map((_, i) => ({
        // the first time from nothing, later from the outlines that are left
        lines: time < CYCLE ? ramp(t, 0.3 + i * 0.22, 1.1) : 1,
        fill: ramp(t, FILL + i * STEP, 0.6) - ramp(t, EMPTY + i * 0.08, 0.8),
      }))
      const key = states.map((s) => `${s.lines},${s.fill}`).join()
      if (key === drawn) return
      drawn = key

      ctx.fillStyle = '#050506'
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
      BLOCKS.forEach(({ box, parts = [] }, i) => {
        const { lines, fill } = states[i] ?? { lines: 0, fill: 0 }
        if (fill < 1) {
          ctx.lineWidth = 5
          ctx.strokeStyle = '#8f9197'
          if (lines > 0) outline(box, lines)
          ctx.lineWidth = 4
          ctx.strokeStyle = '#55575d'
          if (lines > 0) for (const part of parts) outline(part, lines)
        }
        if (fill <= 0) return
        const [x, y, width, height, round] = box
        ctx.save()
        ctx.globalAlpha = fill
        ctx.beginPath()
        // a little over the outline, so nothing of it is left around the part
        ctx.roundRect(x - 3, y - 3, width + 6, height + 6, round)
        ctx.clip()
        ctx.drawImage(image, 0, 0, WIDTH, HEIGHT)
        ctx.restore()
      })
      texture.needsUpdate = true
    },
    dispose: () => texture.dispose(),
  }
}
