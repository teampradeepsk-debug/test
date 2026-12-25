import { useGSAP, ScrollTrigger, settle } from '../lib/scroll.js'
import { showStage, poseSet } from '../lib/stage.js'

/** Keeps the renderer awake while `ref` is on screen, and sets the shot when it arrives. */
export function useStageSection(ref, key, { pose, back } = {}) {
  useGSAP(() => {
    ScrollTrigger.create({
      trigger: ref.current, start: 'top bottom', end: 'bottom top',
      onToggle: (s) => showStage(key, s.isActive),
      onEnter: () => pose && (settle(), poseSet(pose())),
      onEnterBack: () => (back || pose) && (settle(), poseSet((back || pose)())),
    })
    return () => showStage(key, false)
  }, { scope: ref })
}
