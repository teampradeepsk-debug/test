const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const configured = Boolean(url && key)
let client
export async function db() {
  if (!configured) return null
  if (!client) client = import('@supabase/supabase-js').then((m) => m.createClient(url, key))
  return client
}
