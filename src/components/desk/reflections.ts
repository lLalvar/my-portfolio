import { useLayoutEffect } from 'react'

import { useThree } from '@react-three/fiber'
import * as THREE from 'three'

/** A lit sheet, brighter than white. */
function sheet(intensity: number, width: number, height: number) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
  )
  mesh.material.color.setScalar(intensity)
  return mesh
}

/** What dark plastic and metal reflect: a window on the left, a ceiling. */
export function useReflections() {
  const get = useThree((s) => s.get)
  useLayoutEffect(() => {
    const { gl, scene } = get()
    const room = new THREE.Scene()
    room.background = new THREE.Color('#b4b6ba')
    const daylight = sheet(5, 5, 4)
    daylight.position.set(-5, 3, 3)
    daylight.rotation.y = Math.PI / 2
    const ceiling = sheet(2.5, 8, 4)
    ceiling.position.set(0, 5, 2)
    ceiling.rotation.x = Math.PI / 2
    room.add(daylight, ceiling)

    const generator = new THREE.PMREMGenerator(gl)
    const target = generator.fromScene(room, 0, 0.1, 100, { size: 128 })
    scene.environment = target.texture
    scene.environmentIntensity = 0.9
    generator.dispose()
    for (const { geometry, material } of [daylight, ceiling]) {
      geometry.dispose()
      material.dispose()
    }
    return () => {
      scene.environment = null
      target.dispose()
    }
  }, [get])
}
