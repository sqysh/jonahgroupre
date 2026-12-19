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

// Seasonal: shown in the winter guide on the home page and merged into its FAQPage
// schema. Remove in spring along with WinterGuide.
export const WINTER_FAQS: Faq[] = [
  {
    question: 'Is winter a good time to buy a home on the North Shore?',
    answer:
      'It can be. Fewer people house-hunt in the cold months, so buyers who are ready often face less competition and more room to negotiate, and the sellers who list in winter tend to be motivated. There are usually fewer homes to choose from, so it helps to be pre-approved and ready to move when the right one comes up.'
  },
  {
    question: 'What should I look for when buying a North Shore home in winter?',
    answer:
      'Winter shows you how a house handles the cold. Check how evenly it heats and how old the heating system is, feel for drafts at windows and doors, look for ice dams and icicles along the roof edge (a sign of heat escaping into the attic), and ask the seller for a year of heating bills. Many North Shore homes are older, so a thorough home inspection matters.'
  },
  {
    question: 'Do coastal North Shore homes need flood insurance?',
    answer:
      'Some do. Parts of the coast from Revere to Beverly fall in FEMA flood zones, and lenders require flood insurance for homes with federally backed mortgages in high-risk zones. Check the FEMA flood map for any coastal home before you make an offer, and get an insurance quote early.'
  },
  {
    question: 'How do I sell my home in the winter?',
    answer: `Keep the walkways and driveway shoveled and salted for showings, keep the heat on and the lights bright, and include photos of the yard and garden from the warmer months. Pricing right matters even more in winter, when buyers are fewer but serious. Eileen Jonah can walk you through it: call ${EILEEN.phoneDisplay}.`
  },
  {
    question: 'What should I plan for when moving in winter?',
    answer:
      'Leave room in the schedule for a snowstorm, have the walks and driveway cleared before the movers arrive, and keep the utilities on at both homes through moving day. Many North Shore towns ban street parking during declared snow emergencies, which can affect where a moving truck can park.'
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
