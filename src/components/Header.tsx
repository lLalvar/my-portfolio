'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import FunNavLink from './FunNavLink'
import MobileNavLink from './MobileNavLink'

export default function Header({
  activeSection = '',
}: {
  activeSection?: string
}) {
  const pathname = usePathname()
  const isHome = pathname === '/'
  // section anchors only exist on the home page; elsewhere, navigate home first
  const sec = (id: string) => (isHome ? `#${id}` : `/#${id}`)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isSpinning, setIsSpinning] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const toggleSpin = () => {
    if (!isSpinning) {
      setIsSpinning(true)
      setTimeout(() => {
        setIsSpinning(false)
      }, 1000)
    }
  }

  return (
    <header
      className={cn(
        'fixed top-0 left-0 z-40 h-17 w-full transition-all duration-300',
        scrolled
          ? 'bg-background/70 border-border/60 border-b backdrop-blur-md'
          : 'border-b border-transparent bg-transparent'
      )}
    >
      <div className='container flex items-center justify-between py-4 md:max-w-[90rem]'>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Link href='/' className='flex items-center gap-0.5'>
            <motion.div
              animate={{
                rotate: isSpinning ? [0, 360] : 0,
                scale: isSpinning ? [1, 1.2, 1] : 1,
              }}
              transition={{ duration: 0.8 }}
              onClick={toggleSpin}
              className='text-primary cursor-pointer'
            >
              <Image
                src='/logo.png'
                alt='Logo'
                width={24}
                height={24}
                className='brightness-90'
              />
            </motion.div>
            <span className='font-display text-2xl font-bold tracking-tight select-none'>
              alvar
            </span>
          </Link>
        </motion.div>

        {/* Desktop Navigation */}
        <div className='hidden items-center gap-8 md:flex'>
          <FunNavLink href={sec('home')} isActive={activeSection === 'home'}>
            Home
          </FunNavLink>
          <FunNavLink
            href={sec('experience')}
            isActive={activeSection === 'experience'}
          >
            Experience
          </FunNavLink>
          <FunNavLink
            href={sec('projects')}
            isActive={activeSection === 'projects'}
          >
            Projects
          </FunNavLink>
          <FunNavLink
            href={sec('skills')}
            isActive={activeSection === 'skills'}
          >
            Skills
          </FunNavLink>
          <FunNavLink href='/blog' isActive={pathname.startsWith('/blog')}>
            Blog
          </FunNavLink>
        </div>

        {/* Mobile menu button */}
        <div className='flex items-center md:hidden'>
          <Button
            variant='ghost'
            size='icon'
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label='Toggle mobile menu'
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </Button>
        </div>
      </div>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className='bg-background/95 border-border/60 w-full overflow-hidden border-b backdrop-blur-xl md:hidden'
          >
            <div className='container flex flex-col space-y-4 py-4'>
              <MobileNavLink
                href={sec('home')}
                isActive={activeSection === 'home'}
                setMobileMenuOpen={setMobileMenuOpen}
              >
                Home
              </MobileNavLink>
              <MobileNavLink
                href={sec('experience')}
                isActive={activeSection === 'experience'}
                setMobileMenuOpen={setMobileMenuOpen}
              >
                Experience
              </MobileNavLink>
              <MobileNavLink
                href={sec('projects')}
                isActive={activeSection === 'projects'}
                setMobileMenuOpen={setMobileMenuOpen}
              >
                Projects
              </MobileNavLink>
              <MobileNavLink
                href={sec('skills')}
                isActive={activeSection === 'skills'}
                setMobileMenuOpen={setMobileMenuOpen}
              >
                Skills
              </MobileNavLink>
              <a
                href='/blog'
                className='text-foreground hover:bg-muted/30 hover:text-primary/80 block rounded-md px-4 py-2 font-medium transition-colors'
              >
                Blog
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
