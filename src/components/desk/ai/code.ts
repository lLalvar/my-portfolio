import { createCanvas } from './canvas'
import source from './speaker.json'

const WIDTH = 1280
const HEIGHT = 720
const HEADER = 62
const LINE = 38
const FONT = 25
const GUTTER = 96
const ROWS = Math.floor((HEIGHT - HEADER - 24) / LINE)

/** Characters a second, and seconds the finished code stays. */
const SPEED = 75
const REST = 4

const COLORS = {
  background: '#17181a',
  header: '#1f2023',
  dim: '#6d6f75',
  text: '#dcd8d2',
  word: '#ff8a5c',
  string: '#a9c39a',
  number: '#e3bd84',
  call: '#9dbbd6',
}

/** What each group of TOKEN is. */
const KINDS = ['dim', 'string', 'word', 'number', 'call'] as const
const TOKEN =
  /(#.*)|("[^"]*"?)|(\b(?:def|for|in|if|else|return)\b)|(\b\d+(?:\.\d+)?\b)|(\b\w+(?=\())/g

type Piece = { text: string; color: string }

function colorize(line: string): Piece[] {
  const pieces: Piece[] = []
  let end = 0
  for (const match of line.matchAll(TOKEN)) {
    const kind = KINDS.find((_, i) => match[i + 1] !== undefined)
    if (match.index > end)
      pieces.push({ text: line.slice(end, match.index), color: COLORS.text })
    pieces.push({ text: match[0], color: COLORS[kind ?? 'text'] })
    end = match.index + match[0].length
  }
  pieces.push({ text: line.slice(end), color: COLORS.text })
  return pieces
}

const lines = source.lines.map((line) => {
  const indent = line.length - line.trimStart().length
  return { indent, length: line.length - indent, pieces: colorize(line) }
})
const letters = lines.reduce((sum, line) => sum + line.length, 0)

/** The script that built the speakers on this desk, being written. */
export function createCode(scale: number) {
  const { ctx, texture } = createCanvas(WIDTH, HEIGHT, scale)
  const [family = ''] = getComputedStyle(document.documentElement)
    .getPropertyValue('--font-geist-mono')
    .split(',')
  const font = [family.trim(), 'monospace'].filter(Boolean).join(', ')
  // until it is there, or if it never comes, the code is in monospace
  document.fonts.load(`${FONT}px ${font}`).catch(() => {})
  let drawn = -1

  return {
    texture,
    draw(time: number) {
      const cycle = letters / SPEED + REST
      // in small groups of letters, the way a model writes
      const written = Math.min(
        Math.floor(((time % cycle) * SPEED) / 3) * 3,
        letters
      )
      if (written === drawn) return
      drawn = written

      let left = written
      let last = 0
      while (last < lines.length - 1 && left > (lines[last]?.length ?? 0)) {
        left -= lines[last]?.length ?? 0
        last += 1
      }
      const first = Math.max(0, last - ROWS + 1)

      ctx.fillStyle = COLORS.background
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
      ctx.fillStyle = COLORS.header
      ctx.fillRect(0, 0, WIDTH, HEADER)
      ctx.font = `${FONT}px ${font}`
      ctx.textBaseline = 'middle'
      ctx.fillStyle = COLORS.text
      ctx.fillText(source.file, 32, HEADER / 2 + 1)
      const letter = ctx.measureText('m').width

      for (let row = first; row <= last; row++) {
        const line = lines[row]
        if (!line) continue
        const y = HEADER + 12 + (row - first + 0.5) * LINE
        ctx.textAlign = 'right'
        ctx.fillStyle = COLORS.dim
        ctx.fillText(String(source.first + row), GUTTER - 28, y)
        ctx.textAlign = 'left'
        const shown = row === last ? line.indent + left : Infinity
        let column = 0
        for (const { text, color } of line.pieces) {
          if (column >= shown) break
          ctx.fillStyle = color
          ctx.fillText(
            text.slice(0, shown - column),
            GUTTER + column * letter,
            y
          )
          column += text.length
        }
        if (row !== last) continue
        ctx.fillStyle = COLORS.text
        const end = GUTTER + Math.min(shown, column) * letter
        ctx.fillRect(end + 2, y - 15, letter - 2, 29)
      }
      texture.needsUpdate = true
    },
    dispose: () => texture.dispose(),
  }
}
