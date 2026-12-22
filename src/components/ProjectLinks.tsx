import { ArrowUpRight } from 'lucide-react'
import { FaGithub } from 'react-icons/fa6'

import type { ProjectLink } from '@/content/projects'

export default function ProjectLinks({
  title,
  links,
}: {
  title: string
  links: ProjectLink[]
}) {
  return (
    <div className='flex flex-wrap gap-x-5 gap-y-2'>
      {links.map((link) => (
        <a
          key={link.kind}
          href={link.url}
          target='_blank'
          rel='noopener noreferrer'
          aria-label={`${title}: ${link.kind === 'live' ? 'live site' : 'source code'}`}
          className='hover:text-primary inline-flex items-center gap-1.5 text-base font-medium transition-colors'
        >
          {link.kind === 'live' ? (
            <>
              Live site <ArrowUpRight className='size-4' aria-hidden />
            </>
          ) : (
            <>
              <FaGithub className='size-4' aria-hidden /> Source
            </>
          )}
        </a>
      ))}
    </div>
  )
}
