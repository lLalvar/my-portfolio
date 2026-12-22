'use client'

import dynamic from 'next/dynamic'
import Image, { getImageProps } from 'next/image'
import Link from 'next/link'
import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useRef,
  useState,
} from 'react'

import type { EarlyScreen } from '@/components/desk/Desk'
import { PANEL_WIDTH } from '@/components/desk/panel'
import type { StopId } from '@/components/desk/stops'
import {
  type FeaturedProject,
  earlyProjects,
  featuredProjects,
} from '@/content/projects'
import { useCanRun3D } from '@/hooks/useCanRun3D'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { cn } from '@/lib/utils'

const DeskScene = dynamic(() => import('@/components/desk/DeskScene'), {
  ssr: false,
})

const EMAIL = 'mnatsakanyan.lalvar@gmail.com'

/** Daylight palette. The page colour is the wall behind the desk. */
const PALETTE = {
  '--background': '#ece8e4',
  '--foreground': '#1a1b1d',
  '--muted-foreground': '#47443f',
  '--border': 'rgb(26 27 29 / 0.14)',
  '--primary': '#ff6a33',
  '--primary-foreground': '#1a1b1d',
  '--ring': '#1a1b1d',
} as CSSProperties

const EARLY_SCREEN: Record<string, EarlyScreen> = {
  Calculator: 'calculator',
  'Electronics Store': 'store',
  'React Dashboard': 'dashboard',
}

const linkClass =
  'underline decoration-foreground/30 underline-offset-4 transition-colors duration-150 hover:decoration-primary hover:decoration-2'

const buttonClass =
  'inline-flex h-12 items-center rounded-lg px-5 text-base font-medium transition-[background-color,scale] duration-150 active:scale-[0.98]'

function ProjectText({ project }: { project: FeaturedProject }) {
  return (
    <>
      <p className='text-muted-foreground mb-2'>{project.date}</p>
      <h2 className='font-display mb-4 text-4xl leading-[1.08] font-medium tracking-tight xl:text-5xl'>
        {project.title}
      </h2>
      <p className='mb-4 text-lg leading-7 xl:text-xl xl:leading-8'>
        {project.tagline}
      </p>
      <p className='text-muted-foreground mb-6'>{project.description}</p>
      <p>
        Built with {project.stack.join(', ')}.{' '}
        {project.links.map((link) => (
          <a
            key={link.kind}
            href={link.url}
            target='_blank'
            rel='noopener noreferrer'
            className={linkClass}
          >
            {link.kind === 'live' ? 'Open it' : 'Read the code'}
          </a>
        ))}
      </p>
    </>
  )
}

/** The desk without 3D: cropped close on phones, the whole wall when wide. */
function DeskPicture({ className }: { className?: string }) {
  const common = {
    alt: 'My desk: three monitors, a tablet, a split keyboard, two speakers and a microphone',
    loading: 'eager',
    fetchPriority: 'high',
  } as const
  const { props: wide } = getImageProps({
    ...common,
    src: '/desk/desk.webp',
    width: 2400,
    height: 1350,
    sizes: '100vw',
  })
  const { props: phone } = getImageProps({
    ...common,
    src: '/desk/desk-phone.webp',
    width: 1200,
    height: 1036,
    sizes: '100vw',
  })
  return (
    <picture>
      <source
        media='(min-width: 1024px)'
        srcSet={wide.srcSet}
        sizes={wide.sizes}
      />
      <img
        {...phone}
        alt={common.alt}
        className={cn(
          'h-auto w-full lg:absolute lg:inset-x-0 lg:top-0 lg:h-dvh lg:object-cover',
          className
        )}
      />
    </picture>
  )
}

