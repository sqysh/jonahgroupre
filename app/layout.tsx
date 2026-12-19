import './globals.css'
import type { Viewport } from 'next'
import { Analytics } from '@vercel/analytics/next'
import { GoogleTagManager } from '@next/third-parties/google'
import 'ol/ol.css'
import { RootLayoutWrapper } from './root-layout'
import { siteMetadata } from './metadata'
import { realEstateJsonLd } from '@/lib/schema/realEstateAgent.jsonld'
import { companyContextJsonLd, websiteJsonLd } from '@/lib/schema/companyContext.jsonld'

export const metadata = siteMetadata

// Phone browser bars take the winter logo-box blue (--color-logo-box in globals.css)
export const viewport: Viewport = {
  themeColor: '#0b2f46'
}

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Apply a saved "Stop motion" choice before first paint so entry animations don't play */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('jgre-motion')==='off')document.documentElement.dataset.motion='off'}catch(e){}`
          }}
        />
        <meta property="fb:app_id" content="857941673220898" />
        {/* Structured Data - RealEstateAgent Schema */}
        <script type="application/ld+json" dangerouslySetInnerHTML={realEstateJsonLd} />

        {/* Organization Schema for Company Context */}
        <script type="application/ld+json" dangerouslySetInnerHTML={companyContextJsonLd} />
        <script type="application/ld+json" dangerouslySetInnerHTML={websiteJsonLd} />
      </head>
      {/* Google tag (Tag Manager container, feeds Google Analytics) */}
      <GoogleTagManager gtmId="GTM-MBBM5PVQ" />
      <body>
        <RootLayoutWrapper>{children}</RootLayoutWrapper>
        <Analytics />
      </body>
    </html>
  )
}
