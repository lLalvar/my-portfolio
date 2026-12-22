export type ProjectLink = {
  kind: 'live' | 'source'
  url: string
}

export type EarlyProject = {
  title: string
  year: number
  stack: string[]
  links: ProjectLink[]
}

type Shot = { src: string; alt: string }

export type FeaturedProject = {
  title: string
  date: string
  tagline: string
  description: string
  stack: string[]
  links: ProjectLink[]
  /** Phone screens, for pages without the 3D desk. */
  shots: Shot[]
}

export const earlyProjects: EarlyProject[] = [
  {
    title: 'Calculator',
    year: 2021,
    stack: ['JavaScript', 'HTML', 'CSS'],
    links: [
      { kind: 'live', url: 'https://llalvar.github.io/Calculator_App' },
      { kind: 'source', url: 'https://github.com/lLalvar/Calculator_App' },
    ],
  },
  {
    title: 'Electronics Store',
    year: 2022,
    stack: ['Vue.js', 'Pinia', 'Swiper'],
    links: [
      { kind: 'live', url: 'https://lalvar-electronics-store.netlify.app' },
      { kind: 'source', url: 'https://github.com/lLalvar/Electronics-store' },
    ],
  },
  {
    title: 'React Dashboard',
    year: 2022,
    stack: ['React', 'Material UI', 'Nivo'],
    links: [
      {
        kind: 'live',
        url: 'https://lalvar-react-admin-dashboard.netlify.app/',
      },
      {
        kind: 'source',
        url: 'https://github.com/lLalvar/react-admin-dashboard',
      },
    ],
  },
]

export const featuredProjects: FeaturedProject[] = [
  {
    title: 'Linux Screen Ruler',
    date: 'October 2026',
    tagline: 'Measure anything on screen without dragging a ruler.',
    description:
      'A port of the PowerToys Screen Ruler to Ubuntu and other GNOME desktops. Press a shortcut, point at something, and it snaps to the nearest edges and shows the size.',
    stack: ['Python', 'GTK 3', 'NumPy'],
    links: [
      { kind: 'source', url: 'https://github.com/lLalvar/linux-screen-ruler' },
    ],
    shots: [],
  },
  {
    title: 'Steady Reps',
    date: 'November 2026',
    tagline: 'Free home workouts. No ads, no account.',
    description:
      'A workout app for iOS and Android with 30-day challenges, quick workouts and a voice coach. Everything you log stays on your phone.',
    stack: ['React Native', 'Expo', 'TypeScript', 'Zustand', 'Tailwind CSS'],
    links: [],
    shots: [
      {
        src: '/projects/steady-reps-training.webp',
        alt: 'Steady Reps training screen with the current challenge',
      },
      {
        src: '/projects/steady-reps-plan.webp',
        alt: 'Steady Reps 30-day plan for the Abs Challenge',
      },
    ],
  },
  {
    title: 'Edge Panels',
    date: 'December 2026',
    tagline: 'Open any app with one swipe from the screen edge.',
    description:
      'An Android app that draws thin swipe bars on the screen edges, on top of every other app. Each bar recognizes nine gestures, each with a quick and a hold version.',
    stack: ['Kotlin', 'Jetpack Compose', 'Gemini Nano'],
    links: [],
    shots: [
      {
        src: '/projects/edge-panels-gestures.webp',
        alt: 'Edge Panels list of gestures with the app each one opens',
      },
      {
        src: '/projects/edge-panels-bars.webp',
        alt: 'Edge Panels main screen with three bars',
      },
    ],
  },
]
