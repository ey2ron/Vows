import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  mkdirSync,
  symlinkSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { repo, resolveSite } from '../scripts/sites.mjs'

test('default, public targets and wedding compatibility alias', () => {
  assert.equal(resolveSite().root, join(repo, 'sites', 'landing'))
  assert.deepEqual(resolveSite(['showroom']), resolveSite(['showroom', 'weddings']))
  const categories = ['weddings', 'birthdays', 'debut', 'baptism', 'baby', 'corporate']
  categories.forEach((category, index) => {
    const site = resolveSite(['showroom', category])
    assert.equal(site.root, join(repo, 'sites', 'showrooms', category))
    assert.equal(site.outDir, join(repo, 'dist', 'showrooms', category))
    assert.equal(site.port, 5174 + index)
  })
})

test('invalid selectors and reserved names cannot target a build', () => {
  for (const name of [
    '',
    '.',
    '..',
    '../showroom',
    'a/b',
    'a\\b',
    'A',
    '-name',
    'name-',
    'www',
    'x'.repeat(64),
  ]) {
    assert.throws(() => resolveSite([name]), /Expected/)
  }
  for (const args of [
    ['showroom', '../weddings'],
    ['showroom', 'unknown'],
    ['client', 'debut', 'weddings'],
    ['client', 'baby', 'www'],
    ['landing', 'extra'],
    ['client', 'debut', 'bad/slug'],
    ['client', 'baby', 'name', 'extra'],
  ]) {
    assert.throws(() => resolveSite(args), /Expected/)
  }
  assert.throws(() => resolveSite(['absent'], join(repo, 'tests')), /Missing site/)
})

test('refuse a linked build ancestor even if the final directory is absent', (t) => {
  const scratch = join(repo, 'test-results')
  mkdirSync(scratch, { recursive: true })
  const base = mkdtempSync(join(scratch, 'links-'))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  mkdirSync(join(base, 'dist'))
  mkdirSync(join(base, 'other'))
  symlinkSync(join(base, 'other'), join(base, 'dist', 'showrooms'), 'junction')
  assert.throws(() => resolveSite(['showroom', 'weddings'], base), /regular directory/)
})

test('the client guide builds one wedding and leaves other sites untouched', (t) => {
  // Exercise the real build command in a scratch project, away from client files.
  const scratch = resolve(repo, 'test-results')
  mkdirSync(scratch, { recursive: true })
  const project = mkdtempSync(join(scratch, 'sites-'))
  t.after(() => {
    if (dirname(project) === scratch) rmSync(project, { recursive: true, force: true })
  })
  function write(file, content) {
    const path = join(project, file)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, content)
  }
  for (const file of [
    'vite.config.mjs',
    'shared/config/collections.json',
    'scripts/site.mjs',
    'scripts/sites.mjs',
    'tsconfig.base.json',
  ]) {
    mkdirSync(dirname(join(project, file)), { recursive: true })
    copyFileSync(join(repo, file), join(project, file))
  }

  // Build the code samples themselves so changes to this guide stay verifiable.
  const guide = readFileSync(join(repo, 'docs/custom-client-websites.md'), 'utf8').replaceAll(
    '\r',
    '',
  )
  const files = new Map(
    Array.from(guide.matchAll(/^### `([\w./-]+)`\n\n```\w+\n([\s\S]*?)\n```/gm), (match) => [
      match[1],
      match[2],
    ]),
  )
  const site = 'sites/clients/weddings/kentandmarie'
  for (const file of [
    'index.html',
    'tsconfig.json',
    'wedding.config.ts',
    'src/styles.css',
    'src/main.tsx',
  ]) {
    assert.ok(files.has(file), 'Missing client example for ' + file)
    write(site + '/' + file, files.get(file))
  }
  write(site + '/public/photo.txt', 'one wedding')
  write('sites/clients/weddings/sibling/src/main.tsx', 'intentionally invalid source')
  write('sites/clients/weddings/sibling/public/other.txt', 'belongs to sibling')
  write('dist/clients/weddings/sibling/index.html', 'keep wedding')
  write('dist/showrooms/weddings/index.html', 'keep showroom')

  assert.deepEqual(
    resolveSite(['kentandmarie'], project),
    resolveSite(['client', 'weddings', 'kentandmarie'], project),
  )
  assert.throws(() => resolveSite(['client', 'baby', 'kentandmarie'], project), /already exists/)
  execFileSync(
    process.execPath,
    ['scripts/site.mjs', 'build', 'client', 'weddings', 'kentandmarie'],
    { cwd: project },
  )
  const output = join(project, 'dist')
  const built = join(output, 'clients', 'weddings', 'kentandmarie')
  assert.match(readFileSync(join(built, 'index.html'), 'utf8'), /assets\/index-.*\.js/)
  const css = readdirSync(join(built, 'assets')).find((name) => name.endsWith('.css'))
  assert.match(readFileSync(join(built, 'assets', css), 'utf8'), /\.min-h-dvh/)
  assert.equal(readFileSync(join(built, 'photo.txt'), 'utf8'), 'one wedding')
  assert.throws(() => readFileSync(join(built, 'other.txt')), { code: 'ENOENT' })
  assert.equal(
    readFileSync(join(output, 'clients', 'weddings', 'sibling/index.html'), 'utf8'),
    'keep wedding',
  )
  assert.equal(
    readFileSync(join(output, 'showrooms', 'weddings/index.html'), 'utf8'),
    'keep showroom',
  )
})
