'use client'

import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useRef } from 'react'

import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ArrowUpRight, Heart, Sparkles } from 'lucide-react'
import { FaEnvelope, FaGithub, FaLinkedinIn } from 'react-icons/fa6'

import { Separator } from '@/components/ui/separator'

import SocialButton from './SocialButton'

export default function Footer() {
  const containerRef = useRef<HTMLElement>(null)
  const pathname = usePathname()
  const isHome = pathname === '/'
  const sec = (id: string) => (isHome ? `#${id}` : `/#${id}`)

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      gsap.from('.cta-item', {
        y: 50,
        autoAlpha: 0,
        stagger: 0.12,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.footer-cta',
          start: 'top 85%',
        },
      })
    },
    { scope: containerRef }
  )

  return (
    <footer ref={containerRef} className='relative overflow-hidden'>
      {/* ember glow rising from the bottom */}
      <div className='bg-primary/10 pointer-events-none absolute -bottom-48 left-1/2 h-96 w-[60rem] -translate-x-1/2 rounded-full blur-3xl' />

      {/* Big contact CTA */}
      <div className='footer-cta container py-24 text-center md:py-32'>
        <p className='cta-item text-primary mb-6 text-sm font-medium tracking-[0.25em] uppercase'>
          Have a project in mind?
        </p>
        <div className='cta-item'>
          <a
            href='mailto:mnatsakanyan.lalvar@gmail.com'
            className='group font-display inline-flex flex-wrap items-center justify-center gap-2 text-4xl leading-tight font-bold tracking-tight sm:gap-4 sm:text-6xl lg:text-7xl'
          >
            <span className='text-gradient'>Let&apos;s work together</span>
            <ArrowUpRight
              className='text-primary size-8 transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:translate-x-1.5 sm:size-12 lg:size-14'
              aria-hidden
            />
          </a>
        </div>
        <p className='cta-item text-muted-foreground mx-auto mt-8 max-w-md text-lg'>
          I&apos;m always open to discussing new projects and opportunities.
        </p>
        <div className='cta-item mt-10'>
          <a
            href='mailto:mnatsakanyan.lalvar@gmail.com'
            className='glass hover:border-primary/30 hover:text-foreground text-muted-foreground inline-flex items-center gap-2.5 rounded-full px-6 py-3 text-base transition-colors duration-300'
          >
            <FaEnvelope className='text-primary size-4 shrink-0' aria-hidden />
            mnatsakanyan.lalvar@gmail.com
          </a>
        </div>
      </div>

      <div className='border-border/60 relative border-t py-12'>
        <div className='container'>
          <div className='mx-auto max-w-5xl'>
            <div className='mb-8 flex flex-col items-start justify-between md:flex-row md:items-center'>
              <div className='mb-6 md:mb-0'>
                <div className='mb-2 flex items-center gap-0.5'>
                  <Image
                    src='/logo.png'
                    alt='Logo'
                    width={24}
                    height={24}
                    className='brightness-90'
                  />
                  <span className='font-display text-2xl font-bold tracking-tight'>
                    alvar
                  </span>
                </div>
                <p className='text-muted-foreground flex items-center gap-1.5'>
                  Frontend Developer & Creative Coder
                  <Sparkles size={14} className='text-primary' />
                </p>
              </div>

              <div className='flex gap-4'>
                <SocialButton
                  href='https://github.com/lLalvar'
                  icon={<FaGithub className='size-[18px] shrink-0' aria-hidden />}
                  label='GitHub'
                />
                <SocialButton
                  href='mailto:mnatsakanyan.lalvar@gmail.com'
                  icon={
                    <FaEnvelope className='size-[18px] shrink-0' aria-hidden />
                  }
                  label='Email'
                />
                <SocialButton
                  href='https://linkedin.com/in/lalvar'
                  icon={
                    <FaLinkedinIn className='size-[18px] shrink-0' aria-hidden />
                  }
                  label='LinkedIn'
                />
              </div>
            </div>

            <Separator className='mb-8' />

            <div className='flex flex-col items-center gap-4 md:flex-row md:items-center md:justify-between md:gap-0'>
              <p className='text-muted-foreground flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-center text-sm md:justify-start'>
                © {new Date().getFullYear()} Lalvar Mnatsakanyan. Made with{' '}
                <Heart
                  size={14}
                  className='text-primary fill-primary shrink-0'
                />
              </p>

              <nav
                aria-label='Footer'
                className='flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-2 md:max-w-none md:flex-nowrap md:justify-end md:gap-x-6 md:gap-y-0'
              >
                <a
                  href={sec('home')}
                  className='text-muted-foreground hover:text-foreground text-base transition-colors'
                >
                  Back to top
                </a>
                <span className='text-border hidden sm:inline' aria-hidden>
                  •
                </span>
                <a
                  href={sec('experience')}
                  className='text-muted-foreground hover:text-foreground text-base transition-colors'
                >
                  Experience
                </a>
                <span className='text-border hidden sm:inline' aria-hidden>
                  •
                </span>
                <a
                  href={sec('projects')}
                  className='text-muted-foreground hover:text-foreground text-base transition-colors'
                >
                  Projects
                </a>
                <span className='text-border hidden sm:inline' aria-hidden>
                  •
                </span>
                <a
                  href={sec('skills')}
                  className='text-muted-foreground hover:text-foreground text-base transition-colors'
                >
                  Skills
                </a>
                <span className='text-border hidden sm:inline' aria-hidden>
                  •
                </span>
                <a
                  href='/blog'
                  className='text-muted-foreground hover:text-foreground text-base transition-colors'
                >
                  Blog
                </a>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
