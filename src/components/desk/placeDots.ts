import * as THREE from 'three'
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js'

import { createCanvas } from './ai/canvas'
import type { DeskView } from './stops'

/** The desk is much smaller on a phone, more dots would only cost time. */
const DOTS = { wide: 60000, tall: 26000 }

/** Milliseconds of work at a time, so scrolling stays smooth. */
const SLICE = 6

const ORANGE = new Set(['copper', 'wood', 'red', 'switch'])
/** The material of the only thing in the desk part that is the room's. */
export const SKIRTING = 'trim'
const SCREENS = [
  'screen_main',
  'screen_top',
  'screen_side',
  'screen_tablet',
] as const

/** Pictures by the material they are on. */
export type DotPictures = Record<
  'mat' | (typeof SCREENS)[number],
  THREE.Texture<ImageBitmap>
>

function findMeshes(root: THREE.Object3D | undefined) {
  const found: THREE.Mesh[] = []
  root?.traverse((o) => {
    if (o instanceof THREE.Mesh) found.push(o)
  })
  return found
}

type Look = (uv: THREE.Vector2, color: THREE.Color) => void

/** Reads the colour of a dot from the picture on that part. */
function lookOfPicture(picture: THREE.Texture<ImageBitmap>): Look {
  const width = 512
  const { ctx, texture } = createCanvas(width, width)
  texture.dispose()
  ctx.drawImage(picture.image, 0, 0, width, width)
  const { data } = ctx.getImageData(0, 0, width, width)
  const pixel = (n: number) =>
    THREE.MathUtils.clamp(Math.floor(n * width), 0, width - 1)
  return (uv, color) => {
    const i = (pixel(uv.y) * width + pixel(uv.x)) * 4
    const at = (n: number) => (data[i + n] ?? 0) / 255
    color.setRGB(at(0), at(1), at(2), THREE.SRGBColorSpace)
  }
}

/** What the dots of all black parts look like. */
export const BLACK = new THREE.Color('#232427')

function lookOfMaterial(material: THREE.Material | THREE.Material[]): Look {
  const own = BLACK.clone()
  if (material instanceof THREE.MeshStandardMaterial) {
    if (ORANGE.has(material.name)) own.set('#ff7a45')
    // the vents are only white in the file, their picture is black
    else if (material.name === 'vent') return (_, color) => color.copy(own)
    else if (material.color.g > 0.4) own.set('#f4eee6')
  }
  return (_, color) => color.copy(own)
}

const nameOf = ({ material }: THREE.Mesh) =>
  Array.isArray(material) ? '' : material.name

/** Everything but the room. */
export const deskMeshes = (model: THREE.Object3D) =>
  ['desk', ...SCREENS]
    .flatMap((name) => findMeshes(model.getObjectByName(name)))
    .filter((mesh) => nameOf(mesh) !== SKIRTING)

/** Lets the page do its own work when a slice has taken long enough. */
function createPauses() {
  let since = performance.now()
  return async () => {
    if (performance.now() - since < SLICE) return
    await new Promise((resolve) => setTimeout(resolve))
    since = performance.now()
  }
}

/** Spreads dots over the desk, each with the colour of what it is on. */
export async function placeDots(
  model: THREE.Object3D,
  pictures: DotPictures,
  view: DeskView
) {
  const { random } = Math
  const pause = createPauses()
  model.updateWorldMatrix(true, true)
  const looks = new Map<string, Look>()
  for (const [name, picture] of Object.entries(pictures)) {
    looks.set(name, lookOfPicture(picture))
    await pause()
  }

  const parts = []
  for (const mesh of deskMeshes(model)) {
    const look = looks.get(nameOf(mesh))
    const sampler = new MeshSurfaceSampler(mesh).build()
    const scale = mesh.getWorldScale(new THREE.Vector3()).x
    const area = (sampler.distribution?.at(-1) ?? 0) * scale * scale
    // small devices and pictures get more than their share of the dots
    const share = Math.pow(area, 0.6) * (look ? 3 : 1)
    parts.push({
      mesh,
      sampler,
      share,
      look: look ?? lookOfMaterial(mesh.material),
    })
    await pause()
  }
  const total = parts.reduce((sum, part) => sum + part.share, 0)

  const count = DOTS[view]
  const target = new Float32Array(count * 3)
  const facing = new Float32Array(count * 3)
  const color = new Float32Array(count * 3)
  const delay = new Float32Array(count)
  const at = new THREE.Vector3()
  const normal = new THREE.Vector3()
  const uv = new THREE.Vector2()
  const tint = new THREE.Color()

  let i = 0
  let share = 0
  for (const { mesh, sampler, look, share: own } of parts) {
    share += own
    for (const end = Math.round((share / total) * count); i < end; i++) {
      sampler.sample(at, normal, undefined, uv)
      at.applyMatrix4(mesh.matrixWorld).toArray(target, i * 3)
      normal.transformDirection(mesh.matrixWorld).toArray(facing, i * 3)
      look(uv, tint)
      tint.toArray(color, i * 3)
      // grows from the floor up
      delay[i] = THREE.MathUtils.clamp(at.y / 1.6, 0, 1) * 0.7 + random() * 0.3
      if (i % 500 === 0) await pause()
    }
  }
  return { target, facing, color, delay }
}

export type PlacedDots = Awaited<ReturnType<typeof placeDots>>
