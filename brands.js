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
const MAIL = 'teampradeepsk1205@gmail.com';

const $ = i => document.getElementById(i), val = i => $(i).value.trim(), note = t => { $('b-note').textContent = t; };
const n = Object.fromEntries(ITEMS.map(i => [i[0], 0]));
$('items').innerHTML = ITEMS.map(([k, t, d]) => `<div class="item" role="group" aria-label="${t}"><div><b>${t}</b><small>${d}</small></div><div class="step"><button type="button" data-k="${k}" data-d="-1" aria-label="Remove one ${t}" disabled>&minus;</button><output id="q-${k}">0</output><button type="button" data-k="${k}" data-d="1" aria-label="Add one ${t}">+</button></div></div>`).join('');
for (const [id, list] of [['b-ads', ADS], ['b-excl', EXCL]]) $(id).innerHTML = list.map((o, i) => `<option value="${i}">${o}</option>`).join('');
$('items').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
  n[k] = Math.max(0, Math.min(20, n[k] + +b.dataset.d)); $('q-' + k).textContent = n[k];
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
  try {
    const res = await fetch('/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brand: val('b-brand'), name: val('b-name'), email: val('b-mail'), brief: val('b-brief'), items: n, ads: +$('b-ads').value, excl: +$('b-excl').value, site: $('b-site').value }) });
    if (res.ok) note('Your quote is on its way to ' + val('b-mail') + '. Check your spam folder if you do not see it.');
    else if (res.status === 400) note('Please check your details and try again.');
    else if (res.status === 429) note('That is a lot of requests. Try again later, or write to ' + MAIL + '.');
    else byHand();
  } catch { byHand(); }
  b.disabled = false;
};
}
