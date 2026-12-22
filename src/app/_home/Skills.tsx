'use client'

import Image from 'next/image'
import { useRef } from 'react'

import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { Code } from 'lucide-react'
import {
  SiDocker,
  SiFigma,
  SiGit,
  SiMui,
  SiShadcnui,
  SiStorybook,
} from 'react-icons/si'

import SectionHeading from '@/components/SectionHeading'
import { cn } from '@/lib/utils'

const skills = [
  { name: 'React', icon: '/icons/react.png' },
  { name: 'Next.js', icon: '/icons/nextjs.png', invert: true },
  { name: 'Vue.js', icon: '/icons/vue.png' },
  { name: 'Nuxt.js', icon: '/icons/nuxt.svg' },
  { name: 'TypeScript', icon: '/icons/typescript.png' },
  { name: 'JavaScript', icon: '/icons/javascript.png' },
  { name: 'Tailwind CSS', icon: '/icons/tailwindcss.png' },
  { name: 'Electron', icon: '/icons/electron.svg' },
]

const tools = [
  { name: 'Docker', icon: SiDocker, color: '#2496ED' },
  { name: 'Git', icon: SiGit, color: '#F05032' },
  { name: 'Figma', icon: SiFigma, color: '#F24E1E' },
  { name: 'Storybook', icon: SiStorybook, color: '#FF4785' },
  { name: 'Shadcn UI', icon: SiShadcnui, color: '#E5E5E5' },
  { name: 'Material UI', icon: SiMui, color: '#007FFF' },
]

function MarqueeRow({ reverse = false }: { reverse?: boolean }) {
  // the list is doubled so the -50% translate loops seamlessly
  const items = [...skills, ...skills]
  return (
    <div className='marquee-mask overflow-hidden'>
      <div
        className={`marquee-track gap-4 py-2 ${reverse ? 'reverse' : ''}`}
        style={{ '--marquee-duration': '36s' } as React.CSSProperties}
      >
        {items.map((skill, i) => (
          <div
            key={`${skill.name}-${i}`}
            className='glass flex shrink-0 items-center gap-3 rounded-full px-6 py-3'
          >
            <div className='relative h-6 w-6'>
              <Image
                src={skill.icon}
                alt=''
                fill
                sizes='24px'
                className={cn('object-contain', skill.invert && 'invert')}
              />
            </div>
            <span className='text-base font-medium whitespace-nowrap'>
              {skill.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Skills() {
  const containerRef = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      gsap.from('.skill-cell', {
        y: 40,
        autoAlpha: 0,
        scale: 0.92,
        stagger: 0.06,
        duration: 0.6,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.skills-grid',
          start: 'top 80%',
        },
      })

      gsap.from('.tool-badge', {
        y: 20,
        autoAlpha: 0,
        stagger: 0.05,
        duration: 0.5,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.tools-row',
          start: 'top 88%',
        },
      })
    },
    { scope: containerRef }
  )

  return (
    <section ref={containerRef} id='skills' className='relative py-16 md:py-24'>
      <div className='container'>
        <SectionHeading
          icon={Code}
          label='Technologies'
          title='Skills & Technologies'
          description='Languages, frameworks, and tools I use to build modern web applications.'
        />
      </div>

      {/* full-width marquee strip */}
      <div className='mb-12 space-y-3'>
        <MarqueeRow />
        <MarqueeRow reverse />
      </div>

      <div className='container'>
        <div className='space-y-10'>
          <div>
            <h3 className='text-foreground/80 mb-4 text-base font-semibold tracking-wider uppercase'>
              Languages & Frameworks
            </h3>
            <div className='skills-grid grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4'>
              {skills.map((skill) => (
                <div
                  key={skill.name}
                  className='skill-cell glass group hover:border-primary/25 flex flex-col items-center gap-3 rounded-xl p-5 transition-colors duration-300'
                >
                  <div className='relative h-12 w-12 transition-transform duration-300 group-hover:scale-110'>
                    <Image
                      src={skill.icon}
                      alt={skill.name}
                      fill
                      sizes='48px'
                      className={cn('object-contain', skill.invert && 'invert')}
                    />
                  </div>
                  <span className='text-base font-medium'>{skill.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div className='tools-row'>
            <h3 className='text-foreground/80 mb-4 text-base font-semibold tracking-wider uppercase'>
              Tools & DevOps
            </h3>
            <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-6'>
              {tools.map((tool) => (
                <div key={tool.name} className='tool-badge'>
                  <div
                    className='glass group hover:border-primary/25 flex flex-col items-center gap-3 rounded-xl p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_32px_-12px_var(--tool-color)]'
                    style={
                      { '--tool-color': tool.color } as React.CSSProperties
                    }
                  >
                    <tool.icon
                      className='size-8 transition-transform duration-300 group-hover:scale-110'
                      style={{ color: tool.color }}
                      aria-hidden
                    />
                    <span className='text-base font-medium'>{tool.name}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
