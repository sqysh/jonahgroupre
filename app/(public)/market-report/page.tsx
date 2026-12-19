import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import LinkBody from '@/components/common/LinkBody'
import MarketComparisonTable from '@/components/listings/MarketComparisonTable'
import { getNorthShoreMarketStats } from '@/lib/actions/repliers/getTownMarketStats'
import { EILEEN, SITE_URL } from '@/lib/schema/eileen'
import { NORTH_SHORE_TOWNS_DATA } from '@/lib/schema/north-shore-towns'
import { describeMarket, describeNorthShore } from '@/lib/utils/market.utils'
import { toJsonLd } from '@/lib/utils/_shared.utils'

// The stats are cached for a day; rebuilding hourly keeps the "updated" date current and lets a
// render that caught Repliers down recover quickly
export const revalidate = 3600

const TOWN_SLUGS = Object.fromEntries(NORTH_SHORE_TOWNS_DATA.map((t) => [t.name, t.slug]))
const TITLE = 'North Shore Housing Market Report'

export async function generateMetadata(): Promise<Metadata> {
  const stats = await getNorthShoreMarketStats()
  const period = stats[0]?.periodLabel
  return {
    alternates: { canonical: '/market-report' },
    title: `North Shore MA Housing Market Report | Eileen Jonah, Century 21 North East`,
    description: `Median home prices, sales and days on market for Swampscott, Lynn, Marblehead, Salem, Peabody, Beverly, Danvers, Middleton, Nahant, Saugus and Revere${period ? `, ${period}` : ''}. From MLS PIN data, compiled by North Shore Realtor® Eileen Jonah.`
  }
}

