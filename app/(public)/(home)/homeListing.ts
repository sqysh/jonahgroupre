import { RepliersListing } from '@/lib/types/repliers.types'

type Details = RepliersListing['details']

// Just the fields the home hero and property cards render. Full Repliers listings
// carry rooms, taxes, nearby amenities, etc., and every byte of it was being
// serialized into the home page HTML.
export interface HomeListing {
  mlsNumber: string
  class: string
  type: string
  listPrice: number
  photoCount: number
  images: string[]
  address: Pick<
    RepliersListing['address'],
    'streetNumber' | 'streetName' | 'streetSuffix' | 'city' | 'state' | 'zip'
  >
  details: Pick<
    Details,
    | 'style'
    | 'propertyType'
    | 'sqft'
    | 'numBedrooms'
    | 'numBathrooms'
    | 'yearBuilt'
    | 'description'
  >
  agentName: string | null
  brokerage: string | null
}

// Cards clamp the description to two lines
const DESCRIPTION_PREVIEW_LENGTH = 240

export function toHomeListing(listing: RepliersListing): HomeListing {
  const { address, details } = listing
  return {
    mlsNumber: listing.mlsNumber,
    class: listing.class,
    type: listing.type,
    listPrice: listing.listPrice,
    photoCount: listing.photoCount,
    images: listing.images?.slice(0, 1) ?? [],
    address: {
      streetNumber: address?.streetNumber,
      streetName: address?.streetName,
      streetSuffix: address?.streetSuffix,
      city: address?.city,
      state: address?.state,
      zip: address?.zip
    },
    details: {
      style: details?.style,
      propertyType: details?.propertyType,
      sqft: details?.sqft,
      numBedrooms: details?.numBedrooms,
      numBathrooms: details?.numBathrooms,
      yearBuilt: details?.yearBuilt,
      description: details?.description?.slice(0, DESCRIPTION_PREVIEW_LENGTH) ?? ''
    },
    agentName: listing.agents?.[0]?.name ?? null,
    brokerage: listing.office?.brokerageName || listing.agents?.[0]?.brokerage?.name || null
  }
}
