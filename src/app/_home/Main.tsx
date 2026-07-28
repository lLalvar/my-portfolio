'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'

import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'

import Footer from '@/components/Footer'
import Header from '@/components/Header'
import SmoothScroll from '@/components/SmoothScroll'

const HeroScene = dynamic(() => import('@/components/three/HeroScene'), {
  ssr: false,
})

/**
 * Mounts the WebGL scene only when it can actually run well: waits for the
 * browser to go idle (so it never competes with the initial page load), then
 * verifies hardware-accelerated WebGL is available. Headless/software
 * renderers (SwiftShader, llvmpipe) and reduced-motion users get the static
 * CSS glow instead.
 */
function useCanRun3D() {
  const [ok, setOk] = useState(false)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let cancelled = false
    const check = () => {
      if (cancelled) return
      try {
        const canvas = document.createElement('canvas')
        const gl =
          canvas.getContext('webgl2') ?? canvas.getContext('webgl')
        if (!gl) return
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        const renderer = ext
          ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
          : ''
        if (/swiftshader|llvmpipe|software|basic render/i.test(renderer))
          return
        setOk(true)
      } catch {
        // no WebGL at all — keep the CSS fallback
      }
    }

    const hasIdle = typeof window.requestIdleCallback === 'function'
    const idleId = hasIdle
      ? window.requestIdleCallback(check, { timeout: 3000 })
      : window.setTimeout(check, 1500)

    return () => {
      cancelled = true
      if (hasIdle) window.cancelIdleCallback(idleId)
      else window.clearTimeout(idleId)
    }
  }, [])

  return ok
}

import Experience from './Experience'
import Hero from './Hero'
import Projects from './Projects'
import Skills from './Skills'

const Main = () => {
  const [activeSection, setActiveSection] = useState('home')
  const progressRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const canRun3D = useCanRun3D()

  useEffect(() => {
    const handleScroll = () => {
      const sections = ['home', 'experience', 'projects', 'skills']
      let current = ''

      for (const section of sections) {
        const element = document.getElementById(section)
        if (element) {
          const rect = element.getBoundingClientRect()
          if (rect.top <= 300 && rect.bottom >= 300) {
            current = section
            break
          }
        }
      }

      if (current && current !== activeSection) {
        setActiveSection(current)
      }
    }

    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [activeSection])

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    gsap.to(progressRef.current, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'max',
        scrub: 0.3,
      },
    })

    // the orb dims while you read the middle sections,
    // then glows back up behind the footer CTA
    gsap
      .timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: document.documentElement,
          start: 'top top',
          end: 'max',
          scrub: 0.5,
        },
      })
      .to(sceneRef.current, { opacity: 0.3, duration: 0.18 }, 0.06)
      .to(sceneRef.current, { opacity: 0.85, duration: 0.2 }, 0.8)
  })

  return (
    <SmoothScroll>
      <div className='bg-background text-foreground relative min-h-screen font-sans'>
        {/* the ember orb travels behind the whole page;
            static glow stands in until (or instead of) WebGL */}
        <div
          ref={sceneRef}
          className='pointer-events-none fixed inset-0'
          aria-hidden
        >
          {canRun3D ? (
            <HeroScene />
          ) : (
            <>
              <div className='bg-primary/10 absolute top-[22%] right-[8%] h-[26rem] w-[26rem] rounded-full blur-3xl md:right-[14%]' />
              <div className='absolute top-[30%] right-[12%] h-[14rem] w-[14rem] rounded-full bg-orange-400/10 blur-3xl md:right-[18%]' />
            </>
          )}
        </div>

        {/* cinematic edge vignette over the scene */}
        <div
          className='pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,var(--background)_135%)]'
          aria-hidden
        />

        {/* film grain */}
        <div className='noise-overlay' aria-hidden />

        {/* scroll progress bar */}
        <div
          ref={progressRef}
          aria-hidden
          className='from-primary fixed inset-x-0 top-0 z-50 h-0.5 origin-left scale-x-0 bg-gradient-to-r via-orange-400 to-amber-300'
        />

        {/* Floating Navigation */}
        <div className='fixed end-12 top-1/2 z-40 hidden -translate-y-1/2 transform md:block'>
          <div className='flex flex-col gap-4'>
            {[
              { id: 'home', label: 'Home' },
              { id: 'experience', label: 'Experience' },
              { id: 'projects', label: 'Projects' },
              { id: 'skills', label: 'Skills' },
            ].map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-label={section.label}
                className='group relative'
              >
                <div
                  className={`h-2 w-2 rounded-full transition-all ${
                    activeSection === section.id
                      ? 'bg-primary glow-ring scale-125'
                      : 'bg-muted-foreground/40 group-hover:bg-muted-foreground/60'
                  }`}
                />
              </a>
            ))}
          </div>
        </div>

        <Header activeSection={activeSection} />
        <Hero />
        <Experience />
        <Projects />
        <Skills />
        <Footer />
      </div>
    </SmoothScroll>
  )
}

export default Main
