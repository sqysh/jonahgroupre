import { z } from 'zod'

// What the Sqysh widget's form sends. 'website' is someone asking Sqysh about a website of their own
export const FEEDBACK_KINDS = ['comment', 'feature', 'website'] as const
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number]

export const feedbackSchema = z
  .object({
    kind: z.enum(FEEDBACK_KINDS),
    message: z.string().trim().min(1, 'Write a message first').max(3000),
    // Optional for feedback, only so there's someone to reply to
    email: z
      .union([z.literal(''), z.email('Please enter a valid email address').trim().toLowerCase()])
      .optional()
      .default(''),
    page: z.string().trim().max(500).optional().default(''),
    // Honeypot, hidden from people and filled in by bots
    website: z.string().trim().optional().default(''),
    // Stamped when the form opens, so a submission that arrives instantly wasn't typed by anyone
    renderedAt: z.coerce.number().optional().default(0)
  })
  // A website inquiry is no use without a way to answer it
  .refine((data) => data.kind !== 'website' || data.email !== '', {
    path: ['email'],
    message: 'Add your email so I can get back to you'
  })

export type FeedbackInput = z.input<typeof feedbackSchema>

// Everything a visitor can do in the Sqysh widget. 'link' carries the page linked to, 'sent' the kind of
// message, 'snow-level' the level picked, 'motion' off or on, and 'close' the view it was closed on, so the
// stats can show where people stop
export const SQYSH_WIDGET_ACTIONS = [
  'open',
  'close',
  'about',
  'feedback',
  'feature',
  'website',
  'link',
  'ask-eileen',
  'sent',
  'sqysh-site',
  'snow-controls',
  'snow-level',
  'motion'
] as const
export type SqyshWidgetAction = (typeof SQYSH_WIDGET_ACTIONS)[number]

export const sqyshWidgetEventSchema = z.object({
  action: z.enum(SQYSH_WIDGET_ACTIONS),
  detail: z.string().trim().max(200).optional(),
  page: z.string().trim().max(500).default(''),
  sessionId: z.string().trim().max(64).optional()
})
