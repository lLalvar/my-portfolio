'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'

const savedSection = (): string | undefined => {
  const state: unknown = window.history.state
  if (typeof state !== 'object' || state === null) return
  if ('section' in state && typeof state.section === 'string')
    return state.section
}

/**
 * Keeps the reader in the same section when the 3D desk starts and makes the
 * sections taller. After a reload or going back, the browser scrolls to a
 * position on the shorter page, so the section is kept in the history entry.
 * Goes on the parent of the sections.
 */
export function useKeepPlace(tall: boolean) {
  const parent = useRef<HTMLElement>(null)
  const reading = useRef<Element>(null)

  useLayoutEffect(() => {
    if (!tall || !parent.current) return
    const saved = savedSection()
    const section = saved ? document.getElementById(saved) : reading.current
    if (section && section !== parent.current.firstElementChild)
      section.scrollIntoView({ behavior: 'instant' })
  }, [tall])

  useEffect(() => {
    if (!parent.current) return
    // only the section across the middle of the window counts
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((e) => e.isIntersecting)
        if (!entry) return
        reading.current = entry.target
        if (tall)
          window.history.replaceState(
            { ...window.history.state, section: entry.target.id },
            ''
          )
      },
      { rootMargin: '-50% 0px' }
    )
    for (const section of parent.current.children) observer.observe(section)
    return () => observer.disconnect()
  }, [tall])

  return parent
}
