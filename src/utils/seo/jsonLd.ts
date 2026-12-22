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
    jobTitle: 'Frontend Developer',
    description: `Frontend Developer with ${yearsOfExperience} years of experience specializing in React, Next.js, Vue.js, and modern web development. Currently working at Shiftr, building e-commerce platforms and custom dashboards.`,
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
      'Frontend Development',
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
