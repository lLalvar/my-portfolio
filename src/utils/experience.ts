// The first job in Experience.tsx started in January 2021.
const START_YEAR = 2021

/** Full years of work, counting the current month like a CV does. */
export function getYearsOfExperience(): number {
  const now = new Date()
  const months = (now.getFullYear() - START_YEAR) * 12 + now.getMonth() + 1
  return Math.floor(months / 12)
}
