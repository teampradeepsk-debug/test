/* Scroll motion for every page. Built into ../motion.js with "npm run motion".
   Lenis: smooth scrolling. GSAP: opening, story race, ticker, headings.
   React Bits: FlowingMenu. Vanta: the haze behind the opening (loaded after the page). */
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { render } from 'preact';
import FlowingMenu from './react-bits/FlowingMenu.jsx';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });
const $ = i => document.getElementById(i), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const still = () => root.classList.contains('still');
if (calm) root.classList.add('calm');

/* ---------- Smooth scrolling ---------- */
let lenis = null;
if (!calm) {
  /* lerp: how much of the gap to the target is closed each frame. Lower glides longer.
     Phones keep their own native momentum, which already feels right under a finger. */
  const glide = t => 1 - Math.pow(1 - t, 4);
  lenis = window.lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.95, touchMultiplier: 1,
    anchors: { duration: 1.4, easing: glide }, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------- Times strip: speeds up, and turns round, with the scroll ---------- */
const roll = document.querySelector('.roll');
if (roll && !calm) {
  const loop = gsap.to(roll, { xPercent: -100 / 3, duration: 34, ease: 'none', repeat: -1 });
  loop.totalTime(34 * 50);                                 // room to run backwards
  let v = 1, way = 1, over = false;
  roll.addEventListener('pointerenter', e => { over = e.pointerType === 'mouse'; });
  roll.addEventListener('pointerleave', () => { over = false; });
  gsap.ticker.add(() => {
    const s = lenis.velocity || 0;
    if (Math.abs(s) > 1) way = Math.sign(s);
    const goal = still() || over ? 0 : way * (1 + Math.min(7, Math.abs(s) * 0.16));
    v += (goal - v) * 0.08; loop.timeScale(Math.abs(v) < 0.001 ? 0 : v);
  });
}

/* ---------- Haze ---------- */
const fog = $('fog');
if (fog && !calm && !navigator.connection?.saveData) {
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  const start = async () => {
    try {
      await load('lib/three.r134.min.js'); await load('lib/vanta.fog.min.js');
      const fx = window.VANTA.FOG({ el: fog, mouseControls: false, touchControls: false, gyroControls: false, minHeight: 200, minWidth: 200, scale: 3, scaleMobile: 5,
        baseColor: 0x8a000b, lowlightColor: 0x4a0006, midtoneColor: 0xd00014, highlightColor: 0xff5a1f, blurFactor: 0.62, speed: 1.5, zoom: 0.7 });
      const seen = fx.isOnScreen.bind(fx); let first = true;
      fx.isOnScreen = () => { if (first) { first = false; return true; } return !still() && seen(); };
      fog.classList.add('ready');
    } catch { /* the gradient underneath stays */ }
  };
  const idle = () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(start, { timeout: 2500 });
  if (document.readyState === 'complete') idle(); else addEventListener('load', idle);
}

/* ---------- Page links ---------- */
const list = $('goto');
if (list && !calm) {
  const pics = ['portrait.jpg', 'race.jpg', 'share.jpg', 'throne-s.webp', 'race.jpg', 'portrait.jpg'];
  const items = [...list.querySelectorAll('a')].map((a, i) => ({ link: a.getAttribute('href'), text: a.querySelector('strong').textContent, marquee: a.querySelector('span').textContent, image: pics[i] }));
  const box = list.parentNode;
  ScrollTrigger.create({ trigger: box, start: 'top 130%', once: true, onEnter: () => {
    const h = box.offsetHeight; box.classList.add('flow'); list.remove();
    render(<FlowingMenu items={items} align="left" speed={110} textColor="var(--ink)" marqueeBgColor="#ffcb3d" marqueeTextColor="#330906" imageShape="pill" intro={false} ariaLabel="More pages" />, box);
    if (box.offsetHeight !== h) ScrollTrigger.refresh();
    touchRows(box);
  } });
}
/* On phones there is no hover, so each row plays as it crosses the middle of the screen. */
function touchRows(box) {
  if (matchMedia('(hover:hover)').matches) return;
  box.querySelectorAll('.flowing-menu__link').forEach(a => {
    const fire = (type, y) => a.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'mouse', clientX: innerWidth / 2, clientY: y }));
    const mid = () => { const r = a.getBoundingClientRect(); return r.top + r.height / 2; };
    ScrollTrigger.create({ trigger: a, start: 'top 58%', end: 'bottom 58%',
      onEnter: () => fire('pointermove', mid()), onEnterBack: () => fire('pointermove', mid()) });
  });
  const ul = box.querySelector('ul');
  const leave = y => ul.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, pointerType: 'mouse', clientY: y, relatedTarget: document.body }));
  ScrollTrigger.create({ trigger: ul, start: 'top 58%', end: 'bottom 58%', onLeave: () => leave(9e4), onLeaveBack: () => leave(-9e4) });
}

