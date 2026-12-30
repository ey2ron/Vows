import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { build, createServer, preview } from 'vite'
import { publicSites, resolveSite } from './sites.mjs'
import { siteConfig } from '../vite.config.mjs'

const [command, ...args] = process.argv.slice(2)
const servers = []
async function closeServers() {
  await Promise.all(servers.map((server) => server.close()))
}
try {
  if (!['dev', 'preview', 'typecheck', 'build'].includes(command))
    throw new Error('Unknown command.')
  const all = args.length === 1 && args[0] === '--all'
  const targets = (all ? publicSites : [args]).map((args) => resolveSite(args))
  for (const site of targets) {
    console.log(`\n${command} · ${site.name}`)
    const config = { ...siteConfig(site), configFile: false }
    if (command === 'build' || command === 'typecheck') {
      const check = spawnSync(
        process.execPath,
        [fileURLToPath(import.meta.resolve('typescript/bin/tsc')), '-p', site.root],
        { stdio: 'inherit' },
      )
      if (check.error) throw check.error
      if (check.status !== 0) throw new Error(`Type check failed for ${site.name}.`)
      if (command === 'build') await build(config)
    } else {
      const server = command === 'dev' ? await createServer(config) : await preview(config)
      servers.push(server)
      if (command === 'dev') await server.listen()
      server.printUrls()
      if (!all) server.bindCLIShortcuts({ print: true })
    }
  }
  if (all && servers.length) {
    process.once('SIGINT', closeServers)
    process.once('SIGTERM', closeServers)
  }
} catch (error) {
  await closeServers()
  console.error(error.message)
  process.exitCode = 1
}
