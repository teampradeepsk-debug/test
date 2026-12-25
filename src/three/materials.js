import * as THREE from 'three'
import { brushed, carbon } from './textures.js'

// Shared by every material: the preloader sweeps a solid surface up through the wireframe.
export const reveal = { uReveal: { value: 1 }, uRevealColor: { value: new THREE.Color('#ED1C24') } }

export function patch(m) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, reveal)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vRevY;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\nvRevY=(modelMatrix*instanceMatrix*vec4(transformed,1.)).y;\n#else\nvRevY=(modelMatrix*vec4(transformed,1.)).y;\n#endif')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRevY; uniform float uReveal; uniform vec3 uRevealColor;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat revEdge = mix(-4.6,4.6,uReveal)-vRevY;\nif(uReveal<.999 && revEdge<0.) discard;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif(uReveal<.999) gl_FragColor.rgb += uRevealColor*smoothstep(.22,0.,revEdge)*2.4;')
  }
  m.customProgramCacheKey = () => 'reveal'
  return m
}

let set = null
export function materials() {
  if (set) return set
  const P = (o) => patch(new THREE.MeshPhysicalMaterial(o))
  const S = (o) => patch(new THREE.MeshStandardMaterial(o))
  const bh = brushed('h'), bv = brushed('v')
  set = {
    chrome: S({ color: '#e4e7ea', metalness: 1, roughness: 0.09 }),
    steel: S({ color: '#b9bec4', metalness: 1, roughness: 0.34, roughnessMap: bh, bumpMap: bh, bumpScale: 0.25 }),
    alu: S({ color: '#c6cbd0', metalness: 1, roughness: 0.62, roughnessMap: bv, bumpMap: bv, bumpScale: 0.35 }),
    titanium: S({ color: '#83868b', metalness: 1, roughness: 0.5, roughnessMap: bh }),
    gun: S({ color: '#33373c', metalness: 1, roughness: 0.55, roughnessMap: bh }),
    black: S({ color: '#121417', metalness: 0.6, roughness: 0.42 }),
    rubber: S({ color: '#101113', metalness: 0, roughness: 0.75 }),
    copper: S({ color: '#e08b56', metalness: 1, roughness: 0.27 }),
    brass: S({ color: '#d8ae62', metalness: 1, roughness: 0.25 }),
    carbon: P({ map: carbon(), metalness: 0.35, roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.08 }),
    paint: P({ color: '#0d0f11', metalness: 0.25, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.12 }),
    white: S({ color: '#eceae4', roughness: 0.45, metalness: 0 }),
    ruby: P({ color: '#c00618', roughness: 0.05, metalness: 0, clearcoat: 1, emissive: '#5a0008', emissiveIntensity: 0.6 }),
    oil: P({ color: '#e08a12', roughness: 0.08, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.86, emissive: '#7a3a00', emissiveIntensity: 0.55 }),
    red: P({ color: '#c90f18', roughness: 0.32, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1 }),
    blue: P({ color: '#0a4fe0', roughness: 0.32, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1 }),
  }
  for (const k in set) set[k].name = k
  return set
}
export const accentMat = (hex) => (hex?.toLowerCase() === '#005dff' ? materials().blue : materials().red)

// Covers are copies that can fade while the cutaway opens.
const covers = new Map()
export function coverOf(m) {
  if (!covers.has(m)) {
    const c = m.clone(); patch(c); c.userData.base = m.opacity
    covers.set(m, c)
  }
  return covers.get(m)
}
export function setCoverFade(cut) {
  const o = Math.max(0, 1 - cut * 1.35)
  covers.forEach((c) => { c.transparent = cut > 0.001; c.opacity = o; c.depthWrite = o > 0.6 })
}

/** Animated flow inside a tube. head: how far the flow has travelled, 0..1 */
export function flowMaterial(color, { dash = 0, glow = 1 } = {}) {
  const u = { uHead: { value: 0 }, uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uDash: { value: dash }, uGlow: { value: glow } }
  return new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uHead,uTime,uDash,uGlow; uniform vec3 uColor;
      void main(){ if(vUv.x>uHead) discard;
        float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.6);
        float wave=.72+.28*sin(vUv.x*60.-uTime*7.);
        float a=.55+.4*f; vec3 c=uColor*(.55+f*.9+wave*.35)*uGlow;
        c+=vec3(1.,.95,.8)*pow(max(dot(normalize(vN),normalize(vec3(.3,.8,.5))),0.),24.)*.7;
        if(uDash>0.){ float d=fract(vUv.x*uDash-uTime*.9); if(d>.55) discard; a=1.; }
        a*=smoothstep(uHead,uHead-.03,vUv.x);
        gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}
