// Builds the five pages from content.mjs into dist. No packages needed.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import c from './content.mjs'

const e = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const tel = (p) => 'tel:' + p.replace(/\s/g, '')
const wa = 'https://wa.me/' + c.contact.whatsapp.replace(/\D/g, '')
const map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.contact.mapQuery)
const photo = { 'industrial-lubricants': 'drum', greases: 'grease', 'aerosol-sprays': 'aerosol', 'specialty-chemicals': 'canister', 'automotive-lubricants': 'bottle', 'measuring-inspection': 'probe', 'oil-skimmers': 'skimmer' }
const NAV = [['/', 'Home'], ['/about', 'About'], ['/products', 'Products'], ['/services', 'Services'], ['/contact', 'Contact']]
const img = (src, alt = '', eager) => `<img src="/${src}" alt="${e(alt)}" width="1200" height="675"${eager ? '' : ' loading="lazy"'}>`
const pic = (p, size = 600) => `<img src="/images/fallback/${photo[p.slug]}.webp" alt="" width="${size}" height="${size}" loading="lazy">`
const logo = `<a class="logo" href="/"><img src="/favicon.svg" alt="" width="40" height="40"><span><b>Promech</b>Machine Tools Pvt. Ltd.</span></a>`
const links = (here) => NAV.map(([h, t]) => `<a href="${h}"${h === here ? ' aria-current="page"' : ''}>${t}</a>`).join('')
const ask = `<section class="ask"><div class="wrap"><h2>Tell us which machine you run.</h2><p>We will suggest the right product for it.</p><a class="btn" href="/contact">Request a quote</a><a class="txt" href="${tel(c.contact.phones[0])}">Call ${c.contact.phones[0]}</a></div></section>`

