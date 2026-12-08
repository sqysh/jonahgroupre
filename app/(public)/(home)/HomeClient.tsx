import HomeHero from './_components/HomeHero'
import PropertySearch from './_components/PropertySearch'
import FindAProperty from './_components/FindAProperty'
import { RepliersResponse } from '@/lib/actions/repliers/getListings'
import ReviewsSection from '@/components/common/ReviewsSection'
import FaqSection from '@/components/common/FaqSection'
import { HOME_FAQS } from '@/lib/schema/faq'

export default function HomeClient({
  agentListings,
  allListings
}: {
  agentListings: any
  allListings: RepliersResponse | null
}) {
  const eileenListings = agentListings?.listings ?? []

  return (
    <div className="min-h-screen w-full">
      <HomeHero listing={agentListings?.listings[0]} />
      <PropertySearch />
      {eileenListings.length > 0 ? (
        <FindAProperty listings={eileenListings} />
      ) : (
        <FindAProperty
          listings={allListings?.listings ?? []}
          subtitle="Homes for sale across the North Shore"
        />
      )}
      <ReviewsSection />
      <FaqSection title="North Shore Real Estate FAQ" faqs={HOME_FAQS} />
    </div>
  )
}
