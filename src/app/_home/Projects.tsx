'use client'

import { useRef } from 'react'

import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { Code } from 'lucide-react'
import { FaGithub } from 'react-icons/fa6'

import FeaturedProjectCard from '@/components/FeaturedProjectCard'
import ProjectLinks from '@/components/ProjectLinks'
import SectionHeading from '@/components/SectionHeading'
import { buttonVariants } from '@/components/ui/button'
import { earlyProjects, featuredProjects } from '@/content/projects'

function EraHeading({
  years,
  title,
  children,
}: {
  years: string
  title: string
  children: React.ReactNode
}) {
  return (
    <div className='era-heading mb-8 max-w-2xl md:mb-10'>
      <h3 className='font-display text-2xl font-bold tracking-tight md:text-3xl'>
        <span className='text-primary mr-3'>{years}</span>
        {title}
      </h3>
      <p className='text-muted-foreground mt-3 text-base md:text-lg'>
        {children}
      </p>
    </div>
  )
}

export default function Projects() {
  const containerRef = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      gsap.utils
        .toArray<HTMLElement>('.era-heading, .early-project, .projects-cta')
        .forEach((item) => {
          gsap.from(item, {
            y: 40,
            autoAlpha: 0,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: { trigger: item, start: 'top 88%' },
          })
        })

      // the two phone screens drift at different speeds as you scroll past
      gsap.utils.toArray<HTMLElement>('.project-item').forEach((item) => {
        item.querySelectorAll('.project-shot').forEach((shot, i) => {
          gsap.fromTo(
            shot,
            { y: i === 0 ? 30 : 80 },
            {
              y: i === 0 ? -30 : -80,
              ease: 'none',
              scrollTrigger: {
                trigger: item,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.5,
              },
            }
          )
        })
      })
    },
    { scope: containerRef }
  )

  return (
    <section
      ref={containerRef}
      id='projects'
      className='relative py-16 md:py-24'
    >
      <div className='bg-primary/5 pointer-events-none absolute top-1/3 right-0 h-96 w-96 rounded-full blur-3xl' />

      <div className='relative container'>
        <SectionHeading
          icon={Code}
          label='Projects'
          title='From a calculator to full apps'
          description='I learned to build by hand, before AI coding tools. Now I use them to take on bigger projects, in languages and platforms beyond the web.'
        />

        <EraHeading years='2021–2022' title='Learning by hand'>
          My first projects, from before AI coding tools. I keep them here
          because this is where I learned the fundamentals.
        </EraHeading>

        <ul className='grid gap-4 md:grid-cols-3'>
          {earlyProjects.map((project) => (
            <li
              key={project.title}
              className='early-project glass flex flex-col rounded-xl p-6'
            >
              <p className='text-muted-foreground mb-1 text-base'>
                {project.year}
              </p>
              <h4 className='font-display mb-2 text-xl font-bold tracking-tight'>
                {project.title}
              </h4>
              <p className='text-muted-foreground mb-4'>
                {project.description}
              </p>
              <p className='mb-5 text-base'>{project.stack.join(', ')}</p>
              <div className='mt-auto'>
                <ProjectLinks title={project.title} links={project.links} />
              </div>
            </li>
          ))}
        </ul>

        <div className='my-20 md:my-28'>
          <EraHeading years='2023–2025' title='Client work'>
            Online stores, dashboards and admin panels for companies. Most of it
            is private, so it&apos;s described under{' '}
            <a
              href='#experience'
              className='text-foreground hover:text-primary underline underline-offset-4 transition-colors'
            >
              Experience
            </a>
            .
          </EraHeading>
        </div>

        <EraHeading years='2026' title='Building with AI'>
          AI writes much of the code now. I decide what to build, set the
          direction, and test the result on real devices.
        </EraHeading>

        <div className='mt-14 space-y-24 md:space-y-36'>
          {featuredProjects.map((project, i) => (
            <FeaturedProjectCard
              key={project.title}
              project={project}
              flipped={i % 2 === 1}
            />
          ))}
        </div>

        <div className='projects-cta mt-20 flex justify-center md:mt-28'>
          <a
            href='https://github.com/lLalvar'
            target='_blank'
            rel='noopener noreferrer'
            className={buttonVariants({ variant: 'secondary', size: 'lg' })}
          >
            <FaGithub className='size-4' aria-hidden />
            See more on GitHub
          </a>
        </div>
      </div>
    </section>
  )
}
