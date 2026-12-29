/* Run with Pradeep: the browser game. Uses the cheetah from mascot.js. */
(() => {
'use strict';
if (!window.customElements || customElements.get('run-with-pradeep')) return;

/* ---------- Settings you can change ---------- */
const SET = {
  startSpeed: 330,   // how fast a run begins
  topSpeed: 760,     // top speed on the first lap
  topSpeedMax: 1000, // top speed on the last lap
  speedUp: 7,        // speed gained each second
  lap: 150,          // meters in each lap; every lap is faster, tighter and adds a new obstacle
  laps: 6,           // after this many laps it stops getting harder
  jump: 880,         // jump strength
  gravity: 2600,
  perMeter: 40,      // track length drawn for one meter
  firstBoost: 30,    // meters before the first booster
  boostGap: [40, 70],// meters between boosters: shortest, longest
  turboTime: 3.6,    // seconds of Minnal mode
  spikesTime: 9      // seconds of golden spikes
};
/* what each lap brings: obstacle weights, and how much closer they come */
const LAPS = [
  { name: 'Lap 1', note: 'Warm up',                      mix: { hurdle: 5, cone: 4, cones: 1 } },
  { name: 'Lap 2', note: 'Double hurdles',               mix: { hurdle: 4, cone: 3, cones: 2, double: 2 } },
  { name: 'Lap 3', note: 'Tall barrier: hold the jump',  mix: { hurdle: 4, cone: 2, cones: 2, double: 2, tall: 2 } },
  { name: 'Lap 4', note: 'Water jump',                   mix: { hurdle: 3, cone: 2, cones: 2, double: 2, tall: 2, water: 2 } },
  { name: 'Lap 5', note: 'Faster',                       mix: { hurdle: 3, cone: 2, cones: 2, double: 3, tall: 3, water: 2 } },
  { name: 'Lap 6', note: 'Sunset sprint',                mix: { hurdle: 3, cone: 1, cones: 2, double: 3, tall: 3, water: 3 } },
  { name: 'Lap 7', note: 'Under the floodlights',        mix: { hurdle: 3, cone: 1, cones: 2, double: 3, tall: 4, water: 3 } }
];
/* the sky through the run: morning, afternoon, golden hour, sunset, dusk, night */
const SKY = [
  { top: '#fff6e8', low: '#ffe2c2', sun: '#ffd2a0', far: '#f6c7a6', stand: '#f4b48c', rim: '#f9cfae', crowd: ['#eda47e', '#e9966f'], pole: '#f8c9a2', lamp: 0 },
  { top: '#fff0d6', low: '#ffd6a8', sun: '#ffc27a', far: '#f3b98f', stand: '#f0a77c', rim: '#f7c49e', crowd: ['#e8956c', '#e0855e'], pole: '#f3bb91', lamp: 0 },
  { top: '#ffd9a0', low: '#ffb26b', sun: '#ffab45', far: '#e89a6a', stand: '#e48d5f', rim: '#f0aa7a', crowd: ['#d8774d', '#cf6a43'], pole: '#eaa577', lamp: .1 },
  { top: '#ffb38a', low: '#ff7f5a', sun: '#ff6a3d', far: '#c96a55', stand: '#c85f48', rim: '#df7f62', crowd: ['#b8503c', '#ab4636'], pole: '#d9876a', lamp: .35 },
  { top: '#7a3a6a', low: '#e0605a', sun: '#ff5a4a', far: '#7b3f55', stand: '#8a3f45', rim: '#a8544f', crowd: ['#7a3438', '#6c2c33'], pole: '#9a5a5f', lamp: .75 },
  { top: '#1d1238', low: '#5a2148', sun: '#f6e7c8', far: '#2e1c3d', stand: '#46203a', rim: '#5e2c46', crowd: ['#3c1b31', '#341729'], pole: '#5a3a55', lamp: 1 }
];
const mix = (a, b, t) => { const h = x => parseInt(x.slice(1), 16), A = h(a), B = h(b), c = k => Math.round(((A >> k) & 255) * (1 - t) + ((B >> k) & 255) * t);
  return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1); };
/* a far skyline with a temple tower, drawn once as shapes */
const SKYLINE = (() => {
  const out = [], W = 1400; let x = 0, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  while (x < W) {
    if (Math.abs(x - 560) < 40) { out.push({ k: 'gopuram', x: 520, w: 90, h: 118 }); x = 620; continue; }
    const w = 26 + rnd() * 46, h = 26 + rnd() * 64; out.push({ k: rnd() < .2 ? 'dome' : 'block', x, w, h }); x += w + 4 + rnd() * 10;
  }
  return { W, out };
})();
SKYLINE.lit = [];
for (const b of SKYLINE.out) if (b.k === 'block') for (let wy = 8; wy < b.h - 6; wy += 12) for (let wx = 5; wx < b.w - 6; wx += 11) if (((b.x + wx) * 7 + wy * 13) % 5 < 2) SKYLINE.lit.push([b.x + wx, b.h - wy]);
const BOOSTS = {
  turbo:  { name: 'Minnal mode!', say: 'Minnal mode! Nothing can stop you.' },
  shield: { name: 'Coconut water!', say: 'Coconut water. It saves you from one crash.' },
  spikes: { name: 'Golden spikes!', say: 'Golden spikes. You can jump again in mid-air.' }
};
const C = { red:'#cc0013', deep:'#560f0b', ink:'#330906', cream:'#fff3e0', gold:'#f6b335', goldDark:'#d98e1c',
            belly:'#ffe9c4', peach:'#ffdcb8', yellow:'#ffcb3d', cone:'#ff7420' };
const SAVE = 'run-with-pradeep-best', NAME = 'run-with-pradeep-name';
const BOARD = '/api/scores', BOARD_MIN = 20, BOARD_SIZE = 10;   // shared leaderboard: normal pace, runs of 20 m or more

/* ---------- Markup and styles (shadow DOM keeps them away from the page) ---------- */
const HTML = `
<style>
:host{display:block;color:#fff3e0;background:linear-gradient(120deg,#8f000c,#cc0013 55%);font:17px/1.5 "Helvetica Neue",Helvetica,Arimo,Arial,sans-serif;color-scheme:light}
:host([hidden]){display:none}
*{box-sizing:border-box}
.wrap{margin:auto;padding:clamp(18px,2.6vw,26px) 0 clamp(14px,2vw,20px)}
.pad{padding:0 clamp(18px,3vw,28px)}
h2{margin:0;font-size:clamp(25px,3vw,32px);font-weight:700;line-height:1.02;letter-spacing:-.045em}
p{margin:0}
.intro{margin:5px 0 14px;font-size:16px;line-height:1.4}
.stage{position:relative;overflow:hidden;border-radius:6px;background:#fff3e0;color:#330906;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;touch-action:pan-y}
.stage.live{touch-action:none;cursor:pointer}
canvas{display:block;width:100%}
.hud{position:absolute;top:12px;right:16px;display:flex;gap:20px;text-align:right;font-size:14px;line-height:1.15;pointer-events:none}
.hud b{display:block;font-size:clamp(20px,2.6vw,28px);letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.toast{position:absolute;top:14px;left:16px;padding:7px 13px;border-radius:4px;background:#cc0013;color:#fff3e0;font-weight:700;pointer-events:none;max-width:48%}
.panel{position:absolute;inset:0 46% 0 0;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:10px;padding:40px 0 16px clamp(16px,3vw,32px)}
.panel strong{font-size:clamp(22px,3vw,32px);line-height:1.04;letter-spacing:-.04em}
[hidden]{display:none!important}
button{min-height:48px;padding:8px 22px;border:0;border-radius:4px;background:#cc0013;color:#fff;font:700 17px/1.2 "Helvetica Neue",Helvetica,Arimo,Arial,sans-serif;cursor:pointer}
button:hover{background:#a8000f}
.under{display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;justify-content:space-between;margin-top:10px;font-size:16px}
.under button{min-height:44px;padding:6px 18px;font-size:16px}
summary{display:flex;align-items:center;gap:9px;min-height:44px;font-size:16px;font-weight:700;cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}summary::before{content:'+';font-size:22px;line-height:1}details[open] summary::before{content:'\u2212'}
.how{margin-top:4px;border-top:1px solid #fff3e040}.how p{font-size:15px}.how .fine{margin:12px 0 10px}
.under button{background:transparent;color:inherit;box-shadow:inset 0 0 0 2px currentColor}
.under button:hover{background:#ffffff22}.under button:disabled{opacity:.55;cursor:default}
label{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer}
input{width:22px;height:22px;margin:0;accent-color:#ffcb3d}
kbd{font:inherit;font-weight:700}
:focus-visible{outline:3px solid #ffcb3d;outline-offset:3px}
.panel :focus-visible{outline-color:#330906}
.boosts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px 18px;margin:12px 0 0;padding:0;font-size:13px;list-style:none}
.boosts li{display:flex;align-items:center;gap:9px;line-height:1.25}.boosts canvas{width:30px;height:30px;flex:none}.boosts b{display:block;font-size:14px}.boosts span{opacity:.92}
@media(max-width:560px){.boosts{gap:8px 12px;font-size:12px}.boosts li{flex-direction:column;align-items:flex-start;gap:6px}.boosts b{font-size:13px}}
.board{margin-top:8px;padding-top:12px;border-top:1px solid #fff3e040}
.board h3{margin-bottom:4px}.lb:not(.all) li.rest{display:none}.more{margin-top:2px;font-size:16px!important;min-height:44px;padding:0;background:none;border:0;box-shadow:none;color:inherit;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:4px;cursor:pointer}.more:hover{opacity:.85;background:none}
h3{margin:0 0 12px;font-size:20px;line-height:1.1;letter-spacing:-.035em}
.lb{margin:0;padding:0;list-style:none;font-size:16px;font-variant-numeric:tabular-nums}
.lb li{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:10px;margin:0 -10px;padding:5px 10px;border-radius:4px;border-bottom:1px solid #fff3e026}
.lb li:first-child{font-weight:700}.lb li:first-child .n{color:#ffcb3d}
.lb .n{font-weight:700}.lb .who{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lb li.me{background:#fff3e01f}
.lb li.none{display:block;opacity:.85}
.fine{margin-top:10px;font-size:14px;opacity:.8}
.lbf{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px 12px;max-width:560px;margin-bottom:18px;padding:16px;border-radius:6px;background:#fff3e0;color:#330906}
.lbf p{flex:1 1 100%;font-weight:700}
.lbf .nm{flex:1 1 200px;display:flex;flex-direction:column;align-items:stretch;gap:4px;min-height:0;cursor:auto;font-size:15px}
.lbf input{width:100%;height:48px;padding:0 12px;border:2px solid #b48a7a;border-radius:4px;font:inherit;font-size:17px;color:#330906;background:#fff;accent-color:auto}
.lbf input:focus-visible{outline-color:#330906;border-color:#330906}
.lbf :focus-visible{outline-color:#330906}
.stage.night .hud,.stage.night .panel{color:#fff3e0;text-shadow:0 1px 3px #1d1238}.stage.night .panel :focus-visible{outline-color:#ffcb3d}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
:host([full]) .wrap{padding-top:14px}:host([full]) h2{font-size:clamp(27px,3.4vw,40px)}:host([full]) .intro{margin-bottom:12px}
@media(min-width:900px){:host([full]) .board,:host([full]) .how{max-width:640px}}
@media(max-width:600px){.stage{border-radius:0}.edge{padding:0}.hud{top:8px;right:12px;gap:14px;font-size:13px}.toast{top:8px;left:10px;padding:5px 10px;font-size:14px}.panel{gap:8px;padding:34px 0 10px 18px;font-size:15px;line-height:1.35;inset:0 42% 0 0}.panel button{padding:8px 16px}}
</style>
<section aria-labelledby="title"><div class="wrap">
  <div class="pad"><h2 id="title">Run with Pradeep</h2>
  <p class="intro">Tap or press <kbd>Space</kbd> to jump. Can you last 800 meters, Pradeep's race?</p></div>
  <div class="pad edge"><div class="stage" id="stage" tabindex="0" role="group" aria-label="Cheetah running game. Press Space or the up arrow to jump.">
    <canvas id="cv" aria-hidden="true"></canvas>
    <div class="hud" aria-hidden="true"><span>Distance<b id="dist">0 m</b></span><span>Best<b id="best">0 m</b></span></div>
    <div class="toast" id="toast" aria-hidden="true" hidden></div>
    <div class="panel" id="panel"><strong id="head">On your marks</strong><p id="text">Jump to stay in the race.</p><button id="go" type="button">Start running</button></div>
  </div></div>
  <div class="pad"><div class="under">
    <label><input type="checkbox" id="easy">Relaxed pace</label>
    <button id="pause" type="button" disabled>Pause</button>
  </div></div>
  <div class="pad"><div class="board" id="board"><h3>Leaderboard</h3>
    <form class="lbf" id="lbf" hidden><p id="lbmsg"></p>
      <label class="nm">Your name<input id="lbname" maxlength="16" autocomplete="nickname" autocapitalize="words" spellcheck="false" required></label>
      <button id="lbsave" type="submit">Add to leaderboard</button></form>
    <ol class="lb" id="lb"><li class="none">Loading the top runners.</li></ol>
    <button class="more" id="lbmore" type="button" aria-controls="lb" aria-expanded="false" hidden>See the top ${BOARD_SIZE}</button>
  </div></div>
  <div class="pad"><details class="how"><summary>How to play</summary>
    <p>Press <kbd>Space</kbd> or <kbd>↑</kbd> to jump, or tap on a phone. Hold for a longer jump. <kbd>P</kbd> pauses. Every 150 m is a new lap: faster, tighter, with new obstacles.</p>
    <ul class="boosts" aria-label="Boosters">
    <li><canvas data-boost="turbo" width="88" height="88" aria-hidden="true"></canvas><span><b>Minnal mode</b>Sprint through everything</span></li>
    <li><canvas data-boost="shield" width="88" height="88" aria-hidden="true"></canvas><span><b>Coconut water</b>Saves you from one crash</span></li>
    <li><canvas data-boost="spikes" width="88" height="88" aria-hidden="true"></canvas><span><b>Golden spikes</b>Jump again in mid-air</span></li>
  </ul>
    <p class="fine">Leaderboard: top ${BOARD_SIZE}, one run per name. Normal pace only, from ${BOARD_MIN} m.</p>
  </details></div>
  <div class="sr" id="say" role="status" aria-live="polite"></div>
</div></section>`;

/* ---------- Small drawing helpers ---------- */
const TAU = Math.PI * 2;
function dot(g, x, y, rx, ry, fill, rot) { g.beginPath(); g.ellipse(x, y, rx, ry === undefined ? rx : ry, rot || 0, 0, TAU); g.fillStyle = fill; g.fill(); }
function ring(g, x, y, rx, ry, fill, w) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = fill; g.fill(); g.lineWidth = w || 2.4; g.strokeStyle = C.ink; g.stroke(); }
function path(g, pts, w, color) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineWidth = w; g.strokeStyle = color; g.stroke(); }
function box(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/* ---------- The OTTAM cheetah. (0,0) is the ground under its feet; it faces right. ---------- */
function legPose(p) {
  const a = .22 + .9 * Math.cos(p), b = a - (.22 + 1.3 * Math.max(0, -Math.sin(p)));
  const kx = 15 * Math.sin(a), ky = 15 * Math.cos(a);
  return { kx, ky, fx: kx + 15 * Math.sin(b), fy: ky + 15 * Math.cos(b), r: -b * .55 };
}
function drawLeg(g, hx, hy, L, far) {
  const pts = [[hx, hy], [hx + L.kx, hy + L.ky], [hx + L.fx, hy + L.fy]];
  path(g, pts, 14.5, C.ink);
  path(g, pts, 10, far ? C.goldDark : C.gold);
  dot(g, hx + L.kx * .75 + 1, hy + L.ky * .75, 1.9, 1.9, C.ink);
  dot(g, hx + (L.kx + L.fx) / 2 - 1.5, hy + (L.ky + L.fy) / 2, 1.7, 1.7, C.ink);
  g.save(); g.translate(hx + L.fx + 3, hy + L.fy + 1); g.rotate(L.r);
  ring(g, 1, 0, 9, 5.2, far ? C.peach : C.belly);
  path(g, [[5, -2], [5.6, 1.5]], 1.4, C.ink); g.restore();
}
function drawArm(g, sx, sy, up, bend, far) {
  const ex = sx + 12 * Math.sin(up), ey = sy + 12 * Math.cos(up), f = up + bend;
  const hx = ex + 11 * Math.sin(f), hy = ey + 11 * Math.cos(f);
  path(g, [[sx, sy], [ex, ey], [hx, hy]], 12.5, C.ink);
  path(g, [[sx, sy], [ex, ey], [hx, hy]], 8.4, far ? C.goldDark : C.gold);
  dot(g, (sx + ex) / 2, (sy + ey) / 2 + 1, 1.6, 1.6, C.ink);
  ring(g, hx, hy, 5.6, 5.4, far ? C.peach : C.belly, 2.2);
}
/* mood: run | jump | oops | win */
function drawCheetah(g, x, y, size, o) {
  const p = o.phase, t = o.time, mood = o.mood;
  g.save(); g.translate(x, y); g.scale(size, size); g.lineJoin = g.lineCap = 'round';
  let A, B, hip;
  if (mood === 'jump') { A = { kx: 13, ky: 6, fx: 22, fy: 17, r: -.35 }; B = { kx: -9, ky: 11, fx: -22, fy: 14, r: .9 }; hip = -30; }
  else if (mood === 'run') { A = legPose(p); B = legPose(p + Math.PI); hip = -Math.max(A.fy, B.fy, 22) - 6; }
  else { A = { kx: -3, ky: 14, fx: -7, fy: 29, r: 0 }; B = { kx: 3, ky: 14, fx: 5, fy: 29, r: 0 }; hip = -35; }
  g.translate(0, hip);

  /* tail */
  const pts = [], still = o.still ? .25 : 1, lift = mood === 'jump' ? 12 : 0;
  for (let i = 0; i <= 12; i++) {
    const k = i / 12;
    pts.push([-12 - 43 * k + 9 * k * k, -7 - 30 * k * k + lift * k - 3 + Math.sin(t * 9 - k * 4.2) * 10 * k * still]);
  }
  path(g, pts, 11.5, C.ink); path(g, pts, 7.2, C.gold);
  path(g, pts.slice(6, 8), 7.2, C.ink); path(g, pts.slice(9), 8.4, C.ink);

  const swing = mood === 'run' ? Math.cos(p) : 0;
  /* far limbs */
  if (mood === 'win') drawArm(g, 17, -29, 2.5, .25, true);
  else if (mood === 'oops') drawArm(g, 17, -28, .9, 1.5, true);
  else drawArm(g, 16, -27, (mood === 'jump' ? 1.2 : .25 + .6 * swing), 1.25, true);
  drawLeg(g, 5, 0, B, true);
  drawLeg(g, -4, 0, A, false);

  /* shorts, then the red singlet */
  box(g, -17, -10, 35, 17, 7); g.fillStyle = C.deep; g.fill(); g.lineWidth = 2.4; g.strokeStyle = C.ink; g.stroke();
  dot(g, 0, -33, 18, 8, C.gold);
  g.beginPath(); g.moveTo(-13, -38); g.quadraticCurveTo(-13, -30, -21, -27); g.quadraticCurveTo(-22, -12, -18, -4);
  g.quadraticCurveTo(0, 0, 19, -4); g.quadraticCurveTo(23, -12, 22, -27); g.quadraticCurveTo(14, -30, 14, -38); g.closePath();
  g.fillStyle = C.red; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-17.4, -7); g.quadraticCurveTo(0, -3, 18.6, -7); g.lineWidth = 2; g.strokeStyle = C.cream; g.stroke();
  g.fillStyle = C.cream; g.font = '800 10.5px "Helvetica Neue",Helvetica,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('OTTAM', .5, -16.5, 36);

  /* near arm stays to the side so the name shows */
  if (mood === 'win') { path(g, [[-35, -44], [-43, -24], [-38, -44]], 2.6, C.red); ring(g, -42, -18, 8.5, 8.5, C.yellow, 2.4); dot(g, -42, -18, 4.6, 4.6, C.goldDark); drawArm(g, -18, -27, -2.2, -.2, false); }
  else if (mood === 'oops') drawArm(g, -18, -27, -.9, -1.4, false);
  else drawArm(g, -18, -26, (mood === 'jump' ? -1.3 : -1.05 - .4 * swing), mood === 'jump' ? .6 : 1, false);

  /* head */
  g.translate(4, -58); g.rotate(mood === 'jump' ? -.08 : mood === 'run' && !o.still ? Math.sin(p * 2) * .03 : 0);
  ring(g, -17, -21, 9.5, 9.5, C.gold); dot(g, -17, -20, 5, 5, C.ink);
  ring(g, 18, -22, 9, 9, C.gold); dot(g, 18, -21, 4.6, 4.6, C.ink);
  ring(g, 0, 0, 30, 27, C.gold, 2.6);
  [[-5, -21, 2.3], [4, -22, 2.1], [-12, -16, 2.2], [0, -15, 1.9], [11, -17, 2], [-21, -8, 2.3], [-24, 1, 2], [-20, 9, 2.2], [-13, 17, 1.9], [26, -5, 1.6]]
    .forEach(s => dot(g, s[0], s[1], s[2], s[2] * .85, C.ink));
  dot(g, 8, 11.5, 15, 10.5, C.belly);
  /* dark tear marks, from the inner corner of each eye to the mouth */
  g.lineWidth = 3.2; g.strokeStyle = C.ink;
  g.beginPath(); g.moveTo(1, 1); g.quadraticCurveTo(-5, 8, -3.5, 17); g.stroke();
  g.beginPath(); g.moveTo(15, 1); g.quadraticCurveTo(21, 8, 19, 16); g.stroke();
  /* eyes */
  const blink = !o.still && mood === 'run' && (t % 3.4) < .12;
  [[-6, -3], [20, -4]].forEach((e, i) => {
    const ex = e[0], ey = e[1]; g.lineWidth = 2.8; g.strokeStyle = C.ink;
    if (mood === 'win' || blink) { g.beginPath(); g.arc(ex, ey + 2, 6, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
    else if (mood === 'oops') { const d = i ? -1 : 1; g.beginPath(); g.moveTo(ex - 5 * d, ey - 5); g.lineTo(ex + 4 * d, ey); g.lineTo(ex - 5 * d, ey + 5); g.stroke(); }
    else {
      ring(g, ex, ey, i ? 6.4 : 7.4, 8.6, '#fff', 2); dot(g, ex + 1.4, ey + .4, 5, 6.8, '#9a4a0b'); dot(g, ex + 1.8, ey + .4, 3.5, 5.2, C.ink);
      dot(g, ex + .2, ey - 2.8, 2, 2.2, '#fff'); dot(g, ex + 3.2, ey + 3, 1, 1, '#fff');
    }
  });
  /* nose and mouth */
  g.beginPath(); g.moveTo(4, 4.5); g.quadraticCurveTo(8.5, 2.6, 13, 4.5); g.quadraticCurveTo(11, 9.6, 8.5, 9.8); g.quadraticCurveTo(6, 9.6, 4, 4.5); g.fillStyle = C.ink; g.fill();
  g.lineWidth = 2; g.strokeStyle = C.ink;
  if (mood === 'jump' || mood === 'win') { g.beginPath(); g.moveTo(2, 12.5); g.quadraticCurveTo(8.5, 14, 15, 12.5); g.quadraticCurveTo(13, 21, 8.5, 21); g.quadraticCurveTo(4, 21, 2, 12.5); g.fillStyle = '#8f1a1a'; g.fill(); g.stroke(); dot(g, 8.5, 18, 3, 1.8, '#ff8f80'); }
  else if (mood === 'oops') { g.beginPath(); g.moveTo(3, 16.5); g.quadraticCurveTo(6, 13, 8.5, 16); g.quadraticCurveTo(11, 19, 14, 15.5); g.stroke(); }
  else { g.beginPath(); g.moveTo(1.5, 12.5); g.quadraticCurveTo(5, 17, 8.5, 12.5); g.quadraticCurveTo(12, 17, 15.5, 12.5); g.moveTo(8.5, 9.5); g.lineTo(8.5, 12.5); g.stroke(); }
  g.restore();
}

/* ---------- The mascot from mascot.js, pre-drawn as frames so the game stays fast.
   Until the frames are ready, or if that file is missing, drawCheetah above is used. ---------- */
const FR = { run: [], jump: [], oops: [], win: [] }, FRAME = 512;
let framesAsked = false;
function loadFrames() {
  if (framesAsked || !window.Ottam || !Ottam.frame) return;
  framesAsked = true;
  const jobs = [];
  for (let i = 0; i < 14; i++) jobs.push(['run', i, 'sprinting', i / 14 * .56]);
  jobs.push(['jump', 0, 'sprinting', .235], ['oops', 0, 'tired', .6]);
  for (let i = 0; i < 12; i++) jobs.push(['win', i, 'celebrating', i / 12 * 1.64]);
  const next = () => {                                   // one at a time, to keep scrolling smooth
    const j = jobs.shift(); if (!j) return;
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = FRAME; c.getContext('2d').drawImage(img, 0, 0, FRAME, FRAME); FR[j[0]][j[1]] = c; setTimeout(next, 8); };
    img.onerror = () => setTimeout(next, 8);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Ottam.frame(j[2], j[3], FRAME));
  };
  next();
}
function drawMascot(g, x, y, size, o) {
  const set = FR[o.mood], n = { run: 14, jump: 1, oops: 1, win: 12 }[o.mood];
  let ready = 0; for (let i = 0; i < n; i++) if (set[i]) ready++;
  if (ready < n) return drawCheetah(g, x, y, size, o);
  const i = o.mood === 'run' ? Math.floor(((o.phase / TAU) % 1) * 14) : o.mood === 'win' && !o.still ? Math.floor(o.time / 1.64 * 12) % 12 : 0;
  const s = .285 * size, cx = o.mood === 'oops' ? 345 : o.mood === 'win' ? 320 : 340;
  g.drawImage(set[i], x - (cx - 39) * s, y - 514 * s, 562 * s, 562 * s);
}

