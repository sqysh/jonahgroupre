import { Receipt, Shovel, ThermometerSnowflake, Users, Waves } from 'lucide-react'
import FaqSection from '@/components/common/FaqSection'
import Icicles from '@/components/snow/Icicles'
import { WINTER_FAQS } from '@/lib/schema/faq'

// Seasonal: winter advice for North Shore buyers and sellers, with the winter FAQs
// (also in the home page's FAQPage schema). Remove in spring along with WINTER_FAQS.
const TIPS = [
  {
    Icon: Users,
    title: 'Less competition',
    text: 'Fewer people house-hunt in January and February, so ready buyers often face less competition and more room to negotiate.'
  },
  {
    Icon: ThermometerSnowflake,
    title: 'See how it handles the cold',
    text: 'Winter shows how evenly a home heats, where the drafts are, and whether ice dams form along the roof edge.'
  },
  {
    Icon: Receipt,
    title: 'Ask for the heating bills',
    text: 'Many North Shore homes are older and heating costs vary widely. Ask the seller for a year of oil, gas or electric bills.'
  },
  {
    Icon: Waves,
    title: 'Check the flood map on the coast',
    text: 'Parts of the coast from Revere to Beverly sit in FEMA flood zones, which can mean required flood insurance. Check before you offer.'
  },
  {
    Icon: Shovel,
    title: 'Sellers: shovel, salt and show summer',
    text: 'Keep the walks clear for showings, the heat on and the lights bright, and include photos of the yard from the warmer months.'
  }
]

export default function WinterGuide() {
  return (
    <section aria-labelledby="winter-guide-heading" className="max-w-300 mx-auto px-3 pt-16">
      <h2
        id="winter-guide-heading"
        className="text-2xl sm:text-3xl font-bold uppercase text-text-light dark:text-text-dark mb-2"
      >
        Buying or selling on the North Shore in winter
      </h2>
      <div className="w-10 h-1 bg-primary-light dark:bg-primary-dark mb-4" aria-hidden="true" />
      <p className="text-text2-light dark:text-text2-dark max-w-2xl mb-10 leading-relaxed">
        The market slows down when the snow flies, but it doesn&apos;t stop. A few things are worth knowing if you&apos;re
        making a move this winter.
      </p>
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-8">
        {TIPS.map(({ Icon, title, text }) => (
          <li key={title} className="relative bg-surface-light dark:bg-surface-dark px-6 pt-12 pb-6">
            <Icicles seed={title} />
            <Icon className="w-6 h-6 mb-3 text-primary-light dark:text-primary-dark" aria-hidden="true" />
            <h3 className="font-semibold text-text-light dark:text-text-dark mb-2">{title}</h3>
            <p className="text-sm leading-relaxed text-text2-light dark:text-text2-dark">{text}</p>
          </li>
        ))}
      </ul>
      <FaqSection id="winter-faq-heading" title="Winter on the North Shore: FAQ" faqs={WINTER_FAQS} />
    </section>
  )
}
