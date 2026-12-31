import { expect, test, type Page } from '@playwright/test'
import { createServer, preview, type PreviewServer, type ViteDevServer } from 'vite'
import { publicSites, resolveSite } from '../scripts/sites.mjs'
import { siteConfig } from '../vite.config.mjs'
import collections from '../shared/config/collections.json' with { type: 'json' }

const servers: (PreviewServer | ViteDevServer)[] = []
const dev = process.env.TEST_DEV === '1'
const url = (port = 5173) => 'http://127.0.0.1:' + (dev ? port : port - 1000) + '/'

test.beforeAll(async () => {
  for (const args of publicSites) {
    const config = siteConfig(resolveSite(args))
    const host = '127.0.0.1'
    servers.push(
      dev
        ? await (
            await createServer({ ...config, configFile: false, server: { ...config.server, host } })
          ).listen()
        : await preview({ ...config, configFile: false, preview: { ...config.preview, host } }),
    )
  }
})
test.afterAll(async () => {
  await Promise.all(servers.map((server) => server.close()))
})

test('published navigation uses HTTPS subdomains', async ({ page }) => {
  test.skip(dev, 'Production URL mapping')
  // Serve local files behind mock production URLs without resolving any public DNS.
  const origins = new Map([
    ['chooseforever.ph', url()],
    ...Object.values(collections).map((site) => [site.hostname, url(site.port)] as const),
  ])
  await page.route('**/*', async (route) => {
    const target = new URL(route.request().url())
    const origin = origins.get(target.hostname)
    if (!origin) return route.abort()
    const response = await page.request.get(new URL(target.pathname, origin).href)
    await route.fulfill({ response })
  })
  await page.goto('https://chooseforever.ph/')
  for (const [id, { title }] of Object.entries(collections)) {
    await expect(page.getByRole('link', { name: new RegExp(title) })).toHaveAttribute(
      'href',
      'https://' + id + '.chooseforever.ph/',
    )
  }
  await page.getByRole('link', { name: /Debut/ }).click()
  await page.locator('#jump').click()
  await expect(page.getByRole('link', { name: 'All collections' })).toHaveAttribute(
    'href',
    'https://chooseforever.ph/#collections',
  )
})

async function checkPage(page: Page) {
  await page.evaluate(() => document.fonts.ready)
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBe(true)
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.images].every((image) => image.naturalWidth > 0 || image.loading === 'lazy'),
      ),
    )
    .toBe(true)
}

for (const [width, height, columns] of [
  [1440, 900, 3],
  [768, 960, 2],
  [390, 844, 1],
]) {
  test.describe('catalogue at ' + width, () => {
    test.use({ viewport: { width, height }, hasTouch: width === 390 })
    test('collection layout and round trips', async ({ page }) => {
      const failures: string[] = []
      page.on('pageerror', (e) => failures.push(e.message))
      page.on('response', (response) => {
        if (response.status() >= 400) failures.push(response.url())
      })
      await page.goto(url())
      await checkPage(page)
      await page.getByRole('link', { name: 'How it works' }).click()
      await expect(page.locator('#how-it-works')).toBeInViewport()
      await page.getByRole('link', { name: 'Back to top' }).click()
      await page.getByRole('link', { name: 'Explore collections' }).click()
      await expect(page.locator('#collections')).toBeInViewport()
      await expect(page.locator('.collection')).toHaveCount(6)
      expect(
        await page
          .locator('.grid')
          .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length),
      ).toBe(columns)
      for (const { title, port, available } of Object.values(collections)) {
        const link = page.getByRole('link', { name: new RegExp(title) })
        await expect(link).toHaveAttribute('href', url(port))
        if (available) continue
        await link.scrollIntoViewIfNeeded()
        await expect
          .poll(() => link.locator('img').evaluate((img) => (img as HTMLImageElement).naturalWidth))
          .toBeGreaterThan(0)
        if (width === 390) await link.tap()
        else await link.click()
        await expect(page).toHaveURL(url(port))
        if (
          port === collections.debut.port ||
          port === collections.baby.port ||
          port === collections.baptism.port ||
          port === collections.corporate.port
        ) {
          // Local review build, still unlisted for public launch.
          await expect(page.locator('#break')).toHaveAccessibleName(
            port === collections.debut.port
              ? /Untie the ribbon/
              : port === collections.corporate.port
                ? /Clip your pass/
                : port === collections.baptism.port
                  ? /Touch the dewdrop/
                  : /Wind the mobile/,
          )
          await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex')
          await page.locator('#jump').click()
          await page.getByRole('link', { name: 'All collections' }).click()
          await expect(page).toHaveURL(url() + '#collections')
          continue
        }
        await expect(page.getByRole('heading', { name: title })).toBeVisible()
        await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex')
        await checkPage(page)
        await page.getByRole('link', { name: 'Back to all collections' }).click()
        await expect(page).toHaveURL(url() + '#collections')
        await expect(page.locator('#collection-heading')).toBeInViewport()
      }
      expect(failures).toEqual([])
    })
    if (width !== 768)
      test('Vows menu returns to the catalogue', async ({ page }) => {
        await page.addInitScript(() =>
          Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
        )
        await page.goto(url())
        await page.getByRole('link', { name: /Weddings/ }).click()
        await expect(page).toHaveURL(url(collections.weddings.port))
        await page.locator('#jump').click()
        const back = page.getByRole('link', { name: 'All collections' })
        await expect(back).toBeInViewport()
        if (width === 390) await back.tap()
        else await back.press('Enter')
        await expect(page).toHaveURL(url() + '#collections')
        await expect(page.locator('#collection-heading')).toBeInViewport()
      })
  })
}

for (const [id, port] of [
  ['landing', 5173] as const,
  ...Object.entries(collections)
    .filter(
      ([id, item]) =>
        !item.available &&
        id !== 'debut' &&
        id !== 'baby' &&
        id !== 'baptism' &&
        id !== 'corporate',
    )
    .map(([key, item]) => [key, item.port] as const),
]) {
  test(id + ' cold load stays isolated and within budget', async ({ page }) => {
    const requests: string[] = []
    page.on('request', (req) => requests.push(req.url()))
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(url(port))
    await checkPage(page)
    await page.evaluate(async () =>
      Promise.all(
        [...document.images].map((img) => {
          img.loading = 'eager'
          return img.decode()
        }),
      ),
    )
    expect(
      requests.filter(
        (request) =>
          !request.startsWith(url(port)) || /three[-.]|chapel\.js|sky\.png|\/world-/.test(request),
      ),
    ).toEqual([])
    if (!dev) {
      const bytes = await page.evaluate(() =>
        [
          ...performance.getEntriesByType('navigation'),
          ...performance.getEntriesByType('resource'),
        ].reduce((sum, entry) => sum + (entry as PerformanceResourceTiming).transferSize, 0),
      )
      console.log(id, bytes, 'bytes')
      expect(bytes).toBeGreaterThan(0)
      expect(bytes).toBeLessThan(id === 'landing' ? 1000000 : 500000)
    }
  })
}
