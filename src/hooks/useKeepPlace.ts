'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'

const savedSection = (): string | undefined => {
  const state: unknown = window.history.state
  if (typeof state !== 'object' || state === null) return
  if ('section' in state && typeof state.section === 'string')
    return state.section
}

/**
 * Keeps the reader in the same section when the 3D desk starts, or a tablet is
 * turned, and the sections get another height. `desk` is null without 3D. After a reload or going back, the browser scrolls to a
 * position on the shorter page, so the section is kept in the history entry.
 * Goes on the parent of the sections.
 */
export function useKeepPlace(desk: string | null) {
  const parent = useRef<HTMLElement>(null)
  const reading = useRef<Element>(null)
  const before = useRef(desk)

  useLayoutEffect(() => {
    if (before.current === desk || !parent.current) return
    before.current = desk
    const saved = savedSection()
    const section = saved ? document.getElementById(saved) : reading.current
    if (section && section !== parent.current.firstElementChild)
      section.scrollIntoView({ behavior: 'instant' })
  }, [desk])

  useEffect(() => {
    if (!parent.current) return
    // only the section across the middle of the window counts
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((e) => e.isIntersecting)
        if (!entry) return
        reading.current = entry.target
        if (desk)
          window.history.replaceState(
            { ...window.history.state, section: entry.target.id },
            ''
          )
      },
      { rootMargin: '-50% 0px' }
    )
    for (const section of parent.current.children) observer.observe(section)
    return () => observer.disconnect()
  }, [desk])

  return parent
}
