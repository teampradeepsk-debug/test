import { useCallback, useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Download, ExternalLink, LogOut, Paperclip, Plus, Trash2, Upload } from 'lucide-react'
import { db, configured } from '../../lib/supabase.js'
import { bundled } from '../../data/companies/index.js'
import { mergeCompany, fromRow, toRow, KEYS } from '../../lib/content.js'
import { useSeo } from '../../lib/seo.js'
import '../../styles/admin.css'

const TABS = ['Enquiries', 'Products', 'Content', 'Contact', 'SEO']
const MODELS = ['drum', 'grease', 'aerosol', 'canister', 'bottle', 'probe', 'skimmer', 'bearing']
const words = (k) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()).replace(/\bUrl\b/, 'file').replace(/\bCta\b/, 'button')
const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export default function Admin() {
  useSeo({ title: 'Dashboard', noindex: true })
  const [session, setSession] = useState(configured ? undefined : null)
  useEffect(() => {
    if (!configured) return
    let off
    db().then(async (s) => { const { data } = await s.auth.getSession(); setSession(data.session); off = s.auth.onAuthStateChange((_, x) => setSession(x)).data.subscription })
    return () => off?.unsubscribe()
  }, [])
  if (!configured) return <div className="adm login"><div><h1>Connect the database</h1><p>The dashboard needs a Supabase project. Run <code>supabase/schema.sql</code>, then set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> and rebuild. The README has each step.</p><a className="b" href={import.meta.env.BASE_URL}>Back to the website</a></div></div>
  if (session === undefined) return <div className="adm login" role="status">Loading</div>
  return session ? <Dashboard session={session} /> : <Login />
}

function Login() {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    const f = new FormData(e.currentTarget), { error } = await (await db()).auth.signInWithPassword({ email: f.get('email'), password: f.get('password') })
    if (error) setErr('That email and password do not match an account.')
    setBusy(false)
  }
  return <div className="adm login"><form onSubmit={go}><h1>Dashboard</h1><label>Email<input name="email" type="email" autoComplete="username" required /></label><label>Password<input name="password" type="password" autoComplete="current-password" required /></label>{err && <p className="err" role="alert">{err}</p>}<button className="b main" disabled={busy}>Sign in</button></form></div>
}

function Dashboard({ session }) {
  const [allowed, setAllowed] = useState(null), [id, setId] = useState(null), [tab, setTab] = useState('Enquiries'), [msg, setMsg] = useState(null), [dirty, setDirty] = useState(false)
  useEffect(() => { (async () => {
    const { data } = await (await db()).from('admins').select('company_id').eq('user_id', session.user.id)
    const ids = data?.some((a) => !a.company_id) ? bundled.map((b) => b.id) : bundled.map((b) => b.id).filter((x) => data?.some((a) => a.company_id === x))
    setAllowed(ids); setId(ids[0])
  })() }, [session.user.id])
  const say = useCallback((text, bad) => { setMsg({ text, bad }); setTimeout(() => setMsg(null), 4500) }, [])
  useEffect(() => { const h = (e) => { if (dirty) e.preventDefault() }; window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h) }, [dirty])
  const leave = (f) => { if (dirty && !confirm('Leave without saving your changes?')) return; setDirty(false); f() }
  const out = async () => (await db()).auth.signOut()
  if (!allowed) return <div className="adm login" role="status">Loading</div>
  if (!allowed.length) return <div className="adm login"><div><h1>No access yet</h1><p>{session.user.email} is signed in but is not an administrator. Add it to the <code>admins</code> table.</p><button className="b" onClick={out}>Sign out</button></div></div>
  const base = bundled.find((b) => b.id === id)
  return (
    <div className="adm">
      <header>
        <strong>{base.name}</strong>
        <nav aria-label="Sections">{TABS.map((t) => <button key={t} aria-current={t === tab ? 'page' : undefined} onClick={() => t !== tab && leave(() => setTab(t))}>{t}</button>)}</nav>
        <div className="end"><a href={`${import.meta.env.BASE_URL}`} target="_blank" rel="noreferrer">View site<ExternalLink size={16} /></a><button onClick={out}>Sign out<LogOut size={16} /></button></div>
      </header>
      <main key={id + tab}>
        {tab === 'Enquiries' && <Enquiries company={base} say={say} />}
        {tab === 'Products' && <Products base={base} say={say} setDirty={setDirty} />}
        {['Content', 'Contact', 'SEO'].includes(tab) && <Content base={base} tab={tab} say={say} setDirty={setDirty} />}
      </main>
      {msg && <p className={`toast ${msg.bad ? 'bad' : ''}`} role={msg.bad ? 'alert' : 'status'}>{msg.text}</p>}
    </div>
  )
}

