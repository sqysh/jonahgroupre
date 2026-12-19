import { Metadata } from 'next'
import { SITE_URL } from '@/lib/schema/eileen'

// Seasonal: generated with the winter icons (see the note on openGraph.images)
const WINTER_SHARE_IMAGE = `${SITE_URL}/images/winter/og-winter.jpg`

export const siteMetadata: Metadata = {
  title: 'Eileen Jonah - North Shore of Boston Realtor® | Century 21 North East',
  description: `Eileen Jonah (Jonah-Daly) is a top-rated North Shore of Boston Realtor® with Century 21 North East in Lynn, MA — 25 years of experience and 2015 Massachusetts REALTOR® of the Year. Serving Swampscott, Lynn, Marblehead, Salem, Peabody, Beverly, and more.`,
  keywords: [
    'Eileen Jonah',
    'Eileen Jonah-Daly',
    'North Shore realtor',
    'best realtor North Shore Boston',
    'Realtor®',
    'Century 21 North East',
    'Massachusetts real estate agent',
    'real estate broker',
    'property listings',
    'home buying',
    'home selling'
  ],
  metadataBase: new URL('https://www.jonahgroupre.com'),
  authors: [{ name: 'Eileen Jonah' }],
  creator: 'Eileen Jonah',
  publisher: 'Century 21 North East',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1
    }
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-16x16.png', type: 'image/png', sizes: '16x16' },
      { url: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
      { url: '/android-chrome-192x192.png', type: 'image/png', sizes: '192x192' },
      { url: '/android-chrome-512x512.png', type: 'image/png', sizes: '512x512' }
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: ['/favicon.ico']
  },
  manifest: '/site.webmanifest',
  openGraph: {
    type: 'website',
    url: 'https://www.jonahgroupre.com',
    title: 'Eileen Jonah - North Shore of Boston Realtor® | Century 21 North East',
    description:
      'Top-rated North Shore Realtor® — 25 years of experience and 2015 Massachusetts REALTOR® of the Year.',
    siteName: 'Eileen Jonah - Century 21 North East',
    // Winter share image (snowy North Shore street at night). The rest of the year it's the
    // white CENTURY 21 Seal on black: https://firebasestorage.googleapis.com/v0/b/devon-hunt-nextjs.appspot.com/o/images%2Feileen-rp-4.png?alt=media&token=a9b5b5e8-1a69-4baa-8a86-49addbe1f973
    images: [
      {
        url: WINTER_SHARE_IMAGE,
        width: 1200,
        height: 630,
        alt: 'Eileen Jonah, North Shore of Boston Realtor® with CENTURY 21 North East, above a snowy North Shore street at night'
      }
    ],
    locale: 'en_US'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Eileen Jonah - North Shore of Boston Realtor® | Century 21 North East',
    description:
      'Top-rated North Shore Realtor® — 25 years of experience and 2015 Massachusetts REALTOR® of the Year.',
    images: [WINTER_SHARE_IMAGE]
  },
  verification: {
    google: 'OuxeEZp64qrl0BNdNXTTebxFxZ5WpGiugUNVOTZoWxc' // just the content value, not the whole meta tag
  }
}
