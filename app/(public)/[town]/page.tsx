import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getListings } from '@/lib/actions/repliers/getListings'
import { getTownMarketStats } from '@/lib/actions/repliers/getTownMarketStats'
import { NORTH_SHORE_TOWNS_DATA } from '@/lib/schema/north-shore-towns'
import TownClient from './TownClient'
import { toListingCard } from '@/components/listings/listingCard'
import { faqJsonLd, townFaqs } from '@/lib/schema/faq'
import { SITE_URL } from '@/lib/schema/eileen'
import { toJsonLd } from '@/lib/utils/_shared.utils'

// Pre-render every town at build time — /swampscott-realtor, /lynn-realtor, etc.
export async function generateStaticParams() {
  return NORTH_SHORE_TOWNS_DATA.map((town) => ({
    town: `${town.slug}-realtor`
  }))
}

// Any other single-segment path 404s without rendering. This route sits at the site root, so
// every bot probe (/wp-admin, /.env, …) used to render it just to reach notFound()
export const dynamicParams = false

function findTown(townParam: string) {
  const slug = townParam.replace(/-realtor$/, '')
  return NORTH_SHORE_TOWNS_DATA.find((t) => t.slug === slug)
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ town: string }>
}): Promise<Metadata> {
  const { town: townParam } = await params
  const town = findTown(townParam)

  if (!town) return { title: 'Not Found' }

  return {
    alternates: { canonical: `/${town.slug}-realtor` },
    title: `${town.name} MA Realtor® | Eileen Jonah, Century 21 North East`,
    description: `Looking for a ${town.name}, MA Realtor®? Eileen Jonah is a 2015 Massachusetts REALTOR® of the Year with 25 years of experience helping buyers and sellers in ${town.name} and across the North Shore of Boston, Massachusetts.`
  }
}

export default async function TownPage({ params }: { params: Promise<{ town: string }> }) {
  const { town: townParam } = await params
  const town = findTown(townParam)

  if (!town) notFound()

  const [listings, marketStats] = await Promise.all([
    getListings({
      city: town.name,
      standardStatus: 'Active',
      page: 1,
      resultsPerPage: 12
    }),
    getTownMarketStats(town.name)
  ])

  const faqs = townFaqs(town, marketStats)
  const breadcrumbJsonLd = {
    __html: toJsonLd({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'North Shore Areas', item: `${SITE_URL}/areas` },
        {
          '@type': 'ListItem',
          position: 3,
          name: `${town.name} Realtor`,
          item: `${SITE_URL}/${town.slug}-realtor`
        }
      ]
    })
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={faqJsonLd(faqs)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={breadcrumbJsonLd} />
      <TownClient
        town={town}
        listings={(listings?.listings ?? []).map(toListingCard)}
        faqs={faqs}
        marketStats={marketStats}
      />
    </>
  )
}
