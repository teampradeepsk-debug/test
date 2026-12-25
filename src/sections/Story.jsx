import { useRef } from 'react'
import { gsap, useGSAP, ScrollTrigger } from '../lib/scroll.js'
import { stage, poseSet } from '../lib/stage.js'
import { heroPose, storyPoses } from '../lib/poses.js'
import { useStageSection } from '../hooks/useStage.js'
import { Btn } from '../components/ui.jsx'
import { asset } from '../lib/seo.js'

/** Tween every key from one pose to another. Values are functions, so a resize recalculates them. */
function move(tl, target, from, to, at, duration, ease = 'power2.inOut') {
  const keys = Object.keys(to()).filter((k) => k in from())
  const a = {}, b = { duration, ease, immediateRender: false }
  for (const k of keys) { a[k] = () => from()[k]; b[k] = () => to()[k] }
  tl.fromTo(target, a, b, at)
}

const OFF = { explode: 0, cut: 0, path: 0, fluid: 0 }
export const storyEnd = (i) => {
  const h = heroPose(i), p = storyPoses(i)[4]
  return { cam: { dist: 15, ...p.cam }, m: { [i]: { ...h.m[i], ...OFF, ...p.m }, [1 - i]: h.m[1 - i] }, prod: { on: 0 }, ann: { hero: 0, explode: 0, inner: 0, fluid: 0, prod: 0 } }
}

