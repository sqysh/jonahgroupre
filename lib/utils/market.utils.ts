import type { TownMarketStats } from '@/lib/actions/repliers/getTownMarketStats'

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const pct = (n: number) => `${Math.abs(n * 100).toFixed(1)}%`

// Plain-language summary used on the page and in the FAQ schema, so AI assistants can quote it
export function describeMarket(stats: TownMarketStats): string {
  const parts = [`From ${stats.periodLabel.replace(' – ', ' through ')}, ${stats.homesSold} homes sold in ${stats.town}, MA`]
  if (stats.medianSoldPrice) {
    let price = ` at a median price of ${usd(stats.medianSoldPrice)}`
    if (stats.medianSoldPriceChange !== null) {
      const dir = stats.medianSoldPriceChange >= 0 ? 'up' : 'down'
      price += ` (${dir} ${pct(stats.medianSoldPriceChange)} from the prior 12 months)`
    }
    parts.push(price)
  }
  let summary = parts.join('') + '.'
  if (stats.medianDaysOnMarket !== null) {
    summary += ` Homes spent a median of ${stats.medianDaysOnMarket} days on the market.`
  }
  summary += ` There ${stats.activeListings === 1 ? 'is' : 'are'} currently ${stats.activeListings} ${stats.activeListings === 1 ? 'home' : 'homes'} for sale`
  summary += stats.medianListPrice ? ` with a median list price of ${usd(stats.medianListPrice)}.` : '.'
  return summary
}

export const MARKET_DATA_SOURCE =
  'Source: MLS Property Information Network, Inc. (MLS PIN). Single-family homes and condominiums. Data deemed reliable but not guaranteed.'

export const compactUsd = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M` : `$${Math.round(n / 1000)}K`
