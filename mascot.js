/* OTTAM cheetah mascot: drawn and animated in SVG, no libraries.
   Ottam.mount(element, 'idle') returns { show(pose), destroy() }.
   Poses: idle, warmup, focused, sprinting, tired, celebrating, cheering.
   Animation stops off screen, when the page's Pause button is on, and for reduced motion. */
window.Ottam = (() => {
'use strict';
/* =====================================================================
   1. COLORS AND SMALL HELPERS
   ===================================================================== */
const C = {
  red: '#BD291C', cream: '#F1EAC0', ink: '#24140E',   // sampled from the OTTAM logo
  fur: '#F4AC3D', furShade: '#DE8E2A', pale: '#FFF1D6', spot: '#24140E',
  eye: '#FFFDF7', iris: '#C8660F', irisLight: '#F09A2A', mouth: '#6E1420', tongue: '#F0727A'
};
const NS = 'http://www.w3.org/2000/svg';
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const sin = Math.sin, cos = Math.cos, abs = Math.abs;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = k => k * k * (3 - 2 * k);
const n1 = x => Math.round(x * 10) / 10;
const frac = x => x - Math.floor(x);
const rnd = i => frac(sin(i * 127.1 + 11.7) * 43758.5453);

function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const set = (e, attrs) => { for (const k in attrs) e.setAttribute(k, attrs[k]); };

/* Smooth looping curve through [phase, value] keys (Catmull-Rom). */
function loop(keys, p) {
  p = frac(p);
  const n = keys.length;
  let i = n - 1;
  for (let j = 0; j < n; j++) if (p >= keys[j][0]) i = j;
  const at = j => {
    const w = Math.floor(j / n), k = keys[j - w * n];
    return [k[0] + w, k[1]];
  };
  const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
  const u = (p - b[0]) / (c[0] - b[0]), h = c[0] - b[0];
  const m1 = (c[1] - a[1]) / (c[0] - a[0]) * h, m2 = (d[1] - b[1]) / (d[0] - b[0]) * h;
  const u2 = u * u, u3 = u2 * u;
  return (2*u3 - 3*u2 + 1) * b[1] + (u3 - 2*u2 + u) * m1 + (3*u2 - 2*u3) * c[1] + (u3 - u2) * m2;
}

/* =====================================================================
   2. POSES
   Each pose is a function of time that returns numbers for the rig.
   Angles are in degrees: 0 points down, + is toward screen right.
   near = the arm/leg on screen left, far = screen right.
   ===================================================================== */
const TAIL_N = 17;
function tail(base, curl, amp, speed, t, ripple = 3.2) {
  const a = [];
  for (let i = 0; i < TAIL_N; i++) {
    const s = i / (TAIL_N - 1);
    a.push(base + curl * s + amp * (0.25 + s) * sin(t * speed - s * ripple));
  }
  return a;
}

const BASE = {
  x: 320, y: 448, plant: 1, hop: 0, lean: 0, squash: 0,
  nT: -5, nK: 0, nF: 0, nD: -0.5,      // near leg: thigh, knee bend, foot tilt, foot direction
  fT: 5, fK: 0, fF: 0, fD: 0.5,
  hips: 25,
  nU: -26, nE: 16, fU: 26, fE: -16, reach: 1, brace: 0, armFront: 0,    // arms: upper arm angle, elbow bend
  hx: 0, hy: 0, hr: 0, look: 0, lookY: 0, ear: 0,
  eu: 35, elo: 33, slant: 0, px: 0, py: 0, ps: 1, blink: 1,
  bY: 0, bA: 0,
  mw: 21, smile: 5, open: 0, teeth: 0, tongue: 0, blush: 0.25,
  speed: 0, confetti: 0, sweat: 0, flag: 0, flagA: 170
};
const pose = o => Object.assign({}, BASE, o);

/* Sprint mechanics: 0 = foot strike, .3 = toe-off, .75 = peak knee lift */
const THIGH = [[0, 30], [.15, 2], [.3, -32], [.45, -18], [.6, 32], [.75, 74], [.88, 54]];
const KNEE  = [[0, 16], [.15, 30], [.3, 14], [.45, 82], [.6, 122], [.75, 92], [.88, 34]];
const FOOT  = [[0, -6], [.15, 0], [.3, 52], [.45, 78], [.6, 42], [.75, 4], [.88, -12]];

const POSES = {
  idle: {
    label: 'Idle', still: 0.5,
    f(t) {
      const b = sin(t * 2.1);
      const flick = Math.max(0, sin(t * 0.9 + 1) - 0.93) * 14 * sin(t * 30);
      return pose({
        lean: sin(t * 1.05) * 1.2, squash: b * 0.012,
        hy: b * 2, hr: sin(t * 1.05) * 2.2,
        nU: -27 + b * 2, fU: 27 - b * 2,
        look: 0.12 + 0.18 * sin(t * 0.6), px: 3 * sin(t * 0.6),
        ear: flick * 6, smile: 7, open: 0.18, mw: 22,
        tail: tail(-78, -120, 17, 2.1, t)
      });
    }
  },

  warmup: {
    label: 'Warm-up', still: 0.27,
    f(t) {                                  // A-march drill: tall posture, knee up, toe up
      const p = t / 1.08;
      const lift = q => { const s = sin(q * TAU); return s > 0 ? smooth(s) : 0; };
      const a = lift(p), b = lift(p + 0.5), sw = sin(p * TAU);
      return pose({
        lean: 2, hop: 9 * Math.max(a, b) * abs(sw), hips: 17,
        nT: 84 * a - 2, nK: 92 * a, nF: -8 * a, nD: 0.8,
        fT: 84 * b + 2, fK: 92 * b, fF: -8 * b, fD: 0.8,
        nU: -46 - 30 * sw, nE: 98 - 14 * sw, fU: 14 + 40 * sw, fE: 92,
        hr: sw * 2.5, hy: -2 * abs(sw), look: 0.55, px: 3,
        smile: 8, open: 0.42, mw: 22, bY: -3,
        tail: tail(-84, -95, 24, TAU / 1.08, t)
      });
    }
  },

  focused: {
    label: 'Focused', still: 1.2,
    f(t) {                                  // standing start, waiting for the gun
      const b = sin(t * 1.7);
      return pose({
        lean: 17 + b * 0.8, squash: b * 0.008, hips: 10,
        nT: -20, nK: 34, nF: 22, nD: 1,
        fT: 46, fK: 48, fF: 0, fD: 1,
        nU: -62 + b * 2, nE: 88, fU: 34 - b * 2, fE: 78,
        hx: -6, hy: 4 + b * 1.4, hr: 4, look: 0.85, lookY: 1, ear: -10,
        eu: 22, elo: 27, slant: 15, px: 6, py: 1, ps: 0.86,
        bY: 8, bA: 20, smile: 1, mw: 17, blush: 0,
        tail: tail(-74, -52, 8, 1.7, t).map((a, i) => a + (i > 11 ? (i - 11) * 5 * sin(t * 5) : 0))
      });
    }
  },

  sprinting: {
    label: 'Sprinting', still: 0.43,
    f(t) {
      const p = t / 0.56, q = p + 0.5;
      const arm = cos((p + 0.22) * TAU);    // arms drive opposite the legs
      const fly = cos(2 * TAU * (p - 0.4));
      return pose({
        x: 344, y: 432 - 10 * fly, plant: 0, lean: 15 + 1.5 * fly, hips: 7,
        squash: -0.02 * fly,
        nT: loop(THIGH, p), nK: loop(KNEE, p), nF: loop(FOOT, p), nD: 1,
        fT: loop(THIGH, q), fK: loop(KNEE, q), fF: loop(FOOT, q), fD: 1,
        nU: -55 - 37 * arm, nE: 96 - 24 * arm, fU: 8 + 50 * arm, fE: 92 + 8 * arm,
        hx: -8, hy: 5 + 3 * cos(2 * TAU * (p - 0.46)), hr: 5 + 1.5 * fly,
        look: 1, lookY: 0.6, ear: -24 + 5 * fly,
        eu: 28, elo: 29, slant: 13, px: 6, ps: 0.94,
        bY: 5, bA: 17, smile: 8, open: 0.5, teeth: 1, mw: 22,
        speed: 1,
        tail: tail(-100, -18, 26, TAU / 0.56, t, 4.4)
      });
    }
  },

  tired: {
    label: 'Tired', still: 0.6,
    f(t) {                                  // hands on knees, heavy breathing
      const b = sin(t * 4.2);
      return pose({
        x: 284, lean: 33 + b * 1.5, squash: b * 0.025, hips: 20,
        nT: 28, nK: 50, nF: 0, nD: 0.8,
        fT: 48, fK: 54, fF: 0, fD: 0.9,
        nU: -10, nE: 30, fU: 10, fE: 20, reach: 1.22, brace: 1,
        hx: -6, hy: 2 + b * 4, hr: 7 + b * 1.6, look: 0.45, lookY: 5, ear: 24,
        eu: 10, elo: 30, slant: -5, py: 7, ps: 0.92, bY: 2, bA: -17,
        smile: -2, open: 0.62 + b * 0.1, tongue: 1, mw: 19, blush: 0.75,
        sweat: 1,
        tail: tail(-30, -66, 4, 1.2, t)
      });
    }
  },

  celebrating: {
    label: 'Celebrating', still: 0.36,
    f(t) {
      const T = 0.82, u = frac(t / T);
      const air = u < 0.72 ? sin(u / 0.72 * Math.PI) : 0;
      const dip = u >= 0.72 ? sin((u - 0.72) / 0.28 * Math.PI) : 0;
      const side = sin(t / T * Math.PI);
      return pose({
        hop: 48 * air, squash: -0.04 * air + 0.06 * dip, lean: side * 4, hips: 25,
        nT: -14 - 8 * air + 16 * dip, nK: 48 * air + 34 * dip, nF: 30 * air, nD: -0.5 + 0.5 * air,
        fT: 12 + 22 * air + 8 * dip, fK: 56 * air + 34 * dip, fF: 24 * air, fD: 0.6,
        nU: -104 - 10 * air + 14 * dip, nE: -40, fU: 104 + 10 * air - 14 * dip, fE: 40, reach: 1.32,
        hy: -4 * air + 7 * dip, hr: side * 6, look: 0.1, lookY: -3, ear: 8 * air,
        eu: 20, elo: -20, blink: 0, bY: -9, bA: -5,
        smile: 9, open: 1, mw: 27, blush: 0.75,
        confetti: 1,
        tail: tail(-104, -75, 28, TAU / T, t)
      });
    }
  },

  cheering: {
    label: 'Cheering', still: 0.42,
    f(t) {                                  // calling from the side of the track with a flag
      const w = sin(t * 6.2), b = abs(sin(t * 3.1));
      return pose({
        lean: 3 + w * 2, hop: 7 * b, squash: 0.02 * (0.5 - b), hips: 25,
        nU: -88, nE: -118 + w * 3, fU: 102 + w * 9, fE: 30 + w * 9, reach: 1.2, armFront: 1,
        hx: 3, hy: -2 * b, hr: 4 + w * 3, look: 0.5, lookY: -2,
        eu: 36, elo: 32, px: 5, py: -1, bY: -10, bA: -6,
        smile: 6, open: 0.72 + 0.28 * abs(sin(t * 6.2 + 0.6)), mw: 21, blush: 0.5,
        flag: 1, flagA: 152 + w * 16,
        tail: tail(-82, -115, 24, 6.2, t)
      });
    }
  }
};
const ORDER = Object.keys(POSES);

/* Blend two poses */
function mix(a, b, k) {
  const o = {};
  for (const key in b) {
    o[key] = key === 'tail' ? b.tail.map((x, i) => lerp(a.tail[i], x, k)) : lerp(a[key], b[key], k);
  }
  return o;
}
/* Natural blink: quick close, slower open, with an occasional double */
function blinkAt(t) {
  const one = x => x < 0 || x > 0.24 ? 0 : x < 0.08 ? smooth(x / 0.08) : smooth(1 - (x - 0.08) / 0.16);
  const c = t % 7.3;
  return Math.max(one(c - 2.1), one(c - 5.2), one(c - 5.55));
}

/* =====================================================================
   3. THE CHARACTER RIG
   ===================================================================== */
const GROUND = 560;
const HIP = 14;
const L = { thigh: 52, shin: 46, upper: 45, fore: 40 };
let uid = 0;

const HEAD = 'M0,-90 C54,-92 94,-62 101,-16 C103,0 108,14 116,25 C110,28 106,29 102,29 C104,40 107,48 112,56 ' +
             'C100,60 92,60 84,60 C64,82 34,90 0,90 C-34,90 -64,82 -84,60 C-92,60 -100,60 -112,56 ' +
             'C-107,48 -104,40 -102,29 C-106,29 -110,28 -116,25 C-108,14 -103,0 -101,-16 C-94,-62 -54,-92 0,-90Z';
const TORSO = 'M-38,-108 C-62,-94 -58,-44 -55,-8 C-53,16 -31,25 0,25 C31,25 53,16 55,-8 C58,-44 62,-94 38,-108Z';
const TEAR = 'M14,4 C16,30 26,48 44,63 C49,67 55,61 52,56 C41,45 33,32 29,15Z';

/* The OTTAM logo, traced from the brand artwork. 100 units tall, centered on 0,0. */
const LOGO = 'M-12.26,49.62C-23.32,47.25 -31.77,38.98 -34.16,28.16C-34.76,25.41 -34.99,20.88 -34.58,19.75C-34.49,19.50 -34.36,18.91 -34.29,18.45C-32.81,8.17 -21.84,1.96 -15.69,7.92C-13.39,10.15 -13.06,11.67 -12.95,20.74C-12.85,28.32 -13.05,27.57 -11.08,27.57C-9.11,27.57 -9.26,27.91 -9.26,23.35C-9.26,19.60 -9.25,19.51 -8.92,18.50C-6.49,11.06 3.41,10.89 5.99,18.25L6.31,19.17L6.35,26.15C6.40,32.93 6.39,33.15 6.15,33.45L5.89,33.77L-6.49,33.80C-18.55,33.84 -18.88,33.83 -19.18,33.59L-19.49,33.33L-19.56,24.42L-19.62,15.51L-19.92,14.86C-20.70,13.18 -22.07,12.60 -23.60,13.31C-27.58,15.16 -28.25,23.43 -24.97,30.25C-20.36,39.81 -10.24,44.49 -0.85,41.39C-0.42,41.25 0.02,41.13 0.13,41.13C0.24,41.13 0.98,40.82 1.78,40.43C6.95,37.93 9.72,34.36 12.33,26.79C14.47,20.59 15.16,18.76 16.28,16.36C16.82,15.20 16.58,14.77 15.24,14.54C1.34,12.19 -7.17,-2.42 -1.42,-14.05C0.59,-18.13 3.72,-21.27 7.83,-23.34C9.39,-24.13 12.44,-25.10 13.35,-25.10C13.63,-25.10 14.35,-25.19 14.94,-25.30C15.79,-25.46 16.80,-25.49 19.74,-25.46C24.49,-25.41 24.04,-25.73 24.10,-22.34C24.17,-18.35 24.07,-17.98 22.82,-17.84C13.28,-16.83 13.39,-4.24 22.93,-4.24C28.89,-4.24 33.27,-11.14 31.68,-18.06C31.54,-18.67 31.43,-19.35 31.42,-19.56C31.42,-20.61 29.97,-24.27 28.69,-26.45C24.83,-33.11 16.87,-38.81 8.41,-40.98C5.65,-41.69 5.21,-41.79 4.68,-41.79C4.36,-41.79 3.58,-41.88 2.93,-41.99C0.83,-42.35 -1.76,-42.38 -3.95,-42.06C-5.01,-41.91 -6.10,-41.79 -6.36,-41.79C-8.11,-41.80 -14.60,-39.74 -17.47,-38.26C-23.83,-34.98 -29.07,-29.78 -31.44,-24.40C-32.94,-21.01 -32.96,-20.16 -31.53,-21.38C-26.26,-25.85 -19.38,-25.63 -14.72,-20.84C-11.88,-17.91 -10.18,-12.56 -11.09,-9.43C-11.16,-9.19 -11.27,-8.60 -11.34,-8.12C-11.48,-7.19 -11.58,-6.93 -12.48,-5.02C-14.10,-1.60 -17.41,1.28 -20.93,2.32C-23.15,2.98 -23.25,3.00 -25.23,3.00C-29.03,3.00 -33.30,1.26 -35.33,-1.11C-37.75,-3.92 -38.61,-5.54 -39.71,-9.39C-40.33,-11.55 -40.43,-16.78 -39.90,-19.69C-38.14,-29.27 -30.71,-38.77 -20.53,-44.44C-15.73,-47.10 -9.03,-49.26 -4.43,-49.61C-3.75,-49.66 -2.37,-49.78 -1.36,-49.88C0.11,-50.01 0.76,-50.01 1.96,-49.88C2.78,-49.79 4.10,-49.67 4.89,-49.61C5.68,-49.55 6.67,-49.41 7.10,-49.29C7.53,-49.18 8.06,-49.09 8.27,-49.09C8.49,-49.09 9.08,-48.98 9.58,-48.84C10.08,-48.70 10.99,-48.46 11.60,-48.30C18.29,-46.52 24.78,-42.83 30.32,-37.68C31.64,-36.45 33.96,-33.57 35.55,-31.20C37.32,-28.53 39.41,-23.50 39.77,-21.04C39.83,-20.56 39.96,-20.01 40.05,-19.80C40.37,-19.04 40.36,-13.25 40.03,-11.81C38.47,-4.92 35.47,-0.53 30.70,1.86C22.26,6.08 11.22,1.89 9.08,-6.35C8.98,-6.74 8.80,-7.33 8.68,-7.67C8.36,-8.64 8.39,-11.95 8.74,-12.94C8.88,-13.35 9.00,-13.76 9.00,-13.87C9.00,-13.97 9.24,-14.60 9.53,-15.27C10.28,-16.99 10.09,-17.31 8.89,-16.36C3.90,-12.38 3.91,-3.00 8.91,2.24C10.90,4.32 15.09,6.71 16.75,6.71C16.91,6.71 17.47,6.83 18.00,6.96C19.23,7.28 23.53,7.50 28.31,7.50C32.83,7.50 32.39,7.15 32.44,10.71C32.50,14.55 32.54,14.47 30.20,15.00C25.88,15.98 23.12,19.72 20.10,28.68C18.66,32.96 18.11,34.25 16.79,36.51C12.70,43.49 6.55,47.84 -1.76,49.63C-4.06,50.12 -9.92,50.11 -12.26,49.62ZM0.92,27.31C1.36,26.86 1.25,21.28 0.78,20.35C-0.05,18.71 -2.65,18.76 -3.48,20.43C-4.12,21.72 -4.26,26.85 -3.66,27.33C-3.19,27.72 0.53,27.70 0.92,27.31ZM-7.28,9.70C-10.60,9.09 -11.29,4.30 -8.28,2.77C-4.56,0.90 -1.04,5.67 -3.97,8.61C-4.88,9.52 -6.08,9.91 -7.28,9.70ZM-23.63,-4.56C-21.60,-5.10 -20.20,-6.28 -19.22,-8.24L-18.71,-9.26L-18.71,-11.15L-18.71,-13.04L-19.16,-13.95C-21.61,-18.93 -28.40,-19.19 -31.12,-14.41C-34.03,-9.30 -29.27,-3.05 -23.63,-4.56Z';

class Cheetah {
  constructor(host, { icon = false, bare = false, size, title } = {}) {
    const id = this.id = 'c' + (++uid);
    this.icon = icon;
    const svg = this.svg = el('svg', {
      xmlns: NS, viewBox: icon ? '0 0 260 260' : '39 46 562 562', role: 'img',
      'aria-label': title || 'OTTAM cheetah mascot'
    }, host);
    if (size) set(svg, { width: size, height: size });
    const defs = el('defs', {}, svg);
    this.clipL = el('path', {}, el('clipPath', { id: id + 'l' }, defs));
    this.clipR = el('path', {}, el('clipPath', { id: id + 'r' }, defs));
    this.clipM = el('path', {}, el('clipPath', { id: id + 'm' }, defs));
    el('path', { d: TORSO }, el('clipPath', { id: id + 't' }, defs));

    if (icon) {
      if (!bare) el('rect', { width: 260, height: 260, fill: C.red }, svg);
      this.buildHead(svg);
      return;
    }
    this.back = el('g', { 'data-fx': 1 }, svg);
    this.buildBackFx();
    this.body = el('g', {}, svg);
    this.buildTail();
    this.flag = this.buildFlag();
    this.farArm = this.limb(27, [[0, .55, -3.5, 4.4], [0, 1.0, 3.5, 3.6], [1, .45, -3, 3.8]], true);
    this.farLeg = this.limb(33, [[0, .55, 5, 4.8], [1, .1, -5, 4.4], [1, .5, 4.5, 4]], false, true);
    this.nearLeg = this.limb(33, [[0, .6, -5, 4.8], [1, .05, 5, 4.4], [1, .5, -4.5, 4]], false, true);
    this.buildTorso();
    this.buildHead(this.body);
    this.nearArm = this.limb(27, [[0, .5, -3.5, 4.4], [0, .95, 3.5, 3.8], [1, .5, -3, 3.8]], true);
    this.front = el('g', { 'data-fx': 1 }, svg);
    this.buildFrontFx();
  }

  /* --- parts --- */
  limb(w, spots, hand, foot) {
    const g = el('g', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, this.body);
    const o = { g, w, hand, foot, spots: [] };
    const end = () => {
      o.end = el('g', {}, g);
      if (hand) {
        el('circle', { r: 17, fill: C.fur, stroke: C.ink, 'stroke-width': 7 }, o.end);
        el('path', { d: 'M-5,6V13M4,6V13', stroke: C.ink, 'stroke-width': 3.4, fill: 'none' }, o.end);
      } else {
        o.shoe = el('path', { fill: C.pale, stroke: C.ink, 'stroke-width': 7 }, o.end);
        o.toes = el('path', { fill: 'none', stroke: C.ink, 'stroke-width': 3.4 }, o.end);
      }
    };
    o.line = el('path', { fill: 'none', stroke: C.ink, 'stroke-width': w + 7 }, g);
    end();
    o.fill = el('path', { fill: 'none', stroke: C.fur, 'stroke-width': w - 7 }, g);
    for (const s of spots) o.spots.push([s, el('ellipse', { rx: s[3], ry: s[3] * 1.25, fill: C.spot }, g)]);
    return o;
  }
  drawLimb(o, ax, ay, a1, a2, l1, l2, tilt, dir) {
    const bx = ax + sin(a1 * RAD) * l1, by = ay + cos(a1 * RAD) * l1;
    const cx = bx + sin(a2 * RAD) * l2, cy = by + cos(a2 * RAD) * l2;
    const cut = o.foot ? 10 : 0;                      // legs stop at the ankle so the sole stays flat
    const d = `M${n1(ax)},${n1(ay)}L${n1(bx)},${n1(by)}L${n1(cx - sin(a2 * RAD) * cut)},${n1(cy - cos(a2 * RAD) * cut)}`;
    o.line.setAttribute('d', d); o.fill.setAttribute('d', d);
    for (const [s, e] of o.spots) {
      const [x0, y0, a, l] = s[0] ? [bx, by, a2, l2] : [ax, ay, a1, l1];
      const x = x0 + sin(a * RAD) * l * s[1] + cos(a * RAD) * s[2];
      const y = y0 + cos(a * RAD) * l * s[1] - sin(a * RAD) * s[2];
      e.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(-a)})`);
    }
    if (o.hand) o.end.setAttribute('transform', `translate(${n1(cx)} ${n1(cy)}) rotate(${n1(-a2)})`);
    else {
      o.end.setAttribute('transform', `translate(${n1(cx)} ${n1(cy)}) rotate(${n1(tilt)})`);
      const m = 11 * dir;
      o.shoe.setAttribute('d', `M${n1(m - 25)},12.5 C${n1(m - 29)},-4 ${n1(m - 15 - 4 * dir)},-12 ${n1(m - 2 * dir)},-11 ` +
        `C${n1(m + 17 - 2 * dir)},-11 ${n1(m + 29)},-2 ${n1(m + 25)},12.5Z`);
      const k = m + 6 * dir;
      o.toes.setAttribute('d', `M${n1(k - 5)},4V12M${n1(k + 6)},4V12`);
    }
    return [cx, cy];
  }

  buildTail() {
    const g = el('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, this.body);
    this.tail = [
      el('path', { stroke: C.ink, 'stroke-width': 29 }, g),
      el('path', { stroke: C.fur, 'stroke-width': 16 }, g),
      el('path', { stroke: C.pale, 'stroke-width': 16 }, g),                          // pale tip
      el('path', { stroke: C.spot, 'stroke-width': 18, 'stroke-linecap': 'butt' }, g)  // dark rings
    ];
    this.tailSpots = [2, 4, 6].map((i, k) => [i, el('ellipse', { rx: 4.6, ry: 3.8, fill: C.spot }, g), k % 2 ? 3 : -3]);
  }
  drawTail(x, y, ang) {
    const pts = [[x, y]], seg = 13.4;
    for (const a of ang) {
      x += sin(a * RAD) * seg; y += cos(a * RAD) * seg;
      y = Math.min(y, GROUND - 14);
      pts.push([x, y]);
    }
    const curve = p => {
      let d = `M${n1(p[0][0])},${n1(p[0][1])}`;
      for (let i = 1; i < p.length - 1; i++) {
        const q = p[i], r = p[i + 1];
        d += `Q${n1(q[0])},${n1(q[1])} ${n1((q[0] + r[0]) / 2)},${n1((q[1] + r[1]) / 2)}`;
      }
      const e = p[p.length - 1];
      return d + `L${n1(e[0])},${n1(e[1])}`;
    };
    const d = curve(pts);
    this.tail[0].setAttribute('d', d); this.tail[1].setAttribute('d', d);
    this.tail[2].setAttribute('d', curve(pts.slice(-3)));
    let rings = '';
    for (const i of [10, 12.4, 14.8]) {
      const j = Math.floor(i), f = i - j, a = pts[j], b = pts[j + 1];
      const p = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const ux = (b[0] - a[0]) / m * 5.5, uy = (b[1] - a[1]) / m * 5.5;
      rings += `M${n1(p[0] - ux)},${n1(p[1] - uy)}L${n1(p[0] + ux)},${n1(p[1] + uy)}`;
    }
    this.tail[3].setAttribute('d', rings);
    for (const [i, e, off] of this.tailSpots) set(e, { cx: n1(pts[i][0]), cy: n1(pts[i][1] + off) });
  }

  buildTorso() {
    const g = this.torso = el('g', {}, this.body);
    el('path', { d: TORSO, fill: C.fur }, g);
    const c = el('g', { 'clip-path': `url(#${this.id}t)` }, g);
    for (const [x, y, r] of [[-38, 6, 4.6], [-18, 14, 4.2], [4, 9, 4.4], [23, 14, 4], [40, 5, 4.6], [-49, -84, 4], [49, -84, 4]])
      el('ellipse', { cx: x, cy: y, rx: r, ry: r * 1.15, fill: C.spot }, c);
    const s = 'M-32,-116 C-32,-94 -42,-80 -64,-76 L-64,-9 C-34,3 34,3 64,-9 L64,-76 C42,-80 32,-94 32,-116Z';
    el('path', { d: s, fill: C.red, stroke: C.cream, 'stroke-width': 7 }, c);
    el('path', { d: 'M-64,-9 C-34,3 34,3 64,-9', fill: 'none', stroke: C.ink, 'stroke-width': 3, transform: 'translate(0 5)' }, c);
    el('path', { d: 'M-32,-116 C-32,-94 -42,-80 -64,-76 M32,-116 C32,-94 42,-80 64,-76', fill: 'none', stroke: C.ink, 'stroke-width': 3, transform: 'translate(0 -4.6)' }, c);
    this.logo = el('path', { d: LOGO, fill: C.cream, 'fill-rule': 'evenodd', transform: 'translate(1 -47.5) scale(.7)' }, g);
    this.logoDir = 1;
    el('path', { d: TORSO, fill: 'none', stroke: C.ink, 'stroke-width': 7, 'stroke-linejoin': 'round' }, g);
  }

  buildHead(parent) {
    const ic = this.icon, lw = ic ? 9 : 7;
    const h = this.head = el('g', { 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, parent);
    // small rounded ears
    this.ears = [-1, 1].map(s => {
      const g = el('g', {}, h);
      el('circle', { cx: s * 72, cy: -74, r: 25, fill: C.fur, stroke: C.ink, 'stroke-width': lw }, g);
      el('circle', { cx: s * 70, cy: -70, r: 12, fill: C.ink }, g);
      return g;
    });
    // swept crest: a nod to the mantle cheetah cubs have
    el('path', { d: 'M-30,-78 C-42,-92 -42,-104 -36,-113 C-29,-104 -21,-101 -13,-101 C-15,-109 -12,-116 -5,-122 C1,-110 12,-103 25,-101 C26,-93 28,-86 28,-78Z',
      fill: C.furShade, stroke: C.ink, 'stroke-width': lw }, h);
    el('path', { d: HEAD, fill: C.fur, stroke: C.ink, 'stroke-width': lw }, h);

    const f1 = this.faceA = el('g', {}, h);           // markings, move a little
    const spots = ic
      ? [[0, -66, 6, 12], [-21, -62, 5.5, 10], [21, -62, 5.5, 10], [-83, -14, 6, 8], [83, -14, 6, 8]]
      : [[0, -68, 5.5, 11], [-19, -65, 5, 9.5], [19, -65, 5, 9.5], [-72, -48, 4.6, 5.6], [72, -48, 4.6, 5.6], [-84, -24, 5, 6.4], [84, -24, 5, 6.4],
         [-86, 2, 4.2, 5.4], [86, 2, 4.2, 5.4], [-76, 42, 4, 4.6], [76, 42, 4, 4.6], [-62, 54, 3.4, 4], [62, 54, 3.4, 4]];
    for (const [x, y, a, b] of spots) el('ellipse', { cx: x, cy: y, rx: a, ry: b, fill: C.spot, transform: `rotate(${x * 0.25} ${x} ${y})` }, f1);

    const f2 = this.faceB = el('g', {}, h);           // eyes and tear marks
    for (const s of [-1, 1]) el('ellipse', { cx: s * 46, cy: -27, rx: 27, ry: 22, fill: C.pale, transform: `rotate(${s * 12} ${s * 46} -27)` }, f2);
    this.cheeks = [-1, 1].map(s => el('ellipse', { cx: s * 66, cy: 43, rx: 15, ry: 8.5, fill: '#E5484D' }, f2));
    const f3 = this.faceC = el('g', {}, h);           // muzzle, moves most
    el('path', { d: 'M0,18 C18,14 42,28 42,50 C42,70 22,81 0,81 C-22,81 -42,70 -42,50 C-42,28 -18,14 0,18Z', fill: C.pale }, f3);
    const f2b = this.faceB2 = el('g', {}, h);
    for (const s of [-1, 1]) el('path', { d: TEAR, fill: C.ink, transform: `scale(${s} 1)` }, f2b);

    this.eyes = [[-1, this.clipL, 'l'], [1, this.clipR, 'r']].map(([s, clip, k]) => {
      const g = el('g', { transform: `translate(${s * 43} -6)` }, f2b);
      const white = el('path', { fill: C.eye }, g);
      const inner = el('g', { 'clip-path': `url(#${this.id}${k})` }, g);
      const ball = el('g', {}, inner);
      el('circle', { r: 24, fill: C.iris }, ball);
      el('ellipse', { cy: 9, rx: 17, ry: 13, fill: C.irisLight }, ball);
      el('circle', { r: ic ? 16 : 15, fill: C.ink }, ball);
      el('circle', { cx: 7.5, cy: -9, r: ic ? 8 : 7, fill: '#fff' }, ball);
      if (!ic) el('circle', { cx: -7, cy: 8, r: 3.4, fill: '#fff' }, ball);
      const rim = el('path', { fill: 'none', stroke: C.ink, 'stroke-width': ic ? 8 : 6.5 }, g);
      const brow = el('path', { fill: 'none', stroke: C.ink, 'stroke-width': ic ? 8 : 6.5 }, f2b);
      return { s, clip, white, ball, rim, brow };
    });

    const f3b = this.faceC2 = el('g', {}, h);         // mouth and nose on top
    this.mouth = el('path', { fill: C.mouth, stroke: 'none' }, f3b);
    const m = el('g', { 'clip-path': `url(#${this.id}m)` }, f3b);
    this.tongueIn = el('ellipse', { rx: 15, ry: 12, fill: C.tongue }, m);
    this.teeth = el('path', { fill: '#FFFDF7' }, m);
    this.fangs = el('path', { fill: '#FFFDF7' }, m);
    this.tongueOut = el('path', { d: 'M-9,0 V15 C-9,27 9,27 9,15 V0Z', fill: C.tongue, stroke: C.ink, 'stroke-width': 4.5 }, f3b);
    this.lip = el('path', { fill: 'none', stroke: C.ink, 'stroke-width': ic ? 7 : 5.5 }, f3b);
    el('path', { d: 'M-14,22 C-14,15 14,15 14,22 C14,30 5,37 0,37 C-5,37 -14,30 -14,22Z', fill: C.ink, stroke: C.ink, 'stroke-width': 4 }, f3b);
    el('ellipse', { cx: -4, cy: 22, rx: 5, ry: 2.4, fill: '#fff', opacity: .55 }, f3b);
  }

  drawHead(P, x, y, blink) {
    this.head.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(P.hr)})${this.icon ? ' scale(.93)' : ''}`);
    const lx = P.look, ly = P.lookY, tr = (e, k) => e.setAttribute('transform', `translate(${n1(lx * k)} ${n1(ly * k / 9)})`);
    tr(this.faceA, 7); tr(this.faceB, 11); tr(this.faceB2, 11); tr(this.faceC, 15); tr(this.faceC2, 15);
    this.ears.forEach((e, i) => {
      const s = i ? 1 : -1;
      e.setAttribute('transform', `translate(${n1(-lx * 4)} 0) rotate(${n1(s * P.ear)} ${s * 58} -58)`);
    });
    this.cheeks.forEach(e => e.setAttribute('opacity', n1(P.blush * 10) / 10 * 0.6));

    const b = blink * P.blink, w = 28;
    for (const E of this.eyes) {
      const s = E.s;
      const lo = P.elo, top = k => lerp(P.eu - k, -lo * 0.8, b);
      const inn = top(P.slant), out = top(-P.slant * 0.25);
      const cI = lerp(P.slant * 0.35, lo * 0.45, b), cO = lerp(-P.slant * 0.2, lo * 0.45, b);
      const X = -s * w, Y = s * w;                    // X = inner corner, Y = outer corner
      const d = `M${X},${n1(cI)} C${X},${n1(-inn * 1.33)} ${Y},${n1(-out * 1.33)} ${Y},${n1(cO)} ` +
                `C${Y},${n1(lo * 1.33)} ${X},${n1(lo * 1.33)} ${X},${n1(cI)}Z`;
      E.white.setAttribute('d', d); E.clip.setAttribute('d', d); E.rim.setAttribute('d', d);
      E.ball.setAttribute('transform', `translate(${n1(P.px - s * 2.5)} ${n1(P.py + 1)}) scale(${n1(P.ps * 100) / 100})`);
      const a = P.bA * RAD * s, by = -55 + P.bY, bx = s * 43;
      const dx = cos(a) * 11, dy = -sin(a) * 11;
      E.brow.setAttribute('d', `M${n1(bx - dx)},${n1(by - dy)}Q${bx},${n1(by - 4)} ${n1(bx + dx)},${n1(by + dy)}`);
    }

    const W = P.mw, o = clamp(P.open, 0, 1.2), my = 48, e = my - P.smile, D = my + 4 + o * 27;
    const upper = `M${-W},${n1(e)} Q${n1(-W * .55)},${n1(my + 6)} 0,${my} Q${n1(W * .55)},${n1(my + 6)} ${W},${n1(e)}`;
    const shape = `${upper} C${n1(W * .95)},${n1(D)} ${n1(W * .5)},${n1(D + 2)} 0,${n1(D + 2)} C${n1(-W * .5)},${n1(D + 2)} ${n1(-W * .95)},${n1(D)} ${-W},${n1(e)}Z`;
    const on = o > 0.06;
    set(this.mouth, { d: shape, opacity: on ? 1 : 0 });
    this.clipM.setAttribute('d', on ? shape : 'M0,0');
    this.lip.setAttribute('d', (on ? shape : upper) + `M0,36V${my}`);
    set(this.tongueIn, { cx: 0, cy: n1(D + 1) });
    const th = P.teeth * (4 + o * 10);
    set(this.teeth, { d: `M-40,20H40V${n1(my + 3 + th)}H-40Z`, opacity: n1(clamp(P.teeth)) });
    const fg = o * 9;
    set(this.fangs, { d: `M-14,${my}l4,${n1(3 + fg)}l5,${n1(-3 - fg)}ZM14,${my}l-4,${n1(3 + fg)}l-5,${n1(-3 - fg)}Z`, opacity: o > .25 && P.teeth < .5 ? 1 : 0 });
    set(this.tongueOut, { transform: `translate(5 ${n1(D - 11)}) scale(1 ${n1(Math.max(P.tongue, .01) * 100) / 100})`, opacity: P.tongue > .3 ? 1 : 0 });
  }

  /* --- effects --- */
  buildBackFx() {
    this.shadow = el('ellipse', { cx: 320, cy: GROUND + 3, rx: 92, ry: 9, fill: C.ink, opacity: .16 }, this.back);
    this.lines = [];
    for (let i = 0; i < 7; i++) this.lines.push(el('path', { fill: 'none', stroke: i % 3 ? C.red : C.fur, 'stroke-width': i % 2 ? 6 : 9, 'stroke-linecap': 'round' }, this.back));
    this.dust = [];
    for (let i = 0; i < 4; i++) this.dust.push(el('circle', { fill: '#EBD3A8' }, this.back));
    this.conf = [];
    for (let i = 0; i < 30; i++) this.conf.push(el('rect', { x: -5, y: -7, width: 10, height: 14, rx: 2, fill: [C.red, C.fur, '#EFC98A', C.ink][i % 4] }, this.back));
  }
  buildFrontFx() {
    this.drops = [];
    for (let i = 0; i < 3; i++) this.drops.push(el('path', { d: 'M0,-12 C6,-3 9,2 9,6 A9,9 0 0 1 -9,6 C-9,2 -6,-3 0,-12Z', fill: '#8FD0EA', stroke: C.ink, 'stroke-width': 4 }, this.front));
  }
  buildFlag() {
    const g = el('g', { 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, this.body);
    return {
      g, pole: el('path', { d: 'M0,22V-92', stroke: C.ink, 'stroke-width': 8, fill: 'none' }, g),
      cloth: el('path', { fill: C.red, stroke: C.ink, 'stroke-width': 6 }, g),
      stripe: el('path', { fill: 'none', stroke: C.cream, 'stroke-width': 7, 'stroke-linecap': 'butt' }, g)
    };
  }
  drawFx(P, t, hx, hy, air) {
    set(this.shadow, { cx: n1(P.x), rx: n1(92 - air * .5), opacity: n1((.17 - air * .0014) * 100) / 100 });
    this.lines.forEach((e, i) => {
      const u = frac(t * 2.3 + rnd(i)), y = 180 + i * 52 + rnd(i + 9) * 18, x = 215 - u * 190, l = 26 + rnd(i + 3) * 50;
      set(e, { d: `M${n1(x)},${n1(y)}h${n1(-l)}`, opacity: n1(P.speed * sin(u * Math.PI) * 10) / 10 });
    });
    this.dust.forEach((e, i) => {
      const u = frac(t * 1.8 + i / 4);
      set(e, { cx: n1(285 - u * 130), cy: n1(GROUND - 6 - u * 22 * (1 + rnd(i))), r: n1(5 + u * 11), opacity: n1(P.speed * (1 - u) * 9) / 10 });
    });
    this.conf.forEach((e, i) => {
      const sp = .28 + rnd(i) * .22, u = frac(t * sp + rnd(i + 40));
      const x = 70 + rnd(i + 80) * 500 + sin(t * 2 + i) * 12, y = 70 + u * 490;
      set(e, { transform: `translate(${n1(x)} ${n1(y)}) rotate(${n1(t * 140 * (rnd(i + 5) - .5) + i * 50)}) scale(${n1((.35 + .65 * abs(cos(t * 4 + i))) * 100) / 100} 1)`,
        opacity: n1(P.confetti * clamp((1 - u) * 6) * 10) / 10 });
    });
    this.drops.forEach((e, i) => {
      const u = frac(t * .8 + i / 3), side = [-1, 1, -1][i];
      set(e, { transform: `translate(${n1(hx + side * (116 + u * 22 + i * 4))} ${n1(hy - 62 + i * 14 + u * u * 70)}) rotate(${-side * 18}) scale(${n1((.6 + .4 * sin(u * Math.PI)) * 100) / 100})`,
        opacity: n1(P.sweat * clamp(sin(u * Math.PI) * 2) * 10) / 10 });
    });
  }

  /* --- draw one frame --- */
  draw(P, t, blink = 0) {
    this.last = P;
    if (this.icon) { this.drawHead(P, 130, 141, blink); return; }
    const c = cos(P.lean * RAD), s = sin(P.lean * RAD);
    const legs = (y) => {
      // lowest sole point for each leg, so the feet always meet the track
      let low = -1e9;
      for (const [T, K, F, sg, D] of [[P.nT, P.nK, P.nF, -1, P.nD], [P.fT, P.fK, P.fF, 1, P.fD]]) {
        const hy = y + HIP + sg * P.hips * s;
        const ay = hy + cos(T * RAD) * L.thigh + cos((T - K) * RAD) * L.shin;
        for (const px of [-25 + 11 * D, 25 + 11 * D]) low = Math.max(low, ay + px * sin(F * RAD) + 16 * cos(F * RAD));
      }
      return low;
    };
    const low = legs(P.y), planted = P.y + GROUND - low - P.hop, free = P.y - Math.max(0, low - GROUND);
    const X = P.x, Y = lerp(free, planted, P.plant);
    const at = (x, y) => [X + x * c - y * s, Y + x * s + y * c];
    const sq = 1 - P.squash;

    this.torso.setAttribute('transform', `translate(${n1(X)} ${n1(Y)}) rotate(${n1(P.lean)}) scale(${n1((1 + P.squash) * 1000) / 1000} ${n1(sq * 1000) / 1000})`);
    this.drawTail(...at(-36, 12), P.tail);
    const hn = at(-P.hips, HIP), hf = at(P.hips, HIP);
    this.drawLimb(this.nearLeg, ...hn, P.nT, P.nT - P.nK, L.thigh, L.shin, P.nF, P.nD);
    this.drawLimb(this.farLeg, ...hf, P.fT, P.fT - P.fK, L.thigh, L.shin, P.fF, P.fD);
    const sn = at(-54, -87 * sq), sf = at(51, -87 * sq);
    const up = L.upper * P.reach, fo = L.fore * P.reach;
    // arm angles; "brace" bends the arm so the paw lands on the knee
    const arm = (sh, hip, T, U, E) => {
      if (P.brace < 0.001) return [U, U + E];
      const kx = hip[0] + sin(T * RAD) * 44 - sh[0], ky = hip[1] + cos(T * RAD) * 44 - 12 - sh[1];
      const D = clamp(Math.hypot(kx, ky), 20, up + fo - 0.5), dir = Math.atan2(kx, ky) / RAD;
      const A = Math.acos((up * up + D * D - fo * fo) / (2 * up * D)) / RAD, B = Math.acos((fo * fo + D * D - up * up) / (2 * fo * D)) / RAD;
      return [lerp(U, dir - A, P.brace), lerp(U + E, dir + B, P.brace)];
    };
    this.drawLimb(this.nearArm, ...sn, ...arm(sn, hn, P.nT, P.nU, P.nE), up, fo);
    const hand = this.drawLimb(this.farArm, ...sf, ...arm(sf, hf, P.fT, P.fU, P.fE), up, fo);
    const inFront = P.armFront > 0.5;
    if (inFront !== this.armInFront) {                 // paw passes in front of the face only when cheering
      this.armInFront = inFront;
      this.body.insertBefore(this.nearArm.g, inFront ? null : this.head);
    }

    this.flag.g.setAttribute('opacity', P.flag > .5 ? 1 : 0);
    this.flag.g.setAttribute('transform', `translate(${n1(hand[0])} ${n1(hand[1])}) rotate(${n1(180 - P.flagA)}) scale(${n1(Math.max(P.flag, .01) * 100) / 100})`);
    const w1 = sin(t * 9) * 7, w2 = sin(t * 9 - 1.4) * 9;
    this.flag.cloth.setAttribute('d', `M0,-90 C22,${n1(-96 + w1)} 44,${n1(-80 + w1)} 74,${n1(-66 + w2)} C46,${n1(-56 + w1)} 22,${n1(-46 + w1)} 0,-38Z`);
    this.flag.stripe.setAttribute('d', `M17,${n1(-89 + w1 * .5)}V${n1(-48 + w1 * .5)}`);

    const h = at(0, -184 * sq);
    h[0] += P.hx; h[1] += P.hy;
    this.drawHead(P, h[0], h[1], blink);
    this.drawFx(P, t, h[0], h[1], clamp(P.hop, 0, 70));
  }
  still(name) { const p = POSES[name]; this.draw(p.f(p.still), p.still, 0); }
}

/* =====================================================================
   4. MOUNTING ON A PAGE
   ===================================================================== */
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const BLEND = 0.42;

function mount(host, name = 'idle', title = '') {
  const cat = new Cheetah(host, { title });
  if (!title) set(cat.svg, { 'aria-hidden': 'true' });
  let clock = 0, start = 0, from = null, prev = 0, raf = 0, seen = !('IntersectionObserver' in window);
  cat.still(name);
  const can = () => seen && !reduce.matches && !document.documentElement.classList.contains('still');
  const tick = now => {
    raf = 0;
    if (!can()) return;
    clock += Math.min(0.05, Math.max(0, (now - prev) / 1000)); prev = now;
    const t = clock - start;
    let P = POSES[name].f(t);
    if (from && t < BLEND) P = mix(from, P, smooth(t / BLEND)); else from = null;
    cat.draw(P, clock, blinkAt(clock));
    raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf && can()) { prev = performance.now(); raf = requestAnimationFrame(tick); } };
  const io = 'IntersectionObserver' in window && new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); });
  if (io) io.observe(host);
  const mo = new MutationObserver(wake);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  const calm = () => { if (reduce.matches) cat.still(name); else wake(); };
  if (reduce.addEventListener) reduce.addEventListener('change', calm);
  wake();
  return {
    show(next) {
      if (next === name) return;
      from = cat.last; name = next; start = clock;
      if (!can()) { from = null; cat.still(name); }
      wake();
    },
    destroy() { seen = false; cancelAnimationFrame(raf); if (io) io.disconnect(); mo.disconnect(); if (reduce.removeEventListener) reduce.removeEventListener('change', calm); host.remove(); }
  };
}

/* A cheetah driven from outside, frame by frame (used by scroll.js).
   run 0..1 blends standing into sprinting, stride is the gait position, jump 0..1, dir 1 right or -1 left. */
function puppet(host) {
  const cat = new Cheetah(host, {});
  set(cat.svg, { 'aria-hidden': 'true' });
  cat.back.remove(); cat.front.remove();
  return {
    draw({ t = 0, run = 0, stride = 0, jump = 0, dir = 1 }) {
      let P = POSES.idle.f(t);
      if (run > 0.001) P = mix(P, POSES.sprinting.f(stride * 0.56), run);
      if (jump > 0.001) P = mix(P, POSES.sprinting.f(0.42 * 0.56), jump);
      cat.draw(P, t, run < 0.5 ? blinkAt(t) : 0);
      if (dir !== cat.logoDir) {                       // keep the logo readable when he turns around
        cat.logoDir = dir;
        cat.logo.setAttribute('transform', `translate(1 -47.5) scale(${0.7 * dir} .7)`);
      }
    }
  };
}

/* Just the face, for small sizes */
function face(host, size) {
  const c = new Cheetah(host, { icon: true, bare: true, size });
  set(c.svg, { 'aria-hidden': 'true' });
  c.draw(pose({ eu: 34, elo: 33, slant: 7, bY: 1, bA: 12, smile: 8, mw: 22, blush: 0, look: 0.25, tail: [] }), 0);
  return c.svg;
}
/* One frame of a pose as SVG text, without background effects (used by the game) */
let spare;
function frame(name, t, px) {
  spare = spare || new Cheetah(document.createElement('div'));
  spare.draw(POSES[name].f(t), t, 0);
  const c = spare.svg.cloneNode(true);
  c.querySelectorAll('[data-fx]').forEach(e => e.remove());
  set(c, { width: px, height: px });
  return new XMLSerializer().serializeToString(c);
}
return { mount, puppet, face, frame, poses: ORDER };
})();
