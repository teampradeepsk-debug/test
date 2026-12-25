import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, advance, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, N8AO, Vignette, ToneMapping, SMAA } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import gsap from 'gsap'
import { useStore } from '../lib/store.js'
import { stage, stageVisible } from '../lib/stage.js'
import { reducedMotion } from '../lib/device.js'
import { BUILDERS } from './assemblies.js'
import { buildProduct } from './products.js'
import { loadExternal } from './external.js'
import { quality } from './geometry.js'
import { reveal, setCoverFade, materials } from './materials.js'
import { CUT_DIR } from './kit.js'
import { overlay } from './overlay.js'

const v = new THREE.Vector3(), w = new THREE.Vector3(), m4 = new THREE.Matrix4()
const clamp = THREE.MathUtils.clamp
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const wait = () => new Promise((r) => setTimeout(r, 0))

function layout(kit, explode, spinT, cut = 0) {
  for (const p of kit.order) {
    const span = 0.7, e = ease(clamp((explode - p.delay) / span, 0, 1))
    p.g.position.copy(p.seat).addScaledVector(p.ex, e)
    if (p.spin) p.g.rotation[p.axis || 'x'] = spinT * p.spin
    if (p.inner) { const r = p.rate ?? 1; p.inner.rotation.x = spinT * r; p.roll.rotation.x = spinT * r * 0.42 }
  }
  for (const c of kit.covers) {
    if (c.face) c.face.visible = cut > 0.01
    else { c.position.x = c.userData.x0 ??= c.position.x; c.position.y = CUT_DIR.y * cut * 1.5; c.position.z = CUT_DIR.z * cut * 1.5; c.visible = cut < 0.74 }
  }
}

