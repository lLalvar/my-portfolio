import SiteFooter from '@/components/site/SiteFooter'
import SiteHeader from '@/components/site/SiteHeader'

export default function BlogLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className='relative flex min-h-dvh flex-col'>
      <SiteHeader />
      <div className='grow'>{children}</div>
      <SiteFooter />
    </div>
  )
}
