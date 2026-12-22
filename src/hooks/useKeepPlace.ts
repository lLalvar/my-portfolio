'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'

/**
 * Keeps the reader in the same section when the sections change height, like
 * when the 3D desk starts after a link to a section or a reload. Goes on the
 * parent of the sections.
 */
export function useKeepPlace(layout: unknown) {
  const parent = useRef<HTMLElement>(null)
  const reading = useRef<Element>(null)

  useEffect(() => {
    if (!parent.current) return
    // only the section across the middle of the window counts
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((e) => e.isIntersecting)
        if (entry) reading.current = entry.target
      },
      { rootMargin: '-50% 0px' }
    )
    for (const section of parent.current.children) observer.observe(section)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const section = reading.current
    if (section && section !== parent.current?.firstElementChild)
      section.scrollIntoView({ behavior: 'instant' })
  }, [layout])

  return parent
}
