import { Metadata } from 'next'
import Link from 'next/link'

import {
  headingClass,
  linkClass,
  pageWidthClass,
} from '@/components/site/styles'
import { APP_URL } from '@/constants'
import { posts } from '@/content/posts'
import { cn } from '@/lib/utils'
import { formatDate } from '@/utils/date'

export const metadata: Metadata = {
  title: 'Blog | Lalvar Mnatsakanyan - Full-Stack Developer',
  description:
    'Articles on frontend development: React, Next.js, Three.js, GSAP animations, and lessons from real projects.',
  alternates: { canonical: `${APP_URL}/blog` },
  openGraph: {
    title: 'Blog | Lalvar Mnatsakanyan',
    description:
      'Articles on frontend development: React, Next.js, Three.js, GSAP animations, and lessons from real projects.',
    url: `${APP_URL}/blog`,
    type: 'website',
  },
}

export default function BlogPage() {
  return (
    <main className={cn(pageWidthClass, 'pt-32 pb-16 lg:pt-40')}>
      <h1 className={cn(headingClass, 'mb-4')}>Blog</h1>
      <p className='text-muted-foreground mb-12 max-w-xl text-lg leading-7'>
        Notes from building things on the web: React, animation, 3D and whatever
        I&apos;m figuring out right now.
      </p>

      <ul className='border-border border-t'>
        {posts.map((post) => (
          <li
            key={post.slug}
            className='border-border relative grid gap-x-16 gap-y-2 border-b py-8 lg:grid-cols-[1fr_2fr]'
          >
            <p className='text-muted-foreground'>
              {formatDate(post.date)}, {post.readingTime}
            </p>
            <div className='max-w-3xl'>
              <h2 className='font-display mb-3 text-2xl leading-8 font-medium'>
                {/* the link covers the whole row */}
                <Link
                  href={`/blog/${post.slug}`}
                  className={cn(linkClass, 'after:absolute after:inset-0')}
                >
                  {post.title}
                </Link>
              </h2>
              <p className='text-muted-foreground leading-7'>
                {post.description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
