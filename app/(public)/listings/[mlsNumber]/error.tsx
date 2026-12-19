'use client'

import Link from 'next/link'
import { RotateCw } from 'lucide-react'
import LinkBody from '@/components/common/LinkBody'

// Shown when Repliers can't be reached while a listing renders. Cached listings keep their last
// good page, so this only appears for one nobody has opened in the past hour
export default function ListingError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="px-3 max-w-3xl mx-auto py-24 text-center">
      {/* generateMetadata failed too, so the tab would otherwise show the bare URL */}
      <title>Listing Unavailable | Eileen Jonah, Century 21 North East</title>
      <p className="text-xs uppercase font-bold tracking-widest text-primary-light dark:text-primary-dark mb-4">
        Listing unavailable
      </p>
      <h1 className="text-3xl sm:text-4xl font-bold text-text-light dark:text-text-dark mb-4 leading-tight">
        We couldn&apos;t load this home right now
      </h1>
      <p className="text-base text-text2-light dark:text-text2-dark leading-relaxed mb-8">
        The MLS listing service isn&apos;t responding. Try again in a moment, or browse other homes
        for sale.
      </p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          onClick={() => retry()}
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary-light dark:bg-primary-dark text-white dark:text-bg-dark text-sm font-bold uppercase tracking-wide hover:bg-button-light dark:hover:bg-button-dark transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-light dark:focus-visible:ring-primary-dark focus-visible:ring-offset-2"
        >
          <RotateCw className="w-4 h-4" aria-hidden="true" />
          Try again
        </button>
        <Link
          href="/listings"
          className="inline-flex items-center gap-2 px-6 py-3 border border-primary-light dark:border-primary-dark text-primary-light dark:text-primary-dark text-sm font-bold uppercase tracking-wide hover:bg-primary-light hover:text-white dark:hover:bg-primary-dark dark:hover:text-bg-dark transition-colors duration-200"
        >
          <LinkBody>Browse listings</LinkBody>
        </Link>
      </div>
    </div>
  )
}
