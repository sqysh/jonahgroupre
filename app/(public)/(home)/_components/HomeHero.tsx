'use client'

import SqFtBedroomsAndBathroomsBox from './SqFtBedroomsAndBathroomsBox'
import useVideo from '@/lib/hooks/useVideo'
import Video from '../../../../components/common/Video'
import Picture from '@/components/common/Picture'
import Link from 'next/link'
import LinkBody, { LinkPendingOverlay } from '@/components/common/LinkBody'
import { addCommas } from '@/lib/utils/_shared.utils'
import { MapPin } from 'lucide-react'
import { HomeListing } from '../homeListing'
import Icicles from '@/components/snow/Icicles'
import Frost from '@/components/snow/Frost'

export default function HomeHero({ listing }: { listing: HomeListing | null }) {
  const { videoRef } = useVideo()

  const noListings = !listing || Object.keys(listing).length === 0

  const fullAddress = listing
    ? [listing?.address?.streetNumber, listing?.address?.streetName, listing?.address?.streetSuffix]
        .filter(Boolean)
        .join(' ')
    : ''

  const cityState = listing
    ? `${listing?.address?.city}, ${listing?.address?.state?.substring(0, 2).toUpperCase()}`
    : ''

  return (
    <div className="relative w-full h-105 xs:h-120 sm:h-125 max-h-[max(20rem,calc(100svh-5rem))] overflow-hidden">
      {/* Media drifts slower than the page (parallax) and settles from a slight zoom on load */}
      <div className="absolute inset-0 parallax-hero-media">
        <div className="absolute inset-0 hero-settle">
          {/* Real image instead of a video poster so it's preloaded, sized per device, and paints as LCP */}
          <Picture
            src="/images/home-banner-poster.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover z-0"
            priority={true}
          />
          <Video videoRef={videoRef} src="/videos/home-banner-video.mp4" />
        </div>
      </div>

      {/* Overlay */}
      <div className="absolute inset-0 z-10 bg-black/50 animate-fade-in motion-reduce:animate-none" />
      {/* Deepens as the hero scrolls away */}
      <div
        className="absolute inset-0 z-10 bg-black opacity-0 pointer-events-none parallax-hero-shade"
        aria-hidden="true"
      />

      {!noListings ? (
        <div className="absolute inset-0 z-20 flex flex-col justify-center px-3 sm:px-4 parallax-hero-content">
          <div className="max-w-300 mx-auto w-full flex flex-col">
            <Link href={`/listings/${listing?.mlsNumber}`} className="w-full cursor-pointer">
              {/* Top Content Box */}
              <div className="text-white animate-fade-down [animation-delay:300ms] motion-reduce:animate-none">
                <div className="relative isolate bg-black/60 backdrop-blur-sm px-4 py-3 sm:px-6 sm:py-4 w-full sm:w-fit">
                  <Frost />
                  <LinkPendingOverlay />
                  <h1 className="text-xs sm:text-sm uppercase tracking-widest font-semibold text-primary-dark mb-2">
                    Eileen Jonah · North Shore of Boston Realtor®
                  </h1>

                  {/* Mobile title */}
                  <h2 className="text-[22px] leading-tight font-semibold mb-2 sm:hidden">
                    {listing?.details?.style || listing?.class}
                  </h2>

                  {/* Desktop title */}
                  <h2 className="text-[32px] font-semibold mb-3 hidden sm:block duration-200 hover:text-primary-dark">
                    {listing?.details?.style || listing?.class} {fullAddress} {cityState}
                  </h2>

                  <div className="flex flex-col gap-y-2 md:flex-row md:items-end md:justify-between md:gap-0">
                    {/* Price */}
                    <div className="flex items-center gap-2 sm:mr-28">
                      <h3 className="font-bold text-xl sm:text-2xl leading-6">
                        ${addCommas(listing?.listPrice)}
                      </h3>
                      <p className="font-normal px-2 py-0.5 bg-primary-light dark:bg-primary-dark text-white dark:text-bg-dark text-xs sm:text-sm">
                        {listing?.type === 'Sale' ? 'For Sale' : 'For Rent'}
                      </p>
                    </div>

                    {/* Address */}
                    <div className="flex items-center gap-2">
                      <MapPin className="text-primary-dark w-3 h-3 shrink-0" />
                      <p className="text-xs sm:text-sm font-normal leading-tight">
                        {listing?.details?.style || listing?.class} {fullAddress}{' '}
                        {listing?.address?.city}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Content Box */}
              <div className="text-white w-full animate-fade-up [animation-delay:480ms] motion-reduce:animate-none">
                <div className="bg-white/80 px-4 py-2.5 sm:px-6 sm:py-3 w-full md:w-fit">
                  <SqFtBedroomsAndBathroomsBox
                    sqFt={listing?.details?.sqft || ''}
                    bedrooms={Number(listing?.details?.numBedrooms) || 0}
                    bathrooms={Number(listing?.details?.numBathrooms) || 0}
                    iconColor="text-zinc-700"
                  />
                </div>
              </div>
            </Link>
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="absolute inset-0 z-20 flex flex-col justify-center px-3 sm:px-4 parallax-hero-content">
          <div className="max-w-300 mx-auto w-full flex flex-col">
            <div className="text-white animate-fade-down [animation-delay:300ms] motion-reduce:animate-none">
              <div className="relative isolate bg-black/60 backdrop-blur-sm px-4 py-6 sm:px-6 sm:py-8 w-full sm:w-fit">
                <Frost />
                <h1 className="text-[22px] leading-tight font-semibold mb-3 sm:text-[32px] sm:mb-4">
                  Eileen Jonah, North Shore of Boston Realtor®
                </h1>

                <p className="text-border-light text-xs sm:text-sm mb-5 sm:mb-6 max-w-70 sm:max-w-md leading-relaxed">
                  25 years helping buyers and sellers across the North Shore. Contact Eileen to
                  learn about homes for sale in Swampscott, Lynn, Marblehead, Salem, and beyond.
                </p>

                <div>
                  <Link
                    href="/contact"
                    className="relative inline-block bg-primary-light dark:bg-primary-dark text-white dark:text-bg-dark font-bold uppercase text-xs sm:text-sm px-5 py-2.5 sm:px-6 sm:py-3 hover:bg-button-light dark:hover:bg-button-dark transition-colors duration-200"
                  >
                    <Icicles seed="hero-contact" small />
                    <LinkBody>Contact Eileen</LinkBody>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
