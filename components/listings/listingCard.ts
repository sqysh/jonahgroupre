import { RepliersListing } from '@/lib/types/repliers.types'

type Details = RepliersListing['details']

// Just the fields the listing cards on /listings, /sold and the town pages render.
// Full Repliers listings carry rooms, taxes, timestamps, nearby amenities, etc., and
// every byte of it was serialized into the page HTML (24 of them made /listings 765 KB).
export interface ListingCardData {
  mlsNumber: string
  type: string
  listPrice: number
  soldPrice: number | null
  images: string[]
  address: Pick<
    RepliersListing['address'],
    'streetNumber' | 'streetName' | 'streetSuffix' | 'city' | 'state' | 'zip'
  >
  details: Pick<
    Details,
    'style' | 'propertyType' | 'sqft' | 'numBedrooms' | 'numBathrooms' | 'yearBuilt'
  >
  agentName: string | null
}

export function toListingCard(listing: RepliersListing): ListingCardData {
  const { address, details } = listing
  return {
    mlsNumber: listing.mlsNumber,
    type: listing.type,
    listPrice: listing.listPrice,
    soldPrice: listing.soldPrice ?? null,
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
      yearBuilt: details?.yearBuilt
    },
    agentName: listing.agents?.[0]?.name ?? null
  }
}
