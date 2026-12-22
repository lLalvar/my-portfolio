import JsonLdScript from '@/components/JsonLdScript'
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
    >
      <head>
        <JsonLdScript jsonLd={jsonLd} />
      </head>
      <body className='antialiased'>{children}</body>
    </html>
  )
}
