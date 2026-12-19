import Link from 'next/link'
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react'
import LinkBody from '@/components/common/LinkBody'
import type { TownMarketStats } from '@/lib/actions/repliers/getTownMarketStats'
import { compactUsd, describeMarket, isFlat, MARKET_DATA_SOURCE } from '@/lib/utils/market.utils'

// Shown neutrally: a price rise is good news for sellers and bad news for buyers
export function Delta({ value }: { value: number | null }) {
  if (value === null) return null
  if (isFlat(value)) {
    return <span className="text-xs text-muted-light dark:text-muted-dark">About flat vs prior 12 months</span>
  }
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span className="inline-flex items-center gap-0.5 text-xs text-muted-light dark:text-muted-dark">
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      <span>
        <span className="sr-only">{value >= 0 ? 'Up' : 'Down'} </span>
        {Math.abs(value * 100).toFixed(1)}% vs prior 12 months
      </span>
    </span>
  )
}

function StatTile({
  label,
  value,
  delta,
  note
}: {
  label: string
  value: string
  delta?: number | null
  note?: string
}) {
  return (
    <div className="bg-bg-light dark:bg-bg-dark border border-border-light dark:border-border-dark p-5 flex flex-col gap-1.5">
      <p className="text-xs font-semibold text-muted-light dark:text-muted-dark">{label}</p>
      <p className="text-3xl font-semibold text-text-light dark:text-text-dark">{value}</p>
      {delta !== undefined && <Delta value={delta} />}
      {note && <p className="text-xs text-muted-light dark:text-muted-dark">{note}</p>}
    </div>
  )
}

export default function MarketSnapshot({ stats }: { stats: TownMarketStats }) {
  return (
    <section
      aria-labelledby="market-snapshot-heading"
      className="max-w-3xl 990:max-w-247.5 xl:max-w-300 mx-auto px-3 py-16"
    >
      <p className="text-xs uppercase font-bold tracking-widest text-primary-light dark:text-primary-dark mb-2">
        {stats.periodLabel}
      </p>
      <h2
        id="market-snapshot-heading"
        className="text-2xl sm:text-3xl font-bold text-text-light dark:text-text-dark mb-4"
      >
        {stats.town} Real Estate Market Snapshot
      </h2>
      <p className="text-sm leading-relaxed text-text2-light dark:text-text2-dark max-w-3xl mb-8">
        {describeMarket(stats)}
      </p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.medianSoldPrice && (
          <StatTile
            label="Median sale price"
            value={compactUsd(stats.medianSoldPrice)}
            delta={stats.medianSoldPriceChange}
          />
        )}
        <StatTile label="Homes sold" value={stats.homesSold.toLocaleString()} delta={stats.homesSoldChange} />
        {stats.medianDaysOnMarket !== null && (
          <StatTile label="Median days on market" value={`${stats.medianDaysOnMarket}`} note="Last 12 months" />
        )}
        <StatTile
          label="Homes for sale now"
          value={stats.activeListings.toLocaleString()}
          note={stats.medianListPrice ? `Median list price ${compactUsd(stats.medianListPrice)}` : undefined}
        />
      </div>

      <p className="mt-6 text-xs text-muted-light dark:text-muted-dark">
        {MARKET_DATA_SOURCE} Want a detailed analysis for your home? Contact Eileen for a free
        market report.
      </p>
      <Link
        href="/market-report"
        className="inline-flex items-center gap-1.5 mt-6 text-sm font-bold uppercase tracking-wide text-primary-light dark:text-primary-dark hover:underline underline-offset-2"
      >
        <LinkBody rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}>
          How {stats.town} compares across the North Shore
        </LinkBody>
      </Link>
    </section>
  )
}