function World() {
  const { gl, scene, camera, size } = useThree()
  const companies = useStore((s) => s.companies)
  const tier = useStore((s) => s.tier)
  const root = useRef(), prodRoot = useRef(), rims = useRef([]), back = useRef(), key = useRef(), ped = useRef()
  const kits = useRef([null, null])
  const prod = useRef({ cache: new Map(), cur: null, key: '' })
  const wanted = useStore((s) => (s.active == null ? '' : `${s.active}:${s.product}`))
  const signature = companies.map((c) => [c.assembly, c.modelUrl, c.accent].join()).join('|')

  // Build both assemblies, reporting real progress
  useEffect(() => {
    let dead = false
    const { set } = useStore.getState()
    const done = { n: 0 }, total = 4 + companies.length
    const step = () => { done.n++; if (!dead) set({ progress: Math.max(useStore.getState().progress, done.n / total) }) }
    ;(async () => {
      quality.seg = tier === 'high' ? 96 : tier === 'mid' ? 72 : 44
      await Promise.all([document.fonts.load('700 40px Heros'), document.fonts.load('400 16px Heros')]).catch(() => {})
      step()
      materials(); await wait(); step()
      for (const i of companies.keys()) {
        const c = companies[i]
        let kit
        if (c.modelUrl) { try { kit = await loadExternal(c.modelUrl, c.accent, gl, 6.5) } catch (e) { console.warn(`Could not load ${c.modelUrl}. Using the built-in model.`, e) } }
        kit ||= BUILDERS[c.assembly](c.accent)
        if (dead) return kit.dispose()
        if (stage.m[i].reveal < 1) kit.buildEdges()
        kits.current[i]?.dispose(); kits.current[i] = kit
        root.current.children[i].add(kit.root)
        overlay.setAnchors(i, kit.anchors)
        step(); await wait()
      }
      await gl.compileAsync?.(scene, camera).catch(() => {}); step()
      await wait(); step()
      if (!dead) set({ progress: 1, assetsReady: true })
    })()
    return () => { dead = true; kits.current.forEach((k) => k?.dispose()); kits.current = [null, null] }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature])

  // Showroom: slide the old product out, bring the new one in
  useEffect(() => {
    if (!wanted) return
    let dead = false
    const P = prod.current, [ci, pi] = wanted.split(':').map(Number)
    const c = companies[ci], item = c.products[pi]
    if (!item) return
    const id = `${c.id}/${item.slug}/${item.modelUrl || item.model}`
    if (P.key === id) return
    P.key = id
    const swap = async () => {
      let kit = P.cache.get(id)
      if (!kit) {
        if (item.modelUrl) { try { kit = await loadExternal(item.modelUrl, c.accent, gl) } catch (e) { console.warn(`Could not load ${item.modelUrl}. Using the built-in model.`, e) } }
        kit ||= buildProduct(item.model, c.accent)
        P.cache.set(id, kit)
        // Keep a few recent models; free the rest
        if (P.cache.size > 4) for (const [k0, old] of P.cache) if (k0 !== id && old !== P.cur) { old.dispose(); P.cache.delete(k0); break }
      }
      if (dead || P.key !== id) return
      const place = () => {
        if (P.cur) P.cur.root.removeFromParent()
        P.cur = kit; prodRoot.current.add(kit.root); overlay.setSpots(kit.spots || [], kit)
        Object.assign(stage.prod, { explode: 0, ry: kit.face ?? 0.45, rx: 0.12, zoom: 1, idle: 1 })
      }
      gsap.killTweensOf(stage.prod, 'swap')
      const quick = reducedMotion() || !P.cur || stage.prod.on < 0.5
      if (quick) { place(); stage.prod.swap = 0; return }
      gsap.timeline().to(stage.prod, { swap: 1, duration: 0.38, ease: 'power3.in' }).add(place).set(stage.prod, { swap: -1 }).to(stage.prod, { swap: 0, duration: 0.85, ease: 'power4.out' })
    }
    swap()
    return () => { dead = true }
  }, [wanted, companies, gl])
  useEffect(() => () => { prod.current.cache.forEach((k) => k.dispose()); prod.current.cache.clear() }, [])

  const accents = useMemo(() => companies.map((c) => new THREE.Color(c.accent)), [companies])

  useFrame(() => {
    const t = gsap.ticker.time, c = stage.cam, calm = reducedMotion(), tall = size.width / size.height < 0.9
    // camera: orbit, dolly, parallax, then slide the frame so the subject can sit off-centre
    const th = c.theta + stage.par.x * 0.07 * stage.par.amt, ph = c.phi - stage.par.y * 0.05 * stage.par.amt
    camera.position.set(Math.sin(th) * Math.cos(ph) * c.dist, Math.sin(ph) * c.dist, Math.cos(th) * Math.cos(ph) * c.dist)
    camera.lookAt(0, 0, 0)
    camera.setViewOffset(size.width, size.height, (-c.ox * size.width) / 2, (c.oy * size.height) / 2, size.width, size.height)
    camera.updateMatrixWorld()

    reveal.uReveal.value = Math.min(stage.m[0].reveal, stage.m[1].reveal)
    setCoverFade(Math.max(stage.m[0].cut, stage.m[1].cut))
    for (let i = 0; i < 2; i++) {
      const s = stage.m[i], g = root.current.children[i], kit = kits.current[i]
      g.visible = s.vis > 0.01
      const rim = rims.current[i]
      if (rim) for (const l of rim.children) l.distance = tall ? 4.6 : l.userData.d, l.intensity = g.visible ? s.glow * l.userData.base * s.vis : 0
      if (!g.visible || !kit) continue
      g.position.set(s.px, s.py, 0); g.scale.setScalar(Math.max(0.001, s.scale))
      rim.position.copy(g.position)
      g.rotation.set(s.rx, s.ry + (calm ? 0 : Math.sin(t * 0.25 + i * 2) * 0.05 * s.spin), s.rz)
      const turn = calm ? 0.4 : t * 0.55 * s.spin
      if (!kit.external) kit.root.rotation.x = 0
      layout(kit, s.explode, turn, s.cut)
      if (kit.lineMat) { kit.lineMat.opacity = 0.55 * clamp(s.wire, 0, 1); kit.lines.forEach((l) => (l.visible = s.wire > 0.01)) }
      for (const f of kit.flows) {
        const head = s[f.kind]
        f.mesh.visible = head > 0.005
        f.mat.uniforms.uHead.value = head * 1.04; f.mat.uniforms.uTime.value = t
      }
      if (kit.drops) {
        kit.drops.visible = s.fluid > 0.35
        if (kit.drops.visible) {
          for (let n = 0; n < 42; n++) {
            const cv = kit.dropCurves[n % kit.dropCurves.length], u = (n * 0.137 + t * 0.16) % 1
            cv.getPoint(u, v)
            const k = 0.75 + 0.5 * Math.sin(n * 7.3), q = u < s.fluid ? k * Math.min(1, u * 12, (1 - u) * 8) : 0
            kit.drops.setMatrixAt(n, m4.makeScale(q, q, q).setPosition(v))
          }
          kit.drops.instanceMatrix.needsUpdate = true
        }
      }
    }
    // showroom
    const P = prod.current, p = stage.prod
    prodRoot.current.parent.visible = p.on > 0.01
    if (p.on > 0.01) {
      const pr = prodRoot.current.parent
      pr.scale.setScalar(p.scale * p.zoom); pr.rotation.x = p.rx
      if (!calm && p.idle > 0) p.ry += 0.0035 * p.idle
      const k = P.cur, s = p.swap
      prodRoot.current.rotation.y = p.ry + s * 1.6
      prodRoot.current.position.x = s * -2.4
      prodRoot.current.scale.setScalar((k?.fit || 1) * (1 - Math.abs(s) * 0.98 + 0.001))
      if (k) {
        const e = p.explode, z = 1 + ((k.shrink ?? 1) - 1) * e, f = k.floor + ((k.floorOpen ?? k.floor) - k.floor) * e
        prodRoot.current.scale.multiplyScalar(z)
        prodRoot.current.position.y = -2.35 + f * (k.fit || 1) * z * (1 - Math.abs(s))
        layout(k, e, calm ? 0.4 : t * 0.5)
      }
      ped.current.rotation.y = p.ry * 0.5
    }
    // backdrop glow follows each subject
    const u = back.current.material.uniforms, a = size.width / size.height
    u.uAspect.value = a
    for (let i = 0; i < 2; i++) {
      const s = stage.m[i], act = useStore.getState().active
      v.set(s.px, s.py, 0).project(camera)
      if (p.on > 0.5 && act === i) v.set(0, 0, 0).project(camera)
      u.uP.value[i].set(v.x, v.y); u.uC.value[i].copy(accents[i] || accents[0])
      u.uI.value.setComponent(i, p.on > 0.5 && act === i ? 0.9 : s.vis * s.glow * 0.62)
    }
    if (p.on > 0.5) { const act = useStore.getState().active ?? 0, r = rims.current[act]; if (r) { r.position.set(0, 0, 0); r.children.forEach((l) => (l.intensity = l.userData.base * 1.15)) } }
    key.current.intensity = 260 * stage.env
    overlay.update(camera, size, stage, w)
  })

  const shadows = tier !== 'low'
  return (
    <>
      <Backdrop ref={back} />
      <group ref={root}><group /><group /></group>
      <group visible={false}>
        <group ref={prodRoot} />
        <group ref={ped} position={[0, -2.42, 0]}><Pedestal /></group>
      </group>
      <spotLight ref={key} position={[-5, 9, 8]} angle={0.5} penumbra={0.9} decay={1.6} intensity={260} color="#fff4e8" castShadow={shadows} shadow-mapSize={tier === 'high' ? [2048, 2048] : [1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={6} shadow-camera-near={6} shadow-camera-far={22} />
      {companies.slice(0, 2).map((c, i) => (
        <group key={c.id} ref={(e) => (rims.current[i] = e)}>
          <pointLight position={[i ? 3.4 : -3.4, 2.6, -2.6]} color={c.accent} distance={9} decay={1.3} userData={{ base: 95, d: 9 }} />
          <pointLight position={[i ? 2.4 : -2.4, -3, 1.6]} color={c.accent} distance={7} decay={1.5} userData={{ base: 30, d: 7 }} />
        </group>
      ))}
      <Studio />
      <Effects tier={tier} />
    </>
  )
}

const Pedestal = () => {
  const accent = useStore((s) => s.companies[s.active ?? 0]?.accent)
  const m = materials()
  return (
    <>
      <mesh receiveShadow material={m.gun} position={[0, -0.09, 0]}><cylinderGeometry args={[2.15, 2.2, 0.18, 96]} /></mesh>
      <mesh position={[0, -0.13, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.205, 0.012, 8, 128]} /><meshBasicMaterial color={accent} toneMapped={false} /></mesh>
      {Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2, r = i % 9 ? 2.02 : 1.96; return <mesh key={i} position={[Math.cos(a) * r, 0.002, Math.sin(a) * r]} rotation={[-Math.PI / 2, 0, -a]}><planeGeometry args={[i % 9 ? 0.09 : 0.2, 0.012]} /><meshBasicMaterial color="#A7ADB4" /></mesh> })}
    </>
  )
}

