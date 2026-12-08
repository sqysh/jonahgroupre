import { toJsonLd } from '@/lib/utils/_shared.utils'
import { EILEEN, EILEEN_AWARDS, EILEEN_PROFILES, GOOGLE_BUSINESS_PROFILE } from './eileen'
import { NORTH_SHORE_TOWNS } from './north-shore-towns'

const { office } = EILEEN

export const officeAddress = {
  '@type': 'PostalAddress',
  streetAddress: office.streetAddress,
  addressLocality: office.addressLocality,
  addressRegion: office.addressRegion,
  postalCode: office.postalCode,
  addressCountry: office.addressCountry
}

export const realEstateJsonLd = {
  __html: toJsonLd({
    '@context': 'https://schema.org',
    '@type': ['RealEstateAgent', 'LocalBusiness'],
    '@id': EILEEN.id,
    name: EILEEN.name,
    alternateName: EILEEN.alternateNames,
    image: EILEEN.image,
    jobTitle: EILEEN.jobTitle,
    description: `Eileen Jonah (Eileen Jonah-Daly) is a top-rated Realtor® with ${office.name} serving the North Shore of Boston, Massachusetts. ${EILEEN.yearsExperience} years of experience, 2015 Massachusetts REALTOR® of the Year, and 2015 President of the North Shore Association of REALTORS®.`,
    url: 'https://www.jonahgroupre.com',
    telephone: EILEEN.phone,
    email: EILEEN.email,
    address: officeAddress,
    geo: { '@type': 'GeoCoordinates', ...office.geo },
    hasMap: GOOGLE_BUSINESS_PROFILE,
    areaServed: NORTH_SHORE_TOWNS.map((town) => ({
      '@type': 'City',
      name: town,
      containedInPlace: {
        '@type': 'State',
        name: 'Massachusetts'
      }
    })),
    worksFor: { '@id': office.id },
    memberOf: [
      { '@type': 'Organization', name: 'North Shore Association of REALTORS®' },
      { '@type': 'Organization', name: 'Massachusetts Association of REALTORS®' },
      { '@type': 'Organization', name: 'National Association of REALTORS®' }
    ],
    award: EILEEN_AWARDS,
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Simmons College' },
    knowsAbout: [
      'North Shore Massachusetts real estate',
      'Residential home buying',
      'Residential home selling',
      'First-time home buyers',
      'Market analysis'
    ],
    knowsLanguage: 'English',
    hasCredential: {
      '@type': 'EducationalOccupationalCredential',
      name: 'Massachusetts Real Estate Broker License',
      credentialCategory: 'professional license'
    },
    sameAs: EILEEN_PROFILES
  })
}
