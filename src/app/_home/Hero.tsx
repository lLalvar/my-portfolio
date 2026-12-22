'use client'

import Image from 'next/image'
import { useRef } from 'react'

import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ArrowUpRight, ChevronDown, MapPin } from 'lucide-react'
import { FaGithub, FaLinkedinIn } from 'react-icons/fa6'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getYearsOfExperience } from '@/utils/experience'

export default function Hero() {
  const containerRef = useRef<HTMLElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const yearsOfExperience = getYearsOfExperience()

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      if (!titleRef.current) return

      const split = SplitText.create(titleRef.current, {
        type: 'chars',
        mask: 'chars',
        smartWrap: true,
        // transformed letters don't show a parent's clipped background, so the
        // gradient name slides in as one piece inside its own mask
        ignore: '.hero-name-mask',
      })

      // un-hide the containers (CSS keeps them invisible until this runs);
      // the from-tweens below hide each child before the first paint
      gsap.set(['.hero-content', '.hero-scroll-hint'], { autoAlpha: 1 })

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })

      tl.from('.hero-badge', { y: 30, autoAlpha: 0, duration: 0.6 })
        .from(
          split.chars,
          {
            yPercent: 120,
            stagger: 0.035,
            duration: 0.8,
          },
          '-=0.3'
        )
        .from('.hero-name', { yPercent: 120, duration: 0.9 }, '-=0.65')
        .from(
          '.hero-copy',
          { y: 30, autoAlpha: 0, duration: 0.6, stagger: 0.12 },
          '-=0.4'
        )
        .from('.hero-actions', { y: 30, autoAlpha: 0, duration: 0.6 }, '-=0.3')
        .from(
          '.hero-avatar',
          { scale: 0.8, autoAlpha: 0, duration: 0.9, ease: 'power2.out' },
          '-=0.7'
        )
        .from('.hero-scroll-hint', { autoAlpha: 0, duration: 0.6 }, '-=0.2')

      // gentle idle float for the avatar
      gsap.to('.hero-avatar', {
        y: -14,
        duration: 2.6,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
      })

      // content drifts up and fades as you scroll away
      gsap.to('.hero-content', {
        yPercent: -12,
        autoAlpha: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'center center',
          end: 'bottom top',
          scrub: true,
        },
      })

      return () => split.revert()
    },
    { scope: containerRef }
  )

  return (
    <main
      ref={containerRef}
      id='home'
      className='relative flex min-h-dvh items-center overflow-hidden'
    >
      <div className='hero-content relative container flex flex-col items-center gap-10 pt-24 pb-16 md:flex-row md:gap-6'>
        <div className='w-full md:flex-[3]'>
          <div className='hero-badge mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3'>
            <Badge
              variant='outline'
              className='bg-primary/10 border-primary/25 text-primary w-fit px-4 py-1.5 text-sm'
            >
              <span>Frontend Developer</span>
            </Badge>
            <div className='text-muted-foreground flex items-center gap-2 text-base'>
              <MapPin size={15} />
              <span>Armenia</span>
            </div>
          </div>

          <h1
            ref={titleRef}
            className='font-display mb-6 text-5xl leading-[1.05] font-bold tracking-tight sm:text-6xl lg:text-8xl'
          >
            Hi, I&apos;m{' '}
            <span className='hero-name-mask inline-block overflow-clip'>
              <span className='hero-name text-gradient inline-block'>
                Lalvar
              </span>
            </span>
          </h1>

          <p className='hero-copy text-muted-foreground mb-3 max-w-xl text-lg md:text-xl'>
            Frontend Developer with {yearsOfExperience}+ years of experience
            specializing in{' '}
            <span className='text-foreground font-semibold'>
              React, Next.js, Vue.js
            </span>
            , and modern web development. I build responsive, accessible, and
            high-performance web applications.
          </p>
          <p className='hero-copy text-muted-foreground mb-8 max-w-xl text-base md:text-lg'>
            Currently working at{' '}
            <span className='text-foreground font-medium'>Shiftr</span> as a
            Frontend Developer, building e-commerce platforms and custom
            dashboards.
          </p>

          <div className='hero-actions flex flex-col gap-4 md:flex-row md:flex-wrap'>
            <div className='order-1 flex w-full gap-4 md:contents'>
              <Button
                variant='secondary'
                size='lg'
                asChild
                className='glass max-md:flex-1 md:order-2'
              >
                <a
                  href='https://github.com/lLalvar'
                  target='_blank'
                  rel='noopener noreferrer'
                  className='flex items-center gap-2'
                >
                  <FaGithub className='size-4 shrink-0' aria-hidden />
                  GitHub
                </a>
              </Button>
              <Button
                variant='outline'
                size='lg'
                asChild
                className='glass max-md:flex-1 md:order-3'
              >
                <a
                  href='https://linkedin.com/in/lalvar'
                  target='_blank'
                  rel='noopener noreferrer'
                  className='flex items-center gap-2'
                >
                  <FaLinkedinIn className='size-4 shrink-0' aria-hidden />
                  LinkedIn
                </a>
              </Button>
            </div>
            <Button
              size='lg'
              asChild
              className='glow-ring order-2 w-full md:order-1 md:w-auto'
            >
              <a href='#projects' className='flex items-center gap-2'>
                View Projects
                <span>
                  <ArrowUpRight size={16} />
                </span>
              </a>
            </Button>
          </div>
        </div>

        {/* Avatar floating in front of the orb */}
        <div className='hero-avatar relative flex w-[55%] items-center justify-center md:w-auto md:flex-[2]'>
          <div className='glow-ring border-primary/30 relative overflow-hidden rounded-full border'>
            <Image
              src='/avatar.webp'
              alt="Lalvar's Avatar"
              width={380}
              height={380}
              sizes='(max-width: 768px) 55vw, 380px'
              className='object-cover brightness-95'
              priority
            />
          </div>
        </div>
      </div>

      {/* scroll hint */}
      <div className='hero-scroll-hint text-muted-foreground absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-xs tracking-widest uppercase md:flex'>
        <span>Scroll</span>
        <ChevronDown size={16} className='animate-bounce' />
      </div>
    </main>
  )
}
