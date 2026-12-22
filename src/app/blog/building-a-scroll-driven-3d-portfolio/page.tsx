import { Metadata } from 'next'
import Link from 'next/link'

import { linkClass } from '@/components/site/styles'
import { APP_URL } from '@/constants'
import { posts } from '@/content/posts'
import { formatDate } from '@/utils/date'

const post = posts.find(
  (p) => p.slug === 'building-a-scroll-driven-3d-portfolio'
)!

export const metadata: Metadata = {
  // short enough for search results to show them whole
  title: post.title,
  description:
    'How I built a 3D portfolio that moves as you scroll, with React Three Fiber, GSAP ScrollTrigger and Lenis, and what I learned about performance.',
  alternates: { canonical: `${APP_URL}/blog/${post.slug}` },
  openGraph: {
    title: post.title,
    description: post.description,
    url: `${APP_URL}/blog/${post.slug}`,
    type: 'article',
    publishedTime: post.date,
    authors: [`${APP_URL}`],
  },
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: post.title,
  description: post.description,
  datePublished: post.date,
  url: `${APP_URL}/blog/${post.slug}`,
  author: {
    '@type': 'Person',
    name: 'Lalvar Mnatsakanyan',
    url: APP_URL,
  },
}

function Code({ children }: { children: string }) {
  return (
    <pre className='bg-card border-border my-8 overflow-x-auto rounded-xl border p-5 text-sm leading-6'>
      <code className='font-mono'>{children}</code>
    </pre>
  )
}

function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2 className='font-display mt-12 mb-4 text-2xl font-medium tracking-tight md:text-3xl'>
      {children}
    </h2>
  )
}

function P({ children }: { children: React.ReactNode }) {
  return <p className='mb-5 text-lg leading-8'>{children}</p>
}

