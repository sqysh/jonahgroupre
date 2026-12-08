import type { Metadata } from 'next'
import { getAgentListings } from '@/lib/actions/repliers/getAgentListings'
import { getListings } from '@/lib/actions/repliers/getListings'
import HomeClient from './HomeClient'
import { Suspense } from 'react'
import { faqJsonLd, HOME_FAQS } from '@/lib/schema/faq'
import { NORTH_SHORE_TOWNS } from '@/lib/schema/north-shore-towns'

export const revalidate = 3600

export const metadata: Metadata = {
  alternates: { canonical: '/' }
}

export default async function HomePage() {
  // Get Eileen's active listings
  const agentListings = await getAgentListings({
    agentName: 'Eileen Jonah',
    status: 'A',
    page: 1
  })

  // Fallback when Eileen has no active listings: other homes for sale in the towns she serves
  const allListings = await getListings({
    page: 1,
    resultsPerPage: 12,
    city: NORTH_SHORE_TOWNS
  })

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={faqJsonLd(HOME_FAQS)} />
      <Suspense fallback={null}>
        <HomeClient agentListings={agentListings} allListings={allListings} />
      </Suspense>
    </>
  )
}
