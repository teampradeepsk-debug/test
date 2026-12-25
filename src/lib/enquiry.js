import { db, configured } from './supabase.js'

export const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
export const MAX_FILE = 10 * 1024 * 1024

export function validate(v, file) {
  const e = {}
  if (v.full_name.trim().length < 2) e.full_name = 'Enter your name.'
  if (!v.company_name.trim()) e.company_name = 'Enter your company name.'
  if (v.phone.replace(/\D/g, '').length < 8) e.phone = 'Enter a phone number with its area or country code.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = 'Enter an email address like name@company.com.'
  if (!v.location.trim()) e.location = 'Enter your city or plant location.'
  if (v.requirements.trim().length < 10) e.requirements = 'Tell us a little more, at least 10 characters.'
  if (file) {
    if (!FILE_TYPES.includes(file.type)) e.file = 'Attach a PDF, Word, Excel or image file.'
    else if (file.size > MAX_FILE) e.file = 'Choose a file smaller than 10 MB.'
  }
  return e
}

/** Stores the enquiry under the selected company. The notify-enquiry function emails that company. */
export async function submitEnquiry(v, file) {
  if (!configured) throw Object.assign(new Error('Form storage is not connected.'), { code: 'unconfigured' })
  const s = await db()
  const id = crypto.randomUUID()
  let attachment_path = null
  if (file) {
    attachment_path = `${v.company_id}/${id}/${file.name.replace(/[^\w.\-]+/g, '_').slice(-80)}`
    const { error } = await s.storage.from('enquiry-files').upload(attachment_path, file, { contentType: file.type })
    if (error) throw new Error('The document could not be uploaded. Try again, or send without it.')
  }
  const row = { id, attachment_path, source_path: location.pathname.slice(0, 200) }
  for (const k of ['company_id', 'full_name', 'company_name', 'phone', 'email', 'location', 'interest', 'requirements']) row[k] = v[k].trim()
  const { error } = await s.from('enquiries').insert(row)
  if (error) throw new Error('Your enquiry was not sent. Check your connection and try again.')
  s.functions.invoke('notify-enquiry', { body: { id } }).catch(() => {}) // the enquiry is already saved
  return id.slice(0, 8).toUpperCase()
}
export const asText = (v, c) => [`Enquiry for ${c.legalName}`, '', `Name: ${v.full_name}`, `Company: ${v.company_name}`, `Phone: ${v.phone}`, `Email: ${v.email}`, `Location: ${v.location}`, `Interest: ${v.interest}`, '', v.requirements].join('\n')
export const waLink = (n, text) => `https://wa.me/${n.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
