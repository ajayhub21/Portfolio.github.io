import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
})

test('hero shows the headline and main actions', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Hi, I’m Ajay. I build React and TypeScript apps for enterprise teams.',
  )
  await expect(page.getByRole('link', { name: 'View Projects' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Download Resume' })).toHaveAttribute('href', /\.pdf$/)
})

test('every image on the page loads, including the sideways photo strip', async ({ page }) => {
  // Scroll section by section, as a visitor would, so anything lazy gets its chance to load.
  for (const section of await page.locator('main > section').all()) {
    await section.scrollIntoViewIfNeeded()
    await page.waitForTimeout(250)
  }
  const photos = page.getByRole('list', { name: 'Personal photos' }).getByRole('img')
  await expect(photos).toHaveCount(8)

  await expect
    .poll(
      () =>
        page.evaluate(() =>
          [...document.images].filter((img) => !(img.complete && img.naturalWidth > 0)).map((img) => img.alt || img.src),
        ),
      { timeout: 10_000 },
    )
    .toEqual([])
})

test('Copy Email puts the address on the clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const button = page.getByRole('button', { name: 'Copy Email' })
  await button.scrollIntoViewIfNeeded()
  await button.click()

  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'copied' })).toBeVisible()
  const email = await page.locator('#contact a[href^="mailto:"]').first().textContent()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(email?.trim())
})

test('Copy Email still works when the Clipboard API is unavailable', async ({ page }) => {
  // Simulate in-app browsers that block navigator.clipboard: the fallback must still copy.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
    ;(window as unknown as { __copied: string[] }).__copied = []
    document.addEventListener('copy', () => {
      ;(window as unknown as { __copied: string[] }).__copied.push(String(document.getSelection()))
    })
  })
  await page.reload()
  const button = page.getByRole('button', { name: 'Copy Email' })
  await button.scrollIntoViewIfNeeded()
  await button.click()

  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  const copied = await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied)
  expect(copied.join('')).toContain('@')
})

test('theme toggle switches between light and dark', async ({ page }) => {
  const html = page.locator('html')
  const before = await html.getAttribute('data-theme')
  await page.getByRole('button', { name: /Switch to (light|dark) theme/ }).click()
  await expect(html).not.toHaveAttribute('data-theme', before ?? '')
})

test('no console errors while scrolling the whole page', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()))
  page.on('pageerror', (err) => errors.push(err.message))
  await page.reload()
  for (const section of await page.locator('main > section').all()) {
    await section.scrollIntoViewIfNeeded()
    await page.waitForTimeout(150)
  }
  expect(errors).toEqual([])
})
