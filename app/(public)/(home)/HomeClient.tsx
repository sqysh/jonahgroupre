import HomeHero from './_components/HomeHero'
import HomeSearchWizard from './_components/HomeSearchWizard'
import FindAProperty from './_components/FindAProperty'
import ReviewsSection from '@/components/common/ReviewsSection'
import FaqSection from '@/components/common/FaqSection'
import WinterGuide from './_components/WinterGuide'
import { HOME_FAQS } from '@/lib/schema/faq'
import { HomeListing } from './homeListing'

export default function HomeClient({
  heroListing,
  listings,
  isEileens,
  northShoreCount
}: {
  heroListing: HomeListing | null
  listings: HomeListing[]
  isEileens: boolean
  northShoreCount: number | null
}) {
  return (
    <div className="min-h-screen w-full">
      <HomeHero listing={heroListing} />
      <HomeSearchWizard initialCount={northShoreCount} />
      {isEileens ? (
        <FindAProperty listings={listings} />
      ) : (
        <FindAProperty listings={listings} subtitle="Homes for sale across the North Shore" />
      )}
      <div className="scroll-reveal">
        <ReviewsSection />
      </div>
      <div className="scroll-reveal">
        <WinterGuide />
      </div>
      <div className="scroll-reveal">
        <FaqSection title="North Shore Real Estate FAQ" faqs={HOME_FAQS} />
      </div>
    </div>
  )
}