/* ---------- Obstacles ---------- */
const KINDS = {
  hurdle: { w: 42, h: 54 }, cone: { w: 30, h: 40 }, cones: { w: 60, h: 40 },
  double: { w: 104, h: 54 },     // two hurdles back to back
  tall:   { w: 44, h: 76 },      // only a held jump clears it
  water:  { w: 128, h: 20 }      // a water jump: stay in the air across it
};
function drawObstacle(g, kind, x, y) {
  if (kind === 'hurdle') drawHurdle(g, x, y);
  else if (kind === 'double') { drawHurdle(g, x, y); drawHurdle(g, x + 62, y); }
  else if (kind === 'tall') drawTall(g, x, y);
  else if (kind === 'water') drawWater(g, x, y);
  else { drawCone(g, x, y); if (kind === 'cones') drawCone(g, x + 30, y); }
}
function drawTall(g, x, y) {
  g.lineCap = g.lineJoin = 'round';
  [x + 7, x + 37].forEach(px => { path(g, [[px, y - 62], [px, y - 2]], 6, C.ink); path(g, [[px, y - 62], [px, y - 2]], 2.4, '#d9c2a6'); path(g, [[px - 7, y - 2], [px + 7, y - 2]], 5, C.ink); });
  box(g, x, y - 76, 44, 18, 3); g.fillStyle = C.yellow; g.fill();
  g.save(); g.clip(); g.fillStyle = C.ink; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - 4 + i * 14, y - 58); g.lineTo(x + 5 + i * 14, y - 76); g.lineTo(x + 12 + i * 14, y - 76); g.lineTo(x + 3 + i * 14, y - 58); g.fill(); } g.restore();
  box(g, x, y - 76, 44, 18, 3); g.lineWidth = 2.4; g.strokeStyle = C.ink; g.stroke();
}
function drawWater(g, x, y) {
  g.lineJoin = 'round';
  box(g, x, y - 20, 128, 20, 5); g.fillStyle = '#e9d6bf'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = C.ink; g.stroke();   // the stone rim
  box(g, x + 7, y - 15, 114, 13, 4); const w = g.createLinearGradient(0, y - 15, 0, y); w.addColorStop(0, '#6fd3f5'); w.addColorStop(1, '#1d7fbf'); g.fillStyle = w; g.fill();
  path(g, [[x + 18, y - 10], [x + 38, y - 10]], 2.4, '#e2f7ff'); path(g, [[x + 62, y - 7], [x + 92, y - 7]], 2.4, '#e2f7ff');
}
function drawCone(g, x, y) {
  g.lineJoin = 'round'; g.lineWidth = 2.4; g.strokeStyle = C.ink;
  g.beginPath(); g.moveTo(x + 5, y - 5); g.lineTo(x + 12, y - 39); g.lineTo(x + 18, y - 39); g.lineTo(x + 25, y - 5); g.closePath(); g.fillStyle = C.cone; g.fill();
  g.beginPath(); g.moveTo(x + 8, y - 18); g.lineTo(x + 10, y - 28); g.lineTo(x + 20, y - 28); g.lineTo(x + 22, y - 18); g.closePath(); g.fillStyle = C.cream; g.fill();
  g.beginPath(); g.moveTo(x + 5, y - 5); g.lineTo(x + 12, y - 39); g.lineTo(x + 18, y - 39); g.lineTo(x + 25, y - 5); g.closePath(); g.stroke();
  box(g, x, y - 7, 30, 7, 2.5); g.fillStyle = '#d9520c'; g.fill(); g.stroke();
}
function drawHurdle(g, x, y) {
  g.lineCap = g.lineJoin = 'round';
  [[x + 6, x + 1], [x + 36, x + 31]].forEach(l => { path(g, [[l[0], y - 44], [l[0], y - 2], [l[1] + 11, y - 2]], 5.5, C.ink); path(g, [[l[0], y - 44], [l[0], y - 2], [l[1] + 11, y - 2]], 2, '#e9d6bf'); });
  box(g, x, y - 54, 42, 15, 3); g.fillStyle = '#fff'; g.fill();
  g.save(); g.clip(); g.fillStyle = C.red; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + 2 + i * 15, y - 39); g.lineTo(x + 9 + i * 15, y - 54); g.lineTo(x + 16 + i * 15, y - 54); g.lineTo(x + 9 + i * 15, y - 39); g.fill(); } g.restore();
  box(g, x, y - 54, 42, 15, 3); g.lineWidth = 2.4; g.strokeStyle = C.ink; g.stroke();
}

