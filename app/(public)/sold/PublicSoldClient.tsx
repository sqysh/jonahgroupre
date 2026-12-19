'use client'

import Link from 'next/link'
import LinkBody from '@/components/common/LinkBody'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowRight } from 'lucide-react'
import ListingsPropertyCard from '@/components/listings/ListingsPropertyCard'
import { ListingCardData } from '@/components/listings/listingCard'

interface SoldData {
  listings: ListingCardData[]
  count: number
  page: number
  numPages: number
}

export function PublicSoldClient({ data }: { data: SoldData | null }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const listings = data?.listings ?? []

  const handlePageChange = (newPage: number) => {
    const current = new URLSearchParams(Array.from(searchParams.entries()))
    current.set('page', newPage.toString())
    router.push(`/sold?${current.toString()}`)
    router.refresh()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const pageButtonClass =
    'px-3 sm:px-5 py-2.5 border border-border-light dark:border-border-dark bg-bg-light dark:bg-bg-dark text-text-light dark:text-text-dark text-sm font-semibold uppercase hover:border-primary-light dark:hover:border-primary-dark hover:text-primary-light dark:hover:text-primary-dark transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-light dark:focus-visible:ring-primary-dark'

  return (
    <div className="min-h-screen bg-bg-light dark:bg-bg-dark">
      {/* Header */}
      <div className="bg-surface-light dark:bg-surface-dark border-b border-border-light dark:border-border-dark">
        <div className="max-w-300 mx-auto px-4 sm:px-6 py-8">
          <h1 className="text-2xl sm:text-3xl font-bold uppercase text-text-light dark:text-text-dark mb-1">
            Sold Properties
          </h1>
          <div
            className="w-10 h-1 bg-primary-light dark:bg-primary-dark mt-3 mb-4"
            aria-hidden="true"
          />
          <p className="text-sm text-muted-light dark:text-muted-dark">
            Homes Eileen Jonah has recently sold across the North Shore of Boston
            {data && data.count > 0 && <> · {data.count.toLocaleString()} sold</>}
          </p>
        </div>
      </div>

      {/* Listings Grid */}
      <div className="max-w-300 mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {listings.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-light dark:text-muted-dark text-base mb-4">
              {data ? 'No sold properties to show right now.' : 'Sold properties could not be loaded. Please try again shortly.'}
            </p>
            <Link
              href="/listings"
              className="text-sm font-semibold uppercase text-primary-light dark:text-primary-dark hover:underline focus-visible:outline-none focus-visible:underline"
            >
              <LinkBody>Browse active listings</LinkBody>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 min-[600px]:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing, index) => (
              <ListingsPropertyCard key={listing.mlsNumber} property={listing} index={index} sold />
            ))}
          </div>
        )}

        {/* Pagination */}
        {data && data.numPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-2">
            <button
              onClick={() => handlePageChange(data.page - 1)}
              disabled={data.page === 1}
              aria-label="Previous page"
              className={pageButtonClass}
            >
              Previous
            </button>

            <div className="px-3 sm:px-5 py-2.5 bg-primary-light dark:bg-primary-dark text-white dark:text-bg-dark text-sm font-bold whitespace-nowrap">
              {data.page} / {data.numPages.toLocaleString()}
            </div>

            <button
              onClick={() => handlePageChange(data.page + 1)}
              disabled={data.page === data.numPages}
              aria-label="Next page"
              className={pageButtonClass}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Seller CTA */}
      <div className="bg-surface-light dark:bg-surface-dark border-t border-border-light dark:border-border-dark">
        <div className="max-w-300 mx-auto px-4 sm:px-6 py-16 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-text-light dark:text-text-dark mb-3">
            Thinking About Selling?
          </h2>
          <p className="text-sm text-muted-light dark:text-muted-dark max-w-xl mx-auto mb-8">
            Find out what your North Shore home is worth. Eileen will prepare a free market
            analysis based on recent sales in your neighborhood.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary-light dark:bg-primary-dark text-white dark:text-bg-dark text-sm font-bold uppercase tracking-wide hover:bg-button-light dark:hover:bg-button-dark transition-colors duration-200"
          >
            <LinkBody rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}>
              Get a Free Home Valuation
            </LinkBody>
          </Link>
        </div>
      </div>
    </div>
  )
}
