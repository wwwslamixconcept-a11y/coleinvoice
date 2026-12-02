import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const APP_URL = 'https://coleinvoice.site'
const LOGO_URL = `${APP_URL}/brand/logo.png?v=2`

const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('APP_ORIGIN') ?? APP_URL,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, 'Content-Type': 'application/json' },
})

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char] ?? char)

function emailLayout(
  preheader: string,
  eyebrow: string,
  title: string,
  intro: string,
  content: string,
  buttonLabel: string,
  buttonUrl: string,
) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#F4F7FC;font-family:Arial,Helvetica,sans-serif;color:#0B1740;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F4F7FC;">
    <tr><td align="center" style="padding:32px 14px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:separate;border-spacing:0;">
        <tr><td style="padding:25px 30px;background:#FFFFFF;border:1px solid #E4EAF5;border-bottom:0;border-radius:20px 20px 0 0;">
          <a href="${APP_URL}" style="display:inline-block;text-decoration:none;">
            <img src="${LOGO_URL}" width="220" alt="ColeInvoice" style="display:block;width:220px;max-width:100%;height:auto;border:0;outline:none;text-decoration:none;">
          </a>
        </td></tr>
        <tr><td style="padding:12px 30px 34px;background:#FFFFFF;border:1px solid #E4EAF5;border-top:0;border-bottom:0;">
          <span style="display:inline-block;padding:7px 11px;border-radius:999px;background:#EDF3FF;color:#174DE8;font-size:11px;font-weight:700;letter-spacing:1px;">${eyebrow}</span>
          <h1 style="margin:20px 0 12px;font-size:28px;line-height:1.25;letter-spacing:-.6px;color:#0B1740;">${title}</h1>
          <p style="margin:0 0 20px;font-size:15px;line-height:1.75;color:#526079;">${intro}</p>
          <div style="font-size:14px;line-height:1.75;color:#526079;">${content}</div>
          <div style="padding:26px 0 8px;">
            <a href="${buttonUrl}" style="display:inline-block;padding:14px 24px;border-radius:11px;background:#174DE8;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;">${buttonLabel}</a>
          </div>
        </td></tr>
        <tr><td align="center" style="padding:22px 24px;background:#F8FAFF;border:1px solid #E4EAF5;border-top:0;border-radius:0 0 20px 20px;">
          <p style="margin:0 0 6px;color:#64748B;font-size:12px;line-height:1.6;">Invoices. Receipts. Estimates. All in one place.</p>
          <p style="margin:0;color:#94A3B8;font-size:11px;line-height:1.6;">© ${new Date().getFullYear()} ColeInvoice. All rights reserved.</p>
          <p style="margin:7px 0 0;font-size:11px;"><a href="${APP_URL}" style="color:#174DE8;text-decoration:none;">coleinvoice.site</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405)

  const bearer = req.headers.get('Authorization')
  if (!bearer?.startsWith('Bearer ')) return reply({ error: 'Unauthorized' }, 401)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const resendKey = Deno.env.get('RESEND_API_KEY')
  const configuredFrom = Deno.env.get('RESEND_FROM')
  const adminEmail = Deno.env.get('ADMIN_NOTIFICATION_EMAIL')

  if (!supabaseUrl || !serviceRoleKey || !resendKey || !configuredFrom || !adminEmail) {
    return reply({ error: 'Email service is not configured' }, 500)
  }

  // Preserve your existing verified Resend sender. Add the display name if only an address is stored.
  const from = configuredFrom.includes('<')
    ? configuredFrom
    : `ColeInvoice <${configuredFrom}>`

  const db = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data, error } = await db.auth.getUser(bearer.slice(7))
  const user = data.user
  if (error || !user?.email) return reply({ error: 'Unauthorized' }, 401)

  // Keep the existing one-notification-row-per-user protection.
  const { error: insertError } = await db.from('signup_email_notifications')
    .insert({ user_id: user.id, status: 'pending' })

  if (insertError && insertError.code !== '23505') {
    return reply({ error: 'Could not queue emails' }, 500)
  }

  const { data: row, error: readError } = await db.from('signup_email_notifications')
    .select('status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (readError) return reply({ error: 'Could not check email status' }, 500)
  if (row?.status === 'sent') return reply({ ok: true, alreadySent: true })

  const send = async (to: string, subject: string, html: string) => {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
    })

    if (!response.ok) {
      throw new Error(`Resend error ${response.status}: ${(await response.text()).slice(0, 500)}`)
    }
  }

  const name = escapeHtml(String(user.user_metadata?.full_name ?? 'there').trim() || 'there')
  const email = escapeHtml(user.email)
  const registeredAt = escapeHtml(new Date(user.created_at).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }))

  const customerHtml = emailLayout(
    'Your ColeInvoice account is ready. Start creating professional business documents.',
    'ACCOUNT CREATED',
    `Welcome to ColeInvoice, ${name}.`,
    'Your account has been created successfully. You can now manage your business documents from one simple workspace.',
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #E4EAF5;border-radius:13px;background:#F8FAFF;">
      <tr><td style="padding:18px 19px;">
        <p style="margin:0 0 8px;color:#0B1740;font-size:15px;font-weight:700;">Your workspace is ready</p>
        <p style="margin:0;color:#526079;font-size:14px;line-height:1.75;">Create invoices, prepare estimates, issue receipts, save client details and download professional PDFs.</p>
      </td></tr>
    </table>
    <p style="margin:18px 0 0;color:#526079;font-size:14px;line-height:1.75;">You can update your business information and choose your preferred invoice design whenever you are ready.</p>`,
    'Open your dashboard',
    `${APP_URL}/dashboard`,
  )

  const adminHtml = emailLayout(
    'A new customer has registered on ColeInvoice.',
    'NEW REGISTRATION',
    'A new customer just joined ColeInvoice.',
    'A new account has been created on your platform. Here are the registration details.',
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #E4EAF5;border-radius:13px;border-collapse:separate;border-spacing:0;">
      <tr>
        <td style="padding:13px 15px;color:#64748B;font-size:11px;font-weight:700;letter-spacing:.6px;border-bottom:1px solid #E4EAF5;">CUSTOMER NAME</td>
        <td align="right" style="padding:13px 15px;color:#0B1740;font-size:13px;font-weight:700;border-bottom:1px solid #E4EAF5;">${name}</td>
      </tr>
      <tr>
        <td style="padding:13px 15px;color:#64748B;font-size:11px;font-weight:700;letter-spacing:.6px;border-bottom:1px solid #E4EAF5;">EMAIL ADDRESS</td>
        <td align="right" style="padding:13px 15px;color:#0B1740;font-size:13px;font-weight:700;border-bottom:1px solid #E4EAF5;">${email}</td>
      </tr>
      <tr>
        <td style="padding:13px 15px;color:#64748B;font-size:11px;font-weight:700;letter-spacing:.6px;">REGISTERED</td>
        <td align="right" style="padding:13px 15px;color:#0B1740;font-size:13px;font-weight:700;">${registeredAt} UTC</td>
      </tr>
    </table>`,
    'Open admin dashboard',
    `${APP_URL}/admin`,
  )

  try {
    await send(user.email, 'Welcome to ColeInvoice', customerHtml)
    await send(adminEmail, 'New ColeInvoice registration', adminHtml)

    await db.from('signup_email_notifications').update({
      status: 'sent',
      sent_at: new Date().toISOString(),
      last_error: null,
      updated_at: new Date().toISOString(),
    }).eq('user_id', user.id)

    console.info('[ColeInvoice] Signup emails sent for user', user.id)
    return reply({ ok: true })
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown email error'

    await db.from('signup_email_notifications').update({
      status: 'failed',
      last_error: message.slice(0, 1000),
      updated_at: new Date().toISOString(),
    }).eq('user_id', user.id)

    console.error('[ColeInvoice] Signup email delivery failed:', message)
    return reply({ error: 'Signup email delivery failed' }, 502)
  }
})
