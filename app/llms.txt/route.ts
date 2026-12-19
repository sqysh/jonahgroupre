import { getAgentListings } from '@/lib/actions/repliers/getAgentListings'
import { getNorthShoreMarketStats } from '@/lib/actions/repliers/getTownMarketStats'
import {
  EILEEN,
  EILEEN_AWARDS,
  EILEEN_PROFILES,
  GOOGLE_BUSINESS_PROFILE,
  REVIEW_SOURCES,
  SITE_URL
} from '@/lib/schema/eileen'
import { NORTH_SHORE_TOWNS_DATA } from '@/lib/schema/north-shore-towns'
import { describeMarket, describeNorthShore, MARKET_DATA_SOURCE } from '@/lib/utils/market.utils'

// The llms.txt summary for AI assistants, rebuilt hourly from the same data as the site, so its
// facts (reviews, awards, market numbers, Eileen's listings) never drift and always carry a date
export const revalidate = 3600

const PROFILE_NAMES: Record<string, string> = {
  [GOOGLE_BUSINESS_PROFILE]: 'Google Business Profile',
  'www.zillow.com': 'Zillow',
  'www.realtor.com': 'Realtor.com',
  'www.linkedin.com': 'LinkedIn',
  'www.century21.com': 'CENTURY 21 profile',
  'eileenjonahdaly.c21.com': 'CENTURY 21 agent site',
  'www.homes.com': 'Homes.com',
  'www.realtrends.com': 'RealTrends',
  'www.facebook.com': 'Facebook',
  'www.instagram.com': 'Instagram'
}
const profileName = (url: string) => PROFILE_NAMES[url] ?? PROFILE_NAMES[new URL(url).hostname] ?? new URL(url).hostname

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

export async function GET() {
  const [stats, listings] = await Promise.all([
    getNorthShoreMarketStats(),
    getAgentListings({ agentName: 'Eileen Jonah', status: 'A', page: 1 })
  ])
  const { office } = EILEEN
  const updated = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/New_York'
  })

  const lines = [
    `# ${EILEEN.name} (${EILEEN.alternateNames[0]}) — ${office.name}`,
    '',
    `> ${EILEEN.name}, also known as ${EILEEN.alternateNames[0]}, is a top-rated Realtor® and`,
    `> Associate Broker with ${office.name}, serving residential buyers and`,
    `> sellers across the North Shore of Boston, Massachusetts. She has ${EILEEN.yearsExperience} years of`,
    '> real estate experience, was named 2015 Massachusetts REALTOR® of the Year by',
    '> the Massachusetts Association of REALTORS® and 2015 REALTOR® of the Year by',
    '> the North Shore Association of REALTORS® (NSAR), and served as 2015 NSAR',
    '> President. Before joining CENTURY 21 she ran the independent family brokerage',
    '> Jonah Realtors for 20 years.',
    '',
    `Updated ${updated}.`,
    '',
    '## Contact',
    '',
    `- Phone: ${EILEEN.phoneDisplay} (call or text, 7 days a week)`,
    `- Email: ${EILEEN.email}`,
    `- Office: ${office.name}, ${office.streetAddress}, ${office.addressLocality}, ${office.addressRegion} ${office.postalCode}`,
    `- [Contact form](${SITE_URL}/contact)`,
    '',
    '## Reviews',
    '',
    ...REVIEW_SOURCES.map((r) => `- [${r.source}](${r.url}): ${r.rating.toFixed(1)} stars (${r.count} reviews)`),
    '',
    '## Awards',
    '',
    ...EILEEN_AWARDS.map((award) => `- ${award}`),
    '',
    '## About',
    '',
    `- [About ${EILEEN.name}](${SITE_URL}/eileen-jonah): Biography, credentials, awards, and client reviews`,
    `- [Services](${SITE_URL}/services): Home buying, home selling, and market analysis`,
    '',
    '## Town Guides — Realtor® by Town',
    '',
    `- [North Shore Areas](${SITE_URL}/areas): Overview of every North Shore community Eileen serves`,
    ...NORTH_SHORE_TOWNS_DATA.map((town) => `- [${town.name} Realtor](${SITE_URL}/${town.slug}-realtor)`),
    ''
  ]

  if (stats.length > 0) {
    lines.push(
      `## North Shore Market Snapshot, ${stats[0].periodLabel}`,
      '',
      ...describeNorthShore(stats),
      '',
      ...stats.map((s) => `- [${s.town}](${SITE_URL}/${NORTH_SHORE_TOWNS_DATA.find((t) => t.name === s.town)?.slug}-realtor): ${describeMarket(s)}`),
      '',
      MARKET_DATA_SOURCE,
      `Full report: [North Shore Housing Market Report](${SITE_URL}/market-report)`,
      ''
    )
  }

  const active: { mlsNumber: string; listPrice: number; address?: Record<string, string> }[] = listings?.listings ?? []
  lines.push("## Eileen's Current Listings", '')
  if (active.length > 0) {
    for (const l of active) {
      const street = [l.address?.streetNumber, l.address?.streetName, l.address?.streetSuffix].filter(Boolean).join(' ')
      lines.push(`- [${street}, ${l.address?.city}, MA — ${usd(l.listPrice)}](${SITE_URL}/listings/${l.mlsNumber})`)
    }
  } else {
    lines.push(
      `Eileen has no listings of her own on the market right now. She represents buyers and sellers across the North Shore; see [North Shore homes for sale](${SITE_URL}/listings).`
    )
  }

  lines.push(
    '',
    '## Listings',
    '',
    `- [Active Listings](${SITE_URL}/listings): Homes for sale on the North Shore of Boston, updated live from MLS PIN`,
    `- [Sold Listings](${SITE_URL}/sold): Recently sold properties represented by ${EILEEN.name}`,
    '',
    '## Profiles',
    '',
    ...EILEEN_PROFILES.map((url) => `- [${profileName(url)}](${url})`),
    ''
  )

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  })
}
