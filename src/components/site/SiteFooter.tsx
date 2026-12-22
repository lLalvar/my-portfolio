import { EMAIL, GITHUB, LINKEDIN } from '@/config/links'
import { cn } from '@/lib/utils'

import { linkClass, pageWidthClass } from './styles'

export default function SiteFooter() {
  return (
    <footer
      className={cn(
        pageWidthClass,
        'flex w-full flex-wrap gap-x-6 gap-y-2 py-12'
      )}
    >
      <a href={`mailto:${EMAIL}`} className={linkClass}>
        {EMAIL}
      </a>
      <a href={GITHUB} className={linkClass}>
        GitHub
      </a>
      <a href={LINKEDIN} className={linkClass}>
        LinkedIn
      </a>
    </footer>
  )
}
