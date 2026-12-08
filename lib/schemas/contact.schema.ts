import { z } from 'zod'

// Shared by the contact form (client) and submitContactForm (server).
export const contactSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required.').max(100),
  lastName: z.string().trim().min(1, 'Last name is required.').max(100),
  email: z.email('Please enter a valid email address.').max(254),
  phoneNumber: z.string().trim().max(40).optional(),
  propertyType: z.string().trim().max(50).optional(),
  priceRange: z.string().trim().max(50).optional(),
  timeframe: z.string().trim().max(50).optional(),
  subject: z.string().trim().min(1, 'Subject is required.').max(200),
  message: z
    .string()
    .trim()
    .min(1, 'Message is required.')
    .min(10, 'Message must be at least 10 characters.')
    .max(5000, 'Message must be under 5000 characters.')
})

// The form also carries the honeypot field, which the server checks before parsing.
export const contactFormSchema = contactSchema.extend({
  website: z.string().optional()
})

export type ContactInput = z.input<typeof contactSchema>
export type ContactFormValues = z.input<typeof contactFormSchema>
