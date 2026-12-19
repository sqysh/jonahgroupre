import { NextRequest, NextResponse } from 'next/server'
import { createLog } from '@/lib/actions/log/createLog'
import { resend } from '@/lib/email/resend'
import { DEVELOPER_EMAIL } from '@/lib/constants/sqysh.constants'
import { getWidgetStats } from '@/lib/sqysh/widgetStats'
import { sqyshWidgetReportTemplate } from '@/lib/email/templates/sqysh-widget-report.template'

const WEEK_MS = 7 * 86_400_000

/** Mondays: emails Sqysh last week's widget clicks, with the week before for comparison */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const start = Date.now()
  try {
    const now = new Date()
    const weekAgo = new Date(now.getTime() - WEEK_MS)
    const [week, previous] = await Promise.all([
      getWidgetStats(weekAgo, now),
      getWidgetStats(new Date(weekAgo.getTime() - WEEK_MS), weekAgo)
    ])

    const leads = week.sent.find((s) => s.label === 'website')?.count ?? 0
    const { data, error } = await resend.emails.send({
      from: `Jonah Group Real Estate <${process.env.RESEND_FROM_EMAIL}>`,
      to: DEVELOPER_EMAIL,
      subject: `[JGRE Sqysh widget] ${week.opens} open${week.opens === 1 ? '' : 's'}, ${leads} website lead${leads === 1 ? '' : 's'} last week`,
      html: sqyshWidgetReportTemplate({ week, previous })
    })
    if (error || !data?.id) throw new Error(error?.message ?? 'Resend returned no message id')

    await createLog({
      action: 'CRON_SQYSH_WIDGET_REPORT',
      message: `Sqysh widget report sent: ${week.opens} open(s), ${leads} lead(s)`,
      metadata: { status: 'success', durationMs: Date.now() - start }
    })

    return NextResponse.json({ success: true, opens: week.opens, leads })
  } catch (error) {
    await createLog({
      action: 'CRON_SQYSH_WIDGET_REPORT',
      message: 'Sqysh widget report failed',
      metadata: {
        status: 'error',
        durationMs: Date.now() - start,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    })

    return NextResponse.json({ success: false, error: 'Cron job failed' }, { status: 500 })
  }
}
