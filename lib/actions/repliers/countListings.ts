'use server'

import { getListings } from './getListings'
import { NORTH_SHORE_TOWNS } from '../../schema/north-shore-towns'
import { getClientIp, isRateLimited } from '../../utils/rateLimit'

export interface ListingCountCriteria {
  cities: string[]
  minPrice?: number
  maxPrice?: number
  minBedrooms?: number
}

const toBoundedInt = (value: number | undefined, max: number) =>
  Number.isInteger(value) && value! > 0 && value! <= max ? value : undefined

// Live "N homes match" count for the home page search wizard
export async function countListings(criteria: ListingCountCriteria): Promise<number | null> {
  if (isRateLimited(`count:${await getClientIp()}`, 60, 60_000)) return null

  // Only towns Eileen serves; nothing selected means all of them
  const cities = (criteria.cities ?? []).filter((c) => NORTH_SHORE_TOWNS.includes(c))

  const data = await getListings({
    resultsPerPage: 1,
    city: cities.length > 0 ? cities : NORTH_SHORE_TOWNS,
    minPrice: toBoundedInt(criteria.minPrice, 100_000_000),
    maxPrice: toBoundedInt(criteria.maxPrice, 100_000_000),
    minBedrooms: toBoundedInt(criteria.minBedrooms, 20)
  })

  return data?.count ?? null
}
