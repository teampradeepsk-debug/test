import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'preview' ? './' : '/',
  define: { __MEMORY_ROUTER__: JSON.stringify(mode === 'preview') },
  build: {
    outDir: mode === 'preview' ? 'dist-preview' : 'dist',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (!id.includes('node_modules')) return
          if (/node_modules\/(three|@react-three|postprocessing|n8ao|maath|three-stdlib)\//.test(id) && !/addons|examples/.test(id)) return 'three'
          if (/node_modules\/(gsap|@gsap|lenis)\//.test(id)) return 'motion'
          if (/@supabase/.test(id)) return 'supabase'
        },
      },
    },
  },
}))
