/* Opening film for the test home page. Everything on screen is a function of one clock, T (seconds). */
(() => {
'use strict';
const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a)), out = x => 1 - Math.pow(1 - x, 4), io = x => x * x * (3 - 2 * x), inn = x => x * x * x;

/* ---------- Beats: when each one starts and ends ---------- */
const B = [[0, 1.9], [1.9, 5.1], [5.1, 8.5], [8.5, 11.1]], LAND = 11.1, END = 13;
/* each world: three lane colors and the dark behind them */
const RED = [[.92, .02, .13], [1, .24, .1], [.62, 0, .16], [.17, .0, .03]],
      GOLD = [[1, .64, .06], [1, .82, .3], [.95, .33, .04], [.3, .08, .01]],
      DUSK = [[.5, .12, .5], [.94, .2, .38], [.24, .08, .42], [.08, .02, .15]];
const EMBER = [[1, .36, .02], [1, .7, .22], [.78, .1, .02], [.24, .04, .01]],
      ROSE = [[.86, .02, .3], [1, .36, .3], [.5, 0, .28], [.17, .0, .08]],
      PLUM = [[.62, .06, .3], [1, .56, .16], [.3, .03, .25], [.12, .01, .08]];
const WORLD = [RED, RED, GOLD, DUSK, RED];

/* ---------- The lanes: one full-screen shader ---------- */
const FRAG = `#version 300 es
precision highp float;
uniform vec2 R; uniform float go, spin, open, ring, warp, clock, tall, gate; uniform vec3 A, Bc, C, D; out vec4 o;
float h1(float n){return fract(sin(n*91.7)*43758.55);}
/* how far out a point is, measured in running tracks: two straights and two bends */
float track(vec2 p){float h=.58;p=abs(p);float q=1.-h*h,r=(-h*p.x+sqrt(h*h*p.x*p.x+q*dot(p,p)))/q;return p.x<h*r?p.y:r;}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);
  if(tall>.5)p=p.yx;
  float cs=cos(spin),sn=sin(spin);vec2 q=mat2(cs,-sn,sn,cs)*p;
  float r=max(track(q),.0015),a=atan(q.y,q.x)/6.28318;
  /* tunnel */
  float z=1./(r+.055),s=z*1.15+go,w=fwidth(s)*1.2+warp*.25;s+=a*3.;
  float i=mod(floor(s),3.),f=fract(s);
  vec3 c=i<.5?A:i<1.5?Bc:C,n=i<.5?Bc:i<1.5?C:A;

  float edge=smoothstep(0.,.5,f);
  c*=mix(.42,1.12,edge)*(.72+.4*cos(6.28318*(a*2.+z*.05)+clock*.7));
  float line=smoothstep(.055+w,.02,f)*step(w,.6);
  c=mix(c,vec3(1.,.93,.8)*1.05,line*(.95-.6*warp));
  c+=(i<.5?.16:.0)*smoothstep(.75,1.,f)*Bc;
  c=mix(c,vec3(1.,.93,.8)*1.05,smoothstep(1.-w*1.1,1.,f)*step(w,.6)*(.95-.6*warp));
  float deep=smoothstep(.0,.42,r);
  c=mix(D,c,mix(deep,1.,warp*.8));
  /* light streaks running along the tunnel */
  float N=84.,k=a*N,id=floor(k),hh=h1(id+3.);
  float along=fract(hh*7.+z*.09+go*(.22+.2*hh)),len=.12+.3*warp;
  float st=smoothstep(len,0.,along)*smoothstep(.5,.0,abs(fract(k)-.5)*(3.2-warp*1.6))*step(.58-warp*.35,hh)*smoothstep(.05,.3,r);
  c+=st*mix(Bc,vec3(1.,.93,.8),.6)*(.75+warp);
  c=mix(c,mix(Bc,vec3(1.,.93,.82),.55),warp*warp*smoothstep(.75,.0,r)*.8);
  /* the eight lanes around the opening and the landing */
  float lw=.052*max(ring,.3)/.46,L=(r-ring)/lw,li=floor(L),lf=fract(L),aw=fwidth(L);
  vec3 bg=mix(vec3(.2,.006,.03),vec3(.07,.01,.02),smoothstep(.0,1.2,length(p-vec2(-.25,.2))));
  bg+=vec3(.22,.05,.0)*smoothstep(.9,.0,length(p-vec2(.5,-.35)));
  bg=mix(bg,c,gate*smoothstep(ring+.004,ring-.05,r));
  float on=step(0.,L)*step(L,8.),body=smoothstep(.08,.08+aw,lf)*smoothstep(.94,.94-aw,lf);
  float t8=li/7.;vec3 lc=t8<.5?mix(vec3(.86,.0,.1),vec3(1.,.38,.08),t8*2.):mix(vec3(1.,.38,.08),vec3(1.,.83,.36),t8*2.-1.);
  float head=fract(a-clock*(.075+.022*h1(li+9.))-h1(li+2.)),lit=pow(head,2.2);
  vec3 h=bg+on*body*lc*(.16+1.0*lit)+on*body*vec3(1.,.93,.8)*smoothstep(.965,1.,head)*.8;
  h+=lc*.12*lit*smoothstep(3.,0.,abs(L-4.)-4.)*(1.-on);
  c=mix(c,h,open);
  c+=(h1(dot(gl_FragCoord.xy,vec2(.071,.113))+fract(clock))-.5)*.022;
  o=vec4(c,1.);
}`;
const cv = $('lanes'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
let U = null;
function boot() {
  if (!gl) return;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(x)); return x; };
  const P = gl.createProgram();
  gl.attachShader(P, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}'));
  gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(P);
  if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { U = null; return; }
  gl.useProgram(P); U = {}; for (const n of ['R', 'go', 'spin', 'open', 'ring', 'warp', 'clock', 'tall', 'gate', 'A', 'Bc', 'C', 'D']) U[n] = gl.getUniformLocation(P, n);
}
boot();
if (gl) { cv.addEventListener('webglcontextlost', e => { e.preventDefault(); U = null; }); cv.addEventListener('webglcontextrestored', () => { boot(); size(); }); }

