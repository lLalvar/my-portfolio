'use client'

import { useRef } from 'react'

import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { Briefcase, Calendar, MapPin } from 'lucide-react'

import SectionHeading from '@/components/SectionHeading'
import { Badge } from '@/components/ui/badge'

const experiences = [
  {
    company: 'Shiftr',
    role: 'Frontend Developer',
    location: 'Remote',
    period: 'Oct 2024 — Present',
    description: [
      'Developed e-commerce platforms using Next.js, improving page load speed by 40% and boosting SEO scores',
      'Created custom admin and customer dashboards for a beverage distributor, enhancing operational efficiency',
      'Implemented sales tracking, user roles, and data visualizations using React, Chart.js, and Tailwind CSS',
    ],
    technologies: [
      'Next.js',
      'React',
      'TypeScript',
      'Tailwind CSS',
      'Chart.js',
    ],
  },
  {
    company: 'LT Coding',
    role: 'Frontend Developer',
    location: 'Ijevan, Armenia',
    period: 'Jan 2023 — May 2025',
    description: [
      'Built responsive web applications using React, Next.js, Vue.js, TypeScript, and Tailwind CSS, serving 10,000+ users with 99% uptime',
      'Collaborated with UI/UX designers to deliver pixel-perfect interfaces, improving user satisfaction scores by 25% and accessibility compliance',
      'Mentored 3 junior developers through code reviews and technical guidance, accelerating team productivity and knowledge sharing',
    ],
    technologies: ['React', 'Next.js', 'Vue.js', 'TypeScript', 'Tailwind CSS'],
  },
  {
    company: 'Self-Employed',
    role: 'Frontend Developer',
    location: 'Remote',
    period: 'Jan 2021 — Jan 2023',
    description: [
      'Delivered 10+ responsive web applications for clients using React, Vue.js, and modern JavaScript, achieving 100% project completion rate',
      'Developed reusable component libraries and UI systems, reducing development time by 40% across multiple projects',
      'Integrated REST APIs and third-party services to create dynamic user experiences, increasing client engagement by 30%',
    ],
    technologies: ['React', 'Vue.js', 'JavaScript', 'REST APIs'],
  },
]

export default function Experience() {
  const containerRef = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      // timeline line draws itself as you scroll through the section
      gsap.from('.exp-line', {
        scaleY: 0,
        transformOrigin: 'top center',
        ease: 'none',
        scrollTrigger: {
          trigger: '.exp-list',
          start: 'top 70%',
          end: 'bottom 60%',
          scrub: 0.6,
        },
      })

      gsap.utils.toArray<HTMLElement>('.exp-card').forEach((card) => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: card,
            start: 'top 78%',
          },
        })
        tl.from(card, {
          y: 60,
          autoAlpha: 0,
          duration: 0.8,
          ease: 'power3.out',
        }).from(
          card.querySelector('.exp-dot'),
          { scale: 0, duration: 0.4, ease: 'back.out(2.5)' },
          '-=0.5'
        )
      })
    },
    { scope: containerRef }
  )

  return (
    <section
      ref={containerRef}
      id='experience'
      className='relative py-16 md:py-24'
    >
      {/* faint ember glow behind the section */}
      <div className='bg-primary/5 pointer-events-none absolute top-1/4 -left-32 h-96 w-96 rounded-full blur-3xl' />

      <div className='container'>
        <SectionHeading
          icon={Briefcase}
          label='Work Experience'
          title='Professional Experience'
          description='My journey as a frontend developer, building scalable applications and collaborating with teams.'
        />

        <div className='exp-list relative'>
          {/* the scroll-drawn timeline */}
          <div className='exp-line via-primary/60 to-primary/10 from-primary absolute top-2 bottom-2 left-[7px] hidden w-px bg-gradient-to-b md:block' />

          <div className='space-y-8 md:pl-12'>
            {experiences.map((exp) => (
              <div key={exp.company} className='exp-card group relative'>
                <div className='exp-dot bg-primary glow-ring absolute top-8 -left-[49px] hidden h-[15px] w-[15px] rounded-full md:block' />

                <div className='glass hover:border-primary/25 relative rounded-xl p-6 transition-colors duration-300 md:p-8'>
                  <div className='mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between'>
                    <div>
                      <h3 className='font-display text-xl font-bold'>
                        {exp.role}
                      </h3>
                      <div className='text-muted-foreground mt-1 flex flex-wrap items-center gap-3 text-base'>
                        <span className='text-primary font-medium'>
                          {exp.company}
                        </span>
                        <span>•</span>
                        <div className='flex items-center gap-1'>
                          <MapPin size={14} />
                          <span>{exp.location}</span>
                        </div>
                      </div>
                    </div>
                    <div className='text-muted-foreground flex items-center gap-2 text-base'>
                      <Calendar size={15} />
                      <span>{exp.period}</span>
                    </div>
                  </div>

                  <ul className='text-muted-foreground mb-4 space-y-2 text-base'>
                    {exp.description.map((item, idx) => (
                      <li key={idx} className='flex gap-2'>
                        <span className='text-primary mt-1.5'>•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className='flex flex-wrap gap-2'>
                    {exp.technologies.map((tech) => (
                      <Badge
                        key={tech}
                        variant='secondary'
                        className='bg-muted px-3 py-1 text-sm'
                      >
                        {tech}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
