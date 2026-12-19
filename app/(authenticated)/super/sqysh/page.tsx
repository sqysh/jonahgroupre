import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/auth/requireRole'
import { getWidgetStatsForLastDays, TZ, WIDGET_LABELS } from '@/lib/sqysh/widgetStats'

export const metadata = { title: 'Sqysh widget — JGRE Super', robots: { index: false, follow: false } }

const RANGES = [7, 30, 90, 365]
const label = (key: string) => WIDGET_LABELS[key] ?? key
const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '–')
const formatDateTime = (date: Date) =>
  new Intl.DateTimeFormat('en-US', { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' }).format(date)

const card = 'border border-border-light dark:border-border-dark bg-surface-light dark:bg-surface-dark'
const eyebrow = 'font-mono text-[9px] tracking-widest uppercase text-muted-light dark:text-muted-dark'
const cell = 'px-3 py-2 font-mono text-[11px] text-text-light dark:text-text-dark'

function Tile({ title, value, note }: { title: string; value: string | number; note?: string }) {
  return (
    <div className={`${card} px-4 py-3`}>
      <p className={eyebrow}>{title}</p>
      <p className="mt-1 font-mono text-2xl text-text-light dark:text-text-dark">{value}</p>
      {note && <p className="mt-0.5 font-mono text-[10px] text-muted-light dark:text-muted-dark">{note}</p>}
    </div>
  )
}

function Counts({ title, rows }: { title: string; rows: { label: string; count: number }[] }) {
  return (
    <div className={card}>
      <p className={`${eyebrow} px-3 py-2 border-b border-border-light dark:border-border-dark`}>{title}</p>
      {rows.length === 0 ? (
        <p className={`${cell} text-muted-light dark:text-muted-dark`}>Nothing yet</p>
      ) : (
        <table className="w-full">
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-b border-border-light dark:border-border-dark last:border-b-0">
                <td className={cell}>{label(r.label)}</td>
                <td className={`${cell} text-right tabular-nums`}>{r.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export default async function SuperSqyshPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  // Sqysh's own numbers: super users only, checked against the database rather than the session alone
  const user = await requireRole(['SUPER_USER'])
  if (!user) redirect('/login?error=AccessDenied')

  const requested = Number((await searchParams).days)
  const days = RANGES.includes(requested) ? requested : 30
  const stats = await getWidgetStatsForLastDays(days)
  const messagesSent = stats.sent.reduce((sum, s) => sum + s.count, 0)
  const leads = stats.sent.find((s) => s.label === 'website')?.count ?? 0

  return (
    <div className="min-h-screen w-full bg-bg-light dark:bg-bg-dark">
      <div className="flex items-baseline gap-3 px-6 py-5 border-b border-border-light dark:border-border-dark">
        <Link href="/portal" className="font-mono text-[10px] tracking-widest uppercase text-muted-light dark:text-muted-dark">
          Portal
        </Link>
        <span className="font-mono text-muted-light dark:text-muted-dark text-[10px]">/</span>
        <h1 className="font-mono text-[10px] tracking-widest uppercase text-text-light dark:text-text-dark">Sqysh widget</h1>
      </div>

      <div className="w-full px-4 sm:px-6 py-6 max-w-6xl mx-auto space-y-6">
        <nav aria-label="Date range" className="flex flex-wrap gap-2">
          {RANGES.map((d) => (
            <Link
              key={d}
              href={`/super/sqysh?days=${d}`}
              aria-current={d === days ? 'page' : undefined}
              className={`px-3 py-1.5 font-mono text-[10px] tracking-wider uppercase border ${
                d === days
                  ? 'border-primary-light dark:border-primary-dark text-primary-light dark:text-primary-dark'
                  : 'border-border-light dark:border-border-dark text-muted-light dark:text-muted-dark hover:text-text-light dark:hover:text-text-dark'
              }`}
            >
              Last {d} days
            </Link>
          ))}
        </nav>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <Tile title="Opened" value={stats.opens} note={`${stats.signedInOpens} signed in, ${stats.anonymousOpens} visitors`} />
          <Tile title="Visits" value={stats.visits} note="Browser tabs that clicked" />
          <Tile title="Signed-in people" value={stats.people.length} />
          <Tile title="Messages sent" value={messagesSent} />
          <Tile title="Website leads" value={leads} note={`${stats.sqyshSiteClicks} went to sqysh.com`} />
        </div>

        <div className={`${card} px-4 py-3`}>
          <p className={eyebrow}>Funnel, by visit</p>
          <p className="mt-2 font-mono text-xs text-text-light dark:text-text-dark">
            Opened {stats.funnel.opened} → chose an option {stats.funnel.choseOption} (
            {percent(stats.funnel.choseOption, stats.funnel.opened)}) → sent a message {stats.funnel.sent} (
            {percent(stats.funnel.sent, stats.funnel.opened)})
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
          <Counts
            title="Options chosen"
            rows={[
              ...stats.choices,
              { label: 'ask-eileen', count: stats.askedEileen },
              { label: 'sqysh-site', count: stats.sqyshSiteClicks }
            ]}
          />
          <Counts title="Messages sent" rows={stats.sent} />
          <Counts
            title="Snow picked"
            rows={[...stats.snowPicks, ...(stats.motionStops ? [{ label: 'motion-off', count: stats.motionStops }] : [])]}
          />
          <Counts title="Closed on" rows={stats.closedOn} />
          <Counts title="Opened on page" rows={stats.pages} />
          <Counts title="Device" rows={stats.devices} />
          <Counts title="About links clicked" rows={stats.links} />
        </div>

        <Counts title="Opens by day (Eastern)" rows={[...stats.byDay].reverse()} />

        <div className={card}>
          <p className={`${eyebrow} px-3 py-2 border-b border-border-light dark:border-border-dark`}>Signed-in people</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead>
                <tr className="border-b border-border-light dark:border-border-dark text-left">
                  {['Name', 'Email', 'Opens', 'Sent', 'Last seen'].map((h) => (
                    <th key={h} className={`${eyebrow} px-3 py-2 font-normal`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stats.people.map((p) => (
                  <tr key={p.email + p.name} className="border-b border-border-light dark:border-border-dark last:border-b-0">
                    <td className={cell}>{p.name}</td>
                    <td className={cell}>{p.email}</td>
                    <td className={`${cell} tabular-nums`}>{p.opens}</td>
                    <td className={`${cell} tabular-nums`}>{p.sent}</td>
                    <td className={cell}>{formatDateTime(p.lastSeen)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {stats.people.length === 0 && <p className={`${cell} text-muted-light dark:text-muted-dark`}>Nobody signed in yet</p>}
          </div>
        </div>

        <div className={card}>
          <p className={`${eyebrow} px-3 py-2 border-b border-border-light dark:border-border-dark`}>Latest clicks</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-border-light dark:border-border-dark text-left">
                  {['When', 'Who', 'Did', 'Page', 'Device'].map((h) => (
                    <th key={h} className={`${eyebrow} px-3 py-2 font-normal`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stats.recent.map((e, i) => (
                  <tr key={i} className="border-b border-border-light dark:border-border-dark last:border-b-0">
                    <td className={cell}>{formatDateTime(e.createdAt)}</td>
                    <td className={cell}>{e.who}</td>
                    <td className={cell}>
                      {label(e.action)}
                      {e.detail && <span className="text-muted-light dark:text-muted-dark"> · {label(e.detail)}</span>}
                    </td>
                    <td className={cell}>{e.page || '/'}</td>
                    <td className={cell}>{e.device}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {stats.recent.length === 0 && <p className={`${cell} text-muted-light dark:text-muted-dark`}>No clicks yet</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