/* ---------- Story race: two laps, and the clock comes down ---------- */
const clock = $('storyclock');
if (clock) {
  const ONE = $('sc-one'), TWO = $('sc-two'), out = $('sc-time'), label = $('sc-label');
  $('sc-lanes').innerHTML = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => { const r = 182.5 + 6.1 * k; return `<rect x="${240 - r}" y="${240 - r}" width="${422 + 2 * r}" height="${2 * r}" rx="${r}"/>`; }).join('');
  if (!calm) {
    const l1 = ONE.getTotalLength(), l2 = TWO.getTotalLength(), cat = window.Ottam?.face($('sc-cat'), 92);
    const run = p => {
      const d = p * 2, a = Math.min(1, d), b = Math.max(0, d - 1);
      ONE.style.strokeDasharray = `${a * l1} ${l1 + 10}`; TWO.style.strokeDasharray = `${b * l2} ${l2 + 10}`;
      ONE.style.visibility = a ? 'visible' : 'hidden'; TWO.style.visibility = b ? 'visible' : 'hidden';
      const mix = gsap.utils.clamp(0, 1, (d - 0.94) / 0.12), q = d < 1 ? d : d - 1;
      const A = ONE.getPointAtLength(q * l1), B = TWO.getPointAtLength(q * l2);
      if (cat) { cat.setAttribute('x', A.x + (B.x - A.x) * mix - 46); cat.setAttribute('y', A.y + (B.y - A.y) * mix - 48); }
    };
    const secs = s => { const m = s.split(':'); return m.length > 1 ? +m[0] * 60 + +m[1] : null; };
    const now = { s: 119 }; let tw, shown = '';
    const set = (time, text) => {
      if (shown === time + text) return; shown = time + text;
      tw?.kill(); label.textContent = text; out.classList.toggle('won', time === '1:47.09');
      const goal = secs(time), was = out.textContent;
      if (goal === null || !was.includes(':')) {
        out.textContent = time; if (goal !== null) now.s = goal;
        tw = gsap.fromTo(out, { yPercent: 45, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'expo.out' }); return;
      }
      gsap.set(out, { yPercent: 0, opacity: 1 });
      const dp = time.includes('.') ? 2 : 0;
      tw = gsap.to(now, { s: goal, duration: 0.9, ease: 'power3.out',
        onUpdate: () => { const z = now.s - 60; out.textContent = '1:' + z.toFixed(dp).padStart(dp ? 5 : 2, '0'); }, onComplete: () => { out.textContent = time; } });
    };
    const chs = [...document.querySelectorAll('.ch')];
    const line = innerWidth > 900 ? '60%' : '72%';
    set(chs[0].dataset.time, chs[0].dataset.label); run(0);
    chs.forEach((c, i) => {
      const use = k => set(chs[k].dataset.time, chs[k].dataset.label);
      ScrollTrigger.create({ trigger: c, start: 'top ' + line, onEnter: () => use(i), onLeaveBack: () => use(Math.max(0, i - 1)) });
    });
    ScrollTrigger.create({ trigger: '.laps', start: 'top 45%', end: 'bottom 88%', onUpdate: s => run(s.progress), onRefresh: s => run(s.progress) });
    document.fonts.ready.then(() => document.querySelectorAll('.ch p').forEach(p => {
      SplitText.create(p, { type: 'words', autoSplit: false, onSplit: s => gsap.fromTo(s.words, { opacity: 0.2 }, { opacity: 1, stagger: 0.1, ease: 'none',
        scrollTrigger: { trigger: p, start: 'top 90%', end: innerWidth > 900 ? 'bottom 58%' : 'bottom 78%', scrub: 0.5 } }) });
    }));
  }
}

