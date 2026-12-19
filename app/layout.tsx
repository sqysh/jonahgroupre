import './globals.css'
import type { Viewport } from 'next'
import Script from 'next/script'
import { Analytics } from '@vercel/analytics/next'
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
        {/* Google tag start event; gtag() calls queue behind it until the tag loads */}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'})`
          }}
        />
        <meta property="fb:app_id" content="857941673220898" />
        {/* Structured Data - RealEstateAgent Schema */}
        <script type="application/ld+json" dangerouslySetInnerHTML={realEstateJsonLd} />

        {/* Organization Schema for Company Context */}
        <script type="application/ld+json" dangerouslySetInnerHTML={companyContextJsonLd} />
        <script type="application/ld+json" dangerouslySetInnerHTML={websiteJsonLd} />
      </head>
      <body>
        <RootLayoutWrapper>{children}</RootLayoutWrapper>
        <Analytics />
        {/* Google tag GTM-MBBM5PVQ (feeds Google Analytics). Fetched once the page has loaded
            and the browser is idle: it's 180 KB and was preloaded ahead of the LCP image */}
        <Script
          id="google-tag"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-MBBM5PVQ"
          strategy="lazyOnload"
        />
      </body>
    </html>
  )
}
