'use client'

import React from 'react'
import Picture from '../../../../components/common/Picture'
import Link from 'next/link'
import { LinkPendingOverlay } from '@/components/common/LinkBody'
import Icicles from '@/components/snow/Icicles'
import PropertyCardBottomBox from '../../../../components/listings/PropertyCardBottomBox'
import { addCommas } from '@/lib/utils/_shared.utils'
import { MapPin, Tag, Calendar, User } from 'lucide-react'
import { HomeListing } from '../homeListing'
import usePageLoaded from '@/lib/hooks/usePageLoaded'

interface HorizontalScrollCardsProps {
  items: HomeListing[]
  title?: string
}

const HorizontalScrollCards: React.FC<HorizontalScrollCardsProps> = ({ items, title }) => {
  // Cards sit below the hero; fetch their photos after the page loads
  const pageLoaded = usePageLoaded()

  return (
    <div className="w-full max-w-300 mx-auto">
      {title && (
        <h2 className="text-3xl font-bold text-text-light dark:text-text-dark mb-8">{title}</h2>
      )}

      {/* Horizontal Scroll Container */}
      {/* Top padding gives the snow drifting on the cards room inside this scroller, which clips it; the negative margin keeps the cards where they were */}
      <div className="overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-3 px-3 scroll-px-3 -mt-3">
        <div className="flex gap-4 pt-5 pb-4">
          {items?.map((property, index) => {
            const fullAddress = [
              property?.address?.streetNumber,
              property?.address?.streetName,
              property?.address?.streetSuffix
            ]
              .filter(Boolean)
              .join(' ')
            const brokerage = property?.brokerage

            return (
              <Link
                key={property.mlsNumber}
                href={`/listings/${property?.mlsNumber}`}
                className="relative carousel-focus shrink-0 snap-start w-[calc(100vw-3rem)] max-w-87.5 sm:w-100 sm:max-w-none h-162.5 bg-surface-light dark:bg-surface-dark shadow-md hover:shadow-xl transition-shadow duration-300 flex flex-col"
              >
                <Icicles seed={String(property.mlsNumber)} />
                {/* Image Section */}
                <div className="relative w-full h-64 shrink-0 bg-surface2-light dark:bg-surface2-dark">
                  <LinkPendingOverlay />
                  {property?.images && property.images.length > 0 ? (
                    <>
                      {pageLoaded && (
                        <Picture
                          className="w-full h-full object-cover"
                          src={`https://cdn.repliers.io/${property.images[0]}`}
                          alt={property?.mlsNumber || 'Property Image'}
                          sizes="(min-width: 640px) 400px, 350px"
                          priority={false}
                        />
                      )}
                      <div className="absolute top-4 left-4 flex flex-col gap-2">
                        <div className="bg-primary-light dark:bg-primary-dark text-white dark:text-bg-dark px-3 py-1 text-xs font-semibold">
                          {property?.type === 'Sale' ? 'For Sale' : 'For Rent'}
                        </div>
                      </div>
                      {property?.photoCount && (
                        <div className="absolute bottom-4 right-4 bg-black/70 text-white px-3 py-1 text-xs">
                          {property.photoCount} Photos
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="w-full h-full bg-surface2-light dark:bg-surface2-dark flex items-center justify-center">
                      <div className="text-center">
                        <svg
                          className="w-16 h-16 mx-auto mb-2 text-muted-light dark:text-muted-dark"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        <p className="text-muted-light dark:text-muted-dark text-sm font-medium">
                          No Images Available
                        </p>
                      </div>
                      <div className="absolute top-4 left-4">
                        <div className="bg-primary-light dark:bg-primary-dark text-white dark:text-bg-dark px-3 py-1 text-xs font-semibold">
                          {property?.type === 'Sale' ? 'For Sale' : 'For Rent'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Details Section */}
                <div className="p-4 flex-1 flex flex-col">
                  <div className="mb-3">
                    <h3 className="font-poppins-medium text-xl tracking-tight text-text-light dark:text-text-dark mb-2 hover:text-primary-light dark:hover:text-primary-dark duration-200 line-clamp-2">
                      {property?.details?.style === 'Other'
                        ? property?.details?.propertyType
                        : property?.details?.style || property?.class}{' '}
                      in {property?.address?.city}
                    </h3>
                    <div className="flex items-baseline mb-3">
                      <span className="font-bold text-primary-light dark:text-primary-dark mr-2 text-xs">
                        Start From
                      </span>
                      <p className="font-poppins-bold text-2xl text-text-light dark:text-text-dark">
                        ${addCommas(property?.listPrice)}
                      </p>
                    </div>
                  </div>

                  {/* Address */}
                  <div className="flex items-start gap-2 mb-3">
                    <MapPin className="w-4 h-4 text-primary-light dark:text-primary-dark mt-0.5 shrink-0" />
                    <p className="text-text2-light dark:text-text2-dark text-sm line-clamp-2">
                      {fullAddress}, {property?.address?.city}, {property?.address?.state}{' '}
                      {property?.address?.zip}
                    </p>
                  </div>

                  {/* Property Type */}
                  {property?.details?.propertyType && (
                    <div className="flex items-center gap-2 mb-2">
                      <Tag className="w-4 h-4 text-primary-light dark:text-primary-dark" />
                      <p className="text-text2-light dark:text-text2-dark text-sm">
                        {property.details.propertyType}
                      </p>
                    </div>
                  )}

                  {/* Agent Info */}
                  {property?.agentName && (
                    <div className="flex items-center gap-2 mb-2">
                      <User className="w-4 h-4 text-primary-light dark:text-primary-dark" />
                      <p className="text-text2-light dark:text-text2-dark text-sm">
                        {property.agentName}
                      </p>
                    </div>
                  )}

                  {/* Year Built */}
                  {property?.details?.yearBuilt && (
                    <div className="flex items-center gap-2 mb-3">
                      <Calendar className="w-4 h-4 text-primary-light dark:text-primary-dark" />
                      <p className="text-text2-light dark:text-text2-dark text-sm">
                        Built in {property.details.yearBuilt}
                      </p>
                    </div>
                  )}

                  {/* Description Preview */}
                  {property?.details?.description && (
                    <p className="text-text2-light dark:text-text2-dark text-sm line-clamp-2 mb-4">
                      {property.details.description}
                    </p>
                  )}

                  <div className="flex-1" />

                  {/* MLS display rules require crediting the listing brokerage */}
                  {brokerage && (
                    <p className="text-xs text-muted-light dark:text-muted-dark truncate">
                      Listing courtesy of {brokerage}
                    </p>
                  )}
                </div>

                {/* Bottom Stats Box */}
                <PropertyCardBottomBox
                  index={index}
                  sqFt={property?.details?.sqft || ''}
                  bedrooms={Number(property?.details?.numBedrooms) || 0}
                  bathrooms={Number(property?.details?.numBathrooms) || 0}
                />
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default HorizontalScrollCards
