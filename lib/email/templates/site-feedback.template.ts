import { SITE_URL } from '@/lib/schema/eileen'

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const siteFeedbackTemplate = ({
  label,
  message,
  email,
  page,
  userAgent
}: {
  label: string
  message: string
  email: string
  page: string
  userAgent: string
}) => `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:640px;margin:0 auto;padding:40px 24px;">

    <div style="display:inline-block;padding:6px 14px;background:#a78bfa;margin-bottom:20px;">
      <p style="margin:0;color:#ffffff;font-size:12px;font-family:'Courier New',monospace;letter-spacing:0.2em;text-transform:uppercase;font-weight:700;">
        &nbsp;${escape(label)}
      </p>
    </div>

    <p style="margin:0 0 28px 0;color:#09090b;font-size:16px;line-height:1.7;white-space:pre-wrap;">${escape(message)}</p>

    <table style="width:100%;border-collapse:collapse;font-size:13px;">
      <tr>
        <td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#52525b;font-family:'Courier New',monospace;width:90px;">From</td>
        <td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#09090b;">${email ? `<a href="mailto:${escape(email)}" style="color:#0891b2;">${escape(email)}</a>` : 'No email left'}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#52525b;font-family:'Courier New',monospace;">Page</td>
        <td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#09090b;">${page ? `<a href="${SITE_URL}${escape(page)}" style="color:#0891b2;">${escape(page)}</a>` : 'Unknown'}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#52525b;font-family:'Courier New',monospace;">Device</td>
        <td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#52525b;font-size:12px;">${escape(userAgent || 'Unknown')}</td>
      </tr>
    </table>

  </div>
</body>
</html>
`
