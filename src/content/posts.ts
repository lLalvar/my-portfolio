export type Post = {
  slug: string
  title: string
  description: string
  date: string
  readingTime: string
  tags: string[]
}

export const posts: Post[] = [
  {
    slug: 'building-a-scroll-driven-3d-portfolio',
    title:
      'Building a Scroll-Driven 3D Portfolio with React Three Fiber and GSAP',
    description:
      'How I rebuilt my portfolio with a WebGL "ember orb" that travels down the page: React Three Fiber, GSAP ScrollTrigger, Lenis smooth scrolling, SplitText reveals, and the performance lessons along the way.',
    date: '2026-07-28',
    readingTime: '8 min read',
    tags: ['React Three Fiber', 'GSAP', 'Three.js', 'Next.js'],
  },
]