/** Obsidian backdrop: two soft halos and an engineering grid that only shows in their light. */
const Backdrop = ({ ref }) => {
  const uniforms = useMemo(() => ({ uAspect: { value: 1 }, uP: { value: [new THREE.Vector2(), new THREE.Vector2()] }, uC: { value: [new THREE.Color(), new THREE.Color()] }, uI: { value: new THREE.Vector2() }, uRes: { value: 26 } }), [])
  return (
    <mesh ref={ref} frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial depthTest={false} depthWrite={false} uniforms={uniforms}
        vertexShader="varying vec2 vP; void main(){ vP=position.xy; gl_Position=vec4(position.xy,1.,1.); }"
        fragmentShader={`varying vec2 vP; uniform float uAspect,uRes; uniform vec2 uP[2]; uniform vec3 uC[2]; uniform vec2 uI;
          float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
          float ln(vec2 p,float s){ vec2 g=abs(fract(p*s)-.5); vec2 d=fwidth(p*s); vec2 l=smoothstep(.5-d*1.1,vec2(.5),g); return max(l.x,l.y); }
          void main(){
            vec3 c=vec3(.0021,.0024,.0028); vec2 q=vec2(vP.x*uAspect,vP.y); float lit=0.;
            for(int i=0;i<2;i++){ vec2 d=q-vec2(uP[i].x*uAspect,uP[i].y); float r=length(d*vec2(.72,1.)); float f=exp(-r*r*1.5)*uI[i];
              c+=mix(vec3(.055,.06,.068),uC[i],.13)*f*.36; lit+=f; }
            c+=vec3(.10,.11,.12)*(ln(q,2.)*.17+ln(q,10.)*.06)*lit*.55;
            c*=1.-.35*dot(vP,vP)*.5; c+=(h(gl_FragCoord.xy)-.5)*.0022;
            gl_FragColor=vec4(max(c,0.),1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`} />
    </mesh>
  )
}

