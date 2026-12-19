import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import LinkBody from '@/components/common/LinkBody'
import type { TownMarketStats } from '@/lib/actions/repliers/getTownMarketStats'
import { isFlat, MARKET_DATA_SOURCE } from '@/lib/utils/market.utils'

const usd = (n: number | null) => (n ? `$${Math.round(n).toLocaleString('en-US')}` : '—')
const signedPct = (n: number | null) =>
  n === null ? '—' : isFlat(n) ? '0.0%' : `${n > 0 ? '+' : '−'}${Math.abs(n * 100).toFixed(1)}%`

export default function MarketComparisonTable({
  stats,
  slugs,
  reportLink = false
}: {
  stats: TownMarketStats[]
  slugs: Record<string, string>
  /** Link to the full market report under the table (not on the report itself) */
  reportLink?: boolean
}) {
  if (stats.length === 0) return null

  const th = 'px-4 py-3 text-xs font-semibold text-muted-light dark:text-muted-dark whitespace-nowrap'
  const td = 'px-4 py-3 text-sm text-text-light dark:text-text-dark whitespace-nowrap tabular-nums text-right'

  return (
    <section
      aria-labelledby="market-table-heading"
      className="max-w-3xl 990:max-w-247.5 xl:max-w-300 mx-auto px-3 pb-16"
    >
      <p className="text-xs uppercase font-bold tracking-widest text-primary-light dark:text-primary-dark mb-2">
        {stats[0].periodLabel}
      </p>
      <h2
        id="market-table-heading"
        className="text-2xl sm:text-3xl font-bold text-text-light dark:text-text-dark mb-8"
      >
        North Shore Market at a Glance
      </h2>

      <div className="overflow-x-auto border border-border-light dark:border-border-dark">
        <table className="w-full border-collapse">
          <caption className="sr-only">
            Home sales by North Shore town, {stats[0].periodLabel}
          </caption>
          <thead className="bg-surface-light dark:bg-surface-dark">
            <tr>
              <th scope="col" className={`${th} text-left`}>
                Town
              </th>
              <th scope="col" className={`${th} text-right`}>
                Median sale price
              </th>
              <th scope="col" className={`${th} text-right`}>
                vs prior year
              </th>
              <th scope="col" className={`${th} text-right`}>
                Homes sold
              </th>
              <th scope="col" className={`${th} text-right`}>
                Median days on market
              </th>
              <th scope="col" className={`${th} text-right`}>
                For sale now
              </th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.town} className="border-t border-border-light dark:border-border-dark">
                <th scope="row" className="px-4 py-3 text-left text-sm font-semibold whitespace-nowrap">
                  <Link
                    href={`/${slugs[s.town]}-realtor`}
                    className="text-text-light dark:text-text-dark hover:text-primary-light dark:hover:text-primary-dark underline-offset-2 hover:underline"
                  >
                    <LinkBody>{s.town}</LinkBody>
                  </Link>
                </th>
                <td className={td}>{usd(s.medianSoldPrice)}</td>
                <td className={`${td} text-muted-light dark:text-muted-dark`}>
                  {signedPct(s.medianSoldPriceChange)}
                </td>
                <td className={td}>{s.homesSold.toLocaleString()}</td>
                <td className={td}>{s.medianDaysOnMarket ?? '—'}</td>
                <td className={td}>{s.activeListings.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-xs text-muted-light dark:text-muted-dark">{MARKET_DATA_SOURCE}</p>
      {reportLink && (
        <Link
          href="/market-report"
          className="inline-flex items-center gap-1.5 mt-6 text-sm font-bold uppercase tracking-wide text-primary-light dark:text-primary-dark hover:underline underline-offset-2"
        >
          <LinkBody rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}>
            Read the full market report
          </LinkBody>
        </Link>
      )}
    </section>
  )
}
