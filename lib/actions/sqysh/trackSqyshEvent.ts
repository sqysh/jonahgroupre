'use server'

import { headers } from 'next/headers'
import prisma from '@/prisma/client'
import { auth } from '@/lib/auth/auth'
import { createLog } from '@/lib/actions/log/createLog'
import { getErrorMessage } from '@/lib/utils/_error.utils'
import { sqyshWidgetEventSchema } from '@/lib/schemas/sqysh.schema'

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview/i

function deviceFrom(userAgent: string) {
  if (/iPad|Tablet/i.test(userAgent)) return 'tablet'
  if (/Mobi|Android|iPhone|iPod/i.test(userAgent)) return 'phone'
  return 'desktop'
}

/**
 * Records one click in the Sqysh widget. Fire and forget: the widget never waits on it, and a bad or
 * automated request is dropped quietly. Who clicked comes from the session, never from the request
 */
export async function trackSqyshEvent(input: unknown): Promise<void> {
  const parsed = sqyshWidgetEventSchema.safeParse(input)
  if (!parsed.success) return

  const userAgent = (await headers()).get('user-agent') ?? ''
  if (!userAgent || BOT.test(userAgent)) return

  const { action, detail, page, sessionId } = parsed.data

  try {
    const session = await auth()
    await prisma.sqyshWidgetEvent.create({
      data: {
        action,
        detail: detail || null,
        page,
        device: deviceFrom(userAgent),
        sessionId: sessionId || null,
        userId: session?.user?.id ?? null
      }
    })
  } catch (error) {
    await createLog({
      action: 'SQYSH_WIDGET_EVENT_FAILED',
      message: 'Sqysh widget click not recorded',
      metadata: { widgetAction: action, page, error: getErrorMessage(error) }
    })
  }
}
