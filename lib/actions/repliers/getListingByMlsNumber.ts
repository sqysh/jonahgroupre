export interface RepliersListingResponse {
  mlsNumber: string
  resource: string
  status: string
  class: string
  type: string
  listPrice: number
  address: any
  details: any
  images: string[]
  agents: any[]
}

// null means the listing doesn't exist. Failures throw instead: the listing page is ISR, and a
// null from an outage would cache "listing not found" for an hour, where a throw keeps the last good page
export async function getListingByMlsNumber(mlsNumber: string): Promise<any | null> {
  // Use query param, not path param, and include all statuses
  const response = await fetch(
    `https://api.repliers.io/listings?mlsNumber=${encodeURIComponent(mlsNumber)}&status=A&status=U`,
    {
      method: 'GET',
      headers: {
        accept: 'application/json',
        'REPLIERS-API-KEY': process.env.REPLIERS_API_KEY || ''
      },
      next: { revalidate: 3600 }
    }
  )

  // Repliers rejecting the request outright (a malformed MLS number) means no such listing
  if (response.status === 400 || response.status === 404) {
    return null
  }

  if (!response.ok) {
    throw new Error(`Repliers listing request failed with ${response.status}`)
  }

  const data = await response.json()

  // Returns an array, get the first listing
  if (data.listings && data.listings.length > 0) {
    return data.listings[0]
  }

  return null
}