export default function PostPage() {
  return (
    <>
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <main className='mx-auto max-w-3xl px-6 pt-32 pb-16 md:pt-40 md:pb-20'>
        <article>
          <h1 className='font-display mb-4 text-3xl leading-[1.1] font-medium tracking-tight md:text-4xl'>
            {post.title}
          </h1>

          <p className='text-muted-foreground mb-8'>
            {formatDate(post.date)}, {post.readingTime}
          </p>

          <p className='text-muted-foreground border-border mb-8 border-y py-4 leading-7'>
            Update, December 2026: this is about the previous version of this
            site. The{' '}
            <Link href='/' className={linkClass}>
              home page
            </Link>{' '}
            is now a 3D model of my desk.
          </p>

          <P>
            I recently rebuilt my portfolio around one idea: a glowing 3D
            &ldquo;ember orb&rdquo; that lives behind the page and travels with
            you as you scroll — weaving side to side, diving away while you
            read, and rising back up like a sunset behind the contact section.
            This post covers the full stack behind it and the problems I hit on
            the way.
          </P>

          <H2>The stack</H2>
          <P>
            Next.js 15 with React 19, <strong>React Three Fiber v9</strong> for
            the WebGL scene (v9 is the React 19-compatible major),{' '}
            <strong>GSAP 3</strong> with ScrollTrigger for scroll animations,
            and <strong>Lenis</strong> for smooth scrolling. Since GSAP 3.13,
            all the formerly-paid plugins — including SplitText — are free,
            which changes the calculus a lot: character-level text reveals used
            to be the main reason people paid for Club GreenSock.
          </P>

          <H2>Wiring Lenis into ScrollTrigger</H2>
          <P>
            Lenis hijacks wheel input and animates the native scroll position,
            which means ScrollTrigger needs to be told about every scroll frame
            and both need to share one ticker. The canonical wiring is small:
          </P>
          <Code>{`const lenis = new Lenis({ lerp: 0.1, anchors: true })

lenis.on('scroll', ScrollTrigger.update)

gsap.ticker.add((time) => lenis.raf(time * 1000))
gsap.ticker.lagSmoothing(0)`}</Code>
          <P>
            One detail worth stealing: I skip Lenis entirely when the user has{' '}
            <code className='font-mono text-sm'>prefers-reduced-motion</code>{' '}
            set, and every GSAP effect checks the same media query. Accessible
            motion isn&apos;t a nice-to-have — some people get physically ill
            from scroll-jacked pages.
          </P>

          <H2>The ember orb</H2>
          <P>
            The orb itself is surprisingly little code: an icosahedron with
            drei&apos;s MeshDistortMaterial gives you an organic, constantly
            morphing blob, and a Bloom pass makes the emissive color actually
            glow. A second, larger icosahedron rendered as a faint wireframe
            adds structure around the soft shape.
          </P>
          <Code>{`<mesh>
  <icosahedronGeometry args={[1.7, 48]} />
  <MeshDistortMaterial
    color='#241512'
    emissive='#ff5c1f'
    emissiveIntensity={0.42}
    roughness={0.18}
    metalness={0.85}
    distort={0.42}
    speed={1.6}
  />
</mesh>`}</Code>

          <H2>Making it travel down the page</H2>
          <P>
            The canvas is a fixed, pointer-events-none layer behind the whole
            site. Every frame, I convert the scroll position into overall page
            progress (0 at the top, 1 at the footer) and map that progress to a
            path. Cosine and sine curves give you a serpentine sweep for free,
            and ending the cosine at a zero crossing means the orb finishes
            dead-center:
          </P>
          <Code>{`const p = window.scrollY / maxScroll // 0 → 1

// ends centered: cos(2.5π) === 0
const x = baseX * Math.cos(p * Math.PI * 2.5)
// weaves, then sinks below the fold at the end
const y = Math.sin(p * Math.PI * 3) - 2.1 * p * p

group.position.x = THREE.MathUtils.damp(group.position.x, x, 2.5, delta)
group.position.y = THREE.MathUtils.damp(group.position.y, y, 2.5, delta)`}</Code>
          <P>
            The important part is{' '}
            <code className='font-mono text-sm'>THREE.MathUtils.damp</code> —
            instead of setting positions directly, everything eases toward its
            target, so the orb trails your scrolling with momentum rather than
            snapping. It reads as alive instead of attached.
          </P>

          <H2>Readability is a feature</H2>
          <P>
            A glowing 1000-pixel blob behind body text is a readability
            disaster. Three fixes worked together: a scroll-scrubbed tween dims
            the whole canvas to 30% opacity while you&apos;re in the content
            sections (and brings it back for the finale), the glass cards got a
            more opaque background, and I bumped the muted text color&apos;s
            lightness. If you build something like this, budget as much time for
            legibility as for the effect itself.
          </P>

          <H2>The SSR flash</H2>
          <P>
            The nastiest bug: on reload, the server-rendered hero painted fully
            visible, then GSAP hydrated, hid everything, and played the intro —
            a flash of content that vanishes and re-animates. The fix is to hide
            the hero in CSS from the very first byte, then let GSAP un-hide it
            in the same layout effect that builds the timeline:
          </P>
          <Code>{`@media (prefers-reduced-motion: no-preference) {
  .hero-content { visibility: hidden; }
}

// in the component, before the timeline:
gsap.set('.hero-content', { autoAlpha: 1 })`}</Code>
          <P>
            Scoping the CSS to{' '}
            <code className='font-mono text-sm'>no-preference</code> matters:
            reduced-motion users skip GSAP entirely, so for them the CSS never
            hides anything and the content just renders.
          </P>

          <H2>Performance notes</H2>
          <P>
            WebGL on a portfolio is a first-impression tax, so: cap the device
            pixel ratio at 1.75, skip the Bloom pass and cut the particle count
            on mobile, and load the entire Three.js bundle lazily with{' '}
            <code className='font-mono text-sm'>
              dynamic(() =&gt; import(...), {'{ ssr: false }'})
            </code>{' '}
            so the page is readable before the scene exists. The main page stays
            fully static — Next.js prerenders everything, and the orb is
            progressive enhancement on top.
          </P>

          <H2>Takeaways</H2>
          <P>
            The whole effect is maybe 300 lines. The libraries have gotten so
            good that the hard part isn&apos;t the 3D — it&apos;s restraint:
            dimming your effect so people can read, respecting reduced motion,
            and keeping the first paint fast.
          </P>
        </article>

        <div className='border-border/60 mt-16 border-t pt-8'>
          <Link href='/blog' className={linkClass}>
            All posts
          </Link>
        </div>
      </main>
    </>
  )
}
