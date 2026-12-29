/* Pick your lane: the cheetah runs in the eight link lanes. Tap one and he sprints down it. */
(() => {
'use strict';
const $ = i => document.getElementById(i), track = $('track'), runner = $('runner'), rows = [...track.querySelectorAll('li')];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
let lane = 0, y = 0, vy = 0, x = 0, goal = 0, seen = false, held = false, hop = 0, last = 0, raf = 0, dash = 0, leaving = false;
if (window.Ottam && Ottam.mount) try { Ottam.mount(runner.appendChild(document.createElement('div')), 'sprinting'); } catch (e) { /* the lanes work without him */ }

const target = i => rows[i].offsetTop + rows[i].offsetHeight - runner.offsetHeight * .93;
function pick(i) { if (leaving && i !== lane) return; lane = i; goal = target(i); rows.forEach((r, k) => r.classList.toggle('on', k === i)); }
/* the track tips up toward you as it scrolls into view */
function tilt() {
  if (calm) return; const r = $('pick').getBoundingClientRect(), k = clamp((innerHeight * 1.02 - r.top) / (innerHeight * .8), 0, 1), e = 1 - Math.pow(1 - k, 2);
  track.style.transform = e < 1 ? `perspective(900px) rotateX(${(34 * (1 - e)).toFixed(2)}deg)` : 'none';
  if (k > .28) track.classList.add('in');
}
function tick(now) {
  raf = 0; const dt = last ? Math.min(.04, (now - last) / 1000) : .016; last = now;
  if (!held && !leaving && track.classList.contains('in') && (hop += dt) > 1.7) { hop = 0; pick((lane + 1) % rows.length); }
  vy += ((goal - y) * 210 - vy * 21) * dt; y += vy * dt;
  if (leaving) dash += dt;
  const W = track.clientWidth, w = runner.offsetWidth, home = W - w * (W < 700 ? 1.02 : 1.7) + Math.sin(now / 520) * (W < 700 ? 4 : 26);
  x = home + (leaving ? Math.pow(dash / .34, 2) * w * 2.4 : 0);
  runner.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${clamp(vy * .02, -14, 14).toFixed(1)}deg)`;
  if (seen && !document.hidden) raf = requestAnimationFrame(tick);
}
const wake = () => { if (!raf && seen && !document.hidden && !calm) { last = 0; raf = requestAnimationFrame(tick); } };
function rest() { goal = y = target(lane); vy = 0; runner.style.transform = `translate3d(${track.clientWidth - runner.offsetWidth * 1.02}px,${y}px,0)`; }

rows.forEach((r, i) => {
  const a = r.firstElementChild;
  r.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { held = true; pick(i); } });
  r.addEventListener('pointerdown', () => pick(i));
  a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { held = true; pick(i); } });
  a.addEventListener('click', e => {
    if (calm || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault(); if (leaving) return; pick(i); leaving = true; dash = 0;
    const b = r.getBoundingClientRect(), g = document.createElement('div'), t = document.createElement('b'); g.id = 'go'; t.textContent = a.querySelector('strong').textContent + '.'; if (t.textContent.length > 9) t.style.fontSize = 'clamp(50px,13vw,190px)';
    g.setAttribute('aria-hidden', 'true'); g.style.setProperty('--t', Math.max(0, b.top) + 'px'); g.style.setProperty('--b', Math.max(0, innerHeight - b.bottom) + 'px'); g.append(t);
    setTimeout(() => { document.body.append(g); g.offsetWidth; g.classList.add('full'); }, 300);
    setTimeout(() => { location.href = a.href; }, 900);
  });
});
track.addEventListener('pointerleave', () => { held = false; hop = 0; });
track.addEventListener('focusout', () => { held = false; hop = 0; });
/* coming back with the browser's back button */
addEventListener('pageshow', e => { if (e.persisted) { const g = $('go'); if (g) g.remove(); leaving = false; dash = 0; wake(); } });
new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(track);
addEventListener('scroll', tilt, { passive: true }); document.addEventListener('visibilitychange', wake);
new ResizeObserver(() => { goal = target(lane); if (calm) rest(); tilt(); }).observe(track);
pick(0); rest(); tilt(); if (calm) track.classList.add('in');
})();
