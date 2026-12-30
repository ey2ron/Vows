import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { repo, resolveSite } from '../scripts/sites.mjs'

test('the default site is the showroom, and bad names never select a build target', () => {
  assert.equal(resolveSite().root, join(repo, 'sites', 'showroom'))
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
    assert.throws(() => resolveSite(name), /Expected a lowercase site name/)
  }
  assert.throws(() => resolveSite('absent', join(repo, 'tests')), /Missing site/)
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
  const site = 'sites/weddings/kentandmarie'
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
  write('sites/weddings/sibling/src/main.tsx', 'intentionally invalid source')
  write('sites/weddings/sibling/public/other.txt', 'belongs to sibling')
  write('dist/sibling/index.html', 'keep wedding')
  write('dist/showroom/index.html', 'keep showroom')

  execFileSync(process.execPath, ['scripts/site.mjs', 'build', 'kentandmarie'], { cwd: project })
  const output = join(project, 'dist')
  const built = join(output, 'kentandmarie')
  assert.match(readFileSync(join(built, 'index.html'), 'utf8'), /assets\/index-.*\.js/)
  const css = readdirSync(join(built, 'assets')).find((name) => name.endsWith('.css'))
  assert.match(readFileSync(join(built, 'assets', css), 'utf8'), /\.min-h-dvh/)
  assert.equal(readFileSync(join(built, 'photo.txt'), 'utf8'), 'one wedding')
  assert.throws(() => readFileSync(join(built, 'other.txt')), { code: 'ENOENT' })
  assert.equal(readFileSync(join(output, 'sibling/index.html'), 'utf8'), 'keep wedding')
  assert.equal(readFileSync(join(output, 'showroom/index.html'), 'utf8'), 'keep showroom')
})
