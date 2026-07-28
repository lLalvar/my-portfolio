import { Metadata } from 'next'
import Link from 'next/link'

import { ArrowUpRight, Calendar, Clock } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { APP_URL } from '@/constants'
import { posts } from '@/content/posts'

export const metadata: Metadata = {
  title: 'Blog | Lalvar Mnatsakanyan - Frontend Developer',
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

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

export default function BlogPage() {
  return (
    <main className='container max-w-3xl pt-32 pb-16 md:pt-40 md:pb-24'>
      <h1 className='font-display mb-4 text-4xl font-bold tracking-tight md:text-6xl'>
        Blog
      </h1>
      <p className='text-muted-foreground mb-12 text-lg'>
        Notes from building things on the web — React, animations, 3D, and
        whatever I&apos;m figuring out right now.
      </p>

      <div className='space-y-6'>
        {posts.map((post) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            className='glass hover:border-primary/25 group block rounded-xl p-6 transition-colors duration-300 md:p-8'
          >
            <div className='text-muted-foreground mb-3 flex flex-wrap items-center gap-4 text-sm'>
              <span className='flex items-center gap-1.5'>
                <Calendar size={14} />
                {formatDate(post.date)}
              </span>
              <span className='flex items-center gap-1.5'>
                <Clock size={14} />
                {post.readingTime}
              </span>
            </div>
            <h2 className='font-display group-hover:text-primary mb-3 flex items-start justify-between gap-4 text-2xl font-bold tracking-tight transition-colors'>
              {post.title}
              <ArrowUpRight
                className='text-primary mt-1 size-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1'
                aria-hidden
              />
            </h2>
            <p className='text-muted-foreground mb-4'>{post.description}</p>
            <div className='flex flex-wrap gap-2'>
              {post.tags.map((tag) => (
                <Badge key={tag} variant='secondary' className='bg-muted'>
                  {tag}
                </Badge>
              ))}
            </div>
          </Link>
        ))}
      </div>
    </main>
  )
}
