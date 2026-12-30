import { existsSync, lstatSync, realpathSync } from 'node:fs'
import { resolve, join } from 'node:path'
import collections from '../shared/config/collections.json' with { type: 'json' }

export const repo = resolve(import.meta.dirname, '..')
const categories = Object.keys(collections)
export const publicSites = [['landing'], ...categories.map((id) => ['showroom', id])]
const reserved = new Set(['www', 'landing', 'client', 'showroom', ...categories])

// Vite empties the output directory. Also reject linked ancestors of missing outputs.
function directory(base, parts) {
  let path = base
  for (const part of parts) {
    path = join(path, part)
    const stat = lstatSync(path, { throwIfNoEntry: false })
    if (stat && (!stat.isDirectory() || realpathSync.native(path) !== path)) {
      throw new Error(`Use a regular directory for ${path}.`)
    }
  }
  return path
}

export function resolveSite(args = [], base = repo) {
  let [kind = 'landing', category, slug] = args
  if (args.length === 1 && kind === 'showroom') category = 'weddings'
  if (args.length === 1 && !['landing', 'showroom', 'client'].includes(kind)) {
    slug = kind
    kind = 'client'
    category = 'weddings'
  }

  let parts, port
  if (kind === 'landing' && args.length <= 1) {
    parts = ['landing']
    port = 5173
  } else if (kind === 'showroom' && categories.includes(category) && args.length <= 2) {
    parts = ['showrooms', category]
    port = collections[category].port
  } else if (kind === 'client' && categories.includes(category) && slug && args.length <= 3) {
    if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug) || reserved.has(slug)) {
      throw new Error('Expected an unreserved lowercase client hostname.')
    }
    for (const other of categories) {
      if (other !== category && existsSync(join(base, 'sites', 'clients', other, slug))) {
        throw new Error(`Client hostname "${slug}" already exists in ${other}.`)
      }
    }
    parts = ['clients', category, slug]
    port = 5180
  } else {
    throw new Error('Expected landing, showroom <category> or client <category> <slug>.')
  }

  const root = directory(base, ['sites', ...parts])
  const outDir = directory(base, ['dist', ...parts])
  for (const file of ['index.html', 'tsconfig.json']) {
    if (!existsSync(join(root, file))) throw new Error(`Missing site file ${join(root, file)}.`)
  }
  return { name: parts.join('-'), root, outDir, port }
}
