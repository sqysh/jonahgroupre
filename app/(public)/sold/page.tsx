import { preconnect } from 'react-dom'
import { PublicSoldClient } from '@/app/(public)/sold/PublicSoldClient'
import { getAgentListings } from '@/lib/actions/repliers/getAgentListings'
import { toListingCard } from '@/components/listings/listingCard'
import { Metadata } from 'next'
import { Suspense } from 'react'

export const metadata: Metadata = {
  alternates: { canonical: '/sold' },
  title: 'Sold Listings | Eileen Jonah, Century 21 North East',
  description:
    "Browse Eileen Jonah's recently sold properties across the North Shore of Boston, Massachusetts — Swampscott, Lynn, Marblehead, Salem, Peabody, Beverly, and Danvers."
}

export default async function PublicSoldPage({
  searchParams
}: {
  searchParams: Promise<{ page: string }>
}) {
  // Listing photos come from Repliers' CDN, so warm up that connection early
  preconnect('https://cdn.repliers.io')

  const { page } = await searchParams
  const result = await getAgentListings({
    agentName: 'Eileen Jonah',
    status: 'U',
    page: page ? parseInt(page) : 1
  })

  return (
    <Suspense fallback={null}>
      <PublicSoldClient
        data={result && { ...result, listings: result.listings.map(toListingCard) }}
      />
    </Suspense>
  )
}