/** Softbox studio, rendered once into an HDR environment for the metal to reflect. */
const Studio = () => (
  <Environment resolution={256} frames={1} environmentIntensity={0.95}>
    <color attach="background" args={['#050607']} />
    <Lightformer form="rect" intensity={5.5} color="#ffffff" position={[0, 7, 2]} rotation-x={Math.PI / 2} scale={[11, 3.2, 1]} />
    <Lightformer form="rect" intensity={3.2} color="#e9f0ff" position={[-7, 2, 3]} rotation-y={Math.PI / 2} scale={[7, 1.1, 1]} />
    <Lightformer form="rect" intensity={2.6} color="#fff1e2" position={[7, 1.5, 3.5]} rotation-y={-Math.PI / 2} scale={[7, 1.6, 1]} />
    <Lightformer form="rect" intensity={1.3} color="#ffffff" position={[0, 1.4, 8]} rotation-y={Math.PI} scale={[9, 0.45, 1]} />
    <Lightformer form="rect" intensity={0.55} color="#cfd8e6" position={[0, -6, 1]} rotation-x={-Math.PI / 2} scale={[12, 5, 1]} />
    <Lightformer form="rect" intensity={2.2} color="#ffffff" position={[0, 3.5, -8]} scale={[14, 0.7, 1]} />
  </Environment>
)

const Effects = ({ tier }) => tier === 'low' ? null : (
  <EffectComposer multisampling={tier === 'mid' ? 4 : 0} enableNormalPass={false}>
    {tier === 'high' ? <N8AO halfRes aoRadius={0.55} distanceFalloff={0.6} intensity={2.4} color="black" /> : <></>}
    <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.25} intensity={0.42} radius={0.6} />
    <Vignette offset={0.24} darkness={0.55} />
    <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    {tier === 'high' ? <SMAA /> : <></>}
  </EffectComposer>
)

/** Runs the renderer from GSAP's ticker, only while a 3D section is on screen, and lowers
 *  resolution then effects if frames take too long. */
function Loop() {
  const setDpr = useThree((s) => s.setDpr)
  useEffect(() => {
    const max = Math.min(devicePixelRatio || 1, 2)
    let dpr = Math.min(max, useStore.getState().tier === 'low' ? 1.25 : 1.75), slow = 0, fast = 0, warm = 0
    setDpr(dpr)
    const loop = (time, dt) => {
      if (window.__hold || document.hidden || !stageVisible()) return
      advance(time)
      if (++warm < 90) return
      if (dt > 24) { slow++; fast = 0 } else { fast++; if (fast > 30) slow = Math.max(0, slow - 1) }
      if (slow > 40) {
        slow = 0; warm = 30
        if (dpr > 0.85) setDpr((dpr = Math.max(0.8, dpr - 0.25)))
        else { const t = useStore.getState().tier; if (t !== 'low') useStore.setState({ tier: t === 'high' ? 'mid' : 'low' }) }
      } else if (fast > 900 && dpr < max && dpr < 1.75) { fast = 0; setDpr((dpr = Math.min(max, 1.75, dpr + 0.25))) }
    }
    gsap.ticker.add(loop)
    window.__frame = () => advance(gsap.ticker.time)
    return () => gsap.ticker.remove(loop)
  }, [setDpr])
  return null
}

export default function StageCanvas() {
  const [key, setKey] = useState(0)
  const low = useStore((s) => s.tier) === 'low'
  useEffect(() => {
    const move = (e) => { if (e.pointerType !== 'touch') gsap.to(stage.par, { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1, duration: 1.1, ease: 'power3.out', overwrite: 'auto' }) }
    if (!reducedMotion()) window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])
  return (
    <div className="stage" aria-hidden="true">
      <Canvas key={key} frameloop="never" shadows={low ? false : 'percentage'} camera={{ fov: 30, near: 0.5, far: 60, position: [0, 0, 15] }}
        gl={{ antialias: low, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping }}
        onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => setKey((k) => k + 1), 400) })}>
        <World /><Loop />
      </Canvas>
    </div>
  )
}
