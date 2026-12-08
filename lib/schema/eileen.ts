// Single source of truth for Eileen's identity, contact details, and reputation.
// Search engines and AI assistants trust an agent more when name, address, and
// phone match exactly everywhere, so every schema file and page reads from here.
// The office address and phone match her Google Business Profile.

export const SITE_URL = 'https://www.jonahgroupre.com'
export const GOOGLE_BUSINESS_PROFILE = 'https://maps.app.goo.gl/3iYrivPR6Cig5Nwp6'
const ZILLOW_PROFILE = 'https://www.zillow.com/profile/eileenjonah'
const REALTOR_COM_PROFILE = 'https://www.realtor.com/realestateagents/568d738fbb954c010069fb2e'

export const EILEEN = {
  id: `${SITE_URL}/#eileen-jonah`,
  name: 'Eileen Jonah',
  // Google Business Profile lists her as "Eileen Jonah-Daly"
  alternateNames: ['Eileen Jonah-Daly', 'Eileen Jonah Realtor'],
  jobTitle: 'Realtor® / Associate Broker',
  phone: '+1-781-718-7665',
  phoneDisplay: '(781) 718-7665',
  email: 'eileen@jonahgroupre.com',
  yearsExperience: 25,
  image:
    'https://firebasestorage.googleapis.com/v0/b/devon-hunt-nextjs.appspot.com/o/images%2Feileen-rp-4.png?alt=media&token=a9b5b5e8-1a69-4baa-8a86-49addbe1f973',
  office: {
    id: `${SITE_URL}/#century21-north-east`,
    name: 'CENTURY 21 North East',
    streetAddress: '100 Sagamore St',
    addressLocality: 'Lynn',
    addressRegion: 'MA',
    postalCode: '01902',
    addressCountry: 'US',
    // From the Google Business Profile plus code F365+88 Lynn
    geo: { latitude: 42.460812, longitude: -70.941688 }
  }
}

// Profiles that verify she's the same person across the web (schema.org sameAs)
export const EILEEN_PROFILES = [
  GOOGLE_BUSINESS_PROFILE,
  ZILLOW_PROFILE,
  REALTOR_COM_PROFILE,
  'https://www.linkedin.com/in/eileenjonah',
  'https://www.century21.com/real-estate-agent/profile/eileen-jonah-P80112644',
  'https://eileenjonahdaly.c21.com/',
  'https://www.homes.com/real-estate-agents/eileen-jonah/bnchkc9',
  'https://www.realtrends.com/agent-profile/eileen-jonah-massachusetts/',
  'https://www.facebook.com/EileenJonahDaly',
  'https://www.instagram.com/eileenjonah/'
]

export const EILEEN_AWARDS = [
  '2015 Massachusetts REALTOR® of the Year — Massachusetts Association of REALTORS®',
  '2015 REALTOR® of the Year — North Shore Association of REALTORS®',
  '2015 President — North Shore Association of REALTORS®',
  'CENTURY 21 Masters Emerald Award — 2023, 2024',
  'CENTURY 21 Masters Ruby Award — 2021',
  'CENTURY 21 CENTURION® Award — 2020, 2022'
]

// Public review ratings, as shown on each platform in December 2026. Update periodically.
export const REVIEW_SOURCES = [
  { source: 'Google', rating: 5.0, count: 7, url: GOOGLE_BUSINESS_PROFILE },
  { source: 'Zillow', rating: 4.9, count: 26, url: ZILLOW_PROFILE },
  { source: 'Realtor.com', rating: 4.8, count: 70, url: REALTOR_COM_PROFILE },
  {
    source: 'Century 21',
    rating: 4.5,
    count: 27,
    url: 'https://www.century21.com/real-estate-agent/profile/eileen-jonah-P80112644'
  }
]

// Public Google reviews of Eileen
export const TESTIMONIALS = [
  {
    author: 'Nidia P.',
    source: 'Google',
    text: 'Eileen is a true professional! We brokered a transaction that was extremely difficult but she handled it like a pro and was a real team player. Her years of experience and knowledge make her a valuable asset to anyone looking to purchase or sell a home.'
  },
  {
    author: 'Louis R.',
    source: 'Google',
    text: "Eileen's level of professionalism and knowledge of the marketplace is unmatched. Great job coordinating all the parties to get the deal closed."
  },
  {
    author: 'Shawn M.',
    source: 'Google',
    text: 'Great job helping a first time Buyer get into a Great house at a Great Price in a Great neighborhood with very creative financing!'
  }
]