// A leading = + - @ would run as a formula in a spreadsheet
export const csvCell = (v) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"` }
function Enquiries({ company, say }) {
  const [rows, setRows] = useState(null), [q, setQ] = useState(''), [st, setSt] = useState('all'), [open, setOpen] = useState(null)
  const load = useCallback(async () => { const { data, error } = await (await db()).from('enquiries').select('*').eq('company_id', company.id).order('created_at', { ascending: false }).limit(2000); error ? say('Enquiries could not be loaded.', true) : setRows(data) }, [company.id, say])
  useEffect(() => { load() }, [load])
  const list = (rows || []).filter((r) => (st === 'all' || r.status === st) && (!q || JSON.stringify(Object.values(r)).toLowerCase().includes(q.toLowerCase())))
  const status = async (r, v) => { const { error } = await (await db()).from('enquiries').update({ status: v }).eq('id', r.id); if (error) return say('The status was not saved.', true); setRows((x) => x.map((y) => (y.id === r.id ? { ...y, status: v } : y))) }
  const del = async (r) => { if (!confirm(`Delete the enquiry from ${r.full_name}? This cannot be undone.`)) return; const s = await db(); const { error } = await s.from('enquiries').delete().eq('id', r.id); if (error) return say('The enquiry was not deleted.', true); if (r.attachment_path) await s.storage.from('enquiry-files').remove([r.attachment_path]); setRows((x) => x.filter((y) => y.id !== r.id)) }
  const file = async (r) => { const { data, error } = await (await db()).storage.from('enquiry-files').createSignedUrl(r.attachment_path, 120, { download: true }); error ? say('The file could not be opened.', true) : window.open(data.signedUrl, '_blank', 'noopener') }
  const csv = () => {
    const k = ['created_at', 'status', 'full_name', 'company_name', 'phone', 'email', 'location', 'interest', 'requirements']
    const text = '\ufeff' + [k.map((x) => csvCell(words(x).replace(/_/g, ' '))).join(','), ...list.map((r) => k.map((x) => csvCell(r[x])).join(','))].join('\r\n')
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: `${company.id}-enquiries-${new Date().toLocaleDateString('en-CA')}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <>
      <div className="bar"><h1>Enquiries</h1><input type="search" placeholder="Search" aria-label="Search enquiries" value={q} onChange={(e) => setQ(e.target.value)} /><select aria-label="Status" value={st} onChange={(e) => setSt(e.target.value)}>{['all', 'new', 'contacted', 'quoted', 'closed'].map((x) => <option key={x} value={x}>{words(x)}</option>)}</select><button className="b" onClick={csv} disabled={!list.length}><Download size={17} />Export {list.length} leads</button></div>
      {rows && !list.length && <p className="empty">{rows.length ? 'No enquiries match this filter.' : `No enquiries for ${company.name} yet. New ones from the website appear here.`}</p>}
      <ul className="enq">{list.map((r) => (
        <li key={r.id}>
          <button className="row" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}><b>{r.full_name}</b><span>{r.company_name}</span><span>{r.interest || 'General'}</span><time>{new Date(r.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</time><em className={r.status}>{r.status}</em></button>
          {open === r.id && <div className="det"><p>{r.requirements}</p><p><a href={`tel:${r.phone}`}>{r.phone}</a> <a href={`mailto:${r.email}`}>{r.email}</a> <span>{r.location}</span></p><div>{['new', 'contacted', 'quoted', 'closed'].map((s) => <button key={s} className="b" aria-pressed={r.status === s} onClick={() => status(r, s)}>{words(s)}</button>)}{r.attachment_path && <button className="b" onClick={() => file(r)}><Paperclip size={16} />Attachment</button>}<button className="b del" onClick={() => del(r)}><Trash2 size={16} />Delete</button></div></div>}
        </li>))}</ul>
    </>
  )
}

/** Uploads to the public media bucket under this company's folder. */
function FileField({ label, value, accept, company, onChange, say }) {
  const [busy, setBusy] = useState(false)
  const up = async (e) => {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    if (f.size > 50 * 1024 * 1024) return say('Choose a file smaller than 50 MB.', true)
    setBusy(true)
    const ext = f.name.split('.').pop().toLowerCase(), type = { glb: 'model/gltf-binary', gltf: 'model/gltf+json' }[ext] || f.type
    const path = `${company}/${Date.now()}-${f.name.replace(/[^\w.\-]+/g, '_')}`, s = await db()
    const { error } = await s.storage.from('media').upload(path, new Blob([f], { type }), { contentType: type, cacheControl: '31536000' })
    setBusy(false)
    if (error) return say(`Upload failed: ${error.message}`, true)
    onChange(s.storage.from('media').getPublicUrl(path).data.publicUrl)
  }
  return <div className="ff"><span>{label}</span><div><input aria-label={`${label} address`} value={value || ''} placeholder="None" onChange={(e) => onChange(e.target.value || null)} /><label className="b"><Upload size={16} />{busy ? 'Uploading' : 'Upload'}<input type="file" accept={accept} onChange={up} disabled={busy} /></label></div></div>
}

/** Renders any part of a company's content as a form, following its shape. */
function Field({ k, v, sample, path, set, company, say }) {
  const label = words(String(k))
  if (/^(image|logoUrl|modelUrl)$/.test(k)) return <FileField label={label} value={v} accept={k === 'modelUrl' ? '.glb,.gltf' : 'image/*'} company={company} onChange={(x) => set(path, x)} say={say} />
  if (k === 'accent') return <label>Accent colour<input type="color" value={v} onChange={(e) => set(path, e.target.value)} /></label>
  if (typeof v === 'boolean') return <label className="ck"><input type="checkbox" checked={v} onChange={(e) => set(path, e.target.checked)} />{label}</label>
  if (typeof v === 'number') return <label>{label}<input type="number" value={v} onChange={(e) => set(path, Number(e.target.value))} /></label>
  if (Array.isArray(v)) {
    const blank = (x) => (Array.isArray(x) ? x.map(() => '') : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([a, b]) => [a, Array.isArray(b) ? [] : typeof b === 'number' ? 0 : typeof b === 'string' ? '' : b])) : '')
    const shape = v[0] ?? sample?.[0] ?? ''
    const mv = (i, d) => { const n = [...v]; [n[i], n[i + d]] = [n[i + d], n[i]]; set(path, n) }
    const fixed = k === 'scenes'
    return <fieldset><legend>{label}</legend>{v.map((x, i) => <div className="item" key={i}><div className="in"><Field k={typeof x === 'object' ? x.name || x.title?.toString?.() || x.mark || `${label} ${i + 1}` : i + 1} v={x} sample={shape} path={[...path, i]} set={set} company={company} say={say} /></div>{!fixed && <span className="mv"><button type="button" aria-label="Move up" disabled={!i} onClick={() => mv(i, -1)}><ArrowUp size={16} /></button><button type="button" aria-label="Move down" disabled={i === v.length - 1} onClick={() => mv(i, 1)}><ArrowDown size={16} /></button><button type="button" aria-label="Remove" onClick={() => set(path, v.filter((_, n) => n !== i))}><Trash2 size={16} /></button></span>}</div>)}{!fixed && <button type="button" className="b" onClick={() => set(path, [...v, blank(shape)])}><Plus size={16} />Add</button>}</fieldset>
  }
  if (v && typeof v === 'object') return <fieldset><legend>{label}</legend>{Object.entries(v).map(([a, b]) => <Field key={a} k={a} v={b} sample={sample?.[a]} path={[...path, a]} set={set} company={company} say={say} />)}</fieldset>
  const s = v ?? '', long = s.length > 70 || /text|description|statement|vision|mission|founder/i.test(k)
  return <label>{label}{long ? <textarea rows={Math.min(8, Math.ceil(s.length / 70) + 1)} value={s} onChange={(e) => set(path, e.target.value || null)} /> : <input value={s} onChange={(e) => set(path, e.target.value || (v === null ? null : ''))} />}</label>
}
const setIn = (o, [h, ...t], v) => { const c = Array.isArray(o) ? [...o] : { ...o }; c[h] = t.length ? setIn(c[h], t, v) : v; return c }

const SHAPES = { services: [{ name: '', image: 'images/visit.webp', text: '' }], industries: [{ name: '', image: 'images/manufacturing.webp', text: '', needs: [] }] }
function Content({ base, tab, say, setDirty }) {
  const keys = tab === 'Contact' ? ['contact'] : tab === 'SEO' ? ['seo'] : KEYS.filter((k) => !['contact', 'seo'].includes(k))
  const [data, setData] = useState(null), [stored, setStored] = useState({}), [busy, setBusy] = useState(false)
  useEffect(() => { (async () => { const { data: r, error } = await (await db()).from('companies').select('content').eq('id', base.id).single(); if (error) return say('Content could not be loaded.', true); setStored(r.content); const m = mergeCompany(base, r); setData(Object.fromEntries(keys.map((k) => [k, m[k] ?? null]))) })() }, [base.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (p, v) => { setDirty(true); setData((d) => setIn(d, p, v)) }
  const save = async (e) => {
    e.preventDefault(); setBusy(true)
    const s = await db(), { data: now } = await s.from('companies').select('content').eq('id', base.id).single() // keep other tabs' edits
    const content = { ...(now?.content || stored), ...data }
    const { data: ok, error } = await s.from('companies').update({ content, updated_at: new Date().toISOString() }).eq('id', base.id).select('id')
    setBusy(false)
    if (error || !ok?.length) return say('Your changes were not saved. Try again.', true)
    setStored(content); setDirty(false); say('Saved. The website shows it on the next visit.')
  }
  if (!data) return null
  return <form onSubmit={save}><div className="bar stick"><h1>{tab}</h1><button className="b main" disabled={busy}>{busy ? 'Saving' : 'Save changes'}</button></div><div className="fields">{keys.map((k) => <Field key={k} k={k} v={data[k]} sample={base[k]?.length ? base[k] : SHAPES[k]} path={[k]} set={set} company={base.id} say={say} />)}</div></form>
}

function Products({ base, say, setDirty }) {
  const [list, setList] = useState(null), [i, setI] = useState(0), [busy, setBusy] = useState(false), [gone, setGone] = useState([])
  const load = useCallback(async () => { const { data, error } = await (await db()).from('products').select('*').eq('company_id', base.id).order('sort'); if (error) return say('Products could not be loaded.', true); setList(data.length ? data.map((r) => ({ ...fromRow(r), published: r.published })) : base.products.map((p) => ({ ...p, published: true }))); setGone([]) }, [base, say])
  useEffect(() => { load() }, [load])
  if (!list) return null
  const p = list[i], put = (v) => { setDirty(true); setList((l) => l.map((x, n) => (n === i ? { ...x, ...v } : x))) }
  const add = () => { setDirty(true); setList((l) => [...l, { slug: '', name: '', category: '', description: '', applications: [], specs: [], model: 'bearing', published: true, isNew: true }]); setI(list.length) }
  const drop = () => { if (!confirm(`Delete ${p.name || 'this product'}?`)) return; setDirty(true); if (p.id) setGone((g) => [...g, p.id]); setList((l) => l.filter((_, n) => n !== i)); setI(0) }
  const mv = (d) => { setDirty(true); setList((l) => { const n = [...l]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n }); setI(i + d) }
  const save = async () => {
    const rows = list.map((x, n) => ({ ...toRow({ ...x, slug: x.slug || slugify(x.name) }, base.id, n), id: x.id || crypto.randomUUID(), published: x.published }))
    if (rows.some((r) => !r.name.trim() || !r.slug)) return say('Every product needs a name.', true)
    if (new Set(rows.map((r) => r.slug)).size < rows.length) return say('Two products have the same name. Rename one.', true)
    setBusy(true)
    const s = await db()
    const a = gone.length ? await s.from('products').delete().in('id', gone) : {}
    const b = a.error || !rows.length ? {} : await s.from('products').upsert(rows)
    setBusy(false)
    if (a.error || b.error) return say('The products were not saved. Try again.', true)
    setDirty(false); say('Products saved.'); load()
  }
  const lines = (t) => t.split('\n').map((x) => x.trimStart())
  return (
    <>
      <div className="bar stick"><h1>Products</h1><button className="b" onClick={add}><Plus size={17} />Add product</button><button className="b main" onClick={save} disabled={busy}>{busy ? 'Saving' : 'Save changes'}</button></div>
      <div className="two">
        <ul className="pick">{list.map((x, n) => <li key={x.id || n}><button aria-current={n === i ? 'true' : undefined} onClick={() => setI(n)}>{x.name || 'New product'}{!x.published && <small>Hidden</small>}</button></li>)}</ul>
        {p && <div className="fields">
          <label>Name<input value={p.name} onChange={(e) => put({ name: e.target.value, ...(!p.isNew ? {} : { slug: slugify(e.target.value) }) })} /></label>
          <label>Category<input value={p.category} onChange={(e) => put({ category: e.target.value })} /></label>
          <label>Technical description<textarea rows="3" value={p.description} onChange={(e) => put({ description: e.target.value })} /></label>
          <label>Applications, one per line<textarea rows="4" value={p.applications.join('\n')} onChange={(e) => put({ applications: lines(e.target.value) })} onBlur={() => put({ applications: p.applications.filter(Boolean) })} /></label>
          <label>Specifications, one per line as Name: value<textarea rows="5" value={p.specs.map(([a, b]) => (b === undefined ? a : `${a}: ${b}`)).join('\n')} onChange={(e) => put({ specs: lines(e.target.value).map((l) => { const c = l.indexOf(':'); return c < 0 ? [l] : [l.slice(0, c), l.slice(c + 1).trimStart()] }) })} onBlur={() => put({ specs: p.specs.filter((x) => x[0]).map(([a, b]) => [a, b ?? '']) })} /></label>
          <label>Built-in model, used when no 3D file is uploaded<select value={p.model} onChange={(e) => put({ model: e.target.value })}>{MODELS.map((m) => <option key={m}>{m}</option>)}</select></label>
          <FileField label="3D model (.glb or .gltf)" value={p.modelUrl} accept=".glb,.gltf" company={base.id} onChange={(v) => put({ modelUrl: v })} say={say} />
          <FileField label="Image" value={p.imageUrl} accept="image/*" company={base.id} onChange={(v) => put({ imageUrl: v })} say={say} />
          <FileField label="Video" value={p.videoUrl} accept="video/mp4,video/webm" company={base.id} onChange={(v) => put({ videoUrl: v })} say={say} />
          <FileField label="Brochure (PDF)" value={p.brochureUrl} accept="application/pdf" company={base.id} onChange={(v) => put({ brochureUrl: v })} say={say} />
          <label className="ck"><input type="checkbox" checked={p.published} onChange={(e) => put({ published: e.target.checked })} />Show on the website</label>
          <div className="acts"><button className="b" disabled={!i} onClick={() => mv(-1)}><ArrowUp size={16} />Move up</button><button className="b" disabled={i === list.length - 1} onClick={() => mv(1)}><ArrowDown size={16} />Move down</button><button className="b del" onClick={drop}><Trash2 size={16} />Delete</button></div>
        </div>}
      </div>
    </>
  )
}
