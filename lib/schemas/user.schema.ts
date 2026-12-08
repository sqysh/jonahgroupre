import { z } from 'zod'

// Shared by the portal forms (client) and the user server actions.
export const profileSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required.').max(100),
  lastName: z.string().trim().min(1, 'Last name is required.').max(100)
})

export const adminUserSchema = profileSchema.extend({
  // Google sign-in emails are lowercase, so store invites the same way
  email: z.string().trim().toLowerCase().pipe(z.email('Please enter a valid email address.').max(254))
})

export type ProfileValues = z.input<typeof profileSchema>
export type AdminUserValues = z.input<typeof adminUserSchema>
