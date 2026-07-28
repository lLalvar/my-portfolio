'use client'

import { useRef } from 'react'

import { ExternalLink, LucideIcon } from 'lucide-react'
import { FaGithub } from 'react-icons/fa6'

import { Badge } from './ui/badge'
import { Button } from './ui/button'

export default function FunProjectCard({
  project,
}: {
  project: {
    id: number
    title: string
    description: string
    tags: string[]
    url: string
    githubUrl: string
    image: string
    color: string
    icon: LucideIcon
  }
}) {
  const IconComponent = project.icon
  const cardRef = useRef<HTMLDivElement>(null)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current
    if (!card) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const rect = card.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const rotateY = ((x - rect.width / 2) / rect.width) * 8
    const rotateX = -((y - rect.height / 2) / rect.height) * 8

    card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
    card.style.setProperty('--glow-x', `${x}px`)
    card.style.setProperty('--glow-y', `${y}px`)
  }

  const handleMouseLeave = () => {
    const card = cardRef.current
    if (!card) return
    card.style.transform =
      'perspective(900px) rotateX(0deg) rotateY(0deg)'
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className='group glass hover:border-primary/25 relative h-full overflow-hidden rounded-xl transition-[transform,border-color] duration-200 ease-out will-change-transform'
    >
      {/* mouse-follow glow */}
      <div
        className='pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100'
        style={{
          background: `radial-gradient(400px circle at var(--glow-x, 50%) var(--glow-y, 50%), color-mix(in srgb, ${project.color} 14%, transparent), transparent 65%)`,
        }}
      />

      {/* colored accent line at the top */}
      <div
        className='absolute inset-x-0 top-0 h-px opacity-40 transition-opacity duration-300 group-hover:opacity-100'
        style={{
          background: `linear-gradient(to right, transparent, ${project.color}, transparent)`,
        }}
      />

      <div className='relative flex h-full flex-col p-6 md:p-8'>
        <div className='mb-4 flex items-start justify-between'>
          <h3 className='font-display flex items-center gap-2 text-xl font-bold tracking-tight md:text-2xl'>
            <IconComponent
              size={24}
              style={{ color: project.color }}
              className='transition-transform duration-300 group-hover:scale-110'
            />
            {project.title}
          </h3>
          <div className='flex gap-2'>
            <Button
              variant='ghost'
              size='icon'
              asChild
              className='h-8 w-8 opacity-70 transition-opacity hover:opacity-100'
            >
              <a
                href={project.url}
                target='_blank'
                rel='noopener noreferrer'
                aria-label='Visit live site'
              >
                <ExternalLink size={14} />
              </a>
            </Button>
            <Button
              variant='ghost'
              size='icon'
              asChild
              className='h-8 w-8 opacity-70 transition-opacity hover:opacity-100'
            >
              <a
                href={project.githubUrl}
                target='_blank'
                rel='noopener noreferrer'
                aria-label='View source code'
              >
                <FaGithub className='size-4 shrink-0' aria-hidden />
              </a>
            </Button>
          </div>
        </div>

        <p className='text-muted-foreground mb-6 line-clamp-3'>
          {project.description}
        </p>

        <div className='mt-auto flex flex-wrap gap-2'>
          {project.tags.map((tag, tagIndex) => (
            <Badge
              key={tagIndex}
              variant='secondary'
              className='bg-background/60 px-3 py-1 text-sm backdrop-blur-sm'
            >
              {tag}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  )
}
