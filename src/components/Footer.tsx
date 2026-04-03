'use client'

import Image from 'next/image'

import { motion } from 'framer-motion'
import { Heart, Sparkles } from 'lucide-react'
import { FaEnvelope, FaGithub, FaLinkedinIn } from 'react-icons/fa6'

import { Separator } from '@/components/ui/separator'

import SocialButton from './SocialButton'

export default function Footer() {
  return (
    <footer className='border-border bg-card/40 border-t py-16 backdrop-blur-sm'>
      <div className='container'>
        <div className='mx-auto max-w-5xl'>
          <div className='mb-8 flex flex-col items-start justify-between md:flex-row md:items-center'>
            <div className='mb-6 md:mb-0'>
              <div className='mb-2 flex items-center gap-0.5'>
                <Image
                  src='/logo.png'
                  alt='Logo'
                  width={24}
                  height={24}
                  className='dark:brightness-90'
                />
                <span className='text-2xl font-bold tracking-tight'>alvar</span>
              </div>
              <p className='text-muted-foreground flex items-center gap-1.5'>
                Frontend Developer & Creative Coder
                <Sparkles size={14} className='text-primary' />
              </p>
            </div>

            <div className='flex gap-4'>
              <motion.div
                whileHover={{ y: -5, scale: 1.1 }}
                transition={{ type: 'spring', stiffness: 400 }}
              >
                <SocialButton
                  href='https://github.com/lLalvar'
                  icon={<FaGithub className='size-[18px] shrink-0' aria-hidden />}
                  label='GitHub'
                />
              </motion.div>
              <motion.div
                whileHover={{ y: -5, scale: 1.1 }}
                transition={{ type: 'spring', stiffness: 400 }}
              >
                <SocialButton
                  href='mailto:mnacakanyan.lalvar@gmail.com'
                  icon={<FaEnvelope className='size-[18px] shrink-0' aria-hidden />}
                  label='Email'
                />
              </motion.div>
              <motion.div
                whileHover={{ y: -5, scale: 1.1 }}
                transition={{ type: 'spring', stiffness: 400 }}
              >
                <SocialButton
                  href='https://linkedin.com/in/lalvar'
                  icon={<FaLinkedinIn className='size-[18px] shrink-0' aria-hidden />}
                  label='LinkedIn'
                />
              </motion.div>
            </div>
          </div>

          <Separator className='mb-8' />

          <div className='flex flex-col items-center gap-4 md:flex-row md:items-center md:justify-between md:gap-0'>
            <p className='text-muted-foreground flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-center text-sm md:justify-start'>
              © {new Date().getFullYear()} Lalvar. Made with{' '}
              <Heart size={14} className='text-primary shrink-0 fill-primary' />
            </p>

            <nav
              aria-label='Footer'
              className='flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-2 md:max-w-none md:flex-nowrap md:justify-end md:gap-x-6 md:gap-y-0'
            >
              <a
                href='#home'
                className='text-muted-foreground hover:text-foreground text-sm transition-colors'
              >
                Back to top
              </a>
              <span className='text-border hidden sm:inline' aria-hidden>
                •
              </span>
              <a
                href='#experience'
                className='text-muted-foreground hover:text-foreground text-sm transition-colors'
              >
                Experience
              </a>
              <span className='text-border hidden sm:inline' aria-hidden>
                •
              </span>
              <a
                href='#projects'
                className='text-muted-foreground hover:text-foreground text-sm transition-colors'
              >
                Projects
              </a>
              <span className='text-border hidden sm:inline' aria-hidden>
                •
              </span>
              <a
                href='#skills'
                className='text-muted-foreground hover:text-foreground text-sm transition-colors'
              >
                Skills
              </a>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  )
}
