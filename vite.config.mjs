import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { repo, resolveSite } from './scripts/sites.mjs'

const { name, root, outDir } = resolveSite(process.env.WEDDING_SITE)
const shared = resolve(repo, 'shared')
const dependencies = resolve(repo, 'node_modules')

export default defineConfig({
  root,
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@shared': shared } },
  cacheDir: resolve(dependencies, '.vite', name),
  server: { fs: { allow: [root, shared, dependencies] } },
  build: {
    outDir,
    emptyOutDir: true,
    // Keep the math and geometry library separate from the WebGL renderer.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.includes('/node_modules/three/')) return 'three'
        },
      },
    },
  },
})
