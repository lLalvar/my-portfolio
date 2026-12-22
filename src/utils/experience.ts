// Work started in February 2021. Counted by calendar year, so 2026 is the sixth.
const START_YEAR = 2021

/** Full years of work, counting the current month like a CV does. */
export function getYearsOfExperience(): number {
  const now = new Date()
  const months = (now.getFullYear() - START_YEAR) * 12 + now.getMonth() + 1
  return Math.floor(months / 12)
}
