import { existsSync, realpathSync } from 'node:fs'
import { resolve } from 'node:path'

export const repo = resolve(import.meta.dirname, '..')

export function resolveSite(name = 'showroom', base = repo) {
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(name) || name === 'www') {
    throw new Error('Expected a lowercase site name, such as kentandmarie.')
  }
  const group = name === 'showroom' ? 'sites' : 'sites/weddings'
  const root = resolve(base, group, name)
  const outDir = resolve(base, 'dist', name)
  if (!existsSync(resolve(root, 'index.html')) || !existsSync(resolve(root, 'tsconfig.json'))) {
    throw new Error(`Missing site "${name}". Expected index.html and tsconfig.json in ${root}.`)
  }
  // Vite empties the selected output on build. Do not follow a linked site or output.
  for (const path of [root, resolve(base, 'dist'), outDir]) {
    if (existsSync(path) && realpathSync.native(path) !== path) {
      throw new Error(`Use a regular directory for ${path}.`)
    }
  }
  return { name, root, outDir }
}
