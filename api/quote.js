/* Emails a brand its quote, and sends Pradeep a copy of the request.
   Private settings live in Vercel, never in this public repo:
   QUOTE_RATES        prices, as JSON
   GMAIL_APP_PASSWORD lets this send from the team's Gmail */
const nodemailer = require('nodemailer');
const TEAM = 'teampradeepsk1205@gmail.com';
const NAMES = { video: 'Video on Instagram, YouTube Shorts and TikTok', reel: 'Instagram Reel', carousel: 'Instagram photo or carousel', short: 'YouTube Short', stories: 'Instagram Stories, three frames', ugc: 'Video for your own channels' };
const ADS = ['No', '30 days', '90 days'], EXCL = ['None', '1 month', '3 months'];
const SITES = /^https:\/\/((www\.)?pradeepsenthilkumar\.in|pradeepsk\.vercel\.app)$/;
const inr = n => (n < 0 ? '-₹' : '₹') + Math.abs(n).toLocaleString('en-IN');
/* one line, no links: nobody can use this form to mail their own message to strangers */
const line = (v, max) => String(v || '').replace(/[\r\n\t<>]+/g, ' ').replace(/https?:|www\./gi, '').replace(/[.@/:]+(?=\S)/g, ' ').trim().slice(0, max);

function quote(R, items, ads, excl) {
  const rows = []; let sum = 0, count = 0;
  for (const k of Object.keys(NAMES)) {
    const q = Math.max(0, Math.min(20, Math.floor(Number(items && items[k]) || 0))); if (!q) continue;
    const t = q * R.items[k]; rows.push([`${q} x ${NAMES[k]}`, t]); sum += t; count += q;
  }
  if (count >= R.bundleFrom) { const off = Math.round(sum * R.bundleOff); rows.push([`Bundle discount, ${Math.round(R.bundleOff * 100)}%`, -off]); sum -= off; }
  const a = Math.round(sum * R.ads[ads]), e = Math.round(sum * R.excl[excl]);
  if (a) rows.push([`Use in your own ads, ${ADS[ads]}`, a]);
  if (e) rows.push([`Category exclusivity, ${EXCL[excl]}`, e]);
  return { rows, count, total: sum + a + e };
}

const hits = new Map();                                  // a light limit for each visitor
function tooMany(ip) { const now = Date.now(), h = (hits.get(ip) || []).filter(t => now - t < 36e5); h.push(now); hits.set(ip, h); return h.length > 5; }

module.exports = async (req, res) => {
  const done = (code, o) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)); };
  if (req.method !== 'POST') return done(405, { error: 'method' });
  if (!SITES.test(req.headers.origin || '')) return done(403, { error: 'origin' });
  let b; try { b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { b = null; }
  if (!b || typeof b !== 'object') return done(400, { error: 'details' });
  if (b.site) return done(200, { ok: true });            // a bot filled the hidden field
  const brand = line(b.brand, 60), name = line(b.name, 60), email = String(b.email || '').trim(), brief = String(b.brief || '').trim().slice(0, 3000);
  const ads = [0, 1, 2].includes(b.ads) ? b.ads : 0, excl = [0, 1, 2].includes(b.excl) ? b.excl : 0;
  if (!brand || !name || !brief || email.length > 120 || !/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[a-z]{2,}$/i.test(email)) return done(400, { error: 'details' });
  if (!process.env.GMAIL_APP_PASSWORD || !process.env.QUOTE_RATES) return done(503, { error: 'setup' });
  if (tooMany(String(req.headers['x-real-ip'] || ''))) return done(429, { error: 'limit' });
  try {
    const q = quote(JSON.parse(process.env.QUOTE_RATES), b.items, ads, excl); if (!q.count) return done(400, { error: 'details' });
    const list = q.rows.map(r => `${r[0]}: ${inr(r[1])}`).join('\n') + `\n\nTotal: ${inr(q.total)}`;
    const mail = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: TEAM, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, '') } });
    const from = { name: 'Team Pradeep Senthil Kumar', address: TEAM };
    await mail.sendMail({ from, to: TEAM, replyTo: email, subject: `Brand request: ${brand}`, text: `${brand} asked for a quote on pradeepsenthilkumar.in.\n\nContact: ${name}, ${email}\n\nQuote sent to them:\n${list}\n\nCampaign:\n${brief}\n\nReply to this email to write to ${name}.` });
    await mail.sendMail({ from, to: email, subject: 'Your quote from Pradeep Senthil Kumar', text: `Hi ${name},\n\nThank you for thinking of Pradeep for ${brand}. Here is the quote you asked for on pradeepsenthilkumar.in.\n\n${list}\n\nPrices are in Indian rupees. This is an estimate, and nothing is booked yet. We will confirm dates, terms and the final price with you before any agreement.\n\nTo go ahead or change anything, just reply to this email.\n\nTeam Pradeep Senthil Kumar\n\nIf you did not ask for this, you can ignore it.` });
    return done(200, { ok: true });
  } catch (e) { console.error('quote email failed:', e.code || e.message); return done(502, { error: 'send' }); }
};
module.exports.quote = quote;
