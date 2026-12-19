'use client'

import Link from 'next/link'
import LinkBody from '@/components/common/LinkBody'
import { underline } from '../../../../components/common/styles'
import { HomeListing } from '../homeListing'
import HorizontalScrollCards from './HorizontalScrollCards'
import Icicles from '@/components/snow/Icicles'

const FindAProperty = ({
  listings,
  subtitle = 'Your Perfect Home Awaits'
}: {
  listings: HomeListing[]
  subtitle?: string
}) => {
  if (listings.length === 0) {
    return (
      <div className="pt-16 pb-20 sm:pt-24 sm:pb-36">
        <div className="max-w-300 mx-auto w-full px-3">
          {/* Header */}
          <div className={`pb-4 relative ${underline} mb-12`}>
            <h2 className="text-3xl mb-1 uppercase font-semibold text-text-light dark:text-text-dark">
              Find a Property
            </h2>
            <p className="uppercase font-normal text-muted-light dark:text-muted-dark text-sm">
              {subtitle}
            </p>
          </div>

          {/* Empty State */}
          <div className="bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark p-12 text-center">
            <p className="text-text-light dark:text-text-dark text-lg font-medium mb-3">
              No listings available at this time.
            </p>
            <p className="text-muted-light dark:text-muted-dark text-base mb-8">
              Please check back soon or contact Eileen for more information.
            </p>
            <div className="transition-transform duration-200 hover:scale-105 active:scale-95">
              <a
                href="tel:7817187665"
                className="inline-block bg-primary-light dark:bg-primary-dark text-white dark:text-bg-dark font-bold uppercase text-sm px-6 py-3 hover:bg-button-light dark:hover:bg-button-dark transition-colors duration-200 w-fit"
              >
                Contact Eileen
              </a>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="pt-16 pb-20 sm:pt-24 sm:pb-36">
      <div className="max-w-300 mx-auto w-full px-3">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-12 gap-8">
          {/* Title */}
          <div className={`pb-4 relative ${underline} scroll-reveal`}>
            <h2 className="text-3xl mb-1 uppercase font-semibold text-text-light dark:text-text-dark">
              Find a Property
            </h2>
            <p className="uppercase font-normal text-muted-light dark:text-muted-dark text-sm">
              {subtitle}
            </p>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3 scroll-reveal scroll-reveal-late">
            <div className="transition-transform duration-200 hover:scale-105 active:scale-95">
              <Link
                href="/listings?page=1&county=Essex"
                className="relative bg-button-light dark:bg-button-dark text-white dark:text-bg-dark text-sm font-semibold uppercase px-6 py-2.5 hover:bg-primary-light dark:hover:bg-primary-dark transition-colors duration-200"
              >
                <Icicles seed="view-all" small />
                <LinkBody>View All</LinkBody>
              </Link>
            </div>
          </div>
        </div>

        {/* Carousel */}
        <div className="scroll-reveal scroll-reveal-late">
          <HorizontalScrollCards items={listings} />
        </div>
      </div>
    </div>
  )
}

export default FindAProperty
