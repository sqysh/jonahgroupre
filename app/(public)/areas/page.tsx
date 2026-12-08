import type { Metadata } from 'next'
import AreasClient from './AreasClient'
import { getTownMarketStats } from '@/lib/actions/repliers/getTownMarketStats'
import { NORTH_SHORE_TOWNS_DATA } from '@/lib/schema/north-shore-towns'

export const metadata: Metadata = {
  alternates: { canonical: '/areas' },
  title: 'North Shore MA Communities | Eileen Jonah, Century 21 North East',
  description:
    'Explore North Shore Massachusetts communities with 2015 REALTOR® of the Year Eileen Jonah. Local guides to Swampscott, Lynn, Marblehead, Salem, Peabody, Beverly, Danvers, Middleton, Nahant, Saugus & Revere.'
}

export default async function AreasPage() {
  const results = await Promise.all(NORTH_SHORE_TOWNS_DATA.map((town) => getTownMarketStats(town.name)))
  const marketStats = results.filter((s) => s !== null)

  return <AreasClient marketStats={marketStats} />
}
