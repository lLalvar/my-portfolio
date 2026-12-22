import Link from 'next/link'

import SiteHeader from '@/components/site/SiteHeader'
import {
  headingClass,
  pageWidthClass,
  primaryButtonClass,
} from '@/components/site/styles'
import { cn } from '@/lib/utils'

export default function NotFound() {
  return (
    <div className='relative'>
      <SiteHeader />
      <main
        className={cn(
          pageWidthClass,
          'flex min-h-dvh flex-col items-start justify-center'
        )}
      >
        <h1 className={cn(headingClass, 'mb-4')}>This page does not exist</h1>
        <p className='text-muted-foreground mb-8 text-lg'>
          The link may be old or mistyped.
        </p>
        <Link href='/' className={primaryButtonClass}>
          Go to the home page
        </Link>
      </main>
    </div>
  )
}
