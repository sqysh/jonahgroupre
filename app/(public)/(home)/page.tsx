import type { Metadata } from 'next'
import { RepliersListing } from '@/lib/types/repliers.types'
import { getAgentListings } from '@/lib/actions/repliers/getAgentListings'
import { getListings } from '@/lib/actions/repliers/getListings'
import HomeClient from './HomeClient'
import { toHomeListing } from './homeListing'
import { faqJsonLd, HOME_FAQS, WINTER_FAQS } from '@/lib/schema/faq'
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

  const eileenListings: RepliersListing[] = agentListings?.listings ?? []
  const isEileens = eileenListings.length > 0

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={faqJsonLd([...HOME_FAQS, ...WINTER_FAQS])} />
      <HomeClient
        heroListing={eileenListings[0] ? toHomeListing(eileenListings[0]) : null}
        listings={(isEileens ? eileenListings : (allListings?.listings ?? [])).map(toHomeListing)}
        isEileens={isEileens}
        northShoreCount={allListings?.count ?? null}
      />
    </>
  )
}
