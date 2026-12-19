import { SITE_URL } from '@/lib/schema/eileen'
import { WIDGET_LABELS, type WidgetStats } from '@/lib/sqysh/widgetStats'

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const label = (key: string) => escape(WIDGET_LABELS[key] ?? key)

const change = (now: number, before: number) => {
  if (before === 0) return now === 0 ? 'same as the week before' : 'new this week'
  const diff = Math.round(((now - before) / before) * 100)
  return diff === 0 ? 'same as the week before' : `${diff > 0 ? 'up' : 'down'} ${Math.abs(diff)}% on the week before`
}

const list = (title: string, rows: { label: string; count: number }[]) =>
  rows.some((r) => r.count > 0)
    ? `
    <p style="margin:24px 0 8px 0;color:#71717a;font-size:11px;font-family:'Courier New',monospace;letter-spacing:0.15em;text-transform:uppercase;">${escape(title)}</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;color:#09090b;">
      ${rows
        .filter((r) => r.count > 0)
        .map(
          (r) =>
            `<tr><td style="padding:4px 0;border-bottom:1px solid #f4f4f5;">${label(r.label)}</td><td style="padding:4px 0;border-bottom:1px solid #f4f4f5;text-align:right;">${r.count}</td></tr>`
        )
        .join('')}
    </table>`
    : ''

/** The Monday email: last week's Sqysh widget clicks, with the week before for comparison */
export const sqyshWidgetReportTemplate = ({ week, previous }: { week: WidgetStats; previous: WidgetStats }) => {
  const leads = week.sent.find((s) => s.label === 'website')?.count ?? 0
  const messages = week.sent.reduce((sum, s) => sum + s.count, 0)

  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:640px;margin:0 auto;padding:40px 24px;">

    <div style="display:inline-block;padding:6px 14px;background:#a78bfa;margin-bottom:20px;">
      <p style="margin:0;color:#ffffff;font-size:12px;font-family:'Courier New',monospace;letter-spacing:0.2em;text-transform:uppercase;font-weight:700;">
        &nbsp;Sqysh widget, last 7 days
      </p>
    </div>

    <p style="margin:0 0 6px 0;color:#09090b;font-size:16px;line-height:1.6;">
      Opened <strong>${week.opens}</strong> times on jonahgroupre.com, ${change(week.opens, previous.opens)}.
    </p>
    <p style="margin:0 0 6px 0;color:#09090b;font-size:16px;line-height:1.6;">
      ${week.signedInOpens} by signed-in people, ${week.anonymousOpens} by visitors. ${messages} message${messages === 1 ? '' : 's'} sent,
      <strong>${leads} website lead${leads === 1 ? '' : 's'}</strong>, ${week.sqyshSiteClicks} went to sqysh.com.
    </p>
    <p style="margin:0;color:#71717a;font-size:14px;line-height:1.6;">
      Of ${week.funnel.opened} visits that opened Sqysh, ${week.funnel.choseOption} chose an option and ${week.funnel.sent} sent a message.
    </p>

    ${list('Options chosen', [...week.choices, { label: 'ask-eileen', count: week.askedEileen }])}
    ${list('Messages sent', week.sent)}
    ${list('Snow picked', [...week.snowPicks, { label: 'motion-off', count: week.motionStops }])}
    ${list('Opened on page', week.pages)}
    ${list('Device', week.devices)}
    ${list(
      'Signed-in people',
      week.people.map((p) => ({ label: `${p.name}${p.email && p.email !== p.name ? ` (${p.email})` : ''}`, count: p.opens }))
    )}

    <p style="margin:32px 0 0 0;font-size:13px;">
      <a href="${SITE_URL}/super/sqysh?days=7" style="color:#7c3aed;">See every click on the stats page</a>
    </p>
  </div>
</body>
</html>`
}
