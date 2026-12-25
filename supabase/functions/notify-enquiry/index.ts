// Emails a new enquiry to the company it was sent to. It only accepts an enquiry id, reads the rest
// from the database, and sends each enquiry once, so it cannot be used to send arbitrary mail.
// Secrets: RESEND_API_KEY, MAIL_FROM (an address on a domain verified with Resend).
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const done = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const { id } = await req.json().catch(() => ({}))
  if (!/^[0-9a-f-]{36}$/.test(id ?? '')) return done(400, { error: 'Missing enquiry id' })
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  // Claim the enquiry first: a second call finds nothing to send
  const { data: e } = await db.from('enquiries').update({ notified_at: new Date().toISOString() }).eq('id', id).is('notified_at', null).select('*').maybeSingle()
  if (!e) return done(200, { sent: false })
  const { data: c } = await db.from('companies').select('notify_email').eq('id', e.company_id).single()
  if (!c?.notify_email) return done(200, { sent: false, reason: 'No address set for this company' })
  const text = [`Name: ${e.full_name}`, `Company: ${e.company_name}`, `Phone: ${e.phone}`, `Email: ${e.email}`, `Location: ${e.location}`, `Interest: ${e.interest || 'Not specified'}`, `Attachment: ${e.attachment_path ? 'Yes, open it in the dashboard' : 'None'}`, '', e.requirements].join('\n')
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: Deno.env.get('MAIL_FROM'), to: [c.notify_email], reply_to: e.email, subject: `Website enquiry: ${String(e.company_name).replace(/[\r\n]/g, ' ')}`, text }),
  })
  if (!r.ok) { await db.from('enquiries').update({ notified_at: null }).eq('id', id); return done(502, { sent: false }) }
  return done(200, { sent: true })
})
