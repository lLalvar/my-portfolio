import JsonLdScript from '@/components/JsonLdScript'
import { ThemeProvider } from '@/components/theme-provider'
import { generateSiteJsonLd } from '@/utils/seo/jsonLd'
import { mainMetadata } from '@/utils/seo/metadata'

import { geistMono, geistSans, spaceGrotesk } from './fonts'
import './globals.css'

export const metadata = mainMetadata()

const jsonLd = generateSiteJsonLd()

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang='en'
      className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable}`}
      suppressHydrationWarning
    >
      <head>
        <JsonLdScript jsonLd={jsonLd} />
      </head>
      <body className='antialiased'>
        <ThemeProvider
          attribute='class'
          defaultTheme='dark'
          forcedTheme='dark'
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
