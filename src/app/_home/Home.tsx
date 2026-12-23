'use client'

import dynamic from 'next/dynamic'
import Image, { getImageProps } from 'next/image'
import Link from 'next/link'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'

import type { EarlyScreen } from '@/components/desk/Desk'
import Fallback from '@/components/desk/Fallback'
import { preloadDesk } from '@/components/desk/assets'
import { DESK_TEXT, panelStyle } from '@/components/desk/panel'
import type { DeskView, StopId } from '@/components/desk/stops'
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
import { isLightDevice, useCanRun3D } from '@/hooks/useCanRun3D'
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

/** The desk ends softly above the text on phones and tablets. */
function DeskEdge() {
  return (
    <div className='from-background roomy:hidden absolute inset-x-0 bottom-0 h-16 bg-linear-to-t to-transparent' />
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
    src: '/desk/desk-upright.webp',
    width: 1600,
    height: 1600,
    sizes: '150vw',
  })
  return (
    <picture className='roomy:h-dvh absolute inset-x-0 top-0 h-(--desk-height) overflow-hidden'>
      <source
        media='(min-width: 1024px) and (min-aspect-ratio: 81/100)'
        srcSet={wide.srcSet}
        sizes={wide.sizes}
      />
      <img
        {...phone}
        alt={common.alt}
        className={cn(
          'absolute top-[calc(50%+var(--desk-down))] left-1/2 h-auto w-[calc(1.5*var(--desk-unit))] max-w-none -translate-1/2',
          'roomy:inset-0 roomy:h-full roomy:w-full roomy:translate-none roomy:object-cover',
          className
        )}
      />
      <DeskEdge />
    </picture>
  )
}

export default function Home({ years }: { years: number }) {
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const sections = useRef(new Map<StopId, HTMLElement>())
  const [early, setEarly] = useState<EarlyScreen>('dashboard')
  /** The desk that is drawn and can be shown. */
  const [shown, setShown] = useState<string | null>(null)
  const [restarts, setRestarts] = useState(0)
  const [failed, setFailed] = useState(false)
  const [withIntro, setWithIntro] = useState(false)
  const [roomShown, setRoomShown] = useState(() => !deskWasShown)
  const emptyRoom = useRef<HTMLDivElement>(null)
  const showPanel = useCallback((shown: number) => {
    if (panel.current) panel.current.style.opacity = `${shown}`
  }, [])
  /** Only while the empty room is still what the visitor looks at. */
  const canPlayIntro = useCallback(() => {
    const room = emptyRoom.current
    if (!room || window.scrollY > window.innerHeight / 3) return false
    const { display, opacity } = getComputedStyle(room)
    return display !== 'none' && opacity === '1'
  }, [])

  // other windows and slow phones get still pictures instead of the 3D desk
  const wide = useMediaQuery('(min-width: 1024px) and (min-aspect-ratio: 5/4)')
  const canRun3D = useCanRun3D()
  const upright = useMediaQuery(
    '(max-aspect-ratio: 4/5) and (min-height: 500px)'
  )
  const touch = useMediaQuery('(pointer: coarse)')
  const light = (upright || touch) && isLightDevice()
  const possible = canRun3D === true && !failed && !light
  let view: DeskView | null = null
  if (possible && wide) view = 'wide'
  if (possible && upright) view = 'tall'

  const desk = `${view} ${restarts}`
  const ready = view !== null && shown === desk
  // a phone may still turn out to be too slow, so its pictures stay until then
  const beside = view === 'wide'
  const above = view === 'tall' && ready
  const in3D = beside || above

  const main = useKeepPlace(in3D ? view : null)
  useEffect(() => {
    if (view) preloadDesk(view)
  }, [view])
  const onReady = useCallback(
    (intro: boolean) => {
      deskWasShown = true
      setWithIntro(intro)
      setShown(desk)
    },
    [desk]
  )
  const onFailed = useCallback(() => setFailed(true), [])
  const onLost = useCallback(() => setRestarts((n) => n + 1), [])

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
        beside
          ? id === 'contact'
            ? 'h-dvh'
            : 'h-[150vh]'
          : id === 'hero'
            ? 'roomy:pt-0 pt-(--desk-height)'
            : above
              ? id === 'contact'
                ? 'min-h-lvh pt-[calc(var(--desk-height)-var(--desk-header)+2rem)] pb-6'
                : 'min-h-[48svh] scroll-mt-[calc(var(--desk-height)-var(--desk-header))] py-12'
              : 'py-16 lg:py-24'
      )}
    >
      {id === 'hero' && (
        <>
          <DeskPicture
            className={cn(
              'transition-opacity duration-500',
              ready && 'opacity-0',
              // the desk is not there yet when the dots build it
              ready && withIntro && 'invisible'
            )}
          />
          {roomShown && canRun3D !== false && !failed && !light && (
            <div
              aria-hidden
              className={cn(
                'roomy:h-dvh absolute inset-x-0 top-0 h-(--desk-height) transition-opacity duration-500',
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
                <DeskEdge />
              </div>
            </div>
          )}
        </>
      )}
      <div
        className={cn(
          pageWidthClass,
          beside
            ? 'sticky top-0 flex h-dvh items-center'
            : id === 'hero'
              ? 'roomy:flex roomy:h-dvh roomy:items-center roomy:py-0 relative pt-6 pb-10'
              : !above && 'grid items-center gap-10 lg:grid-cols-2 lg:gap-16',
          beside && side === 'right' && 'justify-end'
        )}
      >
        <div
          {...{ [DESK_TEXT]: '' }}
          className={cn(
            'max-w-xl text-base leading-7',
            id === 'hero' ? 'roomy:w-[36%]' : beside && 'w-[30%]',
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
      {view && (
        <div
          key={desk}
          aria-hidden
          className={cn(
            view === 'wide'
              ? 'fixed inset-0'
              : 'pointer-events-none sticky -top-(--desk-header) z-10 -mb-(--desk-height) h-(--desk-height)',
            // the dots in front of it fade away and show the ones in 3D
            !withIntro && 'transition-opacity duration-500',
            ready ? 'opacity-100' : 'opacity-0'
          )}
        >
          <Fallback onError={onFailed}>
            <DeskScene
              view={view}
              sections={sections}
              onPanel={showPanel}
              eventSource={root}
              early={early}
              canPlayIntro={canPlayIntro}
              onReady={onReady}
              onTooSlow={onFailed}
              onLost={onLost}
            />
          </Fallback>
          {view === 'wide' ? (
            <div
              ref={panel}
              style={panelStyle}
              className='bg-background absolute inset-0 opacity-0'
            />
          ) : (
            <>
              <DeskEdge />
              {/* the text fades before it goes under the desk */}
              <div className='from-background absolute inset-x-0 top-full h-8 bg-linear-to-b to-transparent' />
            </>
          )}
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
            <p className='text-muted-foreground roomy:[@media(max-aspect-ratio:3/2)]:max-w-[28vw] mb-8 text-lg leading-7 text-balance xl:text-xl xl:leading-8'>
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
              {beside && (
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
                className={cn('size-24 rounded-2xl', above && 'size-16')}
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
            <h2
              className={cn(
                headingClass,
                'mb-4',
                above && 'text-3xl max-[379px]:text-2xl'
              )}
            >
              Need something built?
            </h2>
            <p className='text-muted-foreground mb-8 text-lg leading-7'>
              Tell me what it should do and who it is for.
            </p>
            <a
              href={`mailto:${EMAIL}`}
              className={cn(
                primaryButtonClass,
                'max-[339px]:text-sm lg:whitespace-nowrap'
              )}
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
