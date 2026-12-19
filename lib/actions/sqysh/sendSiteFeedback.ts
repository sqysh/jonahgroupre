'use server'

import { headers } from 'next/headers'
import { resend } from '@/lib/email/resend'
import { createLog } from '@/lib/actions/log/createLog'
import { getErrorMessage } from '@/lib/utils/_error.utils'
import { getClientIp, isRateLimited } from '@/lib/utils/rateLimit'
import { feedbackSchema, FeedbackKind } from '@/lib/schemas/sqysh.schema'
import { DEVELOPER_EMAIL } from '@/lib/constants/sqysh.constants'
import { siteFeedbackTemplate } from '@/lib/email/templates/site-feedback.template'

const LABELS: Record<FeedbackKind, string> = {
  comment: 'Feedback',
  feature: 'Feature request',
  website: 'Website inquiry'
}

// Nobody types a message in under three seconds
const MIN_TYPING_MS = 3000
const MAX_PER_HOUR = 5

/** Feedback from the Sqysh widget on the public site. Goes to the developer, not Eileen's inbox */
export async function sendSiteFeedback(input: unknown): Promise<{ success: boolean; error?: string }> {
  const parsed = feedbackSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Please check the form and try again.' }
  }

  const { kind, message, email, page, website, renderedAt } = parsed.data

  // Bots get the success shape, so they learn nothing
  if (website || (renderedAt > 0 && Date.now() - renderedAt < MIN_TYPING_MS)) return { success: true }

  const ipAddress = await getClientIp()
  if (isRateLimited(`sqysh-feedback:${ipAddress}`, MAX_PER_HOUR, 60 * 60 * 1000)) {
    return { success: false, error: 'That’s a lot of messages. Please try again later.' }
  }

  const label = LABELS[kind]
  const userAgent = (await headers()).get('user-agent') ?? ''

  try {
    const result = await resend.emails.send({
      from: `Jonah Group Real Estate <${process.env.RESEND_FROM_EMAIL}>`,
      to: DEVELOPER_EMAIL,
      ...(email ? { replyTo: email } : {}),
      subject: `[JGRE ${label}] ${message.slice(0, 60)}${message.length > 60 ? '…' : ''}`,
      html: siteFeedbackTemplate({ label, message, email, page, userAgent })
    })

    if (result.error || !result.data?.id) {
      throw new Error(result.error?.message ?? 'Resend returned no message id')
    }

    await createLog({
      action: 'SQYSH_FEEDBACK_SENT',
      message: `${label} sent from the Sqysh widget`,
      metadata: { kind, page, messageId: result.data.id },
      ipAddress
    })
    return { success: true }
  } catch (error) {
    await createLog({
      action: 'SQYSH_FEEDBACK_FAILED',
      message: `Failed to send ${label.toLowerCase()} from the Sqysh widget`,
      metadata: { kind, page, error: getErrorMessage(error) },
      ipAddress
    })
    return { success: false, error: "That didn't send. Please try again." }
  }
}
