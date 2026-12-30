import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { repo, resolveSite } from './scripts/sites.mjs'

const shared = resolve(repo, 'shared')
const dependencies = resolve(repo, 'node_modules')

export function siteConfig({ name, root, outDir, port }) {
  return defineConfig({
    root,
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'include-shared-font-licenses',
        generateBundle(_, bundle) {
          for (const family of ['manrope', 'cormorant-garamond']) {
            if (
              !Object.keys(bundle).some(
                (file) => file.startsWith('assets/' + family + '-') && file.endsWith('.woff2'),
              )
            )
              continue
            const license = family + '-LICENSE.txt'
            this.emitFile({
              type: 'asset',
              fileName: 'assets/' + license,
              source: readFileSync(resolve(shared, 'fonts', license)),
            })
          }
        },
      },
    ],
    resolve: { alias: { '@shared': shared } },
    cacheDir: resolve(dependencies, '.vite', name),
    server: { port, strictPort: true, fs: { allow: [root, shared, dependencies] } },
    preview: { port: port - 1000, strictPort: true },
    build: {
      outDir,
      emptyOutDir: true,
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
}

export default defineConfig(() => siteConfig(resolveSite()))
