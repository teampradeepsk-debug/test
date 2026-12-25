import { create } from 'zustand'
import { bundled } from '../data/companies/index.js'
import { webglInfo, initialTier } from './device.js'

const info = webglInfo()
export const useStore = create((set) => ({
  webgl: info.ok,
  tier: info.ok ? initialTier(info) : 'low',
  companies: bundled,
  progress: 0,        // real progress of fonts, textures, geometry and shaders
  assetsReady: false,
  introDone: false,
  active: null,       // index of the open company
  product: 0,
  set,
}))
