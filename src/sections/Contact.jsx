import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Check, LoaderCircle, Mail, MapPin, MessageCircle, Paperclip, Phone, X } from 'lucide-react'
import { gsap, useGSAP, reducedMotion } from '../lib/scroll.js'
import { useStageSection } from '../hooks/useStage.js'
import { contactPose } from '../lib/poses.js'
import { useStore } from '../lib/store.js'
import { validate, submitEnquiry, asText, waLink, FILE_TYPES } from '../lib/enquiry.js'
import { Btn, Lines, useRise, Wordmark } from '../components/ui.jsx'
import { linksFor } from '../components/Nav.jsx'

const EMPTY = { full_name: '', company_name: '', phone: '', email: '', location: '', interest: '', requirements: '' }
const FIELDS = [['full_name', 'Full name', 'name'], ['company_name', 'Company name', 'organization'], ['phone', 'Phone number', 'tel', 'tel'], ['email', 'Email address', 'email', 'email'], ['location', 'Location', 'address-level2']]

export function EnquiryForm({ company }) {
  const companies = useStore((s) => s.companies), [q] = useSearchParams()
  const [to, setTo] = useState(company.id), [v, setV] = useState(EMPTY), [file, setFile] = useState(null), [err, setErr] = useState({}), [state, setState] = useState({ s: 'idle' })
  const form = useRef(), pick = useRef(), done = useRef()
  const target = companies.find((c) => c.id === to) || company
  const options = [...target.products.map((p) => p.name), ...target.services.map((s) => s.name), ...target.industries.map((s) => s.name), 'Callback request', 'Site visit']
  const wanted = q.get('interest')
  useEffect(() => { if (wanted) setV((o) => ({ ...o, interest: wanted })) }, [wanted])
  useEffect(() => { if (state.s === 'done') done.current?.focus() }, [state.s])
  const set = (k) => (e) => { const x = e.target.value; setV((o) => ({ ...o, [k]: x })); if (err[k]) setErr(({ [k]: _, ...r }) => r) }
  const send = async (e) => {
    e.preventDefault()
    if (form.current.elements.website.value) return // filled only by bots
    const bad = validate(v, file); setErr(bad)
    if (Object.keys(bad).length) { const f = form.current.elements[Object.keys(bad)[0]]; return (f?.focus ? f : pick.current)?.focus() }
    setState({ s: 'sending' })
    try { setState({ s: 'done', ref: await submitEnquiry({ ...v, company_id: to }, file) }) }
    catch (x) { setState({ s: x.code === 'unconfigured' ? 'manual' : 'error', msg: x.message }) }
  }
  const again = () => { setV(EMPTY); setFile(null); setState({ s: 'idle' }) }
  if (state.s === 'done') return (
    <div className="sent" ref={done} tabIndex="-1" role="status"><span className="tick"><Check size={30} /></span><h3>Enquiry sent to {target.name}.</h3><p>Reference {state.ref}. The team will reply to {v.email}.</p><Btn kind="line" arrow={null} onClick={again}>Send another enquiry</Btn></div>
  )
  const F = (k, label, auto, type = 'text') => (
    <div className={`f ${err[k] ? 'bad' : ''}`} key={k}><label htmlFor={k}>{label}</label><input id={k} name={k} type={type} autoComplete={auto} value={v[k]} onChange={set(k)} aria-invalid={!!err[k]} aria-describedby={err[k] ? k + '-e' : undefined} />{err[k] && <p id={k + '-e'}>{err[k]}</p>}</div>
  )
  return (
    <form className="form" ref={form} onSubmit={send} noValidate>
      {companies.length > 1 && <fieldset className="who"><legend>Send this to</legend>{companies.slice(0, 2).map((c) => <label key={c.id} style={{ '--accent': c.accent }}><input type="radio" name="company_id" value={c.id} checked={to === c.id} onChange={() => { setTo(c.id); setV((o) => ({ ...o, interest: '' })) }} /><span>{c.name}</span></label>)}</fieldset>}
      {FIELDS.map((f) => F(...f))}
      <div className="f"><label htmlFor="interest">Product or service</label><select id="interest" name="interest" value={v.interest} onChange={set('interest')}><option value="">Not sure yet</option>{v.interest && !options.includes(v.interest) && <option>{v.interest}</option>}{options.map((o) => <option key={o}>{o}</option>)}</select></div>
      <div className={`f full ${err.requirements ? 'bad' : ''}`}><label htmlFor="requirements">Project requirements</label><textarea id="requirements" name="requirements" rows="4" value={v.requirements} onChange={set('requirements')} aria-invalid={!!err.requirements} aria-describedby={err.requirements ? 'req-e' : undefined} />{err.requirements && <p id="req-e">{err.requirements}</p>}</div>
      <div className={`f full file ${err.file ? 'bad' : ''}`}>
        <input ref={pick} id="file" type="file" accept={FILE_TYPES.join()} onChange={(e) => { setFile(e.target.files[0] || null); setErr(({ file: _, ...r }) => r) }} />
        <label htmlFor="file"><Paperclip size={18} aria-hidden="true" />{file ? file.name : 'Attach a drawing or document (optional, up to 10 MB)'}</label>
        {file && <button type="button" aria-label="Remove the file" onClick={() => { setFile(null); pick.current.value = '' }}><X size={18} /></button>}
        {err.file && <p>{err.file}</p>}
      </div>
      <input className="hp" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" />
      <div className="full send"><Btn type="submit" disabled={state.s === 'sending'}>{state.s === 'sending' ? <><LoaderCircle className="turn" size={18} /> Sending</> : 'Send enquiry'}</Btn></div>
      {state.s === 'error' && <p className="full alert" role="alert">{state.msg}</p>}
      {state.s === 'manual' && (
        <div className="full alert" role="alert">
          {target.contact.email || target.contact.whatsapp
            ? <><p>Nothing has been sent yet: this form is not connected to {target.name}’s inbox. Send the same details directly:</p><div className="alert-b">{target.contact.whatsapp && <a href={waLink(target.contact.whatsapp, asText(v, target))} target="_blank" rel="noreferrer"><MessageCircle size={18} />WhatsApp</a>}{target.contact.email && <a href={`mailto:${target.contact.email}?subject=${encodeURIComponent('Enquiry: ' + (v.interest || v.company_name))}&body=${encodeURIComponent(asText(v, target))}`}><Mail size={18} />Email</a>}</div></>
            : <p>Nothing has been sent: {target.name} has no contact details yet. Add them in the dashboard.</p>}
        </div>
      )}
    </form>
  )
}

