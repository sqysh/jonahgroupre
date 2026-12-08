'use server'

import { checkBotId } from 'botid/server'
import prisma from '@/prisma/client'
import { createLog } from '../log/createLog'
import { sendContactSubmission } from '../../email/sendContactSubmission'
import { getClientIp } from '../../utils/rateLimit'
import { contactSchema, ContactFormValues } from '../../schemas/contact.schema'

const MAX_PER_HOUR = 3

export async function submitContactForm(input: ContactFormValues) {
  // Honeypot: the hidden "website" field is only filled in by bots. Pretend it worked.
  if (input.website) return { success: true }

  // Vercel BotID verdict (always human in local development)
  const verification = await checkBotId()
  if (verification.isBot) {
    return {
      success: false,
      error: "We couldn't verify your submission. Please try again or call (781) 718-7665."
    }
  }

  const parsed = contactSchema.safeParse(input)
  if (!parsed.success) return { success: false, error: 'Please check the form and try again.' }
  const data = parsed.data
  const ipAddress = await getClientIp()

  try {
    const recent = await prisma.contactSubmission.count({
      where: { ipAddress, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } }
    })
    if (recent >= MAX_PER_HOUR) {
      return {
        success: false,
        error: 'Too many messages sent. Please try again later or call us directly.'
      }
    }

    const submission = await prisma.contactSubmission.create({ data: { ...data, ipAddress } })

    await createLog({
      action: 'CONTACT_FORM_SUBMITTED',
      message: `${data.firstName} ${data.lastName} filled out a contact form`,
      entity: 'ContactSubmission',
      entityId: submission.id,
      ipAddress,
      metadata: {
        email: data.email,
        propertyType: data.propertyType,
        timeframe: data.timeframe
      }
    })

    await sendContactSubmission({
      id: submission.id,
      ...data,
      createdAt: submission.createdAt
    })

    return { success: true }
  } catch {
    return { success: false, error: 'Something went wrong. Please try again or call (781) 718-7665.' }
  }
}
