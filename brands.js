/* Brand requests. Prices are not in this file: api/quote.js works them out and emails the quote. */
{
const ITEMS = [
  ['video',    'Video on every platform', 'Instagram Reel, YouTube Short and TikTok'],
  ['reel',     'Instagram Reel',          'One video on Instagram'],
  ['carousel', 'Instagram post',          'Photo or carousel'],
  ['short',    'YouTube Short',           'One video on YouTube'],
  ['stories',  'Instagram Stories',       'Three frames with your link'],
  ['ugc',      'Video for your channels', 'You post it, Pradeep does not']
];
const ADS = ['No', '30 days', '90 days'], EXCL = ['None', '1 month', '3 months'];
const MAIL = 'teampradeepsk@gmail.com';

const $ = i => document.getElementById(i), val = i => $(i).value.trim(), note = t => { $('b-note').textContent = t; };
const n = Object.fromEntries(ITEMS.map(i => [i[0], 0]));
$('items').innerHTML = ITEMS.map(([k, t, d]) => `<div class="item" role="group" aria-label="${t}"><div><b>${t}</b><small>${d}</small></div><div class="step"><button type="button" data-k="${k}" data-d="-1" aria-label="Remove one ${t}" disabled>&minus;</button><span class="q"><output id="q-${k}">0</output></span><button type="button" data-k="${k}" data-d="1" aria-label="Add one ${t}">+</button></div></div>`).join('');
for (const [id, list] of [['b-ads', ADS], ['b-excl', EXCL]]) $(id).innerHTML = list.map((o, i) => `<option value="${i}">${o}</option>`).join('');
/* the old number rolls out as the new one rolls in */
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const roll = (el, v, d) => {
  const box = el.parentNode; box.querySelectorAll('i').forEach(i => i.remove());
  if (!calm) {
    const old = document.createElement('i'), o = { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' };
    old.style.fontStyle = 'normal'; old.setAttribute('aria-hidden', 'true'); old.textContent = el.textContent; box.append(old);
    old.animate([{ transform: 'none' }, { transform: `translateY(${-100 * d}%)` }], o).onfinish = () => old.remove();
    el.animate([{ transform: `translateY(${100 * d}%)` }, { transform: 'none' }], o);
  }
  el.textContent = v;
};
$('items').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
  const was = n[k], d = +b.dataset.d;
  n[k] = Math.max(0, Math.min(20, was + d)); if (n[k] === was) return;
  roll($('q-' + k), n[k], d); b.closest('.step').classList.toggle('has', n[k] > 0);
  document.querySelector(`[data-k="${k}"][data-d="-1"]`).disabled = !n[k];
});

/* If automatic email is not available, the request opens in the brand's own email app instead. */
const byHand = () => {
  const list = ITEMS.filter(i => n[i[0]]).map(i => `${n[i[0]]} x ${i[1]}`).join('\n');
  const body = `Brand: ${val('b-brand')}\nContact: ${val('b-name')}, ${val('b-mail')}\n\n${list}\nUse in our own ads: ${ADS[$('b-ads').value]}\nCategory exclusivity: ${EXCL[$('b-excl').value]}\n\nCampaign:\n${val('b-brief')}\n\nPlease email me a quote.\n`;
  const a = document.createElement('a'); a.href = `mailto:${MAIL}?subject=${encodeURIComponent('Quote request: ' + val('b-brand'))}&body=${encodeURIComponent(body)}`;
  document.body.append(a); a.click(); a.remove();
  note('Send the message that opened in your email app and we will reply with your quote. If nothing opened, write to ' + MAIL + '.');
};
$('deal').onsubmit = async e => {
  e.preventDefault();
  if (!Object.values(n).some(Boolean)) return note('Add at least one deliverable first.');
  const b = e.submitter || $('deal').querySelector('[type=submit]'); b.disabled = true; note('Sending your request.');
  b.classList.add('busy'); $('b-go').textContent = 'Sending'; let sent = false;
  const wait = ms => new Promise(ok => setTimeout(ok, ms));
  try {
    /* Vercel test addresses only show the effect. The real site always sends. */
    const res = /^pradeepsk-.+\.vercel\.app$/.test(location.hostname) ? (await wait(1100), { ok: true, test: true }) : await fetch('/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brand: val('b-brand'), name: val('b-name'), email: val('b-mail'), brief: val('b-brief'), items: n, ads: +$('b-ads').value, excl: +$('b-excl').value, site: $('b-site').value }) });
    if (res.ok) sent = true;
    if (res.test) note('Test version: this shows the effect, no email was sent.');
    else if (res.ok) note('Your quote is on its way to ' + val('b-mail') + '. Check your spam folder if you do not see it.');
    else if (res.status === 400) note('Please check your details and try again.');
    else if (res.status === 429) note('That is a lot of requests. Try again later, or write to ' + MAIL + '.');
    else byHand();
  } catch { byHand(); }
  b.classList.remove('busy');
  if (sent) { b.classList.add('sent'); await wait(3600); b.classList.remove('sent'); }
  $('b-go').textContent = 'Email me my quote'; b.disabled = false;
};
}
