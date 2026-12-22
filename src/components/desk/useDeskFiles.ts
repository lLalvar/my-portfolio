import { use, useMemo } from 'react'

import * as THREE from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

import { MODEL, TEXTURES, download } from './assets'

export type TextureName = keyof typeof TEXTURES
export type Textures = Record<TextureName, THREE.Texture<ImageBitmap>>

async function loadModel() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const file = await download(MODEL)
  const { scene } = await loader.parseAsync(await file.arrayBuffer(), '')
  return scene
}

/**
 * The browser unpacks image bitmaps in the background, a normal image would
 * stop the page when it is first drawn.
 */
async function loadPicture(url: string) {
  return createImageBitmap(await download(url), {
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  })
}

// kept outside of React, so it is there when the desk is shown again
const files = Promise.all([
  loadModel(),
  Promise.all(Object.values(TEXTURES).map(loadPicture)),
])

function toTexture(image: ImageBitmap) {
  const texture = new THREE.Texture(image)
  // glTF texture coordinates start at the top, three's at the bottom
  texture.flipY = false
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

/** The model and its pictures, all loaded side by side. */
export function useDeskFiles() {
  const [scene, images] = use(files)
  const textures = useMemo(() => {
    const entries = Object.keys(TEXTURES).map((name, i) => {
      const image = images[i]
      if (!image) throw new Error(`No picture for "${name}"`)
      return [name, toTexture(image)]
    })
    return Object.fromEntries(entries) as Textures
  }, [images])
  return { scene, textures }
}
