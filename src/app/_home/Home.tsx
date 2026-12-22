'use client'

import dynamic from 'next/dynamic'
import Image, { getImageProps } from 'next/image'
import Link from 'next/link'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'

import type { EarlyScreen } from '@/components/desk/Desk'
import Fallback from '@/components/desk/Fallback'
import { preloadDesk } from '@/components/desk/assets'
import { DESK_TEXT, panelStyle } from '@/components/desk/panel'
import type { StopId } from '@/components/desk/stops'
import SiteHeader from '@/components/site/SiteHeader'
import {
  headingClass,
  linkClass,
  pageWidthClass,
  primaryButtonClass,
  quietButtonClass,
} from '@/components/site/styles'
import { EMAIL, GITHUB, LINKEDIN } from '@/config/links'
import { aiWork } from '@/content/ai'
import {
  type FeaturedProject,
  earlyProjects,
  featuredProjects,
} from '@/content/projects'
import { useCanRun3D } from '@/hooks/useCanRun3D'
import { useKeepPlace } from '@/hooks/useKeepPlace'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { cn } from '@/lib/utils'

import Experience from './Experience'

const DeskScene = dynamic(() => import('@/components/desk/DeskScene'), {
  ssr: false,
})

/** Coming back from the blog, the desk is simply there. */
let deskWasShown = false

const EARLY_SCREEN: Record<string, EarlyScreen> = {
  Calculator: 'calculator',
  'Electronics Store': 'store',
  'React Dashboard': 'dashboard',
}

