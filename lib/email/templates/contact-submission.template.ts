import type { ContactSubmissionEmailProps } from '@/lib/types/contact-submission.types'

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

// Every field comes from the public contact form, so escape before it goes into HTML.
const escapeFields = (props: ContactSubmissionEmailProps): ContactSubmissionEmailProps =>
  Object.fromEntries(
    Object.entries(props).map(([key, value]) => [
      key,
      typeof value === 'string' ? escapeHtml(value) : value
    ])
  ) as ContactSubmissionEmailProps

const PORTAL_URL = 'https://www.jonahgroupre.com/portal'
const BRAND = '#65a30d'
const INK = '#18181b'
const MUTED = '#71717a'
const BORDER = '#e4e4e7'
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

const formatSubmitted = (createdAt?: Date) =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/New_York',
    timeZoneName: 'short'
  }).format(createdAt ?? new Date())

// One label/value row in a details table (values are already escaped)
const detailRow = (label: string, value: string, isLast = false) => `
  <tr>
    <td style="padding: 12px 0; ${isLast ? '' : `border-bottom: 1px solid ${BORDER};`} font-size: 13px; color: ${MUTED}; width: 120px; vertical-align: top;">${label}</td>
    <td style="padding: 12px 0; ${isLast ? '' : `border-bottom: 1px solid ${BORDER};`} font-size: 14px; color: ${INK}; font-weight: 600; vertical-align: top;">${value}</td>
  </tr>`

const detailsTable = (rows: [string, string | undefined][]) => {
  const present = rows.filter((row): row is [string, string] => Boolean(row[1]))
  if (present.length === 0) return ''
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
    ${present.map(([label, value], i) => detailRow(label, value, i === present.length - 1)).join('')}
  </table>`
}

const sectionLabel = (text: string) =>
  `<p style="margin: 0 0 8px 0; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${MUTED};">${text}</p>`

export const contactSubmissionTemplate = (props: ContactSubmissionEmailProps) => {
  const {
    id,
    firstName,
    lastName,
    email,
    phoneNumber,
    propertyType,
    priceRange,
    timeframe,
    subject,
    message
  } = escapeFields(props)

  const submitted = formatSubmitted(props.createdAt)
  const reference = id.slice(-8).toUpperCase()
  const telHref = phoneNumber ? `tel:${phoneNumber.replace(/[^\d+]/g, '')}` : ''
  // Inbox preview line: who it's from and the start of their message
  const preview = escapeHtml(`${props.firstName}: ${props.message.replace(/\s+/g, ' ').slice(0, 110)}`)

  const buttons = [
    email
      ? `<a href="mailto:${email}?subject=${encodeURIComponent(`Re: ${props.subject}`)}" style="display: inline-block; background: ${BRAND}; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 22px; border-radius: 8px; margin: 0 8px 8px 0;">Reply to ${firstName}</a>`
      : '',
    phoneNumber
      ? `<a href="${telHref}" style="display: inline-block; background: #ffffff; color: ${INK}; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 21px; border: 1px solid ${BORDER}; border-radius: 8px; margin: 0 8px 8px 0;">Call ${phoneNumber}</a>`
      : ''
  ].join('')

  const contactRows = detailsTable([
    ['Email', email ? `<a href="mailto:${email}" style="color: ${BRAND}; text-decoration: none;">${email}</a>` : undefined],
    ['Phone', phoneNumber ? `<a href="${telHref}" style="color: ${BRAND}; text-decoration: none;">${phoneNumber}</a>` : undefined]
  ])

  const interestRows = detailsTable([
    ['Property type', propertyType],
    ['Budget', priceRange],
    ['Timeframe', timeframe]
  ])

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>New inquiry from ${firstName} ${lastName}</title>
  <style>
    @media only screen and (max-width: 520px) {
      .card-pad { padding: 24px 20px !important; }
      .name { font-size: 22px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background: #f4f4f5; font-family: ${FONT}; -webkit-font-smoothing: antialiased;">
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0;">${preview}</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: #f4f4f5;">
    <tr>
      <td align="center" style="padding: 32px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px;">

          <!-- Brand -->
          <tr>
            <td style="padding: 0 4px 16px 4px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size: 13px; font-weight: 700; color: ${INK};">
                    <span style="display: inline-block; width: 8px; height: 8px; border-radius: 4px; background: ${BRAND}; margin-right: 8px; vertical-align: middle;"></span>Eileen Jonah · CENTURY 21 North East
                  </td>
                  <td align="right" style="font-size: 12px; color: ${MUTED};">${submitted}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td style="background: #ffffff; border: 1px solid ${BORDER}; border-radius: 12px; overflow: hidden;">
              <div style="height: 4px; background: ${BRAND}; line-height: 4px; font-size: 0;">&nbsp;</div>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td class="card-pad" style="padding: 32px 36px;">
                    <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${BRAND};">New website inquiry</p>
                    <h1 class="name" style="margin: 0 0 6px 0; font-size: 26px; line-height: 1.25; font-weight: 700; color: ${INK};">${firstName} ${lastName}</h1>
                    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.5; color: #3f3f46;">${subject}</p>

                    ${buttons ? `<div style="margin-bottom: 20px;">${buttons}</div>` : ''}

                    ${sectionLabel('Message')}
                    <div style="background: #fafafa; border-left: 3px solid ${BRAND}; border-radius: 0 8px 8px 0; padding: 16px 18px; margin-bottom: 28px;">
                      <p style="margin: 0; font-size: 15px; line-height: 1.65; color: ${INK}; white-space: pre-wrap;">${message}</p>
                    </div>

                    ${contactRows ? `${sectionLabel('Contact')}<div style="margin-bottom: 24px;">${contactRows}</div>` : ''}
                    ${interestRows ? `${sectionLabel('Looking for')}${interestRows}` : ''}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 4px 0 4px; font-size: 12px; line-height: 1.6; color: ${MUTED};">
              ${email ? `Reply to this email to respond directly to ${firstName}. ` : ''}All inquiries are saved in your <a href="${PORTAL_URL}" style="color: ${BRAND}; text-decoration: none; font-weight: 600;">portal</a>.<br>
              Sent from the contact form on jonahgroupre.com · Ref #${reference}
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

// Plain-text version for clients that don't render HTML (also helps deliverability)
export const contactSubmissionText = (props: ContactSubmissionEmailProps) =>
  [
    `New website inquiry — ${props.firstName} ${props.lastName}`,
    props.subject,
    '',
    props.message,
    '',
    props.email ? `Email: ${props.email}` : '',
    props.phoneNumber ? `Phone: ${props.phoneNumber}` : '',
    props.propertyType ? `Property type: ${props.propertyType}` : '',
    props.priceRange ? `Budget: ${props.priceRange}` : '',
    props.timeframe ? `Timeframe: ${props.timeframe}` : '',
    '',
    `Received ${formatSubmitted(props.createdAt)} · Ref #${props.id.slice(-8).toUpperCase()}`,
    `All inquiries: ${PORTAL_URL}`
  ]
    .filter((line, i, lines) => line !== '' || lines[i - 1] !== '')
    .join('\n')
