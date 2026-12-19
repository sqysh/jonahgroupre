import { preconnect } from 'react-dom'
import { getListings } from '@/lib/actions/repliers/getListings'
import ListingsClient from '@/app/(public)/listings/ListingsClient'
import { toListingCard } from '@/components/listings/listingCard'
import { Suspense } from 'react'
import { Metadata } from 'next'
import { SearchParams } from '@/lib/types/listings.types'
import { MA_COUNTIES } from '@/lib/constants/listings.constants'
import { NORTH_SHORE_TOWNS } from '@/lib/schema/north-shore-towns'

export async function generateMetadata({
  searchParams
}: {
  searchParams: Promise<SearchParams>
}): Promise<Metadata> {
  const params = await searchParams
  const countyFilter = params.county
  const cityList =
    countyFilter && Object.hasOwn(MA_COUNTIES, countyFilter) ? MA_COUNTIES[countyFilter] : undefined
  const cityLabel = cityList?.join(', ') || params.city || 'North Shore Massachusetts'

  return {
    // Filtered and paginated variants all point at the main listings page
    alternates: { canonical: '/listings' },
    title: `Homes for Sale in ${cityLabel} | Eileen Jonah, Century 21 North East`,
    description: `Browse current listings in ${cityLabel} with Eileen Jonah, Realtor® at Century 21 North East. Live MLS data, updated daily.`
  }
}

export default async function ListingsPage({
  searchParams
}: {
  searchParams: Promise<SearchParams>
}) {
  // Listing photos come from Repliers' CDN, so warm up that connection early
  preconnect('https://cdn.repliers.io')

  const params = await searchParams
  const countyFilter = params.county
  const cityList =
    countyFilter && Object.hasOwn(MA_COUNTIES, countyFilter) ? MA_COUNTIES[countyFilter] : undefined

  const data = await getListings({
    page: params.page ? parseInt(params.page) : 1,
    class: params.class,
    // Default to the North Shore towns Eileen serves; an MLS number search stays statewide
    city: cityList || params.city || (params.mlsNumber ? undefined : NORTH_SHORE_TOWNS),
    minPrice: params.minPrice ? parseInt(params.minPrice) : undefined,
    maxPrice: params.maxPrice ? parseInt(params.maxPrice) : undefined,
    minBedrooms: params.minBedrooms ? parseInt(params.minBedrooms) : undefined,
    maxBedrooms: params.maxBedrooms ? parseInt(params.maxBedrooms) : undefined,
    minBaths: params.minBaths ? parseInt(params.minBaths) : undefined,
    maxBaths: params.maxBaths ? parseInt(params.maxBaths) : undefined,
    minSqft: params.minSqft ? parseInt(params.minSqft) : undefined,
    maxSqft: params.maxSqft ? parseInt(params.maxSqft) : undefined,
    propertyType: params.propertyType,
    standardStatus: params.standardStatus || 'Active',
    mlsNumber: params.mlsNumber
  })

  if (!data) {
    return (
      <div className="py-16 flex items-center justify-center">
        <p className="text-gray-500">Error loading listings. Please try again.</p>
      </div>
    )
  }

  return (
    <Suspense fallback={null}>
      <ListingsClient
        data={{
          page: data.page,
          numPages: data.numPages,
          pageSize: data.pageSize,
          count: data.count,
          listings: (data.listings ?? []).map(toListingCard)
        }}
      />
    </Suspense>
  )
}
