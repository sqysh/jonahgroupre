import type { Metadata } from 'next'
import AreasClient from './AreasClient'
import { getNorthShoreMarketStats } from '@/lib/actions/repliers/getTownMarketStats'

export const metadata: Metadata = {
  alternates: { canonical: '/areas' },
  title: 'North Shore MA Communities | Eileen Jonah, Century 21 North East',
  description:
    'Explore North Shore Massachusetts communities with 2015 REALTOR® of the Year Eileen Jonah. Local guides to Swampscott, Lynn, Marblehead, Salem, Peabody, Beverly, Danvers, Middleton, Nahant, Saugus & Revere.'
}

export default async function AreasPage() {
  const marketStats = await getNorthShoreMarketStats()

  return <AreasClient marketStats={marketStats} />
}
