// Written this way the files get an address with their fingerprint in it, so
// browsers keep them for good and still notice a new version.
export const MODEL = new URL('../../../public/desk/desk.glb', import.meta.url)
  .href

export const TEXTURES = {
  lightDesk: new URL('../../../public/desk/light-desk.webp', import.meta.url)
    .href,
  lightRoom: new URL('../../../public/desk/light-room.webp', import.meta.url)
    .href,
  lightRoomEmpty: new URL(
    '../../../public/desk/light-room-empty.webp',
    import.meta.url
  ).href,
  mat: new URL('../../../public/desk/mat.webp', import.meta.url).href,
  pad: new URL('../../../public/desk/pad.webp', import.meta.url).href,
  vent: new URL('../../../public/desk/vent.webp', import.meta.url).href,
  parquet: new URL('../../../public/desk/parquet.webp', import.meta.url).href,
  calculator: new URL(
    '../../../public/desk/screen-calculator.webp',
    import.meta.url
  ).href,
  store: new URL('../../../public/desk/screen-store.webp', import.meta.url)
    .href,
  dashboard: new URL(
    '../../../public/desk/screen-dashboard.webp',
    import.meta.url
  ).href,
  ruler: new URL('../../../public/desk/screen-ruler.webp', import.meta.url)
    .href,
  rulerBlank: new URL(
    '../../../public/desk/screen-ruler-blank.webp',
    import.meta.url
  ).href,
  steadyReps: new URL(
    '../../../public/desk/screen-steady-reps.webp',
    import.meta.url
  ).href,
  edgePanels: new URL(
    '../../../public/desk/screen-edge-panels.webp',
    import.meta.url
  ).href,
}

const downloads = new Map<string, Promise<Blob>>()

/** Every file is asked for once, however often this is called. */
export function download(url: string) {
  const started = downloads.get(url)
  if (started) return started
  const file = fetch(url).then((response) => {
    if (!response.ok) throw new Error(`${url} answered ${response.status}`)
    return response.blob()
  })
  downloads.set(url, file)
  return file
}

/** Starts the downloads before the code that draws the desk has arrived. */
export function preloadDesk() {
  // a failure is dealt with where the file is used
  for (const url of [MODEL, ...Object.values(TEXTURES)])
    download(url).catch(() => {})
}
