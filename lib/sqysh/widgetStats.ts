import prisma from '@/prisma/client'
import type { SqyshWidgetAction } from '@/lib/schemas/sqysh.schema'

export type WidgetEvent = {
  action: string
  detail: string | null
  page: string
  device: string
  sessionId: string | null
  userId: string | null
  createdAt: Date
}
export type WidgetUser = { id: string; firstName: string | null; lastName: string | null; email: string }

export const TZ = 'America/New_York'

// How each action and sent kind reads on the stats page and in the email
export const WIDGET_LABELS: Record<string, string> = {
  open: 'Opened',
  close: 'Closed',
  about: 'About Eileen',
  feedback: 'Share feedback',
  feature: 'Request a feature',
  website: 'Need a website refresh?',
  link: 'About link',
  'ask-eileen': 'Ask Eileen a question',
  sent: 'Sent a message',
  'sqysh-site': 'Went to sqysh.com',
  comment: 'Feedback',
  menu: 'Menu',
  'snow-controls': 'Snow & motion',
  'snow-level': 'Picked snow',
  motion: 'Motion',
  flurries: 'Flurries',
  snow: 'Snow',
  storm: 'Storm',
  'motion-off': 'Stopped all motion'
}

// The options in Sqysh's menu, in the order they appear
const CHOICES: SqyshWidgetAction[] = ['snow-controls', 'about', 'feedback', 'feature', 'website']
const SENT_KINDS = ['comment', 'feature', 'website'] as const

const countBy = <T>(items: T[], key: (item: T) => string) => {
  const counts = new Map<string, number>()
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1)
  return [...counts.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count)
}

const easternDay = (date: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)

const nameOf = (user: WidgetUser | undefined) =>
  user ? [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email : 'Visitor'

/**
 * Turns raw widget clicks into the numbers on the stats page and in the weekly email. A visit is one browser tab's
 * clicks; events without a session (older browsers, blocked storage) each count as their own visit
 */
export function summarizeWidgetEvents(events: WidgetEvent[], users: WidgetUser[]) {
  const byId = new Map(users.map((u) => [u.id, u]))
  const opens = events.filter((e) => e.action === 'open')
  const visitKey = (e: WidgetEvent, i: number) => e.sessionId ?? `event-${i}`

  const visitsWith = (actions: string[]) =>
    new Set(events.map((e, i) => (actions.includes(e.action) ? visitKey(e, i) : null)).filter(Boolean)).size

  const people = new Map<string, { name: string; email: string; opens: number; sent: number; lastSeen: Date }>()
  for (const e of events) {
    if (!e.userId) continue
    const user = byId.get(e.userId)
    const person = people.get(e.userId) ?? { name: nameOf(user), email: user?.email ?? '', opens: 0, sent: 0, lastSeen: e.createdAt }
    if (e.action === 'open') person.opens++
    if (e.action === 'sent') person.sent++
    if (e.createdAt > person.lastSeen) person.lastSeen = e.createdAt
    people.set(e.userId, person)
  }

  return {
    opens: opens.length,
    visits: new Set(events.map(visitKey)).size,
    signedInOpens: opens.filter((e) => e.userId).length,
    anonymousOpens: opens.filter((e) => !e.userId).length,
    funnel: {
      opened: visitsWith(['open']),
      choseOption: visitsWith(CHOICES),
      sent: visitsWith(['sent'])
    },
    choices: CHOICES.map((action) => ({ label: action, count: events.filter((e) => e.action === action).length })),
    sent: SENT_KINDS.map((kind) => ({ label: kind, count: events.filter((e) => e.action === 'sent' && e.detail === kind).length })),
    askedEileen: events.filter((e) => e.action === 'ask-eileen').length,
    sqyshSiteClicks: events.filter((e) => e.action === 'sqysh-site').length,
    snowPicks: countBy(
      events.filter((e) => e.action === 'snow-level'),
      (e) => e.detail ?? 'snow'
    ),
    motionStops: events.filter((e) => e.action === 'motion' && e.detail === 'off').length,
    links: countBy(
      events.filter((e) => e.action === 'link'),
      (e) => e.detail ?? '(unknown)'
    ),
    closedOn: countBy(
      events.filter((e) => e.action === 'close'),
      (e) => e.detail ?? 'menu'
    ),
    pages: countBy(opens, (e) => e.page || '/').slice(0, 10),
    devices: countBy(opens, (e) => e.device),
    byDay: countBy(opens, (e) => easternDay(e.createdAt)).sort((a, b) => a.label.localeCompare(b.label)),
    people: [...people.values()].sort((a, b) => b.lastSeen.getTime() - a.lastSeen.getTime()),
    recent: [...events]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 25)
      .map((e) => ({ ...e, who: e.userId ? nameOf(byId.get(e.userId)) : 'Visitor' }))
  }
}

export type WidgetStats = ReturnType<typeof summarizeWidgetEvents>

export async function getWidgetStats(since: Date, until = new Date()): Promise<WidgetStats> {
  const events = await prisma.sqyshWidgetEvent.findMany({
    where: { createdAt: { gte: since, lt: until } },
    select: { action: true, detail: true, page: true, device: true, sessionId: true, userId: true, createdAt: true }
  })
  const userIds = [...new Set(events.map((e) => e.userId).filter((id): id is string => !!id))]
  const users = userIds.length
    ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, firstName: true, lastName: true, email: true } })
    : []
  return summarizeWidgetEvents(events, users)
}

export const getWidgetStatsForLastDays = (days: number) => getWidgetStats(new Date(Date.now() - days * 86_400_000))
