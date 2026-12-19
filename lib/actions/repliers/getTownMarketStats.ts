import { NORTH_SHORE_TOWNS_DATA } from '@/lib/schema/north-shore-towns'

export interface TownMarketStats {
  town: string
  periodLabel: string // e.g. "November 2025 – October 2026"
  medianSoldPrice: number | null
  medianSoldPriceChange: number | null // fraction vs the prior 12 months, e.g. -0.058
  homesSold: number
  homesSoldChange: number | null
  medianDaysOnMarket: number | null
  activeListings: number
  medianListPrice: number | null
}

interface StatsResponse {
  count: number
  statistics?: {
    soldPrice?: { med?: number }
    listPrice?: { med?: number }
    daysOnMarket?: { med?: number }
  }
}

const isoDate = (d: Date) => d.toISOString().slice(0, 10)
const monthLabel = (d: Date) =>
  d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })

// MLS PIN closings reach the feed 4–5 weeks late, so the window is the 12 most
// recent complete months ending two months back (on Dec 8: Nov 1 – Oct 31).
function getPeriods(now = new Date()) {
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 0))
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 11, 1))
  const priorEnd = new Date(start.getTime() - 24 * 60 * 60 * 1000)
  const priorStart = new Date(Date.UTC(start.getUTCFullYear() - 1, start.getUTCMonth(), 1))
  return { start, end, priorStart, priorEnd }
}

async function fetchStats(params: Record<string, string>): Promise<StatsResponse | null> {
  const query = new URLSearchParams({ ...params, type: 'Sale', listings: 'false' })
  // Single-family homes and condos; excludes commercial
  query.append('class', 'residential')
  query.append('class', 'condo')

  try {
    const res = await fetch(`https://api.repliers.io/listings?${query.toString()}`, {
      headers: {
        accept: 'application/json',
        'REPLIERS-API-KEY': process.env.REPLIERS_API_KEY || ''
      },
      next: { revalidate: 86400 }
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

const change = (current?: number | null, prior?: number | null) =>
  current && prior ? (current - prior) / prior : null

export async function getTownMarketStats(town: string): Promise<TownMarketStats | null> {
  const { start, end, priorStart, priorEnd } = getPeriods()
  const sold = { city: town, status: 'U', lastStatus: 'Sld' }

  const [current, prior, active] = await Promise.all([
    fetchStats({
      ...sold,
      minSoldDate: isoDate(start),
      maxSoldDate: isoDate(end),
      statistics: 'med-soldPrice,med-daysOnMarket'
    }),
    fetchStats({
      ...sold,
      minSoldDate: isoDate(priorStart),
      maxSoldDate: isoDate(priorEnd),
      statistics: 'med-soldPrice'
    }),
    fetchStats({ city: town, status: 'A', statistics: 'med-listPrice' })
  ])

  if (!current || current.count === 0) return null

  const medianSoldPrice = current.statistics?.soldPrice?.med ?? null

  return {
    town,
    periodLabel: `${monthLabel(start)} – ${monthLabel(end)}`,
    medianSoldPrice,
    medianSoldPriceChange: change(medianSoldPrice, prior?.statistics?.soldPrice?.med),
    homesSold: current.count,
    homesSoldChange: change(current.count, prior?.count),
    medianDaysOnMarket: current.statistics?.daysOnMarket?.med ?? null,
    activeListings: active?.count ?? 0,
    medianListPrice: active?.statistics?.listPrice?.med ?? null
  }
}

// Every town Eileen serves, skipping any with no sales in the feed. Used by /areas, the market
// report and llms.txt, which all share the same cached Repliers responses
export async function getNorthShoreMarketStats(): Promise<TownMarketStats[]> {
  const results = await Promise.all(NORTH_SHORE_TOWNS_DATA.map((town) => getTownMarketStats(town.name)))
  return results.filter((s) => s !== null)
}
