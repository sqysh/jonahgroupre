import { MetadataRoute } from 'next'
import { getAgentListings } from '@/lib/actions/repliers/getAgentListings'
import { getListings } from '@/lib/actions/repliers/getListings'
import { NORTH_SHORE_TOWNS_DATA } from '@/lib/schema/north-shore-towns'
import { RepliersListing } from '@/lib/types/repliers.types'

const SITE_URL = 'https://www.jonahgroupre.com'

// When the newest of these listings last changed. Search engines (Bing especially) only trust
// lastModified when it's accurate, so pages without a real date leave it out instead of claiming
// they changed every time the sitemap is rebuilt
const newest = (listings: RepliersListing[]): Date | undefined => {
  const times = listings.map((l) => Date.parse(l.updatedOn)).filter((t) => !Number.isNaN(t))
  return times.length ? new Date(Math.max(...times)) : undefined
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // The same requests the pages themselves make, so they come from the same cache
  const [agentListings, soldListings, allListings, townListings] = await Promise.all([
    getAgentListings({ agentName: 'Eileen Jonah', status: 'A', page: 1 }),
    getAgentListings({ agentName: 'Eileen Jonah', status: 'U', page: 1 }),
    getListings({ page: 1, resultsPerPage: 100 }),
    Promise.all(
      NORTH_SHORE_TOWNS_DATA.map((town) =>
        getListings({ city: town.name, standardStatus: 'Active', page: 1, resultsPerPage: 12 })
      )
    )
  ])

  const northShore: RepliersListing[] = [
    ...(agentListings?.listings ?? []),
    ...townListings.flatMap((r) => r?.listings ?? [])
  ]
  const marketUpdated = newest(townListings.flatMap((r) => r?.listings ?? []))

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: newest(northShore), changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/eileen-jonah`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/listings`, lastModified: newest(northShore), changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/sold`, lastModified: newest(soldListings?.listings ?? []), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/services`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/contact`, changeFrequency: 'monthly', priority: 0.7 },
    // "For sale now" counts move with the listings
    { url: `${SITE_URL}/areas`, lastModified: marketUpdated, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/market-report`, lastModified: marketUpdated, changeFrequency: 'weekly', priority: 0.8 },
    // One landing page per town — these answer "realtor in <town>" queries directly
    ...NORTH_SHORE_TOWNS_DATA.map((town, i) => ({
      url: `${SITE_URL}/${town.slug}-realtor`,
      lastModified: newest(townListings[i]?.listings ?? []),
      changeFrequency: 'weekly' as const,
      priority: 0.9
    }))
  ]

  // Pull every active listing so each one gets its own indexed, crawlable
  // page — this is what actually gets cited for "homes for sale in X"
  // and "realtor near me" style queries, not the static marketing pages.
  const combined = [...(agentListings?.listings ?? []), ...(allListings?.listings ?? [])]

  // Dedupe by mlsNumber — agent listings overlap with the general pool
  const seen = new Set<string>()
  const uniqueListings = combined.filter((listing) => {
    if (seen.has(listing.mlsNumber)) return false
    seen.add(listing.mlsNumber)
    return true
  })

  const listingRoutes: MetadataRoute.Sitemap = uniqueListings.map((listing) => ({
    url: `${SITE_URL}/listings/${listing.mlsNumber}`,
    lastModified: listing.updatedOn ? new Date(listing.updatedOn) : undefined,
    changeFrequency: 'daily',
    priority: 0.8
  }))

  return [...staticRoutes, ...listingRoutes]
}
