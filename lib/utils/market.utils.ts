import type { TownMarketStats } from '@/lib/actions/repliers/getTownMarketStats'

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const pct = (n: number) => `${Math.abs(n * 100).toFixed(1)}%`
// A change that rounds to 0.0% reads as "up 0.0%", so call it flat instead
export const isFlat = (change: number) => Math.abs(change) < 0.0005

// Plain-language summary used on the page and in the FAQ schema, so AI assistants can quote it
export function describeMarket(stats: TownMarketStats): string {
  const parts = [`From ${stats.periodLabel.replace(' – ', ' through ')}, ${stats.homesSold} homes sold in ${stats.town}, MA`]
  if (stats.medianSoldPrice) {
    let price = ` at a median price of ${usd(stats.medianSoldPrice)}`
    const change = stats.medianSoldPriceChange
    if (change !== null) {
      price += isFlat(change)
        ? ' (about the same as the prior 12 months)'
        : ` (${change > 0 ? 'up' : 'down'} ${pct(change)} from the prior 12 months)`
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

// The headline facts across every town Eileen serves, for the market report and llms.txt
export function describeNorthShore(stats: TownMarketStats[]): string[] {
  if (stats.length === 0) return []
  const period = stats[0].periodLabel.replace(' – ', ' through ')
  const sold = stats.reduce((n, s) => n + s.homesSold, 0)
  const forSale = stats.reduce((n, s) => n + s.activeListings, 0)
  const facts = [`From ${period}, ${sold.toLocaleString('en-US')} homes sold across the ${stats.length} North Shore towns Eileen Jonah serves.`]

  const priced = stats.filter((s) => s.medianSoldPrice).sort((a, b) => (a.medianSoldPrice ?? 0) - (b.medianSoldPrice ?? 0))
  if (priced.length > 1) {
    const [low, high] = [priced[0], priced[priced.length - 1]]
    facts.push(`Median sale prices ranged from ${usd(low.medianSoldPrice ?? 0)} in ${low.town} to ${usd(high.medianSoldPrice ?? 0)} in ${high.town}.`)
  }

  const changes = stats.flatMap((s) => (s.medianSoldPriceChange === null ? [] : [s.medianSoldPriceChange]))
  if (changes.length > 0) {
    const towns = (n: number) => `${n} ${n === 1 ? 'town' : 'towns'}`
    const groups = [
      [changes.filter((c) => !isFlat(c) && c > 0).length, 'rose in'],
      [changes.filter((c) => !isFlat(c) && c < 0).length, 'fell in'],
      [changes.filter(isFlat).length, 'held about steady in']
    ] as const
    const parts = groups.filter(([n]) => n > 0).map(([n, verb]) => `${verb} ${towns(n)}`)
    const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]
    facts.push(`Compared with the prior 12 months, the median sale price ${list}.`)
  }

  const timed = stats.filter((s) => s.medianDaysOnMarket !== null).sort((a, b) => (a.medianDaysOnMarket ?? 0) - (b.medianDaysOnMarket ?? 0))
  if (timed.length > 1) {
    const [fast, slow] = [timed[0], timed[timed.length - 1]]
    facts.push(`Homes sold fastest in ${fast.town} (a median of ${fast.medianDaysOnMarket} days on the market) and slowest in ${slow.town} (${slow.medianDaysOnMarket} days).`)
  }

  facts.push(`${forSale.toLocaleString('en-US')} homes are for sale across these towns now.`)
  return facts
}

export const MARKET_DATA_SOURCE =
  'Source: MLS Property Information Network, Inc. (MLS PIN). Single-family homes and condominiums. Data deemed reliable but not guaranteed.'

export const compactUsd = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M` : `$${Math.round(n / 1000)}K`
