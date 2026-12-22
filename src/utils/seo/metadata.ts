import { Metadata } from 'next'

import { metadataBase, siteName } from '@/config/seo'
import { APP_URL } from '@/constants'
import { getYearsOfExperience } from '@/utils/experience'

const images = [
  {
    url: '/og.jpg',
    width: 1200,
    height: 630,
    alt: 'Lalvar, a frontend developer, next to a 3D model of the desk',
  },
]

export function mainMetadata(): Metadata {
  const yearsOfExperience = getYearsOfExperience()

  return {
    metadataBase,
    title:
      'Lalvar Mnatsakanyan | Frontend Developer - React, Next.js, Vue.js Specialist',
    description: `Frontend Developer with ${yearsOfExperience}+ years of experience specializing in React, Next.js, Vue.js, and modern web development. Currently at Shiftr, building e-commerce platforms and custom dashboards, and apps of my own with AI coding agents. Based in Armenia.`,
    keywords: [
      'Lalvar',
      'Lalvar Mnatsakanyan',
      'Frontend Developer',
      'React Developer',
      'Next.js Developer',
      'Vue.js Developer',
      'TypeScript Developer',
      'Web Developer Armenia',
      'Frontend Engineer',
      'React Portfolio',
      'Next.js Portfolio',
      'Vue.js Portfolio',
      'E-commerce Developer',
      'UI Developer',
      'JavaScript Developer',
      'Tailwind CSS',
      'Shadcn UI',
      'Material UI',
      'Responsive Web Design',
      'Web Development Armenia',
      'Frontend Developer Portfolio',
      'AI-assisted development',
      'Claude Code',
    ].join(', '),
    authors: [{ name: 'Lalvar Mnatsakanyan', url: APP_URL }],
    category: 'portfolio',
    openGraph: {
      title:
        'Lalvar Mnatsakanyan | Frontend Developer - React, Next.js, Vue.js Specialist',
      description: `Frontend Developer with ${yearsOfExperience}+ years of experience building responsive, accessible, and high-performance web applications. Specializing in React, Next.js, Vue.js, TypeScript, and modern web technologies.`,
      images,
      type: 'profile',
      firstName: 'Lalvar',
      lastName: 'Mnatsakanyan',
      siteName,
      url: APP_URL,
      locale: 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Lalvar Mnatsakanyan | Frontend Developer Portfolio',
      description: `Frontend Developer with ${yearsOfExperience}+ years of experience in React, Next.js, Vue.js, and modern web development.`,
      images: images.map((img) => `${APP_URL}${img.url}`),
    },
    alternates: {
      canonical: APP_URL,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  }
}
