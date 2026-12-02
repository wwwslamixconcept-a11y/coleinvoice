import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('APP_ORIGIN') ?? 'https://coleinvoice.site',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, 'Content-Type': 'application/json' },
})

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405)
  const bearer = req.headers.get('Authorization')
  if (!bearer?.startsWith('Bearer ')) return reply({ error: 'Unauthorized' }, 401)

  const url = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const resendKey = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('RESEND_FROM')
  const adminEmail = Deno.env.get('ADMIN_NOTIFICATION_EMAIL')
  if (!resendKey || !from || !adminEmail) return reply({ error: 'Email service is not configured' }, 500)

  const db = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })
  const { data, error } = await db.auth.getUser(bearer.slice(7))
  const user = data.user
  if (error || !user?.email) return reply({ error: 'Unauthorized' }, 401)

  const { error: insertError } = await db.from('signup_email_notifications')
    .insert({ user_id: user.id, status: 'pending' })
  if (insertError && insertError.code !== '23505') return reply({ error: 'Could not queue emails' }, 500)

  const { data: row, error: readError } = await db.from('signup_email_notifications')
    .select('status').eq('user_id', user.id).maybeSingle()
  if (readError) return reply({ error: 'Could not check email status' }, 500)
  if (row?.status === 'sent') return reply({ ok: true, alreadySent: true })

  const send = async (to: string, subject: string, html: string) => {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, html }),
    })
    if (!res.ok) throw new Error(`Resend error ${res.status}: ${(await res.text()).slice(0, 500)}`)
  }
  const name = String(user.user_metadata?.full_name ?? 'there').replace(/[<>&"]/g, '')
  const email = user.email.replace(/[<>&"]/g, '')
  try {
    await send(user.email, 'Welcome to ColeInvoice',
      `<h1>Welcome to ColeInvoice, ${name}.</h1><p>Your account has been created successfully.</p><p><a href="https://coleinvoice.site/dashboard">Open ColeInvoice</a></p>`)
    await send(adminEmail, 'New ColeInvoice registration',
      `<h1>New customer registration</h1><p><b>Name:</b> ${name}</p><p><b>Email:</b> ${email}</p><p><b>Registered:</b> ${user.created_at}</p><p><a href="https://coleinvoice.site/admin">Open admin dashboard</a></p>`)
    await db.from('signup_email_notifications').update({
      status: 'sent', sent_at: new Date().toISOString(), last_error: null, updated_at: new Date().toISOString(),
    }).eq('user_id', user.id)
    return reply({ ok: true })
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown email error'
    await db.from('signup_email_notifications').update({
      status: 'failed', last_error: message.slice(0, 1000), updated_at: new Date().toISOString(),
    }).eq('user_id', user.id)
    console.error(message)
    return reply({ error: 'Signup email delivery failed' }, 502)
  }
})
