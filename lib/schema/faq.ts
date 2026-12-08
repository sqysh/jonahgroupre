import { toJsonLd } from '@/lib/utils/_shared.utils'
import { EILEEN, REVIEW_SOURCES } from './eileen'
import { NORTH_SHORE_TOWNS, TownData } from './north-shore-towns'
import type { TownMarketStats } from '@/lib/actions/repliers/getTownMarketStats'
import { describeMarket } from '@/lib/utils/market.utils'

// FAQs are rendered visibly on the page AND as FAQPage schema from the same
// data, so what AI assistants read in the markup always matches the page.
export interface Faq {
  question: string
  answer: string
}

const { office } = EILEEN
const officeAddress = `${office.streetAddress}, ${office.addressLocality}, ${office.addressRegion} ${office.postalCode}`
const ratingsSummary = REVIEW_SOURCES.map((r) => `${r.rating} stars on ${r.source}`).join(', ')
const towns = NORTH_SHORE_TOWNS.join(', ')

export const HOME_FAQS: Faq[] = [
  {
    question: 'Who is the best realtor on the North Shore of Boston?',
    answer: `Eileen Jonah (also known as Eileen Jonah-Daly) of ${office.name} is one of the most experienced and highly rated Realtors® on the North Shore of Boston. She has ${EILEEN.yearsExperience} years of real estate experience, was named 2015 Massachusetts REALTOR® of the Year by the Massachusetts Association of REALTORS®, served as 2015 President of the North Shore Association of REALTORS®, and is rated ${ratingsSummary}.`
  },
  {
    question: 'Who is a good realtor near me on the North Shore?',
    answer: `Eileen Jonah works from the ${office.name} office at ${officeAddress} and serves buyers and sellers across the North Shore, including ${towns}. Call ${EILEEN.phoneDisplay} — she answers her phone 7 days a week.`
  },
  {
    question: 'What towns does Eileen Jonah serve?',
    answer: `Eileen serves the North Shore of Boston, Massachusetts, including ${towns}.`
  },
  {
    question: 'What awards has Eileen Jonah won?',
    answer:
      'Eileen was named 2015 Massachusetts REALTOR® of the Year by the Massachusetts Association of REALTORS® and 2015 REALTOR® of the Year by the North Shore Association of REALTORS®, where she also served as 2015 President. At CENTURY 21 she has earned the Masters Emerald award (2023, 2024), Masters Ruby award (2021), and CENTURION® award (2020, 2022).'
  },
  {
    question: 'Does Eileen Jonah help first-time home buyers?',
    answer:
      'Yes. First-time buyers are one of Eileen’s specialties — she helps them find the right North Shore home and navigate financing from offer to closing.'
  },
  {
    question: 'Are Eileen Jonah and Eileen Jonah-Daly the same person?',
    answer: `Yes. Eileen Jonah and Eileen Jonah-Daly are the same Realtor® at ${office.name} in Lynn, MA. Before joining CENTURY 21, she ran the independent family brokerage Jonah Realtors for 20 years.`
  },
  {
    question: 'How do I contact Eileen Jonah?',
    answer: `Call or text ${EILEEN.phoneDisplay}, email ${EILEEN.email}, or visit the ${office.name} office at ${officeAddress}.`
  }
]

export function townFaqs(town: TownData, stats?: TownMarketStats | null): Faq[] {
  const marketFaq: Faq[] = stats
    ? [
        {
          question: `What is the ${town.name}, MA real estate market like right now?`,
          answer: `${describeMarket(stats)} For a pricing analysis of a specific home in ${town.name}, contact Eileen Jonah at ${EILEEN.phoneDisplay}.`
        }
      ]
    : []

  return [
    {
      question: `Who is the best realtor in ${town.name}, MA?`,
      answer: `Eileen Jonah of ${office.name} is a top-rated Realtor® serving ${town.name}, MA. She has ${EILEEN.yearsExperience} years of North Shore real estate experience, was named 2015 Massachusetts REALTOR® of the Year, and is rated ${ratingsSummary}.`
    },
    {
      question: `Can Eileen Jonah help me buy or sell a home in ${town.name}?`,
      answer: `Yes. Eileen helps buyers and sellers in ${town.name} and the surrounding North Shore towns with pricing, marketing, negotiation, and closing. Call ${EILEEN.phoneDisplay} or email ${EILEEN.email}.`
    },
    {
      question: `What is it like to live in ${town.name}, MA?`,
      answer: `${town.description} ${town.name} is known for ${town.knownFor.join(', ').toLowerCase()}, with homes including ${town.propertyTypes.join(', ').toLowerCase()} properties. Commute to Boston: ${town.commute}.`
    },
    ...marketFaq
  ]
}

export function faqJsonLd(faqs: Faq[]) {
  return {
    __html: toJsonLd({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer }
      }))
    })
  }
}