/* ---------- Boosters ---------- */
function drawBoost(g, kind, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  dot(g, 0, 0, 25, 25, kind === 'shield' ? '#7cc24a55' : '#ffcb3d66');
  ring(g, 0, 0, 19, 19, C.cream, 2.6);
  g.strokeStyle = C.ink; g.lineWidth = 2;
  if (kind === 'turbo') {
    g.beginPath(); g.moveTo(3, -15); g.lineTo(-10, 2); g.lineTo(-2, 2); g.lineTo(-5, 15); g.lineTo(10, -4); g.lineTo(2, -4); g.closePath(); g.fillStyle = C.yellow; g.fill(); g.stroke();
  } else if (kind === 'shield') {
    path(g, [[3, -5], [8, -16], [12, -16]], 4.6, C.ink); path(g, [[3, -5], [8, -16], [12, -16]], 2, C.red);
    g.beginPath(); g.moveTo(-9, -6); g.quadraticCurveTo(-15, 4, -7, 12); g.quadraticCurveTo(0, 16, 7, 12); g.quadraticCurveTo(15, 4, 9, -6); g.closePath(); g.fillStyle = '#5fa83a'; g.fill(); g.stroke();
    ring(g, 0, -6, 9, 3.4, '#fffdf6', 2); path(g, [[-7, 3], [-5, 8]], 2, '#a6d982');
  } else {
    g.beginPath(); g.moveTo(-13, -7); g.lineTo(-5, -8); g.quadraticCurveTo(-2, -1, 7, 0); g.quadraticCurveTo(14, 1, 13, 6); g.lineTo(-12, 6); g.quadraticCurveTo(-14, 0, -13, -7); g.closePath(); g.fillStyle = C.gold; g.fill(); g.stroke();
    path(g, [[-1, -3], [-3, 0]], 1.8, C.red); path(g, [[3, -1], [1, 2]], 1.8, C.red);
    for (const i of [-8, 1, 8]) path(g, [[i, 7.5], [i, 10.5]], 2.2, C.ink);
  }
  g.restore();
}

