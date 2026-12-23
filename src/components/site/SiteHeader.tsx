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
          'flex min-h-20 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-4 max-[379px]:gap-x-2'
        )}
      >
        <Link
          href='/'
          aria-label='Lalvar, home page'
          className='font-display flex items-center gap-2 text-xl font-medium max-[339px]:text-lg'
        >
          <Image src='/logo.svg' alt='' width={22} height={22} />
          Lalvar
        </Link>
        <nav
          aria-label='Main'
          className='flex flex-wrap items-center gap-x-4 max-[379px]:gap-x-3 max-[379px]:text-sm max-[339px]:gap-x-2 max-[339px]:text-[13px] sm:gap-x-6'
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
