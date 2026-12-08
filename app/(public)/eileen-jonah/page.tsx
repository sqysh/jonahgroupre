import type { Metadata } from 'next'
import { EileenJonahClient } from './EileenJonahClient'
import { EILEEN, SITE_URL } from '@/lib/schema/eileen'
import { toJsonLd } from '@/lib/utils/_shared.utils'

// Marks this as Eileen's official profile page; mainEntity points at the agent schema in the layout
const profilePageJsonLd = {
  __html: toJsonLd({
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: `${SITE_URL}/eileen-jonah`,
    mainEntity: { '@id': EILEEN.id }
  })
}

export const metadata: Metadata = {
  alternates: { canonical: '/eileen-jonah' },
  title: 'Eileen Jonah - North Shore MA Realtor® | Century 21 North East',
  description:
    'Meet Eileen Jonah (Jonah-Daly), a North Shore of Boston Realtor® with 25 years of experience, 2015 Massachusetts REALTOR® of the Year, serving Swampscott, Lynn, Marblehead, Salem, Peabody, Beverly, and Danvers.'
}

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={profilePageJsonLd} />
      <EileenJonahClient />
    </>
  )
}
