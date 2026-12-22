import Image from 'next/image'
import Link from 'next/link'

import { cn } from '@/lib/utils'

import { menuLinkClass, pageWidthClass } from './styles'

export default function SiteHeader() {
  return (
    <header className='absolute inset-x-0 top-0 z-20'>
      <div
        className={cn(
          pageWidthClass,
          'flex min-h-20 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-4'
        )}
      >
        <Link
          href='/'
          aria-label='Lalvar, home page'
          className='font-display flex items-center gap-0.5 text-xl font-medium'
        >
          <Image src='/logo.png' alt='' width={24} height={24} />
          alvar
        </Link>
        <nav
          aria-label='Main'
          className='flex flex-wrap items-center gap-x-4 sm:gap-x-6'
        >
          <Link href='/#projects' className={menuLinkClass}>
            Projects
          </Link>
          <Link href='/#ai' className={menuLinkClass}>
            AI
          </Link>
          <Link href='/#experience' className={menuLinkClass}>
            Experience
          </Link>
          <Link href='/blog' className={menuLinkClass}>
            Blog
          </Link>
        </nav>
      </div>
    </header>
  )
}
