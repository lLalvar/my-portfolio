import { GITHUB, LINKEDIN, X } from '@/config/links'
import { siteName } from '@/config/seo'
import { APP_URL } from '@/constants'
import { getYearsOfExperience } from '@/utils/experience'

export function generateSiteJsonLd(): object {
  const yearsOfExperience = getYearsOfExperience()

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Lalvar Mnatsakanyan',
    alternateName: 'Lalvar',
    givenName: 'Lalvar',
    familyName: 'Mnatsakanyan',
    email: 'mailto:mnatsakanyan.lalvar@gmail.com',
    jobTitle: 'Full-Stack Developer',
    description: `Full-stack developer with ${yearsOfExperience} years of experience, mostly in frontend with React, Next.js and Vue.js. Builds backends with Node.js, NestJS, Express and Laravel. Currently working at Shiftr, building e-commerce platforms and custom dashboards.`,
    url: APP_URL,
    image: `${APP_URL}/avatar.webp`,
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'AM',
      addressLocality: 'Armenia',
    },
    knowsAbout: [
      'React',
      'Next.js',
      'Vue.js',
      'Nuxt.js',
      'TypeScript',
      'JavaScript',
      'Tailwind CSS',
      'Web Development',
      'Full-Stack Development',
      'Frontend Development',
      'Backend Development',
      'Node.js',
      'NestJS',
      'Express',
      'Laravel',
      'E-commerce Development',
      'Responsive Web Design',
      'AI-assisted development',
    ],
    alumniOf: {
      '@type': 'EducationalOrganization',
      name: 'Yerevan State University',
    },
    sameAs: [GITHUB, LINKEDIN, X],
    worksFor: {
      '@type': 'Organization',
      name: 'Shiftr',
    },
  }
}
