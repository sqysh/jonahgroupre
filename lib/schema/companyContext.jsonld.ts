import { toJsonLd } from '@/lib/utils/_shared.utils'
import { EILEEN, SITE_URL } from './eileen'
import { NORTH_SHORE_TOWNS } from './north-shore-towns'
import { officeAddress } from './realEstateAgent.jsonld'

export const companyContextJsonLd = {
  __html: toJsonLd({
    '@context': 'https://schema.org',
    '@type': 'RealEstateOffice',
    '@id': EILEEN.office.id,
    name: EILEEN.office.name,
    brand: {
      '@type': 'Brand',
      name: 'Century 21'
    },
    address: officeAddress,
    geo: { '@type': 'GeoCoordinates', ...EILEEN.office.geo },
    telephone: EILEEN.phone,
    areaServed: NORTH_SHORE_TOWNS.map((town) => ({
      '@type': 'City',
      name: town
    })),
    employee: { '@id': EILEEN.id }
  })
}

// Tells Google what to call the site in search results
export const websiteJsonLd = {
  __html: toJsonLd({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: 'Eileen Jonah — CENTURY 21 North East',
    alternateName: ['Eileen Jonah Realtor', 'Jonah Group Real Estate'],
    url: SITE_URL,
    publisher: { '@id': EILEEN.id }
  })
}
