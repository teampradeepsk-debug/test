/* Flowing crimson satin behind the inner pages, lit in gold. It quickens as you scroll, and the light follows the cursor.
   Draws at most 30 times a second, and stops when the tab is hidden. With reduced motion it is a still picture. */
(() => {
'use strict';
const sky = document.getElementById('sky'), root = document.documentElement;
if (!sky) return;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = document.createElement('canvas'); cv.id = 'silk';
const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
if (!gl) return;                                                                // the gradient underneath stays
const FRAG = `precision highp float;
uniform vec2 R, L; uniform float T, S;
/* height of the cloth: waves folded into waves */
float cloth(vec2 p){
  p+=vec2(.35*sin(p.y*1.1+T*.5),.3*cos(p.x*.9-T*.4));
  for(float i=1.;i<4.;i++){p.x+=.52/i*cos(i*1.7*p.y+T*.7+i*1.3);p.y+=.46/i*cos(i*1.35*p.x-T*.55+i*2.1);}
  return .5+.5*sin(p.x*1.5+p.y*1.9);
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/min(R.x,R.y),p=mat2(.82,-.57,.57,.82)*uv*1.25+vec2(0.,-S);
  float e=.012,h=cloth(p),hx=cloth(p+vec2(e,0.)),hy=cloth(p+vec2(0.,e));
  vec3 n=normalize(vec3((h-hx)/e*.55,(h-hy)/e*.55,1.));
  vec3 l=normalize(vec3(L-uv*.35,.75)),v=normalize(l+vec3(0.,0.,1.));
  float d=max(dot(n,l),0.),s=max(dot(n,v),0.);
  vec3 c=mix(vec3(.055,.004,.012),vec3(.62,.0,.055),smoothstep(.12,.95,d)*(.35+.65*h));
  c+=vec3(.95,.13,.03)*pow(s,14.)*.30;                                          /* warm sheen */
  c+=vec3(1.,.72,.3)*pow(s,70.)*.42;                                            /* gold glint on the folds */
  c*=mix(1.,.5,smoothstep(.45,1.25,length(uv*vec2(.8,.7))));
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.016;
  gl_FragColor=vec4(c,1.);
}`;
let U = null;
function boot() {
  const P = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAG]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(P, x); }
  gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P);
  if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { U = null; return; }
  gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  U = {}; for (const n of ['R', 'L', 'T', 'S']) U[n] = gl.getUniformLocation(P, n);
}
let most = 4.5e5, T = 7, S = scrollY / 2600, lx = -.35, ly = .5, ax = lx, ay = ly, y = scrollY, push = 0, last = 0, raf = 0, slow = 0;
function size() {
  const w = sky.clientWidth, h = sky.clientHeight, d = Math.min(devicePixelRatio || 1, Math.sqrt(most / (w * h)));
  const a = Math.round(w * d), b = Math.round(h * d); if (a === cv.width && b === cv.height) return;
  cv.width = a; cv.height = b; gl.viewport(0, 0, a, b); draw();
}
function draw() {
  if (!U) return;
  gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.L, lx, ly); gl.uniform1f(U.T, T); gl.uniform1f(U.S, S); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function tick(now) {
  raf = requestAnimationFrame(tick);
  if (now - last < 30 || root.classList.contains('still')) return;
  const gap = (now - last) / 1000, dt = Math.min(.06, gap), moved = Math.abs(scrollY - y); last = now; y = scrollY;
  push += (Math.min(1.1, moved * .018) - push) * (moved ? .16 : .05);           // quick to start, slow to settle
  T += dt * (.34 + push); S += (y / 2600 - S) * .14; lx += (ax - lx) * .05; ly += (ay - ly) * .05;
  draw();
  if (gap > .055 && gap < .3) { if (++slow > 20 && most > 1e5) { most *= .6; slow = 0; size(); } } else slow = Math.max(0, slow - .5);   // softer picture if the phone can't keep up
}
const go = () => { if (!calm && !raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
boot(); if (!U) return;
sky.append(cv); size(); go(); requestAnimationFrame(() => cv.classList.add('ready'));
addEventListener('resize', size);
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ax = (e.clientX / innerWidth - .5) * 1.5; ay = (.5 - e.clientY / innerHeight) * 1.3 + .15; } }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else go(); });
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); U = null; cv.classList.remove('ready'); });
cv.addEventListener('webglcontextrestored', () => { boot(); gl.viewport(0, 0, cv.width, cv.height); draw(); cv.classList.add('ready'); });
})();
