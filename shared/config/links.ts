import collections from './collections.json'

export type Category = keyof typeof collections

export function siteUrl(category?: Category) {
  const site = category ? collections[category] : { hostname: 'chooseforever.ph', port: 5173 }
  const { protocol, hostname, port } = window.location
  if (import.meta.env.DEV || ['localhost', '127.0.0.1', '[::1]'].includes(hostname)) {
    const offset = Number(port) >= 4173 && Number(port) <= 4179 ? 1000 : 0
    return `${protocol}//${hostname}:${site.port - offset}/`
  }
  return `https://${site.hostname}/`
}
