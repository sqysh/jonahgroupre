'use client'

import { FC } from 'react'
import Link from 'next/link'
import { LinkPendingOverlay } from '@/components/common/LinkBody'
import { MapPin, Tag, User, Calendar } from 'lucide-react'
import Picture from '@/components/common/Picture'
import PropertyCardBottomBox from './PropertyCardBottomBox'
import Icicles from '@/components/snow/Icicles'
import { ListingCardData } from './listingCard'
import usePageLoaded from '@/lib/hooks/usePageLoaded'

interface PropertyCardProps {
  property: ListingCardData
  index: number
  sold?: boolean
}

const addCommas = (num: number) => num.toLocaleString()

const ListingsPropertyCard: FC<PropertyCardProps> = ({ property, index, sold = false }) => {
  const pageLoaded = usePageLoaded()
  // Photos past the first row wait for the page to load. On a slow phone connection
  // Chrome starts lazy images 2500px ahead, and five of them were splitting the
  // bandwidth with the LCP photo
  const showImage = index < 3 || pageLoaded
  const imageClass = 'w-full max-h-52 h-full object-cover aspect-video'

  return (
    <Link
      href={`/listings/${property?.mlsNumber}`}
      className="relative bg-surface-light dark:bg-surface-dark w-full flex flex-col transition-colors duration-200"
    >
      <Icicles seed={String(property?.mlsNumber ?? index)} />
      <div className="flex flex-col justify-between h-full">
        <div className="p-4">
          {/* Image */}
          {property?.images && property.images.length > 0 ? (
            <div className="relative mb-3">
              <LinkPendingOverlay />
              {showImage ? (
                <Picture
                  className={imageClass}
                  src={`https://cdn.repliers.io/${property.images[0]}`}
                  alt={property?.mlsNumber || 'Property Listing'}
                  sizes="(min-width: 1024px) 400px, (min-width: 600px) 50vw, 100vw"
                  priority={index < 3}
                  // The first photo is the LCP; on phones the next two sit below the fold
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                />
              ) : (
                // Same box as the photo, so nothing shifts when it arrives
                <div className={`${imageClass} bg-surface2-light dark:bg-surface2-dark`} />
              )}
              <div className="absolute top-3 left-3">
                <span className="bg-primary-light dark:bg-primary-dark text-white dark:text-bg-dark text-xs font-semibold px-2 py-1">
                  {sold ? 'Sold' : property?.type === 'Sale' ? 'For Sale' : 'For Rent'}
                </span>
              </div>
            </div>
          ) : (
            <div className="w-full aspect-video bg-surface2-light dark:bg-surface2-dark flex items-center justify-center mb-3">
              <p className="text-xs text-muted-light dark:text-muted-dark">No Image</p>
            </div>
          )}

          {/* Title */}
          <h2 className="font-bold text-base text-text-light dark:text-text-dark truncate mb-1 hover:text-primary-light dark:hover:text-primary-dark transition-colors duration-200">
            {property?.details?.style} {property?.address?.streetNumber}{' '}
            {property?.address?.streetName} {property?.address?.streetSuffix},{' '}
            {property?.address?.city}, {property?.address?.state?.substring(0, 2).toUpperCase()}
          </h2>

          {/* Price */}
          <div className="flex items-baseline gap-2 mb-3">
            <span className="font-bold text-primary-light dark:text-primary-dark text-xs">
              {sold ? (property?.soldPrice ? 'Sold For' : 'Listed At') : 'Start From'}
            </span>
            <p className="font-bold text-text-light dark:text-text-dark leading-6">
              ${addCommas((sold && property?.soldPrice) || property?.listPrice)}
            </p>
          </div>

          {/* Address */}
          <div className="flex items-center gap-1.5 mb-1.5">
            <MapPin
              className="w-3 h-3 text-primary-light dark:text-primary-dark shrink-0"
              aria-hidden="true"
            />
            <p className="text-muted-light dark:text-muted-dark text-xs truncate">
              {property?.address?.streetNumber} {property?.address?.streetName}{' '}
              {property?.address?.streetSuffix}, {property?.address?.city},{' '}
              {property?.address?.state} {property?.address?.zip}
            </p>
          </div>

          {/* Property Type */}
          {property?.details?.propertyType && (
            <div className="flex items-center gap-1.5 mb-1.5">
              <Tag
                className="w-3 h-3 text-primary-light dark:text-primary-dark shrink-0"
                aria-hidden="true"
              />
              <p className="text-muted-light dark:text-muted-dark text-xs">
                {property.details.propertyType}
              </p>
            </div>
          )}

          {/* Agent + Year Built */}
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center gap-1.5">
              <User
                className="w-3 h-3 text-primary-light dark:text-primary-dark shrink-0"
                aria-hidden="true"
              />
              <p className="text-muted-light dark:text-muted-dark text-xs truncate max-w-[120px]">
                {property?.agentName || 'Eileen Jonah'}
              </p>
            </div>
            {property?.details?.yearBuilt && (
              <div className="flex items-center gap-1.5">
                <Calendar
                  className="w-3 h-3 text-primary-light dark:text-primary-dark shrink-0"
                  aria-hidden="true"
                />
                <p className="text-muted-light dark:text-muted-dark text-xs">
                  Built {property.details.yearBuilt}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Stats */}
        <PropertyCardBottomBox
          index={index}
          sqFt={property?.details?.sqft || ''}
          bedrooms={Number(property?.details?.numBedrooms) || 0}
          bathrooms={Number(property?.details?.numBathrooms) || 0}
        />
      </div>
    </Link>
  )
}

export default ListingsPropertyCard
