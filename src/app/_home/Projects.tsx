'use client'

import Link from 'next/link'
import { useRef } from 'react'

import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import {
  Bot,
  Calculator,
  Code,
  LayoutDashboard,
  Rocket,
  ShoppingCart,
  TrendingUp,
  UtensilsCrossed,
  Wine,
} from 'lucide-react'

import FunProjectCard from '@/components/FunProjectCard'
import SectionHeading from '@/components/SectionHeading'
import { buttonVariants } from '@/components/ui/button'

const projects = [
  {
    id: 2,
    title: 'Cryptoverse',
    description:
      'A cryptocurrency dashboard with real-time data, charts, and news aggregation.',
    tags: ['React', 'API', 'Chart.js'],
    url: 'https://lalvar-cryptoverse.netlify.app',
    githubUrl: 'https://github.com/lLalvar/cryptoverse',
    image: '/api/placeholder/600/400',
    color: 'hsl(215, 100%, 60%)',
    icon: TrendingUp,
  },
  {
    id: 3,
    title: 'React Recipe App',
    description:
      'A recipe app built with React that allows users to search and save their favorite recipes.',
    tags: ['React', 'API', 'Hooks'],
    url: 'https://lalvar-react-recipe-app.netlify.app',
    githubUrl: 'https://github.com/lLalvar/React-Recip-App',
    image: '/api/placeholder/600/400',
    color: 'hsl(40, 100%, 60%)',
    icon: UtensilsCrossed,
  },
  {
    id: 1,
    title: 'Electronics Store',
    description:
      'An e-commerce platform for electronics with cart functionality and payment integration.',
    tags: ['Vue.js', 'Swiper', 'Pinia'],
    url: 'https://lalvar-electronics-store.netlify.app',
    githubUrl: 'https://github.com/lLalvar/Electronics-store',
    image: '/api/placeholder/600/400',
    color: 'hsl(170, 100%, 40%)',
    icon: ShoppingCart,
  },
  {
    id: 4,
    title: 'React Dashboard',
    description:
      'Admin dashboard with data visualization, user management, and responsive design.',
    tags: ['React', 'Material UI', 'Nivo Charts'],
    url: 'https://lalvar-react-admin-dashboard.netlify.app/',
    githubUrl: 'https://github.com/lLalvar/react-admin-dashboard',
    image: '/api/placeholder/600/400',
    color: 'hsl(280, 100%, 65%)',
    icon: LayoutDashboard,
  },
  {
    id: 5,
    title: 'Pizza Ordering App',
    description:
      'Next.js application for ordering pizzas with user authentication and order tracking.',
    tags: ['Next.js', 'Tailwind'],
    url: 'https://nextjs-pizza-ordering-app.netlify.app',
    githubUrl: 'https://github.com/lLalvar/Pizza-Ordering-App',
    image: '/api/placeholder/600/400',
    color: 'hsl(15, 100%, 50%)',
    icon: UtensilsCrossed,
  },
  {
    id: 8,
    title: 'Calculator App',
    description:
      'A simple calculator app built with JavaScript and deployed on GitHub Pages.',
    tags: ['JavaScript', 'HTML/CSS'],
    url: 'https://llalvar.github.io/Calculator_App',
    githubUrl: 'https://github.com/lLalvar/Calculator_App',
    image: '/api/placeholder/600/400',
    color: 'hsl(300, 100%, 60%)',
    icon: Calculator,
  },
  {
    id: 11,
    title: 'Cocktail Website',
    description:
      'A Vue.js website for browsing and searching cocktail recipes.',
    tags: ['Vue.js', 'API', 'CSS'],
    url: 'https://lalvar-vuejs-cocktial.netlify.app',
    githubUrl: 'https://github.com/lLalvar/Vue.js-Cocktail-website',
    image: '/api/placeholder/600/400',
    color: 'hsl(340, 100%, 60%)',
    icon: Wine,
  },
  {
    id: 12,
    title: 'GPT-3',
    description:
      'Modern UI/UX website showcasing OpenAI GPT-3 capabilities and use cases.',
    tags: ['React', 'CSS', 'Responsive Design'],
    url: 'https://gpt3-react-mastery.netlify.app',
    githubUrl: 'https://github.com/lLalvar/gpt3',
    image: '/api/placeholder/600/400',
    color: 'hsl(36, 100%, 50%)',
    icon: Bot,
  },
]

export default function Projects() {
  const containerRef = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      // cards rise in with a slight alternating drift as they enter
      gsap.utils.toArray<HTMLElement>('.project-item').forEach((item, i) => {
        gsap.from(item, {
          y: 80,
          autoAlpha: 0,
          rotate: i % 2 === 0 ? -1.5 : 1.5,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: item,
            start: 'top 85%',
          },
        })
      })

      gsap.from('.projects-cta', {
        y: 30,
        autoAlpha: 0,
        duration: 0.6,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.projects-cta',
          start: 'top 90%',
        },
      })
    },
    { scope: containerRef }
  )

  return (
    <section
      ref={containerRef}
      id='projects'
      className='relative py-16 md:py-24'
    >
      <div className='bg-primary/5 pointer-events-none absolute top-1/3 -right-32 h-96 w-96 rounded-full blur-3xl' />

      <div className='relative container'>
        <SectionHeading
          icon={Code}
          label='Projects'
          title='Featured Projects'
          description='A collection of projects showcasing my skills in building modern web applications with React, Next.js, Vue.js, and more.'
        />

        <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
          {projects.map((project) => (
            <div key={project.id} className='project-item'>
              <FunProjectCard project={project} />
            </div>
          ))}
        </div>

        <div className='projects-cta mt-10 flex justify-center'>
          <Link
            href='https://github.com/lLalvar'
            target='_blank'
            rel='noopener noreferrer'
            className={buttonVariants({
              variant: 'secondary',
              size: 'lg',
            })}
          >
            <Rocket size={16} className='mr-2' />
            See More on GitHub
          </Link>
        </div>
      </div>
    </section>
  )
}
