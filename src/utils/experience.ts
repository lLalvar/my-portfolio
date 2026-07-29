// Start of professional frontend development experience (see Experience.tsx timeline).
const CAREER_START_DATE = new Date('2021-01-01')

export function getYearsOfExperience(): number {
  const msPerYear = 1000 * 60 * 60 * 24 * 365.25
  const years = (Date.now() - CAREER_START_DATE.getTime()) / msPerYear
  return Math.floor(years)
}
