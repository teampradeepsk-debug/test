/* The page as an 800 m race: Minnal, the OTTAM cheetah, runs the lane at the bottom as you scroll.
   Needs mascot.js for the cheetah. With reduced motion only the meter moves. */
(() => {
'use strict';
const root = document.documentElement, $ = i => document.getElementById(i);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- The lane ---------- */
const lane = document.createElement('div');
lane.className = 'lane8'; lane.setAttribute('aria-hidden', 'true');
const HURDLE = '<svg viewBox="0 0 22 24" width="22" height="24"><path d="M4 24V8M18 24V8" stroke="#24140e" stroke-width="3"/><rect x="1.5" y="2" width="19" height="7" rx="2" fill="#fff3e0" stroke="#24140e" stroke-width="2.4"/><path d="M6 8L9 3M13 8L16 3" stroke="#cc0013" stroke-width="2.6"/></svg>';
const HURDLES = [0.25, 0.5, 0.75];                       // 200, 400 and 600 m
lane.innerHTML = '<div class="fill"></div><div class="track">' + HURDLES.map(() => `<div class="hd">${HURDLE}</div>`).join('') + '<div class="minnal"><div></div></div></div><b>0 m</b>';
document.body.append(lane);
const fill = lane.querySelector('.fill'), label = lane.querySelector('b'), runner = lane.querySelector('.minnal'), turn = runner.firstChild;
const hds = [...lane.querySelectorAll('.hd')];
const minnal = window.Ottam && Ottam.puppet && !calm.matches ? Ottam.puppet(turn) : null;
if (!minnal) { runner.remove(); hds.forEach(h => h.remove()); }

/* ---------- Scroll state, eased so everything glides ---------- */
const blobs = [...document.querySelectorAll('#sky i')];
const MOVE = [[42, 60], [-52, 46], [60, -50], [-34, -66]];   // how far each glow drifts, in vmax
const photo = document.querySelector('.hero img'), say = document.querySelector('.say');
let W = 0, max = 1, size = 100, pos = -1, speed = 0, stride = 0, run = 0, dir = 1, t = 0, prev = 0, raf = 0, done = false, meters = -1, rest = 0;

function measure() {
  W = root.clientWidth; max = Math.max(1, root.scrollHeight - innerHeight); size = runner.offsetWidth || 100;
  hds.forEach((h, i) => { h.style.left = size / 2 + HURDLES[i] * (W - size) + 'px'; });
}
const want = () => clamp(scrollY / max, 0, 1);
const still = () => root.classList.contains('still');

function paint() {
  const p = pos, x = p * (W - size), y = p * max;
  fill.style.transform = `scaleX(${p >= 0.999 ? 1 : (x + size / 2) / W * Math.min(1, p * 12)})`;
  const m = Math.round(p * 800);
  if (m !== meters) { meters = m; label.textContent = m + ' m'; }
  if (calm.matches) return;
  const vm = Math.max(innerWidth, innerHeight) / 100;
  blobs.forEach((b, i) => { b.style.transform = `translate3d(${MOVE[i][0] * p * vm}px,${MOVE[i][1] * p * vm}px,0)`; });
  if (y < innerHeight * 1.6 && W > 680) {               // hero parallax, larger screens only
    if (photo) photo.style.translate = `0 ${y * 0.10}px`;
    if (say) say.style.translate = `0 ${y * 0.18}px`;
  }
  if (!minnal) return;
  let jump = 0;                                          // clears each hurdle as he reaches it
  for (const h of HURDLES) { const d = Math.abs(p - h) * (W - size) / (size * 0.62); if (d < 1) jump = Math.max(jump, Math.cos(d * Math.PI / 2)); }
  runner.style.transform = `translate3d(${x}px,${-jump * size * 0.36}px,0)`;
  minnal.draw({ t, run, stride, jump: Math.min(1, jump * 1.4), dir });
}

function frame(now) {
  raf = 0;
  const dt = clamp((now - prev) / 1000, 0.001, 0.05); prev = now;
  const goal = want();
  if (still()) { pos = goal; run = 0; paint(); return; }
  const before = pos;
  pos += (goal - pos) * (1 - Math.exp(-dt * 7));
  if (Math.abs(goal - pos) < 0.00004) pos = goal;
  const v = (pos - before) * max / dt;                   // eased page speed in px a second
  speed += (v - speed) * (1 - Math.exp(-dt * 10));
  const a = Math.abs(speed);
  if (a > 60) { const d = speed > 0 ? 1 : -1; if (d !== dir) { dir = d; turn.style.setProperty('--d', d); } }
  run += (clamp((a - 12) / 190, 0, 1) - run) * (1 - Math.exp(-dt * 9));
  stride += dt * clamp(0.7 + a / 900, 0.7, 2.5) * (run > 0.02 ? 1 : 0);
  t += dt;
  /* when the reader stops, he ducks and peeks over the lane so the words stay clear */
  rest = a > 14 || Math.abs(goal - pos) * max > 3 ? 0 : rest + dt;
  lane.classList.toggle('peek', rest > 0.7 && goal > 0.01);
  if (goal > 0.995 && !done) { done = true; dispatchEvent(new Event('ottam:finish')); }
  if (goal < 0.8) done = false;
  paint();
  if (document.hidden) return;
  const busy = pos !== goal || run > 0.01;
  if (busy || (minnal && !lane.classList.contains('away'))) raf = requestAnimationFrame(frame);
}
const wake = () => { if (!raf) { prev = performance.now(); raf = requestAnimationFrame(frame); } };
const jumpTo = () => { pos = want(); run = 0; speed = 0; paint(); };
addEventListener('scroll', () => { if (calm.matches) jumpTo(); else wake(); }, { passive: true });
addEventListener('resize', () => { measure(); wake(); });
new ResizeObserver(() => { measure(); if (!calm.matches) wake(); else jumpTo(); }).observe(document.body);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !calm.matches) wake(); });
new MutationObserver(() => { if (!calm.matches) wake(); }).observe(root, { attributes: true, attributeFilter: ['class'] });

/* ---------- One Minnal at a time: he leaves the lane where he already appears on the page ---------- */
if ('IntersectionObserver' in window) {
  const there = new Set(), io = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? there.add(e.target) : there.delete(e.target));
    lane.classList.toggle('away', there.size > 0); if (!calm.matches) wake();
  }, { rootMargin: '-12% 0px -12% 0px' });
  ['game', 'coachcat', 'fancat'].forEach(i => $(i) && io.observe($(i)));

  /* menu highlight */
  const links = [...document.querySelectorAll('nav a')], byId = new Map(links.map(a => [a.hash.slice(1), a]));
  const at = new IntersectionObserver(es => es.forEach(e => { const a = byId.get(e.target.id); if (a) a.classList.toggle('on', e.isIntersecting); }), { rootMargin: '-45% 0px -54% 0px' });
  byId.forEach((a, id) => $(id) && at.observe($(id)));

  /* glass panels glide in */
  if (!calm.matches) {
    const see = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      see.unobserve(e.target); e.target.classList.add('in-view');
      setTimeout(() => e.target.classList.remove('glide', 'in-view'), 1300);
    }), { rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.band>.in,run-with-pradeep').forEach(p => {
      if (p.getBoundingClientRect().top > innerHeight) { p.classList.add('glide'); see.observe(p); }
    });
  }
}
measure(); jumpTo(); if (!calm.matches) wake();
})();