export function Story({ company: c, index }) {
  const ref = useRef(), pin = useRef()
  useStageSection(ref, 'story', { back: () => storyEnd(index) })
  useGSAP(() => {
    const m = stage.m[index], P = () => storyPoses(index), H = () => heroPose(index)
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const scenes = gsap.utils.toArray('.scene')
      // the hero shot glides into the first scene
      const intro = gsap.timeline({ scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true }, defaults: { immediateRender: false } })
      move(intro, stage.cam, () => H().cam, () => P()[0].cam, 0, 1, 'power1.inOut')
      move(intro, m, () => H().m[index], () => P()[0].m, 0, 1, 'power1.inOut')
      intro.fromTo(stage.ann, { hero: 1 }, { hero: 0, duration: 0.25, immediateRender: false }, 0)

      const tl = gsap.timeline({ scrollTrigger: { trigger: pin.current, start: 'top top', end: () => '+=' + innerHeight * 6, pin: true, scrub: 1.2, invalidateOnRefresh: true, anticipatePin: 1 } })
      const p = (n) => () => P()[n]
      const cam = (a, b, at, d) => move(tl, stage.cam, () => p(a)().cam, () => p(b)().cam, at, d)
      const mod = (a, b, at, d, pick) => { const f = (o) => Object.fromEntries(pick.map((k) => [k, o[k]])); move(tl, m, () => f(p(a)().m), () => f(p(b)().m), at, d) }
      const val = (t, k, a, b, at, d, ease = 'power2.inOut') => tl.fromTo(t, { [k]: a }, { [k]: b, duration: d, ease, immediateRender: false }, at)
      const pose = ['scale', 'rx', 'rz']

      // 01 assembly: a slow quarter turn
      val(m, 'ry', () => P()[0].m.ry, () => P()[0].m.ry + 0.85, 0.02, 18, 'none')
      // 02 exploded, each part leaving in its own time
      cam(0, 1, 16, 14); mod(0, 1, 16, 14, pose)
      val(m, 'ry', () => P()[0].m.ry + 0.85, () => P()[1].m.ry, 18, 12)
      val(m, 'explode', 0, 1, 19, 15, 'none')
      val(stage.ann, 'explode', 0, 1, 31, 3); val(stage.ann, 'explode', 1, 0, 38, 2)
      // 03 back together, then the housing opens
      val(m, 'explode', 1, 0, 39.5, 10, 'none'); cam(1, 2, 41, 13); mod(1, 2, 41, 13, [...pose, 'ry'])
      val(m, 'cut', 0, 1, 48, 6); val(m, 'path', 0, 1, 52, 7, 'none')
      val(stage.ann, 'inner', 0, 1, 53, 2); val(stage.ann, 'inner', 1, 0, 60, 1.5)
      // 04 lubricant
      val(m, 'path', 1, 0, 61, 3, 'none'); cam(2, 3, 60, 10); mod(2, 3, 60, 10, [...pose, 'ry'])
      val(m, 'fluid', 0, 1, 63, 12, 'none')
      val(stage.ann, 'fluid', 0, 1, 70, 2); val(stage.ann, 'fluid', 1, 0, 79, 1.5)
      // 05 reassembled
      val(m, 'fluid', 1, 0, 80, 5, 'none'); val(m, 'cut', 1, 0, 83, 6); cam(3, 4, 81, 14); mod(3, 4, 81, 14, [...pose, 'ry'])

      const windows = [[0, 15.5], [22, 37.5], [46, 60], [65, 79], [89, 0]]
      scenes.forEach((s, i) => {
        const [a, b] = windows[i], ln = s.querySelectorAll('.ln-i'), rest = s.querySelectorAll('.scene-t, .btn')
        if (i) tl.fromTo(ln, { yPercent: 112 }, { yPercent: 0, duration: 3, stagger: 0.5, ease: 'power3.out' }, a).fromTo(rest, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 2.5, ease: 'power2.out' }, a + 1.5)
        if (b) tl.fromTo(ln, { yPercent: 0 }, { yPercent: -112, duration: 2, stagger: 0.2, ease: 'power2.in', immediateRender: false }, b).fromTo(rest, { autoAlpha: 1 }, { autoAlpha: 0, duration: 1.4, immediateRender: false }, b)
      })
      gsap.from(scenes[0], { autoAlpha: 0, y: 90, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top 45%', end: 'top 5%', scrub: true } })
      tl.fromTo('.ticks i', { scaleX: 0 }, { scaleX: 1, duration: 100, ease: 'none' }, 0).set({}, {}, 100)
      // Measuring the page replays both timelines. Above the story, put the hero shot back.
      const restore = () => {
        const q = intro.scrollTrigger.progress, hero = stage.ann.hero
        if (q >= 1 || document.documentElement.classList.contains('switching')) return
        poseSet(H()); stage.ann.hero = hero
        if (q > 0) intro.progress(0).progress(q)
      }
      ScrollTrigger.addEventListener('refresh', restore)
      return () => ScrollTrigger.removeEventListener('refresh', restore)
    })
    // Without motion the five scenes become five still shots.
    mm.add('(prefers-reduced-motion: reduce)', () => {
      const still = [{}, { explode: 1 }, { cut: 1, path: 1 }, { cut: 1, fluid: 1 }, {}], ann = [{}, { explode: 1 }, { inner: 1 }, { fluid: 1 }, {}]
      gsap.utils.toArray('.scene').forEach((s, i) => {
        const set = () => { const e = storyEnd(index), p = storyPoses(index)[i]; poseSet({ ...e, cam: { dist: 15, ...p.cam }, m: { ...e.m, [index]: { ...e.m[index], ...OFF, ...p.m, ...still[i] } }, ann: { ...e.ann, ...ann[i] } }) }
        ScrollTrigger.create({ trigger: s, start: 'top 55%', end: 'bottom 55%', onEnter: set, onEnterBack: set, onLeaveBack: i ? undefined : () => poseSet(heroPose(index)) })
      })
    })
  }, { scope: ref })
  return (
    <section className="story" ref={ref} aria-label="How it works">
      <div className="story-pin" ref={pin}>
        <img className="fallback" src={asset(`images/fallback/${c.assembly}-open.webp`)} alt="" loading="lazy" />
        {c.story.scenes.map((s, i) => (
          <article key={i} className={`scene s${i}`}>
            <h2 className="display">{s.title.map((l, n) => <span className="ln" key={n}><span className="ln-i">{l} </span></span>)}</h2>
            <p className="scene-t">{s.text}</p>
            {s.cta && <Btn to={`/contact`}>{s.cta}</Btn>}
          </article>
        ))}
        <div className="ticks" aria-hidden="true"><i /></div>
        <p className="note">{c.story.note}</p>
      </div>
    </section>
  )
}