export function Contact({ company: c, index }) {
  const ref = useRef(), [map, setMap] = useState(false), k = c.contact
  useStageSection(ref, 'contact', { pose: () => contactPose(index) })
  useRise(ref, { start: 'top 60%' })
  useGSAP(() => { if (!reducedMotion()) gsap.from('.form > *, .reach > *', { autoAlpha: 0, y: 24, duration: 0.7, stagger: 0.04, ease: 'power3.out', scrollTrigger: { trigger: '.contact-g', start: 'top 75%', once: true } }) }, { scope: ref })
  const mapUrl = k.mapQuery && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(k.mapQuery)}`
  return (
    <section id="contact" className="contact" ref={ref} aria-labelledby="con-h">
      <div className="wrap">
        <Lines id="con-h" lines={['Let’s build', 'something precise.']} />
        <div className="contact-g">
          <EnquiryForm company={c} />
          <aside className="reach">
            {k.phones.length > 0 && <div><h3>Call</h3>{k.phones.map((p) => <a key={p} href={`tel:${p.replace(/\s/g, '')}`}><Phone size={18} aria-hidden="true" />{p}</a>)}</div>}
            {k.phones.length > 0 && <div><h3>Prefer us to call?</h3><Link to="/contact?interest=Callback%20request"><Phone size={18} aria-hidden="true" />Request a callback</Link></div>}
            {k.whatsapp && <div><h3>WhatsApp</h3><a href={waLink(k.whatsapp, `Hello ${c.name}, I have an enquiry about `)} target="_blank" rel="noreferrer"><MessageCircle size={18} aria-hidden="true" />Start a chat</a></div>}
            {k.email && <div><h3>Email</h3><a href={`mailto:${k.email}`}><Mail size={18} aria-hidden="true" />{k.email}</a></div>}
            {k.address.length > 0 && <div><h3>Visit</h3><a href={mapUrl} target="_blank" rel="noreferrer"><MapPin size={18} aria-hidden="true" /><span>{k.address.map((l) => <span key={l}>{l}</span>)}</span></a>
              {!__MEMORY_ROUTER__ && (map ? <iframe title={`Map to ${c.name}`} src={`https://www.google.com/maps?q=${encodeURIComponent(k.mapQuery)}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /> : <button type="button" className="map" onClick={() => setMap(true)}>Show the map here</button>)}</div>}
            {!k.phones.length && !k.email && <div><h3>Contact details</h3><p>To be added for {c.name}.</p></div>}
          </aside>
        </div>
      </div>
      <footer className="foot">
        <Wordmark company={c} />
        <nav aria-label="Footer">{linksFor(c).map(([id, l]) => <Link key={id} to={id === 'home' ? '/' : `/${id}`}>{l}</Link>)}</nav>
        <p>© {new Date().getFullYear()} {c.legalName} All rights reserved.</p>
      </footer>
    </section>
  )
}