function ProjectText({ project }: { project: FeaturedProject }) {
  return (
    <>
      <h2 className={cn(headingClass, 'mb-4')}>{project.title}</h2>
      <p className='mb-4 text-lg leading-7 xl:text-xl xl:leading-8'>
        {project.tagline}
      </p>
      <p className='text-muted-foreground mb-6'>{project.description}</p>
      <p>
        {project.date}, built with {project.stack.join(', ')}.{' '}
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

export default function Home({ years }: { years: number }) {
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const sections = useRef(new Map<StopId, HTMLElement>())
  const [early, setEarly] = useState<EarlyScreen>('dashboard')
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [withIntro, setWithIntro] = useState(false)
  const [roomShown, setRoomShown] = useState(() => !deskWasShown)
  const emptyRoom = useRef<HTMLDivElement>(null)
  const showPanel = useCallback((shown: number) => {
    if (panel.current) panel.current.style.opacity = `${shown}`
  }, [])
  const onReady = useCallback((intro: boolean) => {
    deskWasShown = true
    setWithIntro(intro)
    setReady(true)
  }, [])
  /** Only while the empty room is still what the visitor looks at. */
  const canPlayIntro = useCallback(() => {
    const room = emptyRoom.current
    if (!room || window.scrollY > window.innerHeight / 3) return false
    const { display, opacity } = getComputedStyle(room)
    return display !== 'none' && opacity === '1'
  }, [])

  // phones and narrow windows get still pictures instead of the 3D desk
  const wide = useMediaQuery('(min-width: 1024px) and (min-aspect-ratio: 5/4)')
  const canRun3D = useCanRun3D()
  const in3D = wide && canRun3D === true && !failed
  const main = useKeepPlace(in3D)
  useEffect(() => {
    if (in3D) preloadDesk()
  }, [in3D])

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
        in3D
          ? id === 'contact'
            ? 'h-dvh'
            : 'h-[150vh]'
          : id === 'hero'
            ? 'pt-20 lg:pt-0'
            : 'py-16 lg:py-24'
      )}
    >
      {id === 'hero' && (
        <>
          <DeskPicture
            className={cn(
              'transition-opacity duration-500',
              in3D && ready && 'opacity-0',
              // the desk is not there yet when the dots build it
              in3D && withIntro && 'invisible'
            )}
          />
          {roomShown && canRun3D !== false && !failed && (
            <div
              aria-hidden
              className={cn(
                'transition-opacity duration-500',
                ready && 'opacity-0'
              )}
              // faded out, by the 3D desk or because that took too long
              onTransitionEnd={() => setRoomShown(false)}
              onAnimationEnd={() => setRoomShown(false)}
            >
              <div ref={emptyRoom} className='empty-room'>
                <div className='waiting-dots'>
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            </div>
          )}
        </>
      )}
      <div
        className={cn(
          pageWidthClass,
          in3D
            ? 'sticky top-0 flex h-dvh items-center'
            : id === 'hero'
              ? 'relative py-10 lg:flex lg:h-dvh lg:items-center lg:py-0'
              : 'grid items-center gap-10 lg:grid-cols-2 lg:gap-16',
          in3D && side === 'right' && 'justify-end'
        )}
      >
        <div
          {...{ [DESK_TEXT]: '' }}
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
    project.shots.length > 0 && (
      <div className='flex justify-center gap-4 sm:gap-6'>
        {project.shots.map((shot) => (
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
      className='bg-background text-foreground relative font-sans'
    >
      {in3D && (
        <div
          aria-hidden
          className={cn(
            'fixed inset-0',
            // the dots in front of it fade away and show the ones in 3D
            !withIntro && 'transition-opacity duration-500',
            ready ? 'opacity-100' : 'opacity-0'
          )}
        >
          <Fallback onError={() => setFailed(true)}>
            <DeskScene
              sections={sections}
              onPanel={showPanel}
              eventSource={root}
              early={early}
              canPlayIntro={canPlayIntro}
              onReady={onReady}
            />
          </Fallback>
          <div
            ref={panel}
            style={panelStyle}
            className='bg-background absolute inset-0 opacity-0'
          />
        </div>
      )}

      <SiteHeader />

      <main ref={main} className='relative'>
        {section(
          'hero',
          'left',
          <>
            <h1 className='font-display mb-6 text-5xl leading-none font-medium tracking-tight sm:text-6xl lg:text-5xl xl:text-6xl 2xl:text-7xl'>
              <span className='whitespace-nowrap'>I&apos;m Lalvar,</span>{' '}
              <span className='whitespace-nowrap'>a full-stack</span> developer
            </h1>
            {/* in squarer windows the desk comes closer to the text */}
            <p className='text-muted-foreground mb-8 text-lg leading-7 text-balance xl:text-xl xl:leading-8 lg:[@media(max-aspect-ratio:3/2)]:max-w-[28vw]'>
              I have {years} years of experience, most of it in frontend with
              React and Next.js. I also build backends with NestJS, Laravel and
              Express. I make online stores and dashboards at Shiftr, and web
              and mobile apps of my own with AI agents that I direct and check.
            </p>
            <div className='flex flex-wrap gap-3'>
              <a href='#projects' className={primaryButtonClass}>
                See my projects
              </a>
              <a href={`mailto:${EMAIL}`} className={quietButtonClass}>
                Email me
              </a>
            </div>
          </>
        )}

        {section(
          'projects',
          'left',
          <>
            <h2 className={cn(headingClass, 'mb-4')}>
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
                          <span className='text-muted-foreground ml-3 hidden text-base font-normal lg:inline'>
                            on the screen now
                          </span>
                        )}
                      </span>
                      <span className='text-muted-foreground shrink-0 text-base font-normal tabular-nums'>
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
            <h2 className={cn(headingClass, 'mb-4')}>Then it became my job</h2>
            <p className='text-muted-foreground mb-6'>
              Since 2023: online stores, dashboards and admin panels, first at
              LT Coding and now at Shiftr. Most of it is private, so I can only
              describe it here.
            </p>
            <p className='mb-6'>
              I work mostly with React, Next.js, Vue, Nuxt, TypeScript and
              Tailwind CSS. For the backend I use Node.js, NestJS, Express and
              Laravel, with Figma, Storybook and Docker around it all.
            </p>
            <Link href='#experience' className={linkClass}>
              See my work experience
            </Link>
          </>,
          <Image
            src='/desk/keyboards.webp'
            alt='A split keyboard, a mouse and a second keyboard on my desk'
            width={1200}
            height={900}
            sizes='(max-width: 1024px) 90vw, 45vw'
            className='h-auto w-full rounded-xl'
          />
        )}

        {section(
          'ai',
          'left',
          <>
            <h2 className={cn(headingClass, 'mb-4')}>
              Now I build with AI agents
            </h2>
            <p className='text-muted-foreground mb-6'>
              Claude Code writes much of the code in my newer projects. I decide
              what to build, review the changes and test them on real devices.
            </p>
            <ul className='border-border border-t'>
              {aiWork.map((item) => (
                <li
                  key={item.title}
                  className='border-border border-b py-3 xl:py-4'
                >
                  <h3 className='text-lg font-medium'>{item.title}</h3>
                  <p className='text-muted-foreground'>
                    {item.text}{' '}
                    {item.link && (
                      <a
                        href={item.link.url}
                        target='_blank'
                        rel='noopener noreferrer'
                        className={cn(
                          linkClass,
                          'text-foreground whitespace-nowrap'
                        )}
                      >
                        {item.link.label}
                      </a>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          </>,
          <Image
            src='/desk/desk-front.webp'
            alt='The desk in 3D. Its monitors show the script that built it, a copy of it made of dots, and the Steady Reps app.'
            width={1200}
            height={900}
            sizes='(max-width: 1024px) 90vw, 45vw'
            className='h-auto w-full rounded-xl'
          />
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
                You can also type what to change in English, Russian or
                Armenian. An AI model on the phone plans it, with no internet.
                It got 24 of 30 new requests right in my last test, so the app
                checks every change and saves nothing until you press Apply.
              </p>
            </>,
            phones(edgePanels)
          )}

        <Experience />

        {section(
          'contact',
          'left',
          <>
            <div className='mb-6 flex items-center gap-4'>
              <Image
                src='/avatar.webp'
                alt='Portrait of Lalvar Mnatsakanyan'
                width={96}
                height={96}
                className='size-24 rounded-2xl'
              />
              <p className='leading-7'>
                <span className='block text-lg font-medium'>
                  Lalvar Mnatsakanyan
                </span>
                <span className='text-muted-foreground'>
                  Full-stack developer in Armenia
                </span>
              </p>
            </div>
            <h2 className={cn(headingClass, 'mb-4')}>Need something built?</h2>
            <p className='text-muted-foreground mb-8 text-lg leading-7'>
              Tell me what it should do and who it is for.
            </p>
            <a
              href={`mailto:${EMAIL}`}
              className={cn(primaryButtonClass, 'lg:whitespace-nowrap')}
            >
              {EMAIL}
            </a>
            <p className='mt-6 flex gap-6'>
              <a href={GITHUB} className={linkClass}>
                GitHub
              </a>
              <a href={LINKEDIN} className={linkClass}>
                LinkedIn
              </a>
            </p>
          </>
        )}
      </main>
    </div>
  )
}