let W = 1, H = 1, tall = false, sharp = 1;
function size() {
  W = $('top').clientWidth; H = $('top').clientHeight; tall = H > W;
  const h = cv.clientHeight || H, d = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(1.3e6 / (W * h))) * sharp;
  cv.width = Math.round(W * d); cv.height = Math.round(h * d); if (gl) gl.viewport(0, 0, cv.width, cv.height);
  document.documentElement.style.setProperty('--cw', (tall ? clamp(W * .4, 130, 190) : clamp(W * .135, 128, 196)) + 'px');
  place();
}

/* ---------- Where the record cards come to rest ---------- */
let spots = [];
function place() {
  const ch = Math.max(84, ...[...document.querySelectorAll('#b2 .card')].map(c => c.offsetHeight)) + 9, lo = (H / 2 - ch / 2 - 14) / H, hi = -(H / 2 - ch / 2 - 68) / H, g = ch / H;
  spots = tall
    ? [[-.24, hi], [.24, hi], [-.24, hi + g], [.24, hi + g], [-.24, lo - g], [.24, lo - g], [-.24, lo], [.24, lo]]
    : [[-.37, -.06], [-.28, -.28], [-.095, -.31], [.095, -.31], [.28, -.28], [.37, -.06], [-.2, .33], [.2, .33]];
}
const put = (el, x, y, s, rot, op) => { el.style.opacity = op; el.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(4)})`; };
const beats = [0, 1, 2, 3].map(i => { const el = $('b' + i); return { el, word: el.querySelector('.word'), num: el.querySelector('.num'), fly: [...el.querySelectorAll('.fly')] }; });

/* photos: [angle in turns, distance from center, when they pass] */
const PASS = [[.57, .78, .1], [.93, .72, .4], [.42, .74, .75], [.08, .8, 1.05], [.6, .7, 1.4], [.9, .82, 1.7], [.35, .72, 2.0], [.13, .66, .7]];
const clockText = v => { const m = Math.floor(v / 60), s = v - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };

let quit = 0, away = false;   // leaving the film early: 0 to 1 as the current scene flies past
function film(t) {
  beats.forEach((b, i) => {
    const [a, z] = B[i], on = t >= a - .02 && t < z + .05; b.el.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
    const u = t - a, d = z - a, m = Math.min(W, H);
    /* the word rushes in, drifts toward us, then passes the camera */
    const come = i ? out(seg(u, .12, .85)) : 1, go = Math.max(inn(seg(u, d - .42, d)), inn(quit)), s = lerp(.06, .9, come) * (1 + .13 * u / d) * (1 + go * 5);
    const op = (i ? seg(u, .1, .32) : 1) * (1 - seg(u, d - .22, d)) * (1 - seg(quit, .45, 1)), lean = [0, -5, 2.5, -3][i] * (1 - .5 * u / d) * come;
    const fit = Math.min(1, W * .8 / b.word.offsetWidth);
    put(b.word, 0, 0, s * fit, lean, op);
    if (b.num) put(b.num, 0, b.word.offsetHeight * fit * s * .74, Math.min(s, 1.4) * Math.min(1, W * .82 / b.num.offsetWidth), lean, op * seg(u, .3, .6));
    if (i === 1) {
      $('n1').textContent = clockText(lerp(119, 107.09, io(seg(u, .5, 2.2))));
      b.fly.forEach((el, k) => {
        const [an, rad, at] = PASS[k % PASS.length], v = (u - at) / 1.25; if (v <= 0 || v >= 1) { el.style.opacity = 0; return; }
        const zed = lerp(3.4, .42, 1 - Math.pow(1 - v, 1.35)), x = Math.cos(an * 6.283), y = Math.sin(an * 6.283);
        const z2 = zed / (1 + go * 3);
        put(el, x * rad * m * (tall ? .52 : .85) / z2, y * rad * m * (tall ? 1.05 : .62) * (y > 0 ? 1.4 : 1) / z2, 1.05 / z2, (x > 0 ? 7 : -7) * (1 - v), seg(v, 0, .18) * (1 - seg(v, .86, 1)) * (1 - seg(quit, .45, 1)));
        el.style.zIndex = Math.round(60 / zed);
      });
    }
    if (i === 2) {
      $('n2').textContent = Math.min(3, Math.floor(seg(u, .55, 1.75) * 3 + .001));
      b.fly.forEach((el, k) => {
        const g = out(seg(u, .25 + k * .1, 1.05 + k * .1)), [x, y] = spots[k], tw = (1 - g) * 2.4, c = Math.cos(tw), n = Math.sin(tw), far = 1 + go * 2.6 + (tall ? .012 : .05) * u;
        const X = x * W * g * far, Y = y * H * g * far;
        put(el, X * c - Y * n, X * n + Y * c, lerp(.08, 1, g) * (1 + go * 1.6), (x > 0 ? 3 : -3) + (1 - g) * 50, seg(g, 0, .3) * (1 - seg(u, d - .24, d)) * (1 - seg(quit, .45, 1)));
      });
    }
    if (i === 3) $('n3').textContent = Math.round(10 * io(seg(u, .5, 1.5)));
  });
  /* landing */
  const L = t - LAND, hero = $('hero'); hero.style.visibility = L > 0 ? 'visible' : 'hidden';
  if (L > 0) {
    document.querySelectorAll('h1 i').forEach((el, k) => { el.style.transform = `translate3d(0,${(1 - out(seg(L, .2 + k * .11, 1.05 + k * .11))) * 118}%,0)`; });
    const k = out(seg(L, 0, 1.25)); $('throne').style.opacity = seg(L, 0, .35); $('throne').style.transform = `translate3d(0,${((1 - k) * 9).toFixed(2)}%,0) scale(${lerp(1.18, 1, k).toFixed(4)})`;
    const q = out(seg(L, .75, 1.5)); $('say').style.opacity = q; $('say').style.transform = `translate3d(0,${(1 - q) * 26}px,0)`;
  }
}

/* ---------- Camera through the lanes ---------- */
let travel = 0, clock = 0;
const jumps = [1.9, 5.1, 8.5, LAND];
const warpAt = t => jumps.reduce((m, j) => Math.max(m, t < j ? inn(seg(t, j - .5, j)) : 1 - io(seg(t, j, j + .6))), 0);
let now = null, past = null, melt = 1;
const meltFrom = () => { past = now; melt = past ? 0 : 1; };
function scene(t) {
  if (away) return { ...rideLanes(), open: 0, gate: 0, ring: 2.8, warp: clamp(Math.max(rush, .55 * Math.sin(Math.PI * quit))) };
  if (q > .001 && done) return { ...rideLanes() };
  let k = 0; while (k < 4 && t >= (k < 3 ? B[k + 1][0] : LAND)) k++;
  const dip = inn(seg(t, .9, 1.9)), land = out(seg(t, LAND, LAND + 1.4)), rest = tall ? .37 : .47;
  return { pal: WORLD[k], warp: warpAt(t), gate: 0, open: t < 1.9 ? 1 - io(seg(t, 1.45, 1.9)) : seg(t, LAND + .02, LAND + .5),
    ring: t < LAND ? lerp(.3, 2.6, dip) + .03 * t : lerp(2.4, rest, land), spin: t < LAND ? -.35 + t * .085 + dip * .4 : lerp(.55, tall ? .1 : -.16, land) };
}
function lanes(t) {
  if (!U) { const c = rideLanes().pal, h = v => `rgb(${v.map(x => Math.round(x * 170))})`; cv.style.background = q > .6 ? `radial-gradient(${h(c[3])} 12%,${h(c[2])} 48%,${h(c[0])} 110%)` : ''; return; }
  now = scene(t);
  if (past && melt < 1) { const e = io(melt), n = now; now = { pal: mixW(past.pal, n.pal, e) }; for (const f of ['warp', 'gate', 'open', 'ring', 'spin']) now[f] = lerp(past[f], n[f], e); }
  const { pal, warp: w, gate, open, ring, spin: turn } = now;
  gl.uniform2f(U.R, cv.width, cv.height); gl.uniform1f(U.go, travel); gl.uniform1f(U.open, open); gl.uniform1f(U.ring, ring);
  gl.uniform1f(U.spin, turn); gl.uniform1f(U.warp, w); gl.uniform1f(U.clock, clock % 1000); gl.uniform1f(U.tall, tall ? 1 : 0); gl.uniform1f(U.gate, gate);
  gl.uniform3fv(U.A, pal[0]); gl.uniform3fv(U.Bc, pal[1]); gl.uniform3fv(U.C, pal[2]); gl.uniform3fv(U.D, pal[3]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ---------- The ride: everything here follows the scroll ---------- */
const STOPS = [...document.querySelectorAll('.stop')].map(el => ({ el, a: el.querySelector('a'), fly: [...el.querySelectorAll('.fly')] }));
const TINT = [RED, GOLD, DUSK, EMBER, ROSE, PLUM, EMBER, RED], FIRST = 1.15, STEP = .85, LASTQ = FIRST + STEP * (STOPS.length - 1);
const SPOT = { tall: [[-.25, -.31], [.24, -.235], [-.23, .27], [.25, .345]], wide: [[-.34, -.24], [.34, -.2], [-.33, .26], [.34, .27]] };
let q = 0, rush = 0, dive = 0, diving = -1;
const want = () => scrollY / H;
function mixW(a, b, k) { return a.map((c, i) => c.map((v, n) => lerp(v, b[i][n], k))); }
/* the opening screen is pinned: scrolling flies you through it, name first, then the photo */
function part() {
  const on = hq < .74; $('hero').style.visibility = on ? 'visible' : 'hidden'; $('skip').style.visibility = hq < .2 ? 'visible' : 'hidden'; if (!on) return;
  const h = document.querySelector('h1'), th = $('throne'), n = Math.pow(seg(hq, 0, .56), 1.7), p = Math.pow(seg(hq, .02, .72), 1.8), s = seg(hq, 0, .24);
  h.style.scale = 1 + n * 3.4; h.style.translate = `${(-n * W * (tall ? .5 : .3)).toFixed(1)}px ${(-n * H * (tall ? .74 : .34)).toFixed(1)}px`; h.style.opacity = 1 - seg(hq, .26, .46);
  th.style.transform = `translate3d(${(p * W * (tall ? 1.35 : .34)).toFixed(1)}px,${(p * H * (tall ? .3 : .5)).toFixed(1)}px,0) scale(${(1 + p * (tall ? 1.3 : 2.1)).toFixed(4)})`; th.style.opacity = 1 - seg(hq, .46, .71);
  $('say').style.transform = `translate3d(0,${(s * s * H * .16).toFixed(1)}px,0)`; $('say').style.opacity = 1 - s; $('say').style.visibility = s < 1 ? '' : 'hidden'; $('hero').style.setProperty('--shade', 1 - s);
}
function ride() {
  STOPS.forEach((b, i) => {
    const u = (q - FIRST - i * STEP) / STEP, end = i === STOPS.length - 1, on = u > -.5 && (u < .5 || end);
    b.el.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
    const m = Math.min(W, H), D = diving === i ? inn(dive) : 0, go = end ? 0 : inn(seg(u, .24, .5)), come = out(seg(u, -.5, -.16));
    const s = lerp(.06, .94, come) * (1 + .12 * clamp(u + .5)) * (1 + go * 4.5) * (1 + D * 5), op = seg(u, -.5, -.36) * (end ? 1 : 1 - seg(u, .36, .49)) * (1 - seg(dive, .55, 1) * (diving === i ? 1 : 0));
    put(b.a, 0, 0, s, (i % 2 ? 2.5 : -4) * (1 - .6 * clamp(u + .5)), op); b.a.style.pointerEvents = op > .6 ? 'auto' : 'none';
    const sp = tall ? SPOT.tall : SPOT.wide, cat = b.fly.length === 1 && b.fly[0].id === 'cat2', one = b.fly.length === 1;
    b.fly.forEach((el, k) => {
      const g = out(seg(u, -.42 + k * .05, -.06 + k * .05)), away = 1 + go * 3 + D * 3 + .16 * Math.max(0, u), tw = (1 - g) * 2.2, c = Math.cos(tw), n = Math.sin(tw);
      let [x, y] = b.fly.length === 2 ? sp[k ? 2 : 1] : one ? [0, tall ? -.27 : -.3] : sp[k];
      if (one && !tall) { x = cat ? -.33 : -.36; y = cat ? .02 : -.33; }
      if (cat) x += (tall ? 1 : .8) * (u < 0 ? -.55 * (1 - g) : 0) + go * .8 + D * .9;
      const fl = Math.sin(clock * 1.3 + k * 1.9 + i) * 5, X = x * W * (cat ? 1 : g * away), Y = y * H * (cat ? 1 : g * away) + (cat ? 0 : fl);
      if (cat) put(el, X, Y, lerp(.7, 1, g), 0, seg(g, 0, .3) * (1 - seg(u, .4, .5)));
      else put(el, X * c - Y * n, X * n + Y * c, lerp(.08, 1, g) * (1 + go * 1.8), (x > 0 ? 5 : -5) + (1 - g) * 40, seg(g, 0, .3) * (1 - (end ? 0 : seg(u, .36, .49))));
    });
  });
  const at = Math.round((q - FIRST) / STEP); $('dots').style.opacity = q > FIRST - .4 ? 1 : 0;
  [...$('dots').children].forEach((d, i) => d.classList.toggle('on', i <= at));
}
function rideLanes() {
  const f = clamp((q - FIRST) / STEP, 0, STOPS.length - 1), i = Math.min(STOPS.length - 2, Math.floor(f)), pal = mixW(TINT[i], TINT[i + 1], io(seg(f - i, .4, .6)));
  const near = q < LASTQ ? 1 - Math.min(1, Math.abs(f - i - .5) / .16) : 0;
  return { pal, open: q < .72 ? 1 : 0, gate: io(seg(q, .02, .34)), ring: lerp(tall ? .37 : .47, 3.4, Math.pow(seg(q, 0, .74), 2.1)), spin: (tall ? .1 : -.16) + q * .34, warp: clamp(Math.max(rush, near * .42 * (q > FIRST ? 1 : 0), .5 * Math.sin(Math.PI * seg(q, .3, .95)), io(dive))) };
}

/* page color follows the tunnel, so the strip behind the phone's address bar blends in */
let shade = '';
function tint() {
  const c = q > .1 ? rideLanes().pal : RED, k = .3 * seg(q, .1, .6), v = `rgb(${c[3].map((d, i) => Math.round(255 * lerp(d * .55, c[0][i] * .62, k)))})`;
  if (v !== shade) { shade = v; document.documentElement.style.setProperty('--ink2', v); }
}
/* when the scroll comes to rest between two pages, glide to the nearer one */
let touch = false, glide = 0, idle = 0, from = 0;
const halt = () => { glide++; clearTimeout(idle); };
function settle() {
  if (calm || touch || diving >= 0 || !(done || away)) return;
  const now = want(), dir = Math.sign(now - from) || 1, marks = [0, ...STOPS.map((_, i) => FIRST + i * STEP)]; if (now >= LASTQ - .02 || now < .01) { from = now; return; }
  const i = marks.findIndex((m, k) => now >= m && now < marks[k + 1]), a = marks[i], b = marks[i + 1], k = (now - a) / (b - a);
  const to = (dir > 0 ? (k > .22 ? b : a) : (k < .78 ? a : b)); from = to; if (Math.abs(to - now) < .012) return;
  const me = ++glide, y0 = scrollY, y1 = Math.round(to * H), t0 = performance.now(), ms = 380 + 420 * Math.min(1, Math.abs(to - now));
  const step = t => { if (me !== glide) return; const x = clamp((t - t0) / ms); scrollTo({ top: lerp(y0, y1, io(x)), behavior: 'instant' }); if (x < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
addEventListener('scroll', () => { clearTimeout(idle); idle = setTimeout(settle, 170); }, { passive: true });
addEventListener('touchstart', () => { touch = true; halt(); }, { passive: true });
for (const e of ['touchend', 'touchcancel']) addEventListener(e, ev => { if (ev.touches.length) return; touch = false; clearTimeout(idle); idle = setTimeout(settle, 170); }, { passive: true });
for (const e of ['wheel', 'keydown', 'mousedown']) addEventListener(e, halt, { passive: true });

/* ---------- Clock ---------- */
const still = new URLSearchParams(location.search).get('t');   // ?t=6 freezes the film at 6 seconds
let T = 0, last = 0, raf = 0, seen = true, done = false, slow = 0;
let hq = 0;   // how far the opening screen has flown past; eases in if you were already scrolling
function leave() { meltFrom(); away = true; quit = 0; }
function finish() { if (done) return; done = true; $('skip').textContent = 'Replay'; if (cat) { cat.destroy(); cat = null; } }
function draw() { if (!done && !away) film(T); lanes(T); }
function tick(now) {
  raf = 0; const real = last ? (now - last) / 1000 : 0, dt = Math.min(.05, real); last = now;
  melt = Math.min(1, melt + dt / .8);
  if (away) {
    quit = Math.min(1, quit + dt / .55); film(T);
    if (quit >= 1 && q > .74) { away = false; quit = 0; T = END; film(END); finish(); hq = q; part(); }             // past the opening screen
    else if (quit >= 1 && q < .04 && want() < .04) { meltFrom(); away = false; quit = 0; T = LAND; }   // still at the top: land normally
  } else if (T < END) { T = Math.min(END, T + dt * (T >= LAND && q > .03 ? 4 : 1)); if (T >= END) { film(END); finish(); idle = setTimeout(settle, 200); } }
  clock += dt;
  const aim = want(), was = q; q += (aim - q) * (1 - Math.exp(-dt * 13)); if (Math.abs(aim - q) < .0004) q = aim;
  if (q > .03 && T < LAND && !away) leave();
  hq = done ? hq + (q - hq) * (1 - Math.exp(-dt * 11)) : 0; if (Math.abs(q - hq) < .002 || q > 1.2) hq = done ? q : 0;
  const sp = Math.abs(q - was) / Math.max(dt, .004); rush += (clamp((sp - 1.2) / 5, 0, .55) - rush) * Math.min(1, dt * 7);
  if (diving >= 0) dive = Math.min(1, dive + dt / .62);
  travel += dt * (1.1 + 9 * (away ? .5 * Math.sin(Math.PI * quit) : warpAt(T) * (q < .3 ? 1 : 0)) + dive * 12) + (q - was) * 5; if (done) part(); if (q !== was || q > .3) ride();
  tint(); draw();
  $('down').classList.toggle('on', done && q < .08);
  /* lower the picture size if this phone can't keep up */
  if (real > .028 && real < .2) { if (++slow > 24 && sharp > .5) { sharp *= .75; slow = 0; size(); } } else slow = Math.max(0, slow - .5);
  if (seen && !document.hidden) raf = requestAnimationFrame(tick);
}
const wake = () => { if (!raf && seen && !document.hidden && !calm && still === null) { last = 0; raf = requestAnimationFrame(tick); } };
let cat = null;
const addCat = () => { if (!cat && window.Ottam && Ottam.mount && !calm) try { cat = Ottam.mount($('cat').appendChild(Object.assign(document.createElement('div'), { style: 'width:100%;height:100%' })), 'sprinting'); } catch (e) { cat = null; } };

$('skip').onclick = () => { if (!done) { if (T < LAND && !away) leave(); wake(); return; }
  $('hero').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.then(a => { meltFrom(); done = false; T = 0; film(0); a.cancel(); addCat(); $('skip').textContent = 'Skip';
    beats[0].el.animate([{ opacity: 0 }, { opacity: 1 }], 350); wake(); }); };
$('menu').onclick = () => { const on = $('nav').classList.toggle('open'); $('menu').setAttribute('aria-expanded', on); $('menu').textContent = on ? 'Close' : 'Menu'; };
const shut = () => { if ($('nav').classList.contains('open')) $('menu').click(); };
$('pages').addEventListener('click', shut); addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
document.addEventListener('pointerdown', e => { if (!$('nav').contains(e.target)) shut(); });
document.addEventListener('visibilitychange', wake);
/* tap a page: dive into the tunnel, then open it */
STOPS.forEach((b, i) => b.a.addEventListener('click', e => {
  if (calm || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  e.preventDefault(); if (diving >= 0) return; diving = i; dive = 0; setTimeout(() => { location.href = b.a.href; }, 640);
}));
addEventListener('pageshow', e => { if (e.persisted) { diving = -1; dive = 0; ride(); wake(); } });
if (window.Ottam && Ottam.mount && !calm) try { Ottam.mount($('cat2').appendChild(document.createElement('div')), 'sprinting'); } catch (e) { /* fine without him */ }
if (calm) document.documentElement.classList.add('plain');
new ResizeObserver(() => { size(); if (!raf) { film(T); lanes(T); } }).observe($('top'));

addCat(); size();
if (still !== null) { T = +still || 0; clock = T; travel = T * 2; film(T); lanes(T); }
else if (calm || location.hash || scrollY > H * .3) { T = END; film(T); finish(); if (calm) { $('skip').hidden = true; clock = 4; lanes(T); } else wake(); }
else { film(0); (document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 800))]) : Promise.resolve()).then(wake); }
})();
