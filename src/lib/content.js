import { bundled } from '../data/companies/index.js'
import { db, configured } from './supabase.js'
import { useStore } from './store.js'

export const KEYS = ['name', 'nameLines', 'legalName', 'tagline', 'specialism', 'logoUrl', 'accent', 'modelUrl', 'hero', 'story', 'about', 'solutions', 'knowledge', 'services', 'industries', 'contact', 'seo']

/** Database content wins; anything not edited yet falls back to the bundled configuration. */
export function mergeCompany(base, row, products) {
  const c = { ...base }
  for (const k of KEYS) if (row?.content && k in row.content) c[k] = row.content[k]
  if (products?.length) c.products = products.map(fromRow)
  return c
}
export const fromRow = (p) => ({ id: p.id, slug: p.slug, name: p.name, category: p.category || '', description: p.description || '', applications: p.applications || [], specs: p.specs || [], model: p.model || 'bearing', modelUrl: p.model_url, imageUrl: p.image_url, videoUrl: p.video_url, brochureUrl: p.brochure_url })
export const toRow = (p, company_id, sort) => ({ company_id, slug: p.slug, name: p.name, category: p.category, description: p.description, applications: p.applications, specs: p.specs, model: p.model, model_url: p.modelUrl || null, image_url: p.imageUrl || null, video_url: p.videoUrl || null, brochure_url: p.brochureUrl || null, sort, published: true })

export async function loadCompanies() {
  if (!configured) return
  try {
    const s = await db()
    const [{ data: rows, error }, { data: products }] = await Promise.all([s.from('companies').select('id, content'), s.from('products').select('*').eq('published', true).order('sort')])
    if (error) throw error
    if (rows?.length) useStore.setState({ companies: bundled.map((b) => mergeCompany(b, rows.find((r) => r.id === b.id), products?.filter((p) => p.company_id === b.id))) })
  } catch (e) { console.warn('Using bundled content.', e.message) }
}