export default async function MarketReportPage() {
  const stats = await getNorthShoreMarketStats()
  const facts = describeNorthShore(stats)
  const now = new Date()
  const updated = now.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/New_York'
  })

  // A Report by Eileen (the agent node in the root layout) so assistants can attribute the numbers
  const jsonLd = {
    __html: toJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Report',
          '@id': `${SITE_URL}/market-report#report`,
          url: `${SITE_URL}/market-report`,
          headline: `${TITLE}${stats[0] ? `, ${stats[0].periodLabel}` : ''}`,
          description: facts.join(' '),
          dateModified: now.toISOString(),
          author: { '@id': EILEEN.id },
          publisher: { '@id': EILEEN.office.id },
          isBasedOn: 'MLS Property Information Network, Inc. (MLS PIN)',
          spatialCoverage: NORTH_SHORE_TOWNS_DATA.map((town) => ({
            '@type': 'City',
            name: town.name,
            containedInPlace: { '@type': 'State', name: 'Massachusetts' }
          }))
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
            { '@type': 'ListItem', position: 2, name: TITLE, item: `${SITE_URL}/market-report` }
          ]
        }
      ]
    })
  }

  return (
    <div className="bg-bg-light dark:bg-bg-dark">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd} />

      <nav aria-label="Breadcrumb" className="max-w-3xl 990:max-w-247.5 xl:max-w-300 mx-auto px-3 pt-6">
        <ol className="flex items-center flex-wrap gap-1.5 text-xs text-muted-light dark:text-muted-dark">
          <li className="flex items-center gap-1.5">
            <Link href="/" className="hover:text-primary-light dark:hover:text-primary-dark transition-colors duration-200">
              <LinkBody>Home</LinkBody>
            </Link>
            <ChevronRight className="w-3 h-3" aria-hidden="true" />
          </li>
          <li className="text-text-light dark:text-text-dark font-medium" aria-current="page">
            Market Report
          </li>
        </ol>
      </nav>

      {/* Hero */}
      <div className="px-3 max-w-3xl 990:max-w-247.5 xl:max-w-300 mx-auto pt-10 sm:pt-16 pb-10">
        {stats[0] && (
          <p className="text-xs uppercase font-bold tracking-widest text-primary-light dark:text-primary-dark mb-4">
            {stats[0].periodLabel}
          </p>
        )}
        <h1 className="text-4xl sm:text-5xl font-bold text-text-light dark:text-text-dark mb-4 leading-tight max-w-2xl">
          {TITLE}
        </h1>
        <p className="text-base text-text2-light dark:text-text2-dark leading-relaxed max-w-2xl mb-4">
          How the housing market is moving in the 11 North Shore towns I serve, from MLS PIN sales
          data. Updated {updated}.
        </p>
        <p className="text-sm text-muted-light dark:text-muted-dark">
          By{' '}
          <Link href="/eileen-jonah" className="font-semibold text-primary-light dark:text-primary-dark hover:underline underline-offset-2">
            <LinkBody>{EILEEN.name}</LinkBody>
          </Link>
          , {EILEEN.jobTitle}, {EILEEN.office.name}
        </p>
      </div>

      {facts.length > 0 ? (
        <>
          {/* Key takeaways */}
          <section
            aria-labelledby="takeaways-heading"
            className="bg-surface-light dark:bg-surface-dark border-y border-border-light dark:border-border-dark"
          >
            <div className="max-w-3xl 990:max-w-247.5 xl:max-w-300 mx-auto px-3 py-12">
              <h2 id="takeaways-heading" className="text-2xl sm:text-3xl font-bold text-text-light dark:text-text-dark mb-6">
                Key takeaways
              </h2>
              <ul className="space-y-3 max-w-3xl">
                {facts.map((fact) => (
                  <li key={fact} className="flex gap-3 text-base text-text2-light dark:text-text2-dark leading-relaxed">
                    <span className="mt-2.5 w-1.5 h-1.5 shrink-0 bg-primary-light dark:bg-primary-dark" aria-hidden="true" />
                    {fact}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <div className="pt-16">
            <MarketComparisonTable stats={stats} slugs={TOWN_SLUGS} />
          </div>

          {/* Town by town */}
          <section aria-labelledby="towns-heading" className="max-w-3xl 990:max-w-247.5 xl:max-w-300 mx-auto px-3 pb-16">
            <h2 id="towns-heading" className="text-2xl sm:text-3xl font-bold text-text-light dark:text-text-dark mb-8">
              Town by town
            </h2>
            <div className="grid grid-cols-1 990:grid-cols-2 gap-x-12 gap-y-8">
              {stats.map((s) => (
                <div key={s.town}>
                  <h3 className="text-lg font-bold mb-2">
                    <Link
                      href={`/${TOWN_SLUGS[s.town]}-realtor`}
                      className="text-text-light dark:text-text-dark hover:text-primary-light dark:hover:text-primary-dark underline-offset-2 hover:underline"
                    >
                      <LinkBody>{s.town}</LinkBody>
                    </Link>
                  </h3>
                  <p className="text-sm text-text2-light dark:text-text2-dark leading-relaxed">{describeMarket(s)}</p>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : (
        <p className="max-w-3xl 990:max-w-247.5 xl:max-w-300 mx-auto px-3 pb-16 text-text2-light dark:text-text2-dark">
          The market numbers are updating. Check back shortly, or ask me for the latest figures
          for your town.
        </p>
      )}

      {/* CTA */}
      <div className="bg-surface-light dark:bg-surface-dark border-t border-border-light dark:border-border-dark">
        <div className="max-w-3xl 990:max-w-247.5 xl:max-w-300 mx-auto px-3 py-16 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-text-light dark:text-text-dark mb-3">
            What do these numbers mean for you?
          </h2>
          <p className="text-sm text-text2-light dark:text-text2-dark max-w-xl mx-auto mb-8 leading-relaxed">
            Town-wide medians only tell part of the story. I&apos;ll put together a free market
            analysis for your home, or walk you through what to expect in the towns you&apos;re
            searching.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href={`tel:${EILEEN.phone}`}
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary-light dark:bg-primary-dark text-white dark:text-bg-dark text-sm font-bold uppercase tracking-wide hover:bg-button-light dark:hover:bg-button-dark transition-colors duration-200"
            >
              Call {EILEEN.phoneDisplay}
            </a>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 border border-primary-light dark:border-primary-dark text-primary-light dark:text-primary-dark text-sm font-bold uppercase tracking-wide hover:bg-primary-light hover:text-white dark:hover:bg-primary-dark dark:hover:text-bg-dark transition-colors duration-200"
            >
              <LinkBody>Contact Eileen</LinkBody>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
