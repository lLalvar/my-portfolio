'use client'

import { useRef } from 'react'

import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { LucideIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'

export default function SectionHeading({
  icon: Icon,
  label,
  title,
  description,
}: {
  icon: LucideIcon
  label: string
  title: string
  description: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      if (!titleRef.current) return

      const split = SplitText.create(titleRef.current, {
        type: 'lines',
        mask: 'lines',
      })

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 80%',
        },
      })

      tl.from('.section-badge', {
        y: 24,
        autoAlpha: 0,
        duration: 0.5,
        ease: 'power3.out',
      })
        .from(
          split.lines,
          {
            yPercent: 110,
            stagger: 0.1,
            duration: 0.9,
            ease: 'power3.out',
          },
          '-=0.25'
        )
        .from(
          '.section-desc',
          {
            y: 24,
            autoAlpha: 0,
            duration: 0.6,
            ease: 'power3.out',
          },
          '-=0.5'
        )

      return () => split.revert()
    },
    { scope: containerRef }
  )

  return (
    <div ref={containerRef} className='mb-10 max-w-2xl md:mb-14'>
      <div className='section-badge'>
        <Badge
          variant='outline'
          className='border-primary/20 bg-primary/10 text-primary mb-4 gap-2 px-4 py-1.5 text-sm'
        >
          <Icon size={14} />
          <span>{label}</span>
        </Badge>
      </div>
      <h2
        ref={titleRef}
        className='font-display mb-4 text-4xl font-bold tracking-tight md:text-6xl'
      >
        {title}
      </h2>
      <p className='section-desc text-muted-foreground text-lg'>
        {description}
      </p>
    </div>
  )
}