const page = (path, title, desc, body, end = ask) => {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(desc)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/heros-bold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap bar">${logo}<nav class="wide" aria-label="Main">${links(path)}</nav><details class="small"><summary>Menu</summary><nav aria-label="Main">${links(path)}</nav></details></div></header>
<main id="main">
${body}
${end}</main>
<footer><div class="wrap foot"><div>${logo}<p>${c.contact.address.map(e).join('<br>')}</p></div><div>${c.contact.phones.map((p) => `<a href="${tel(p)}">${p}</a>`).join('')}<a href="mailto:${c.contact.email}">${c.contact.email}</a></div><nav aria-label="Footer">${links(path)}</nav></div><p class="wrap copy">© ${new Date().getFullYear()} ${e(c.legalName)}</p></footer>
</body>
</html>`
  writeFileSync(`dist${path === '/' ? '/index' : path}.html`, html)
}
const top = (h, p) => `<div class="wrap top"><h1>${h}</h1><p>${p}</p></div>`

rmSync('dist', { recursive: true, force: true })
mkdirSync('dist')
cpSync('public', 'dist', { recursive: true })

page('/', c.seo.title, c.seo.description, `
<div class="wrap hero"><div><h1>Industrial lubricants and CNC support</h1><p>Promech helps factories choose the right oils, greases and maintenance products for each machine. Based in Chennai since 2011.</p><a class="btn" href="/contact">Request a quote</a><a class="txt" href="/products">See our products</a></div>${img('images/cnc.webp', 'A CNC cutting tool drilling a metal plate', true)}</div>
<div class="wrap"><dl class="facts">${c.about.stats.filter((s) => s.value).map((s) => `<div><dt>${s.label}</dt><dd>${s.value}${s.suffix}</dd></div>`).join('')}<div><dt>Serving industry since</dt><dd>2011</dd></div></dl></div>
<section class="wrap"><div class="head"><h2>Products</h2><a class="txt" href="/products">All product details</a></div><ul class="grid">${c.products.map((p) => `<li><a href="/products#${p.slug}">${pic(p)}<h3>${e(p.name)}</h3></a></li>`).join('')}</ul></section>
<section class="soft"><div class="wrap two"><div><h2>Why customers choose Promech</h2><p>${e(c.about.body[2])}</p><a class="txt" href="/about">About the company</a></div><ul class="list">${c.about.why.slice(0, 4).map((w) => `<li><b>${e(w.name)}</b>${e(w.text)}</li>`).join('')}</ul></div></section>
<section class="wrap"><h2>${c.about.brandsTitle}</h2><ul class="brands">${c.about.brands.map((b) => `<li>${b}</li>`).join('')}</ul></section>`)

page('/about', 'About Promech Machine Tools, Chennai', 'Promech Machine Tools was founded in Chennai in 2011 by CNC service engineers.', `
${top('About Promech', 'Founded in Chennai in 2011 by engineers who had spent their careers servicing CNC machines.')}
<div class="wrap">${img('images/visit.webp', 'A row of CNC machines on a factory floor', true)}</div>
<section class="wrap two"><h2>Who we are</h2><div class="read">${c.about.body.map((b) => `<p>${e(b)}</p>`).join('')}</div></section>
<section class="soft"><div class="wrap two"><h2>Our story</h2><ol class="list">${c.about.timeline.map((t) => `<li><b>${e(/^\d|Today/.test(t.mark) ? t.mark + ': ' : '')}${e(t.title)}</b>${e(t.text)}</li>`).join('')}</ol></div></section>
<section class="wrap two"><h2>${c.about.whyTitle}</h2><ul class="list">${c.about.why.map((w) => `<li><b>${e(w.name)}</b>${e(w.text)}</li>`).join('')}</ul></section>
<section class="wrap last"><h2>${c.about.brandsTitle}</h2><ul class="brands">${c.about.brands.map((b) => `<li>${b}</li>`).join('')}</ul></section>`)

page('/products', 'Products | Promech Machine Tools', 'Industrial lubricants, greases, aerosol sprays, specialty chemicals, automotive lubricants, measuring systems and oil skimmers.', `
${top('Products', 'Seven product categories and more than 1,200 items. Ask us if you need help choosing.')}
<div class="wrap">${c.products.map((p) => `<article class="product" id="${p.slug}">${pic(p)}<div><h2>${e(p.name)}</h2><p>${e(p.description)}</p><dl>${p.specs.filter(([k]) => k !== 'Product lines').map(([k, v]) => `<dt>${e(k)}</dt><dd>${e(v)}</dd>`).join('')}<dt>Used for</dt><dd>${p.applications.map(e).join(', ')}</dd></dl><a class="btn line" href="/contact?product=${encodeURIComponent(p.name)}">Ask for a price</a></div></article>`).join('')}</div>`)

page('/services', 'Services and industries | Promech Machine Tools', 'CNC support, application guidance, technical site visits and bulk supply for eight industries.', `
${top('Services', e(c.solutions.text))}
<section class="wrap first"><ul class="rows">${c.services.map((s) => `<li>${img(s.image)}<h3>${e(s.name)}</h3><p>${e(s.text)}</p></li>`).join('')}</ul></section>
<section class="soft" id="machines"><div class="wrap two"><h2>What we supply for each machine</h2><table>${c.solutions.items.map((i) => `<tr><th scope="row">${e(i.name)}</th><td>${e(i.text)}</td></tr>`).join('')}</table></div></section>
<section class="wrap" id="industries"><h2>Industries we serve</h2><ul class="grid four">${c.industries.map((i) => `<li>${img(i.image)}<h3>${e(i.name)}</h3><p>${e(i.text)}</p></li>`).join('')}</ul></section>
<section class="wrap two last"><h2>Ask our engineers about</h2><ul class="list">${c.knowledge.items.map((k) => `<li>${e(k)}</li>`).join('')}</ul></section>`)

const F = (id, label, auto, type = 'text', req = ' required') => `<label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" autocomplete="${auto}"${req}>`
page('/contact', 'Contact | Promech Machine Tools', 'Call, WhatsApp, email or visit Promech Machine Tools in Ambattur, Chennai.', `
${top('Contact us', 'Call us, or fill in the form and send it by WhatsApp or email.')}
<section class="wrap contact first"><form id="form">${F('name', 'Your name', 'name')}${F('company', 'Company', 'organization')}${F('phone', 'Phone number', 'tel', 'tel')}${F('place', 'City', 'address-level2', 'text', '')}
<label for="product">Product or service</label><select id="product" name="product"><option>Not sure yet</option>${[...c.products, ...c.services].map((p) => `<option>${e(p.name)}</option>`).join('')}<option>Request a callback</option></select>
<label for="message">What do you need?</label><textarea id="message" name="message" rows="5" required></textarea>
<div class="send"><button class="btn" value="wa">Send on WhatsApp</button><button class="btn line" value="mail">Send by email</button></div><p class="note" id="note" role="status">Your WhatsApp or email app will open with the message ready. Press send there.</p></form>
<div class="reach"><h2>Call</h2>${c.contact.phones.map((p) => `<a href="${tel(p)}">${p}</a>`).join('')}<h2>WhatsApp</h2><a href="${wa}">${c.contact.whatsapp}</a><h2>Email</h2><a href="mailto:${c.contact.email}">${c.contact.email}</a><h2>Visit</h2><p>${c.contact.address.map(e).join('<br>')}</p><a href="${map}">Open in Google Maps</a></div></section>
<script>
const f = document.getElementById('form'), want = new URLSearchParams(location.search).get('product')
if (want && [...f.product.options].some((o) => o.value === want)) f.product.value = want
f.addEventListener('submit', (ev) => {
  ev.preventDefault()
  const v = (k) => f.elements[k].value.trim()
  const text = ['Enquiry for ${c.legalName}', '', 'Name: ' + v('name'), 'Company: ' + v('company'), 'Phone: ' + v('phone'), v('place') ? 'City: ' + v('place') : false, 'Product or service: ' + v('product'), '', v('message')].filter((x) => x !== false).join('\\n')
  location.href = ev.submitter && ev.submitter.value === 'mail'
    ? 'mailto:${c.contact.email}?subject=' + encodeURIComponent('Enquiry: ' + v('product')) + '&body=' + encodeURIComponent(text)
    : '${wa}?text=' + encodeURIComponent(text)
})
</script>`, '')
page('/404', 'Page not found | Promech Machine Tools', 'This page does not exist.', `${top('Page not found', 'This address does not exist. <a href="/">Go to the home page</a>.')}`, '')
