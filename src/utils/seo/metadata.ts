import { Metadata } from 'next'

import { metadataBase, siteName } from '@/config/seo'
import { APP_URL } from '@/constants'
import { getYearsOfExperience } from '@/utils/experience'

const images = [
  {
    url: '/og.jpg',
    width: 1200,
    height: 630,
    alt: 'Lalvar, a full-stack developer, next to a 3D model of the desk',
  },
]

const TITLE = 'Lalvar Mnatsakanyan | Full-Stack Developer in Armenia'

export function mainMetadata(): Metadata {
  const yearsOfExperience = getYearsOfExperience()

  return {
    metadataBase,
    title: TITLE,
    description: `Lalvar Mnatsakanyan is a full-stack developer in Armenia with ${yearsOfExperience} years of experience: React, Next.js, Vue.js, NestJS and Laravel.`,
    keywords: [
      'Lalvar',
      'Lalvar Mnatsakanyan',
      'Full-Stack Developer',
      'Frontend Developer',
      'Backend Developer',
      'Node.js Developer',
      'NestJS Developer',
      'Laravel Developer',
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
      'Full-Stack Developer Portfolio',
      'AI-assisted development',
      'Claude Code',
    ].join(', '),
    authors: [{ name: 'Lalvar Mnatsakanyan', url: APP_URL }],
    category: 'portfolio',
    openGraph: {
      title: TITLE,
      description: `Full-stack developer with ${yearsOfExperience} years of experience, mostly in frontend with React, Next.js and Vue.js. Backends with NestJS, Laravel and Express.`,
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
      title: 'Lalvar Mnatsakanyan | Full-Stack Developer Portfolio',
      description: `Full-stack developer with ${yearsOfExperience} years of experience: React, Next.js, Vue.js, NestJS and Laravel.`,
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
