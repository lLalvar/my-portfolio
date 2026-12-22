import Image from 'next/image'

import type { FeaturedProject, ProjectMedia } from '@/content/projects'
import { cn } from '@/lib/utils'

import ProjectLinks from './ProjectLinks'

function Media({ media }: { media: ProjectMedia }) {
  if (media.kind === 'desktop') {
    return (
      <Image
        src={media.shot.src}
        alt={media.shot.alt}
        width={1280}
        height={800}
        sizes='(max-width: 1024px) 90vw, 640px'
        className='project-shot h-auto w-full rounded-xl border border-white/10'
      />
    )
  }

  return (
    <div className='flex justify-center gap-4 sm:gap-6'>
      {media.shots.map((shot, i) => (
        <Image
          key={shot.src}
          src={shot.src}
          alt={shot.alt}
          width={720}
          height={1560}
          sizes='(max-width: 1024px) 42vw, 260px'
          className={cn(
            'project-shot h-auto w-[calc(50%-0.5rem)] max-w-[260px] self-start rounded-[1.5rem] border border-white/10 sm:rounded-[2rem]',
            i === 1 && 'mt-10 sm:mt-16'
          )}
        />
      ))}
    </div>
  )
}

export default function FeaturedProjectCard({
  project,
  flipped,
}: {
  project: FeaturedProject
  flipped: boolean
}) {
  return (
    <article className='project-item grid items-center gap-10 lg:grid-cols-2 lg:gap-16'>
      <div className={cn(flipped && 'lg:order-2')}>
        <Media media={project.media} />
      </div>

      <div>
        <p className='text-primary mb-2 text-base font-medium'>
          {project.date}
        </p>
        <h4 className='font-display mb-3 text-3xl font-bold tracking-tight md:text-4xl'>
          {project.title}
        </h4>
        <p className='mb-4 text-xl text-pretty'>{project.tagline}</p>
        <p className='text-muted-foreground mb-5 text-base md:text-lg'>
          {project.description}
        </p>
        <ul className='text-muted-foreground marker:text-primary mb-6 list-disc space-y-2 pl-5 text-base'>
          {project.highlights.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className='mb-5 text-base'>{project.stack.join(', ')}</p>
        {project.links.length > 0 && (
          <ProjectLinks title={project.title} links={project.links} />
        )}
      </div>
    </article>
  )
}