export default function DeskPage({ years }: { years: number }) {
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const sections = useRef(new Map<StopId, HTMLElement>())
  const [early, setEarly] = useState<EarlyScreen>('calculator')
  const [ready, setReady] = useState(false)
  const slidePanel = useCallback((shown: number) => {
    if (panel.current) panel.current.style.translate = `${(shown - 1) * 100}%`
  }, [])
  const onReady = useCallback(() => setReady(true), [])

  // phones and narrow windows get still pictures instead of the 3D desk
  const wide = useMediaQuery('(min-width: 1024px) and (min-aspect-ratio: 5/4)')
  const canRun3D = useCanRun3D()
  const in3D = wide && canRun3D

  const section = (
    id: StopId,
    side: 'left' | 'right',
    text: ReactNode,
    picture?: ReactNode
  ) => (
    <section
      id={id}
      ref={(el) => {
        if (el) sections.current.set(id, el)
        return () => {
          sections.current.delete(id)
        }
      }}
      className={cn(
        'relative',
        in3D ? 'h-[150vh]' : id === 'hero' ? 'pt-20 lg:pt-0' : 'py-16 lg:py-24'
      )}
    >
      {id === 'hero' && (
        <DeskPicture
          className={cn(
            'transition-opacity duration-500',
            in3D && ready && 'opacity-0'
          )}
        />
      )}
      <div
        className={cn(
          'mx-auto max-w-[100rem] px-6 lg:px-16',
          in3D
            ? 'sticky top-0 flex h-dvh items-center'
            : id === 'hero'
              ? 'relative py-10 lg:flex lg:h-dvh lg:items-center lg:py-0'
              : 'grid items-center gap-10 lg:grid-cols-2 lg:gap-16',
          in3D && side === 'right' && 'justify-end'
        )}
      >
        <div
          className={cn(
            'max-w-xl text-base leading-7',
            id === 'hero' ? 'lg:w-[36%]' : in3D && 'w-[30%]',
            !in3D && side === 'right' && 'lg:order-2'
          )}
        >
          {text}
        </div>
        {!in3D && picture}
      </div>
    </section>
  )

  const [screenRuler, steadyReps, edgePanels] = featuredProjects

  const phones = (project: FeaturedProject) =>
    project.media.kind === 'phones' && (
      <div className='flex justify-center gap-4 sm:gap-6'>
        {project.media.shots.map((shot) => (
          <Image
            key={shot.src}
            src={shot.src}
            alt={shot.alt}
            width={720}
            height={1559}
            sizes='(max-width: 1024px) 45vw, 280px'
            className='h-auto w-[calc(50%-0.5rem)] max-w-[280px] rounded-2xl'
          />
        ))}
      </div>
    )

  return (
    <div
      ref={root}
      style={PALETTE}
      className='bg-background text-foreground relative font-sans'
    >
      {in3D && (
        <div
          aria-hidden
          className={cn(
            'fixed inset-0 transition-opacity duration-500',
            ready ? 'opacity-100' : 'opacity-0'
          )}
        >
          <DeskScene
            sections={sections}
            onPanel={slidePanel}
            eventSource={root}
            early={early}
            onReady={onReady}
          />
          <div
            ref={panel}
            style={{ width: `${PANEL_WIDTH * 100}%` }}
            className='bg-background absolute inset-y-0 left-0 [translate:-100%]'
          />
        </div>
      )}

      <header className='absolute inset-x-0 top-0 z-20'>
        <div className='mx-auto flex h-20 max-w-[100rem] items-center justify-between px-6 lg:px-16'>
          <Link href='/desk' className='font-display text-xl font-medium'>
            Lalvar
          </Link>
          <nav aria-label='Main' className='flex items-center gap-6'>
            <a href='#early' className={linkClass}>
              Projects
            </a>
            <Link href='/#experience' className={linkClass}>
              Experience
            </Link>
            <Link href='/blog' className={linkClass}>
              Blog
            </Link>
          </nav>
        </div>
      </header>

      <main className='relative'>
        {section(
          'hero',
          'left',
          <>
            <h1 className='font-display mb-6 text-4xl leading-[1.05] font-medium tracking-tight sm:text-5xl xl:text-6xl'>
              I&apos;m Lalvar, and I build web and mobile apps at this desk
            </h1>
            <p className='text-muted-foreground mb-8 text-lg leading-7 text-pretty xl:text-xl xl:leading-8'>
              Frontend developer in Armenia with {years} years of experience. At
              Shiftr I work on online stores and dashboards. The rest I build
              because I want to use it.
            </p>
            <div className='flex flex-wrap gap-3'>
              <a
                href='#early'
                className={cn(
                  buttonClass,
                  'bg-primary text-primary-foreground hover:bg-[#ff7d4d]'
                )}
              >
                See my projects
              </a>
              <a
                href={`mailto:${EMAIL}`}
                className={cn(
                  buttonClass,
                  'bg-foreground/8 hover:bg-foreground/14'
                )}
              >
                Email me
              </a>
            </div>
          </>
        )}

        {section(
          'early',
          'left',
          <>
            <p className='text-muted-foreground mb-2'>2021 to 2022</p>
            <h2 className='font-display mb-4 text-4xl leading-[1.08] font-medium tracking-tight xl:text-5xl'>
              I learned to build by hand
            </h2>
            <p className='text-muted-foreground mb-6'>
              My first projects are from before AI coding tools. This is where I
              learned the fundamentals.
            </p>
            <ul className='border-border border-t'>
              {earlyProjects.map((project) => {
                const screen = EARLY_SCREEN[project.title]
                const show = () => screen && setEarly(screen)
                return (
                  <li
                    key={project.title}
                    onPointerEnter={show}
                    onFocus={show}
                    className='border-border border-b py-4'
                  >
                    <p className='flex justify-between gap-4 text-lg font-medium'>
                      <span>
                        {project.title}
                        {early === screen && (
                          <span className='text-muted-foreground ml-3 text-base font-normal'>
                            on the screen now
                          </span>
                        )}
                      </span>
                      <span className='text-muted-foreground text-base font-normal tabular-nums'>
                        {project.year}
                      </span>
                    </p>
                    <p className='text-muted-foreground'>
                      {project.stack.join(', ')}
                    </p>
                    <p className='mt-1 flex gap-4'>
                      {project.links.map((link) => (
                        <a
                          key={link.kind}
                          href={link.url}
                          target='_blank'
                          rel='noopener noreferrer'
                          aria-label={`${project.title}: ${link.kind === 'live' ? 'open it' : 'read the code'}`}
                          className={linkClass}
                        >
                          {link.kind === 'live' ? 'Open it' : 'Read the code'}
                        </a>
                      ))}
                    </p>
                  </li>
                )
              })}
            </ul>
          </>,
          <Image
            src={`/desk/screen-${early}.webp`}
            alt=''
            width={1600}
            height={900}
            sizes='(max-width: 1024px) 90vw, 45vw'
            className='h-auto w-full rounded-xl'
          />
        )}

        {section(
          'client',
          'left',
          <>
            <p className='text-muted-foreground mb-2'>2023 to 2025</p>
            <h2 className='font-display mb-4 text-4xl leading-[1.08] font-medium tracking-tight xl:text-5xl'>
              Then companies started paying for it
            </h2>
            <p className='text-muted-foreground mb-6'>
              Online stores, dashboards and admin panels, first at LT Coding and
              now at Shiftr. Most of it is private, so I can only describe it
              here.
            </p>
            <p className='mb-6'>
              I work mostly with React, Next.js, Vue, Nuxt, TypeScript and
              Tailwind CSS, and with Figma, Storybook and Docker around them.
            </p>
            <Link href='/#experience' className={linkClass}>
              See my work experience
            </Link>
          </>
        )}

        {screenRuler &&
          section(
            'ruler',
            'left',
            <>
              <ProjectText project={screenRuler} />
              {in3D && (
                <p className='text-muted-foreground mt-6 hidden pointer-fine:block'>
                  Point at the monitor to try it.
                </p>
              )}
            </>,
            <Image
              src='/desk/screen-ruler.webp'
              alt='Screen Ruler measuring an orange block as 560 by 360 pixels'
              width={1720}
              height={720}
              sizes='(max-width: 1024px) 90vw, 45vw'
              className='h-auto w-full rounded-xl'
            />
          )}

        {steadyReps &&
          section(
            'steadyReps',
            'right',
            <ProjectText project={steadyReps} />,
            phones(steadyReps)
          )}

        {edgePanels &&
          section(
            'edgePanels',
            'left',
            <>
              <ProjectText project={edgePanels} />
              <p className='text-muted-foreground mt-6'>
                AI writes much of the code in my newer projects. I decide what
                to build, set the direction and test it on real devices.
              </p>
            </>,
            phones(edgePanels)
          )}

        {section(
          'contact',
          'left',
          <>
            <h2 className='font-display mb-4 text-4xl leading-[1.08] font-medium tracking-tight xl:text-5xl'>
              Need something built?
            </h2>
            <p className='text-muted-foreground mb-8 text-lg leading-7'>
              Tell me what it should do and who it is for.
            </p>
            <a
              href={`mailto:${EMAIL}`}
              className={cn(
                buttonClass,
                'bg-primary text-primary-foreground hover:bg-[#ff7d4d]'
              )}
            >
              {EMAIL}
            </a>
            <p className='mt-6 flex gap-6'>
              <a href='https://github.com/lLalvar' className={linkClass}>
                GitHub
              </a>
              <a href='https://linkedin.com/in/lalvar' className={linkClass}>
                LinkedIn
              </a>
            </p>
          </>
        )}
      </main>
    </div>
  )
}
