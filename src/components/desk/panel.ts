/** Marks the text over the 3D desk, so the desk ignores the pointer there. */
export const DESK_TEXT = 'data-desk-text'

// Has to match `pageWidthClass` and the text column in Home.tsx. A plain share
// of the window is not enough: on ultrawide monitors the text moves past it.
const PAGE = 'min(100%, 140rem)'
const TEXT_END = `((100% - ${PAGE}) / 2 + 4rem + min(36rem, (${PAGE} - 8rem) * 0.3))`

const FADE = 'clamp(8rem, 14vw, 28rem)'

/** Position and opacity. Eased, a straight fade shows a line at both ends. */
const FADE_STEPS = [
  [0, 1],
  [0.15, 0.96],
  [0.3, 0.84],
  [0.45, 0.63],
  [0.6, 0.39],
  [0.75, 0.17],
  [0.9, 0.03],
  [1, 0],
] as const

/** The wall behind the text: plain up to the end of it, then fading out. */
export const panelStyle = {
  maskImage: `linear-gradient(to right, ${FADE_STEPS.map(
    ([at, opacity]) =>
      `rgb(0 0 0 / ${opacity}) calc(${TEXT_END} + 1rem + ${FADE} * ${at})`
  ).join(', ')})`,
}