/* ---------- The game ---------- */
class RunWithPradeep extends HTMLElement {
  connectedCallback() {
    if (this.ready) { this.listen(); return; }
    this.ready = true;
    const root = this.attachShadow({ mode: 'open' }); root.innerHTML = HTML;
    this.el = {}; root.querySelectorAll('[id]').forEach(n => { this.el[n.id] = n; });
    this.g = this.el.cv.getContext('2d');
    this.state = 'ready'; this.time = 0; this.phase = 0; this.seen = true; this.frame = 0; this.last = 0; this.bits = [];
    this.bests = this.load(); this.clear(); this.showBest();
    root.querySelectorAll('[data-boost]').forEach(c => { const g = c.getContext('2d'); if (g) drawBoost(g, c.dataset.boost, 44, 44, 1.65); });

    const E = this.el;
    E.go.addEventListener('click', () => { if (this.state === 'paused') this.resume(); else this.start(); });
    E.pause.addEventListener('click', () => { if (this.state === 'paused') this.resume(); else this.halt(); });
    E.easy.addEventListener('change', () => { this.showBest(); if (this.state === 'running') this.halt(); if (this.state === 'paused') { this.state = 'ready'; this.clear(); this.panel('On your marks', 'Pace changed. Ready for a fresh run?', 'Start running'); E.pause.disabled = true; E.pause.textContent = 'Pause'; } this.draw(); });
    E.stage.addEventListener('pointerdown', e => {
      if (this.state !== 'running' || e.button > 0) return;
      e.preventDefault(); E.stage.focus({ preventScroll: true }); this.press();
    });
    E.stage.addEventListener('contextmenu', e => { if (this.state === 'running') e.preventDefault(); });

    this.onKey = e => {
      const inside = e.composedPath().includes(this), running = this.state === 'running';
      if (e.ctrlKey || e.metaKey || e.altKey || (!inside && !running)) return;
      const from = e.composedPath()[0];
      if (from instanceof Element && from.matches('input:not([type=checkbox])')) return;   // typing a name
      if (!inside && from instanceof Element && from.closest('input,textarea,select,button,a,[contenteditable]')) return;
      const jump = e.code === 'Space' || e.code === 'ArrowUp';
      if (jump) {
        if (e.code === 'Space' && from instanceof Element && from.matches('button,input')) { if (e.repeat) e.preventDefault(); return; }
        e.preventDefault();
        if (e.repeat) return;
        if (running) this.press(); else if (this.state === 'paused') this.resume(); else this.start();
      } else if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
        if (running) this.halt(); else if (this.state === 'paused' && e.code === 'KeyP') this.resume();
      }
    };
    this.onUp = e => { if (!e.code || e.code === 'Space' || e.code === 'ArrowUp') this.held = false; };
    this.onHide = () => { if (document.hidden) this.halt(); };
    this.onBlur = () => this.halt();
    this.motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.onMotion = () => { this.calm = this.motion.matches; if (this.calm) { this.bits = []; this.shake = 0; } this.draw(); this.wake(); };
    this.calm = this.motion.matches;
    this.sizer = new ResizeObserver(() => this.fit());
    this.looker = new IntersectionObserver(es => { this.seen = es[es.length - 1].isIntersecting; if (this.seen) this.wake(); else this.halt(); });
    this.listen(); this.fit();
    const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); this.loadBoard(); loadFrames(); } }, { rootMargin: '1200px' }); near.observe(this);
    E.lbf.addEventListener('submit', e => { e.preventDefault(); this.join(); });
    E.lbmore.addEventListener('click', () => this.showAll(!E.lb.classList.contains('all')));
    try { E.lbname.value = localStorage.getItem(NAME) || ''; } catch (e) { /* no storage */ }
  }
  listen() {
    addEventListener('keydown', this.onKey); addEventListener('keyup', this.onUp); addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp);
    addEventListener('blur', this.onBlur); document.addEventListener('visibilitychange', this.onHide);
    if (this.motion.addEventListener) this.motion.addEventListener('change', this.onMotion);
    this.sizer.observe(this.el.stage); this.looker.observe(this.el.stage); this.wake();
  }
  disconnectedCallback() {
    if (this.state === 'running') this.halt();
    removeEventListener('keydown', this.onKey); removeEventListener('keyup', this.onUp); removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp);
    removeEventListener('blur', this.onBlur); document.removeEventListener('visibilitychange', this.onHide);
    if (this.motion.removeEventListener) this.motion.removeEventListener('change', this.onMotion);
    this.sizer.disconnect(); this.looker.disconnect(); cancelAnimationFrame(this.frame); this.frame = 0;
  }

  /* saved bests: one for each pace */
  load() { try { const v = JSON.parse(localStorage.getItem(SAVE)) || {}; return { normal: Math.max(0, +v.normal || 0), easy: Math.max(0, +v.easy || 0) }; } catch (e) { return { normal: 0, easy: 0 }; } }
  save() { try { localStorage.setItem(SAVE, JSON.stringify(this.bests)); } catch (e) { /* private browsing: the best lasts until the page closes */ } }
  get mode() { return this.el.easy.checked ? 'easy' : 'normal'; }
  showBest() { this.el.best.textContent = this.bests[this.mode] + ' m'; }
  say(s) { this.el.say.textContent = s; }
  toast(s, sec) { this.el.toast.textContent = s; this.el.toast.hidden = false; this.toastEnd = this.time + sec; }
  panel(h, t, b) { const E = this.el; E.panel.hidden = false; E.head.textContent = h; E.text.textContent = t; E.go.textContent = b; E.stage.classList.remove('live'); }

  clear() {
    this.run = 0; this.y = 0; this.vy = 0; this.air = false; this.held = false; this.want = 0; this.off = 1;
    this.things = []; this.gap = 520; this.shake = 0; this.passed = false; this.bits = []; this.won = false; this.mark = 0; this.did800 = false;
    this.lap = 0; this.lapAt = undefined; this.dust = []; this.dustT = 0; this.cam = 0; this.squash = 0; this.wasAir = false;
    this.treats = []; this.junk = []; this.turbo = 0; this.rush = 0; this.spikes = 0; this.shield = false; this.safe = 0; this.spare = false; this.lastBoost = ''; this.nextBoost = SET.firstBoost * SET.perMeter;
    this.speed = this.mode === 'easy' ? 250 : SET.startSpeed; this.startBest = this.bests[this.mode];
  }
  start() {
    if (this.state === 'running' || (this.state === 'over' && performance.now() - this.overAt < 450)) return;
    this.clear(); this.state = 'running'; const E = this.el;
    E.panel.hidden = true; E.toast.hidden = true; E.pause.disabled = false; E.pause.textContent = 'Pause'; E.dist.textContent = '0 m';
    E.stage.classList.add('live'); E.stage.focus({ preventScroll: true }); this.say('Go!'); this.last = 0; this.wake();
    const run = this.runId = (this.runId || 0) + 1; this.ticket = null;
    if (this.mode === 'normal') fetch(BOARD, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"start":1}' })
      .then(r => r.ok ? r.json() : null).then(j => { if (j && run === this.runId) this.ticket = j.ticket; }).catch(() => {});
  }
  halt() {
    if (this.state !== 'running') return;
    this.state = 'paused'; this.held = false; this.el.pause.textContent = 'Resume'; this.panel('Paused', 'Take a breath.', 'Keep running'); this.say('Paused at ' + this.meters + ' meters.'); this.draw();
  }
  resume() {
    this.state = 'running'; this.want = 0; const E = this.el; E.panel.hidden = true; E.pause.textContent = 'Pause'; E.stage.classList.add('live'); E.stage.focus({ preventScroll: true }); this.say('Running.'); this.last = 0; this.wake();
  }
  finish() {
    const m = this.meters, E = this.el, old = this.startBest;
    this.state = 'over'; this.overAt = performance.now(); this.won = m > old; E.pause.disabled = true; E.toast.hidden = true;
    if (this.won) { this.bests[this.mode] = m; this.save(); this.showBest(); }
    if (!this.calm) { this.shake = .28; if (this.won) this.burst(90); }
    const t = this.won ? (old ? `${m} m, up from ${old} m.` : `${m} m. That's your mark to beat.`) : `You ran ${m} m. Your best is ${old} m.`;
    const ranks = this.mode === 'normal' && this.ticket && m >= BOARD_MIN && this.top && (this.top.length < BOARD_SIZE || m > this.top[this.top.length - 1].meters);
    const extra = ranks ? ' You made the leaderboard: add your name below.' : '';
    this.panel(this.won ? 'New personal best!' : 'So close!', t + extra, 'Run again');
    this.say((this.won ? 'New personal best! ' : 'Race over. ') + t + extra);
    if (ranks) { this.pending = { ticket: this.ticket, meters: m }; E.lbmsg.textContent = `${m} m makes the top ${BOARD_SIZE}.`; E.lbf.hidden = false; E.lbsave.disabled = false; }
    E.go.focus({ preventScroll: true });
  }
  get meters() { return Math.floor(this.run / SET.perMeter); }

  /* shared leaderboard */
  loadBoard() {
    fetch(BOARD).then(r => r.ok ? r.json() : Promise.reject()).then(j => this.list(j.top))
      .catch(() => { if (!this.top) this.el.lb.innerHTML = '<li class="none">The leaderboard is resting. Your own best still counts above.</li>'; });
  }
  list(top, mine) {
    this.top = top || []; const ol = this.el.lb, more = this.el.lbmore; ol.textContent = ''; more.hidden = this.top.length <= 3;
    if (!this.top.length) { ol.innerHTML = '<li class="none">No one yet. Run 20 m or more at normal pace to be first.</li>'; return; }
    this.top.forEach((e, i) => {
      const li = document.createElement('li'), cell = (c, t) => { const s = document.createElement('span'); s.className = c; s.textContent = t; li.append(s); };
      cell('n', i + 1); cell('who', e.name); cell('m', e.meters + ' m'); if (mine && e.name === mine) li.className = 'me'; if (i >= 3) li.classList.add('rest'); ol.append(li);
    });
    if (mine && this.top.findIndex(e => e.name === mine) >= 3) this.showAll(true);
  }
  showAll(on) {
    const E = this.el; E.lb.classList.toggle('all', on); E.lbmore.setAttribute('aria-expanded', on); E.lbmore.textContent = on ? 'Show the top 3' : `See the top ${BOARD_SIZE}`;
  }
  join() {
    const E = this.el, p = this.pending, name = E.lbname.value.replace(/\s+/g, ' ').trim();
    if (!p) return;
    if (name.length < 2) { E.lbmsg.textContent = 'Use at least 2 letters for your name.'; E.lbname.focus(); return; }
    E.lbsave.disabled = true; E.lbmsg.textContent = 'Saving your run.';
    try { localStorage.setItem(NAME, name); } catch (e) { /* no storage */ }
    fetch(BOARD, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ticket: p.ticket, meters: p.meters, name }) })
      .then(r => r.json().catch(() => ({})).then(j => ({ ok: r.ok, status: r.status, j })))
      .then(({ ok, status, j }) => {
        if (j.top) this.list(j.top, name);
        if (ok) {
          this.pending = null; E.lbf.hidden = true;
          this.say(j.kept ? `Your better run is still on the leaderboard, ${name}.` : `${name} is number ${j.rank} on the leaderboard with ${p.meters} m.`);
          return;
        }
        E.lbsave.disabled = false;
        E.lbmsg.textContent = j.error === 'name' ? 'Use 2 to 16 letters or numbers, and keep it friendly.'
          : status === 409 ? 'That run is already on the leaderboard.'
          : j.error === 'run' ? 'That run could not be checked, so it was not saved.'
          : status === 429 ? 'Too many tries. Wait a few minutes and try again.' : 'Could not reach the leaderboard. Try again.';
        if (status === 409 || j.error === 'run') { this.pending = null; E.lbsave.disabled = true; }
      })
      .catch(() => { E.lbsave.disabled = false; E.lbmsg.textContent = 'Could not reach the leaderboard. Try again.'; });
  }
  press() { this.held = true; this.want = .13; }

  /* sizing: the world keeps its own units, so phones and desktops play alike */
  fit() {
    const css = this.el.stage.clientWidth; if (!css) return;
    this.W = Math.min(1000, Math.max(560, css * 1.35)); this.H = 350;
    /* on its own page the game fills the screen */
    if (this.hasAttribute('full')) this.H = Math.round(Math.min(640, Math.max(350, (innerHeight - (css < 600 ? 214 : 196)) * this.W / css)));
    this.ground = this.H - 62; this.px = Math.max(92, this.W * .15);
    const k = css / this.W, d = Math.min(2, window.devicePixelRatio || 1), cv = this.el.cv;
    cv.width = Math.round(css * d); cv.height = Math.round(this.H * k * d); cv.style.height = this.H * k + 'px'; this.k = k * d; this.draw();
  }
  wake() { if (!this.frame && this.isConnected) { this.last = 0; this.frame = requestAnimationFrame(n => this.tick(n)); } }
  tick(now) {
    this.frame = 0;
    let dt = this.last ? Math.min(.05, (now - this.last) / 1000) : 0; this.last = now;
    if (this.state !== 'paused') {
      this.time += dt; const real = dt;
      for (; dt > 0 && this.state === 'running'; dt -= 1 / 120) this.step(Math.min(dt, 1 / 120));
      this.animate(real);
    }
    this.draw();
    if (this.seen && this.state !== 'paused' && (this.state === 'running' || !this.calm)) this.frame = requestAnimationFrame(n => this.tick(n));
  }
  /* which lap we are on: relaxed pace climbs slowly and never past lap 3 */
  get lapNow() { const l = Math.floor(this.meters / SET.lap); return this.mode === 'easy' ? Math.min(2, Math.floor(l / 2)) : Math.min(SET.laps, l); }
  step(dt) {
    const easy = this.mode === 'easy', L = this.lapNow, lift = L / SET.laps;
    const top = easy ? 390 : Math.min(SET.topSpeed + (SET.topSpeedMax - SET.topSpeed) * lift, (this.W - this.px) * 1.15 * (1 + .3 * lift));
    this.speed = Math.min(top, this.speed + (easy ? 2.5 : SET.speedUp + 3 * L) * dt);
    if (L > this.lap) this.nextLap(L);
    /* Minnal mode eases in and out, and leaves a short safe moment when it ends */
    if (this.turbo > 0) { this.turbo -= dt; if (this.turbo <= 0) this.safe = 1.1; }
    this.rush += ((this.turbo > 0 ? 1 : 0) - this.rush) * Math.min(1, dt * 6);
    this.safe = Math.max(0, this.safe - dt); this.spikes = Math.max(0, this.spikes - dt);
    const v = this.speed * (1 + this.rush * (this.calm ? .2 : .6)); this.run += v * dt;
    this.phase += dt * (this.calm ? 7 : 9 + v / 70);
    /* jump: a tap just before landing still counts, and letting go early shortens it */
    this.want -= dt;
    if (this.want > 0 && !this.air) { this.vy = SET.jump; this.air = true; this.want = 0; this.spare = true; }
    else if (this.want > 0 && this.spikes > 0 && this.spare) { this.vy = Math.max(300, Math.min(SET.jump, Math.sqrt(2 * SET.gravity * Math.max(0, 178 - this.y)))); this.want = 0; this.spare = false; if (!this.calm) this.sparkle(this.px, this.y + 6, 8); }
    if (this.air) {
      if (!this.held && this.vy > 520) this.vy = 520;
      this.vy -= SET.gravity * dt; this.y += this.vy * dt;
      if (this.y <= 0) { const hit = -this.vy; this.y = 0; this.vy = 0; this.air = false; this.squash = Math.min(1, hit / 900); if (!this.calm) this.puff(10); }
    }
    if (!this.air && !this.calm) { this.dustT -= dt * v / 400; if (this.dustT <= 0) { this.dustT = .09; this.puff(1); } }
    /* obstacles: the gap always leaves time to land and jump again */
    this.gap -= v * dt;
    if (this.gap <= 0) {
      const kind = this.pick(L);
      this.things.push({ kind, x: this.W + 20 });
      /* seconds until the next one: always more than a full jump (0.68 s) plus time to react */
      const need = kind === 'tall' || kind === 'double' || kind === 'water' ? .16 : 0;
      this.gap = KINDS[kind].w + v * ((easy ? 1.45 : Math.max(.84, 1.12 - .045 * L)) + need + Math.random() * (easy ? .95 : Math.max(.45, .95 - .08 * L)));
      /* a booster floats above the obstacle, or in a longer gap of its own */
      if (this.run >= this.nextBoost && this.turbo <= 0 && !this.treats.length) {
        const pick = Object.keys(BOOSTS).filter(b => b !== this.lastBoost && !(b === 'shield' && this.shield) && !(b === 'spikes' && this.spikes > 0));
        const b = pick[Math.floor(Math.random() * pick.length)] || 'turbo'; let x = this.W + 20 + KINDS[kind].w / 2;
        if (Math.random() < .5) { this.gap += v * .9; x = this.W + 20 + this.gap / 2; }
        this.treats.push({ kind: b, x }); this.lastBoost = b;
        this.nextBoost = this.run + SET.perMeter * (SET.boostGap[0] + Math.random() * (SET.boostGap[1] - SET.boostGap[0]));
      }
    }
    for (const t of this.treats) { t.x -= v * dt; if (Math.abs(t.x - this.px) < 38 && this.y + 104 > 118) { t.got = true; this.take(t.kind, t.x); } }
    this.treats = this.treats.filter(t => !t.got && t.x > -60);
    for (const o of this.things) {
      o.x -= v * dt; const K = KINDS[o.kind];
      if (o.x + 5 < this.px + 18 && o.x + K.w - 5 > this.px - 15 && this.y < K.h - 7) {
        if (this.turbo > 0 || this.safe > 0) this.smash(o);
        else if (this.shield) { this.shield = false; this.safe = 1.1; this.smash(o); this.toast('Saved by coconut water!', 1.8); this.say('Saved by coconut water. Keep going.'); }
        else { this.finish(); return; }
      }
    }
    this.things = this.things.filter(o => !o.gone);
    if (this.things.length && this.things[0].x < -90) this.things.shift();

    const m = this.meters; if (m === this.mark) return;
    this.mark = m; this.el.dist.textContent = m + ' m';
    if (m > this.startBest) this.el.best.textContent = m + ' m';
    if (!this.passed && this.startBest > 0 && m > this.startBest) { this.passed = true; this.toast('New personal best!', 2.4); this.say('New personal best! Keep going.'); if (!this.calm) this.burst(60); }
    else if (!this.did800 && m >= 800) { this.did800 = true; this.toast("800 meters! Pradeep's best is 1:47.09", 4); this.say('800 meters! That is Pradeep\'s race.'); if (!this.calm) this.burst(60); }
    else if (m % 200 === 0) this.say(m + ' meters.');
  }
  pick(L) {
    const m = LAPS[Math.min(L, LAPS.length - 1)].mix, keys = Object.keys(m).filter(k => k !== 'cones' || this.run > 4000);
    let r = Math.random() * keys.reduce((a, k) => a + m[k], 0);
    for (const k of keys) { r -= m[k]; if (r <= 0) return k; } return 'hurdle';
  }
  nextLap(L) {
    this.lap = L; const P = LAPS[Math.min(L, LAPS.length - 1)];
    this.lapAt = this.time; this.toast(P.note, 2.6); this.say(`${P.name}. ${P.note}.`);
    if (!this.calm) this.burst(24);
  }
  puff(n) {
    for (let i = 0; i < n; i++) this.dust.push({ x: this.px - 16 + Math.random() * 12, y: 0, vx: -60 - Math.random() * 120 - this.speed * .25, vy: 20 + Math.random() * (n > 1 ? 90 : 40), r: 3 + Math.random() * (n > 1 ? 6 : 3), life: .45 + Math.random() * .25 });
  }
  take(kind, x) {
    const B = BOOSTS[kind];
    if (kind === 'turbo') this.turbo = SET.turboTime; else if (kind === 'shield') this.shield = true; else { this.spikes = SET.spikesTime; this.spare = true; }
    this.toast(B.name, 2); this.say(B.say); if (!this.calm) this.sparkle(x, 135, 16);
  }
  smash(o) {
    o.gone = true; if (this.calm) return;
    this.junk.push({ kind: o.kind === 'water' || o.kind === 'double' ? 'hurdle' : o.kind, x: o.x, y: 0, vx: 260 + Math.random() * 200, vy: 420 + Math.random() * 180, r: 0, vr: 5 + Math.random() * 5 });
    this.sparkle(o.x + 15, 30, 8);
  }
  sparkle(x, up, n) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, f = 60 + Math.random() * 170; this.bits.push({ x, y: this.ground + 8 - up, vx: Math.cos(a) * f, vy: Math.sin(a) * f - 60, r: a, s: 4 + Math.random() * 4, c: [C.yellow, C.gold, '#fffaf2', C.cone][i % 4], life: .7 }); }
  }
  burst(n) {
    const colors = [C.red, C.yellow, C.cone, C.deep, '#ff9c8a'];
    for (let i = 0; i < n; i++) this.bits.push({ x: this.W * (.25 + Math.random() * .6), y: -10 - Math.random() * 90, vx: (Math.random() - .5) * 120, vy: 60 + Math.random() * 130, r: Math.random() * 6, s: 4 + Math.random() * 5, c: colors[i % 5] });
  }
  animate(dt) {
    if (this.state !== 'running') this.phase += dt * (this.calm ? 0 : 11);
    if (this.shake > 0) this.shake -= dt;
    if (!this.el.toast.hidden && this.time > this.toastEnd) this.el.toast.hidden = true;
    for (const b of this.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 90 * dt; b.r += 5 * dt; if (b.life !== undefined) b.life -= dt; }
    this.bits = this.bits.filter(b => b.y < this.H + 12 && !(b.life <= 0));
    for (const d of this.dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy -= 120 * dt; d.r += 14 * dt; d.life -= dt; }
    this.dust = this.dust.filter(d => d.life > 0);
    this.squash = Math.max(0, this.squash - dt * 6);
    const lookUp = this.state === 'running' || this.state === 'paused' ? Math.min(60, this.y * .28) : 0;   // the camera eases up with a jump
    this.cam += (lookUp - this.cam) * Math.min(1, dt * (this.calm ? 30 : 5));
    for (const j of this.junk) { j.x += j.vx * dt; j.y += j.vy * dt; j.vy -= 1500 * dt; j.r += j.vr * dt; }
    this.junk = this.junk.filter(j => j.y > -140 && j.x < this.W + 90);
  }

  /* ---------- Scene ---------- */
  draw() {
    if (!this.W) return;
    const g = this.g, W = this.W, H = this.H, G = this.ground, calm = this.calm, run = this.run;
    g.setTransform(this.k, 0, 0, this.k, 0, 0); g.lineCap = g.lineJoin = 'round';
    if (this.shake > 0 && !calm) g.translate(Math.sin(this.time * 90) * 5 * this.shake / .28, 0);
    /* time of day follows the run: one step of sky for each lap */
    const live = this.state === 'running' || this.state === 'paused' || this.state === 'over';
    const tod = live ? Math.min(SKY.length - 1, run / SET.perMeter / SET.lap * (SKY.length - 1) / SET.laps) : 0;
    const i0 = Math.floor(tod), i1 = Math.min(SKY.length - 1, i0 + 1), f = tod - i0, A = SKY[i0], B = SKY[i1], col = k => mix(A[k], B[k], f);
    const lamp = A.lamp + (B.lamp - A.lamp) * f, night = Math.max(0, (tod - 3.6) / 1.4);
    if ((night > .45) !== this.dark) { this.dark = night > .45; this.el.stage.classList.toggle('night', this.dark); }
    g.save(); g.translate(0, this.cam * .5);                // the sky moves least with the camera
    const sky = g.createLinearGradient(0, -60, 0, G); sky.addColorStop(0, col('top')); sky.addColorStop(1, col('low')); g.fillStyle = sky; g.fillRect(-8, -70, W + 16, H + 70);
    if (night > 0) { g.globalAlpha = Math.min(1, night); for (let i = 0; i < 46; i++) { const sx = (i * 197 + 31) % W, sy = (i * 89) % (G - 150); dot(g, sx, sy - 40, i % 5 ? 1.2 : 1.9, undefined, '#fff6e8'); } g.globalAlpha = 1; }
    /* sun sinks through the run, then the moon */
    const sunY = G - 150 + Math.min(1, tod / 4) * 120 - night * 40, sunC = col('sun');
    if (night < 1) { const glow = g.createRadialGradient(W * .74, sunY, 10, W * .74, sunY, 140); glow.addColorStop(0, sunC + 'aa'); glow.addColorStop(1, sunC + '00'); g.fillStyle = glow; g.fillRect(W * .74 - 140, sunY - 140, 280, 280); }
    dot(g, W * .74, sunY, 62 - night * 30, undefined, sunC);
    if (night > .3) { g.globalAlpha = Math.min(1, (night - .3) * 2); dot(g, W * .74 + 10, sunY - 8, 30, undefined, col('top')); g.globalAlpha = 1; }
    /* clouds drift slowly, and fade out at night */
    if (night < 1) { g.globalAlpha = (1 - night) * .85; const cx = calm ? 0 : run * .03 + this.time * 6;
      for (let i = 0; i < 4; i++) { const x = ((i * 330 + 80 - cx) % (W + 300) + W + 300) % (W + 300) - 150, y = 46 + (i % 3) * 30; g.fillStyle = mix(col('low'), '#ffffff', .55); [[0, 0, 34, 14], [26, -8, 30, 16], [54, 0, 30, 12]].forEach(q => { g.beginPath(); g.ellipse(x + q[0], y + q[1], q[2], q[3], 0, 0, TAU); g.fill(); }); }
      g.globalAlpha = 1; }
    /* far skyline with the temple tower */
    const sx0 = calm ? 0 : run * .05, farC = col('far');
    g.fillStyle = farC;
    for (let rep = -1; rep < 3; rep++) for (const b of SKYLINE.out) {
      const x = b.x + rep * SKYLINE.W - (sx0 % SKYLINE.W); if (x > W + 100 || x + b.w < -100) continue; const base = G - 84;
      if (b.k === 'block') g.fillRect(x, base - b.h, b.w, b.h);
      else if (b.k === 'dome') { g.fillRect(x, base - b.h, b.w, b.h); g.beginPath(); g.ellipse(x + b.w / 2, base - b.h, b.w / 2, b.w / 3, 0, Math.PI, TAU); g.fill(); }
      else { for (let t = 0; t < 6; t++) { const iw = b.w - t * 12, ih = b.h / 6; g.fillRect(x + t * 6, base - ih * (t + 1), iw, ih + 1); } g.fillRect(x + b.w / 2 - 6, base - b.h - 12, 12, 12); }
    }
    if (lamp > .2) { g.fillStyle = '#ffe7a8'; g.globalAlpha = (lamp - .2) * .9; const off = sx0 % SKYLINE.W; for (let rep = -1; rep < 3; rep++) for (const q of SKYLINE.lit) { const x = q[0] + rep * SKYLINE.W - off; if (x > -6 && x < W) g.fillRect(x, G - 84 - q[1], 4, 5); } g.globalAlpha = 1; }
    g.restore();

    g.save(); g.translate(0, this.cam);                     // ground layers move with the camera
    /* floodlights: they come on as the sun goes down */
    const far = calm ? 0 : run * .1;
    for (let x = -(far % 520) - 60; x < W + 60; x += 520) {
      if (lamp > .05) { g.globalAlpha = lamp * .5; const beam = g.createLinearGradient(0, G - 196, 0, G); beam.addColorStop(0, '#fff3c4'); beam.addColorStop(1, '#fff3c400'); g.fillStyle = beam;
        g.beginPath(); g.moveTo(x + 40, G - 196); g.lineTo(x + 86, G - 196); g.lineTo(x + 190, G); g.lineTo(x - 70, G); g.closePath(); g.fill(); g.globalAlpha = 1; }
      g.fillStyle = col('pole'); g.fillRect(x + 60, G - 190, 5, 150); box(g, x + 38, G - 206, 49, 22, 4); g.fill();
      for (let i = 0; i < 3; i++) { if (lamp > .05) { g.globalAlpha = lamp; dot(g, x + 48 + i * 15, G - 195, 10, undefined, '#fff3c466'); g.globalAlpha = 1; } dot(g, x + 48 + i * 15, G - 195, 4.6, 4.6, lamp > .3 ? '#fffbe8' : '#fff6e8'); }
    }
    /* the crowd bounces, more when you are flying, and waves flags */
    const mid = calm ? 0 : run * .2, cheer = calm ? 0 : (this.state === 'running' ? 1.2 + Math.min(2.5, this.speed / 400) : .6);
    g.fillStyle = col('stand'); g.fillRect(-8, G - 78, W + 16, 78);
    g.fillStyle = col('rim'); g.fillRect(-8, G - 84, W + 16, 7);
    const cr = A.crowd.map((c, k) => mix(c, B.crowd[k], f));
    for (let rr = 0; rr < 3; rr++) { g.fillStyle = rr === 1 ? cr[1] : cr[0];
      for (let x = -(mid % 22) - 22 + (rr % 2) * 11; x < W + 22; x += 22) { const wx = x + mid, bob = Math.max(0, Math.sin(this.time * 9 + wx * .37 + rr)) * cheer; g.beginPath(); g.ellipse(x, G - 62 + rr * 17 - bob, 4.6, 5.4, 0, 0, TAU); g.fill(); } }
    for (let x = -(mid % 154) - 154; x < W + 154; x += 154) { const wx = Math.round((x + mid) / 154), fx = x + 40, wave = calm ? 0 : Math.sin(this.time * 7 + wx) * 4, fc = wx % 2 ? C.yellow : C.red;
      path(g, [[fx, G - 58], [fx, G - 92]], 2, C.ink); g.beginPath(); g.moveTo(fx, G - 92); g.quadraticCurveTo(fx + 12, G - 96 + wave, fx + 24, G - 90 + wave); g.lineTo(fx + 24, G - 76 + wave); g.quadraticCurveTo(fx + 12, G - 82 + wave, fx, G - 78); g.closePath(); g.fillStyle = fc; g.fill(); }
    g.fillStyle = C.cream; g.fillRect(-8, G - 21, W + 16, 13); g.fillStyle = C.deep; g.fillRect(-8, G - 8, W + 16, 8);
    /* speed lines once Minnal is really moving */
    if (!calm && this.state === 'running' && this.speed > 560) { const k = Math.min(1, (this.speed - 560) / 400); g.globalAlpha = .35 * k; g.fillStyle = '#fffaf2';
      for (let i = 0; i < 7; i++) { const y = 30 + ((i * 53) % (G - 120)), len = 60 + (i % 3) * 40, x = W - ((this.time * this.speed * 1.4 + i * 211) % (W + len)); g.fillRect(x, y, len, 2); } g.globalAlpha = 1; }

    /* things at fixed distances: boards, your best, the 800 m arch */
    const at = m => this.px + m * SET.perMeter - run;
    for (let m = Math.max(100, Math.floor(run / SET.perMeter / 100) * 100 - 100); at(m) < W + 60; m += 100) if (m !== 800 && at(m) > -60) this.board(at(m), m + ' m', C.deep, 46);
    if (this.startBest > 0 && (this.state === 'running' || this.state === 'paused')) { const x = at(this.startBest); if (x > -70 && x < W + 70) this.board(x, 'Your best', C.red, 92); }
    const ax = at(800); if (ax > -120 && ax < W + 120) {
      g.fillStyle = C.red; g.fillRect(ax - 62, G - 222, 10, 222); g.fillRect(ax + 52, G - 222, 10, 222); box(g, ax - 74, G - 246, 148, 42, 5); g.fill();
      g.fillStyle = C.cream; g.font = '800 25px "Helvetica Neue",Helvetica,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('800 m', ax, G - 224);
    }

    /* track */
    const tr = g.createLinearGradient(0, G, 0, H); tr.addColorStop(0, '#d3161f'); tr.addColorStop(1, '#a0000f'); g.fillStyle = tr; g.fillRect(-8, G, W + 16, H - G);
    g.fillStyle = C.cream; g.fillRect(-8, G, W + 16, 3); g.fillRect(-8, G + 19, W + 16, 3); g.fillRect(-8, G + 44, W + 16, 4);
    g.fillStyle = '#ffffff55'; for (let x = -(run % 160) - 160; x < W + 160; x += 160) { g.fillRect(x + 20, G + 10, 34, 3); g.fillRect(x + 90, G + 32, 46, 4); }

    if (this.state === 'running' || this.state === 'paused') for (const o of this.things) { if (o.kind !== 'water') dot(g, o.x + KINDS[o.kind].w / 2, G + 8, KINDS[o.kind].w * .62, 4, '#5a000880'); drawObstacle(g, o.kind, o.x, G + 8); }

    if (this.state !== 'ready') for (const j of this.junk) { const K = KINDS[j.kind]; g.save(); g.translate(j.x + K.w / 2, G + 8 - j.y - K.h / 2); g.rotate(j.r); drawObstacle(g, j.kind, -K.w / 2, K.h / 2); g.restore(); }
    if (this.state === 'running' || this.state === 'paused') for (const t of this.treats) drawBoost(g, t.kind, t.x, G + 8 - 135 + (calm ? 0 : Math.sin(this.time * 5) * 4), 1);

    /* cheetah: large on the panels, smaller in the race */
    const pose = { phase: this.phase, time: calm ? 0 : this.time, still: calm, mood: 'run' };
    if (this.state === 'running' || this.state === 'paused') {
      if (calm) pose.time = this.run / 900;
      if (this.air) pose.mood = 'jump';
      const s = 1 - this.y / 320; dot(g, this.px - 2, G + 10, 30 * s, 5 * s, '#5a000880');
      if (this.rush > .05 && !calm) {           // golden slipstream behind Minnal
        const tr2 = g.createLinearGradient(this.px - 170, 0, this.px, 0); tr2.addColorStop(0, '#ffcb3d00'); tr2.addColorStop(1, '#ffb02ecc'); g.globalAlpha = this.rush; g.fillStyle = tr2;
        [[-96, 14, 150], [-70, 20, 170], [-38, 16, 130]].forEach(q => { box(g, this.px - q[2], G + 8 - this.y + q[0], q[2], q[1], q[1] / 2); g.fill(); }); g.globalAlpha = 1;
      }
      if (this.rush > .05) { const gl = g.createRadialGradient(this.px, G - 46 - this.y, 20, this.px, G - 46 - this.y, 84); gl.addColorStop(0, '#ffdf7aee'); gl.addColorStop(1, '#ffcb3d00'); g.globalAlpha = this.rush; g.fillStyle = gl; g.beginPath(); g.arc(this.px, G - 46 - this.y, 84, 0, TAU); g.fill(); g.globalAlpha = 1; }
      if (!calm && !this.air && this.speed > 430 && this.rush < .05) { g.globalAlpha = .55; for (let i = 0; i < 3; i++) path(g, [[this.px - 62 - i * 9, G - 24 - i * 22], [this.px - 92 - i * 12, G - 24 - i * 22]], 3, '#fffaf2'); g.globalAlpha = 1; }
      for (const d of this.dust) { g.globalAlpha = Math.max(0, d.life * 1.4) * .7; dot(g, d.x, G + 6 - d.y, d.r, d.r * .8, lamp > .5 ? '#b98a8a' : '#f3d2b0'); } g.globalAlpha = 1;
      const sq = this.squash * .16, lean = this.air ? Math.max(-.12, Math.min(.12, -this.vy / 6000)) : 0;
      g.save(); g.translate(this.px, G + 8 - this.y); g.rotate(lean); g.scale(1 + sq, 1 - sq); g.translate(-this.px, -(G + 8 - this.y));
      drawMascot(g, this.px, G + 8 - this.y, 1, pose); g.restore();
      if (this.shield || (this.safe > 0 && this.turbo <= 0)) {
        g.globalAlpha = this.shield ? 1 : Math.min(1, this.safe); g.beginPath(); g.ellipse(this.px - 4, G - 46 - this.y, 62, 66, 0, 0, TAU); g.fillStyle = '#9fdc7026'; g.fill(); g.lineWidth = 3.4; g.strokeStyle = '#5fa83a'; g.stroke(); g.globalAlpha = 1;
      }
      g.restore(); g.save();                              // the boost timers stay put on screen
      /* what is active, and how long it lasts */
      let hy = W < 720 ? 102 : 88; const hx = W - 36; const bar = (kind, part) => {
        drawBoost(g, kind, hx, hy, .78); if (part !== null) { box(g, hx - 122, hy - 5, 96, 10, 5); g.fillStyle = '#33090633'; g.fill(); box(g, hx - 122, hy - 5, Math.max(10, 96 * part), 10, 5); g.fillStyle = C.red; g.fill(); } hy += 42;
      };
      if (this.turbo > 0) bar('turbo', this.turbo / SET.turboTime); if (this.spikes > 0) bar('spikes', this.spikes / SET.spikesTime); if (this.shield) bar('shield', null);
    } else {
      const size = W < 720 ? 1.55 : 1.75, hop = this.won && !calm ? Math.abs(Math.sin(this.time * 5)) * 16 : 0, cx = W < 720 ? W * .8 : W * .7;
      if (this.state === 'over') pose.mood = this.won ? 'win' : 'oops';
      dot(g, cx - 4, G + 22, 62 - hop, 9, '#5a000880'); drawMascot(g, cx, G + 20 - (FR.win.length ? 0 : hop), size, pose);
    }
    g.restore();
    for (const b of this.bits) { g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * .66); g.restore(); }
    /* a lap banner sweeps across when a new lap starts */
    if (this.lapAt !== undefined && this.state === 'running' && this.time - this.lapAt < 1.6 && !calm) {
      const t = (this.time - this.lapAt) / 1.6, x = W * (1.1 - t * 1.4), P = LAPS[Math.min(this.lap, LAPS.length - 1)];
      g.globalAlpha = Math.min(1, Math.sin(t * Math.PI) * 1.6); g.fillStyle = C.red; const by = G - 214; g.beginPath(); g.moveTo(x - 30, by); g.lineTo(x + 300, by); g.lineTo(x + 330, by + 50); g.lineTo(x, by + 50); g.closePath(); g.fill();
      g.fillStyle = C.cream; g.font = '800 30px "Helvetica Neue",Helvetica,Arial,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(P.name, x + 18, by + 26); g.globalAlpha = 1;
    }
  }
  board(x, label, color, w) {
    const g = this.g, G = this.ground; w = Math.max(w, 58);
    g.fillStyle = C.ink; g.fillRect(x - 2, G - 96, 4, 96); box(g, x - w / 2, G - 116, w, 26, 4); g.fillStyle = color; g.fill();
    g.fillStyle = C.cream; g.font = '700 15px "Helvetica Neue",Helvetica,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x, G - 102.5);
  }
}
customElements.define('run-with-pradeep', RunWithPradeep);
})();
