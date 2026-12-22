import Image from 'next/image'
import Link from 'next/link'

import { cn } from '@/lib/utils'

import { linkClass, pageWidthClass } from './styles'

export default function SiteHeader() {
  return (
    <header className='absolute inset-x-0 top-0 z-20'>
      <div
        className={cn(
          pageWidthClass,
          'flex h-20 items-center justify-between gap-4'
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
        <nav aria-label='Main' className='flex items-center gap-4 sm:gap-6'>
          <Link href='/#projects' className={linkClass}>
            Projects
          </Link>
          <Link href='/#experience' className={linkClass}>
            Experience
          </Link>
          <Link href='/blog' className={linkClass}>
            Blog
          </Link>
        </nav>
      </div>
    </header>
  )
}
