export type ProjectLink = {
  kind: 'live' | 'source'
  url: string
}

export type EarlyProject = {
  title: string
  year: number
  description: string
  stack: string[]
  links: ProjectLink[]
}

type Shot = { src: string; alt: string }

/** Phone apps show two screens side by side, desktop apps one wide screen. */
export type ProjectMedia =
  { kind: 'phones'; shots: [Shot, Shot] } | { kind: 'desktop'; shot: Shot }

export type FeaturedProject = {
  title: string
  date: string
  tagline: string
  description: string
  highlights: string[]
  stack: string[]
  links: ProjectLink[]
  media: ProjectMedia
}

export const earlyProjects: EarlyProject[] = [
  {
    title: 'Calculator',
    year: 2021,
    description: 'Where it started: plain JavaScript, no framework.',
    stack: ['JavaScript', 'HTML', 'CSS'],
    links: [
      { kind: 'live', url: 'https://llalvar.github.io/Calculator_App' },
      { kind: 'source', url: 'https://github.com/lLalvar/Calculator_App' },
    ],
  },
  {
    title: 'Electronics Store',
    year: 2022,
    description: 'An online store with a product catalog and a cart.',
    stack: ['Vue.js', 'Pinia', 'Swiper'],
    links: [
      { kind: 'live', url: 'https://lalvar-electronics-store.netlify.app' },
      { kind: 'source', url: 'https://github.com/lLalvar/Electronics-store' },
    ],
  },
  {
    title: 'React Dashboard',
    year: 2022,
    description: 'An admin dashboard with charts, tables and a dark mode.',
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
    highlights: [
      'Finds edges by comparing pixels outward from the cursor',
      'Works on X11 and Wayland, with several monitors and HiDPI',
      'Click to copy, or pin several measurements at once',
    ],
    stack: ['Python', 'GTK 3', 'NumPy'],
    links: [
      { kind: 'source', url: 'https://github.com/lLalvar/linux-screen-ruler' },
    ],
    media: {
      kind: 'desktop',
      shot: {
        src: '/projects/linux-screen-ruler.webp',
        alt: 'Screen Ruler measuring an orange block as 440 by 300 pixels',
      },
    },
  },
  {
    title: 'Steady Reps',
    date: 'November 2026',
    tagline: 'Free home workouts. No ads, no account.',
    description:
      'A workout app for iOS and Android with 30-day challenges, quick workouts and a voice coach. Everything you log stays on your phone.',
    highlights: [
      'Challenges for five muscle groups, each in three levels',
      'Workout player with timers, voice and vibration',
      'Streaks, weight log and reminders, with backup to a file',
    ],
    stack: ['React Native', 'Expo', 'TypeScript', 'Zustand', 'Tailwind CSS'],
    links: [],
    media: {
      kind: 'phones',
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
  },
  {
    title: 'Edge Panels',
    date: 'December 2026',
    tagline: 'Open any app with one swipe from the screen edge.',
    description:
      'An Android app that draws thin swipe bars on the screen edges, on top of every other app. Each bar recognizes nine gestures, each with a quick and a hold version.',
    highlights: [
      'Up to 18 apps on a single bar',
      'Move and resize the bars right on the screen',
      'Change the setup in plain words with AI that runs on the phone',
    ],
    stack: ['Kotlin', 'Jetpack Compose', 'Gemini Nano'],
    links: [],
    media: {
      kind: 'phones',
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
  },
]
