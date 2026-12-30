import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, createServer, preview } from 'vite'
import { repo, resolveSite } from './sites.mjs'

const [command, name, ...extra] = process.argv.slice(2)
try {
  if (extra.length) throw new Error('Pass only one site name.')
  const site = resolveSite(name)
  if (command === 'build' || command === 'typecheck') {
    const check = spawnSync(
      process.execPath,
      [fileURLToPath(import.meta.resolve('typescript/bin/tsc')), '-p', site.root],
      { stdio: 'inherit' },
    )
    if (check.error) throw check.error
    if (check.status !== 0) process.exit(check.status ?? 1)
  }

  if (command !== 'typecheck') {
    process.env.WEDDING_SITE = site.name
    const config = { configFile: resolve(repo, 'vite.config.mjs') }
    if (command === 'build') {
      await build(config)
    } else if (command === 'dev' || command === 'preview') {
      const server = command === 'dev' ? await createServer(config) : await preview(config)
      if (command === 'dev') await server.listen()
      server.printUrls()
      server.bindCLIShortcuts({ print: true })
    } else {
      throw new Error('Expected dev, build, preview or typecheck.')
    }
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
