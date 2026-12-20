/* Leaderboard for "Run with Pradeep".
   GET  /api/scores                 the top 10
   POST /api/scores {start: 1}      a signed ticket, asked for when a run begins
   POST /api/scores {ticket, name, meters}   adds a finished run
   Scores live in a private Vercel Blob file. The ticket proves when the run began, so a
   score that could not have been run in the time since is turned down. */
const crypto = require('crypto');
const { get, put } = require('@vercel/blob');

const FILE = 'leaderboard.json', TOP = 10, MIN_METERS = 20;
const FASTEST = 44;                                     // meters a second, above the game's top speed with every booster (1000 x 1.6 / 40)
const SITES = /^https:\/\/((www\.)?pradeepsenthilkumar\.in|pradeepsk\.vercel\.app)$/;
const RUDE = /(fuck|shit|bitch|cunt|nigg|fag|slut|whore|dick|pussy|bastard|rape|nazi|hitler|porn|sex|asshole|thevdiya|koothi|chutiya|madarchod|bhenchod|randi)/i;

const key = () => crypto.createHash('sha256').update('leaderboard:' + process.env.BLOB_READ_WRITE_TOKEN).digest();
const sign = s => crypto.createHmac('sha256', key()).update(s).digest('base64url');
function ticket() { const body = Date.now() + '.' + crypto.randomBytes(9).toString('base64url'); return body + '.' + sign(body); }
function check(t) {
  const m = /^(\d{13})\.([\w-]{12})\.([\w-]{43})$/.exec(String(t || ''));
  if (!m) return null;
  const want = Buffer.from(sign(m[1] + '.' + m[2])), got = Buffer.from(m[3]);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
  return { at: +m[1], id: m[2] };
}
function cleanName(v) {
  const s = String(v || '').normalize('NFC').replace(/\s+/g, ' ').trim();
  if (s.length < 2 || s.length > 16 || !/^[\p{L}\p{M}\p{N} ._'-]+$/u.test(s)) return null;
  if (RUDE.test(s.replace(/[\s._'-]/g, ''))) return null;
  return s;
}

async function read() {
  const r = await get(FILE, { access: 'private', useCache: false }).catch(e => { if (e && e.name === 'BlobNotFoundError') return null; throw e; });
  if (!r || r.statusCode !== 200) return { data: { top: [], used: [] }, etag: null };
  const data = JSON.parse(await new Response(r.stream).text());
  return { data: { top: data.top || [], used: data.used || [] }, etag: r.blob.etag };
}
const write = (data, etag) => put(FILE, JSON.stringify(data), { access: 'private', contentType: 'application/json', addRandomSuffix: false, cacheControlMaxAge: 60, ...(etag ? { ifMatch: etag } : { allowOverwrite: false }) });
const show = top => top.map(({ name, meters, at }) => ({ name, meters, at }));

const hits = new Map();                                 // a light limit for each visitor
function tooMany(ip, n) { const now = Date.now(), h = (hits.get(ip) || []).filter(t => now - t < 6e5); h.push(now); hits.set(ip, h); return h.length > n; }

module.exports = async (req, res) => {
  const done = (code, o) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', code === 200 && req.method === 'GET' ? 'public, max-age=0, s-maxage=15, stale-while-revalidate=60' : 'no-store'); res.end(JSON.stringify(o)); };
  if (!process.env.BLOB_READ_WRITE_TOKEN) return done(503, { error: 'setup' });
  try {
    if (req.method === 'GET') return done(200, { top: show((await read()).data.top) });
    if (req.method !== 'POST') return done(405, { error: 'method' });
    if (!SITES.test(req.headers.origin || '')) return done(403, { error: 'origin' });
    const ip = String(req.headers['x-real-ip'] || '');
    let b; try { b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { b = null; }
    if (!b || typeof b !== 'object') return done(400, { error: 'details' });
    if (b.start) { if (tooMany(ip + 's', 120)) return done(429, { error: 'limit' }); return done(200, { ticket: ticket() }); }

    const t = check(b.ticket), meters = Math.floor(Number(b.meters)), name = cleanName(b.name);
    if (!name) return done(400, { error: 'name' });
    if (!t || !Number.isFinite(meters) || meters < MIN_METERS || meters > 100000) return done(400, { error: 'run' });
    const secs = (Date.now() - t.at) / 1000;
    if (secs > 6 * 3600 || secs < meters / FASTEST) return done(400, { error: 'run' });
    if (tooMany(ip + 'w', 12)) return done(429, { error: 'limit' });

    for (let tries = 0; tries < 4; tries++) {
      const { data, etag } = await read();
      if (data.used.includes(t.id)) return done(409, { error: 'used', top: show(data.top) });
      const top = data.top.slice(), mine = top.findIndex(e => e.name.toLowerCase() === name.toLowerCase());
      if (mine >= 0 && top[mine].meters >= meters) return done(200, { top: show(top), kept: true });   // their better run stays
      if (mine >= 0) top.splice(mine, 1);
      top.push({ name, meters, at: Date.now() });
      top.sort((a, c) => c.meters - a.meters || a.at - c.at);
      const next = { top: top.slice(0, TOP), used: [t.id, ...data.used].slice(0, 500) };
      try { await write(next, etag); } catch (e) { if (e && e.name === 'BlobPreconditionFailedError') continue; throw e; }
      const rank = next.top.findIndex(e => e.name === name) + 1;
      return done(200, { top: show(next.top), rank });
    }
    return done(503, { error: 'busy' });
  } catch (e) { console.error('leaderboard failed:', e.name || e.code, e.message); return done(502, { error: 'store' }); }
};
