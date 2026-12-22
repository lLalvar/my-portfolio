import { getYearsOfExperience } from '@/utils/experience'
import { mainMetadata } from '@/utils/seo/metadata'

import Home from './_home/Home'

export const metadata = mainMetadata()

export default function Page() {
  return <Home years={getYearsOfExperience()} />
}