/* ---------- Opening ---------- */
const hero = document.querySelector('.hero');
if (hero && !calm) {
  const names = [...hero.querySelectorAll('h1 span')], throne = hero.querySelector('.throne');
  const fromTop = scrollY < 80;
  const split = SplitText.create(names, { type: 'chars', aria: 'none' });
  if (fromTop) {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    names.forEach((n, i) => tl.from(n.querySelectorAll('div'), { x: -innerWidth * 0.5, skewX: 28, opacity: 0, duration: 1.15, stagger: { each: 0.035, from: 'end' } }, i * 0.12));
    tl.from('.throne img', { yPercent: 14, scale: 0.94, opacity: 0, transformOrigin: '50% 100%', duration: 1.3 }, 0.25)
      .from('.say > *', { y: 26, opacity: 0, duration: 0.9, stagger: 0.1 }, 0.75)
      .add(() => split.revert());
  } else split.revert();
  /* leaving the opening: each line takes its own lane, and Pradeep comes forward */
  const st = { trigger: 'header', start: 'top top', end: 'bottom 15%', scrub: 0.6 };
  names.forEach((n, i) => gsap.fromTo(n, { x: 0 }, { x: () => innerWidth * [0.16, 0.34, 0.58][i], ease: 'none', scrollTrigger: { ...st, invalidateOnRefresh: true } }));
  gsap.fromTo('.say', { autoAlpha: 1 }, { autoAlpha: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: 'header', start: 'top top', end: '28% top', scrub: 0.4 } });
  gsap.fromTo(throne, { scale: 1 }, { scale: 1.16, ease: 'none', scrollTrigger: { ...st } });
}

/* ---------- Panels glide up as they arrive; their rows follow one by one ---------- */
if (!calm) {
  const panels = gsap.utils.toArray('.band > .in, run-with-pradeep, .flow');
  panels.forEach(el => {
    if (el.getBoundingClientRect().top < innerHeight * 0.9) return;
    gsap.from(el, { y: 70, opacity: 0, duration: 1.2, ease: 'expo.out', clearProps: 'transform,opacity',
      scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
  });
  const rows = gsap.utils.toArray('.news > a, .pbs > div, .co > div, .foot a, .askhead ~ * .item');
  const later = rows.filter(r => r.getBoundingClientRect().top > innerHeight * 0.9);
  gsap.set(later, { y: 28, opacity: 0 });
  ScrollTrigger.batch(later, {
    start: 'top 94%', once: true,
    onEnter: b => gsap.to(b, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.06, clearProps: 'transform,opacity' })
  });
}

/* ---------- Headings rise from behind their own line ---------- */
if (!calm) document.fonts.ready.then(() => {
  document.querySelectorAll('.page h1,.band h2').forEach(h => {
    const s = SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'ln' });
    gsap.from(s.lines, { yPercent: 110, duration: 1, stagger: 0.09, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 92%', once: true }, onComplete: () => s.revert() });
  });
  ScrollTrigger.refresh();
});
addEventListener('load', () => ScrollTrigger.refresh());
