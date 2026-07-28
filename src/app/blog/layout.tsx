import Footer from '@/components/Footer'
import Header from '@/components/Header'
import SmoothScroll from '@/components/SmoothScroll'

export default function BlogLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SmoothScroll>
      <div className='bg-background text-foreground relative min-h-dvh'>
        <div className='noise-overlay' aria-hidden />
        <Header />
        {children}
        <Footer />
      </div>
    </SmoothScroll>
  )
}
