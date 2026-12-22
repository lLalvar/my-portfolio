import type { Metadata } from 'next'

import { getYearsOfExperience } from '@/utils/experience'

import DeskPage from './DeskPage'

// a prototype to compare with the home page, so search engines skip it
export const metadata: Metadata = {
  title: 'Desk prototype | Lalvar Mnatsakanyan',
  robots: { index: false, follow: false },
}

export default function Page() {
  return <DeskPage years={getYearsOfExperience()} />
}
