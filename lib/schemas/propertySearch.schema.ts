import { z } from 'zod'

// Home page property search. Empty strings mean "no filter".
export const propertySearchSchema = z.object({
  class: z.string(),
  status: z.string(),
  bedrooms: z.string(),
  totalBaths: z.string(),
  minPrice: z.string(),
  maxPrice: z.string(),
  // MLS numbers are alphanumeric; strip anything else rather than show an error in the compact search bar
  mlsNumber: z.string().transform((value) => value.replace(/[^A-Za-z0-9]/g, '').slice(0, 20))
})

export type PropertySearchValues = z.input<typeof propertySearchSchema>
export type PropertySearchQuery = z.output<typeof propertySearchSchema>

export const emptyPropertySearch: PropertySearchValues = {
  class: '',
  status: '',
  bedrooms: '',
  totalBaths: '',
  minPrice: '',
  maxPrice: '',
  mlsNumber: ''
}
