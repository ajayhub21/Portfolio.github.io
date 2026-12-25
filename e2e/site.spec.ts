import { expect, test, type Page } from '@playwright/test'

/**
 * Record what the contact section announces. The message shows for only two seconds, which a busy
 * computer can miss when it checks the page now and then.
 */
async function recordAnnouncements(page: Page) {
  await page.evaluate(() => {
    const status = document.querySelector('#contact [role="status"]')!
    const heard: string[] = []
    ;(window as unknown as { __heard: string[] }).__heard = heard
    new MutationObserver(() => {
      if (status.textContent) heard.push(status.textContent)
    }).observe(status, { childList: true, characterData: true, subtree: true })
  })
  return () => page.evaluate(() => (window as unknown as { __heard: string[] }).__heard)
}

test.beforeEach(async ({ page }) => {
  await page.goto('./')
})

test('hero shows the headline and main actions', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Hi, I’m Ajay. I build React apps.',
  )
  await expect(page.getByRole('link', { name: 'View Projects' })).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'Resume' }).first()).toHaveAttribute('href', /\.pdf$/)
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
  const heard = await recordAnnouncements(page)
  await button.click()

  await expect.poll(heard).toEqual(['Email address copied to clipboard.'])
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
  const heard = await recordAnnouncements(page)
  await button.click()

  await expect.poll(heard).toEqual(['Email address copied to clipboard.'])
  const copied = await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied)
  expect(copied.join('')).toContain('@')
})

test('theme toggle switches between light and dark', async ({ page }) => {
  const html = page.locator('html')
  const before = await html.getAttribute('data-theme')
  await page.getByRole('button', { name: /Switch to (light|dark) theme/ }).click()
  await expect(html).not.toHaveAttribute('data-theme', before ?? '')
})

test('the animated Ajay offers a question, answers it and reacts', async ({ page }) => {
  const offer = page.getByRole('button', { name: 'Want to know my main stack?' })
  // Sections above grow as they load, so keep heading for Skills until the page has settled there.
  await expect(async () => {
    await page.evaluate(() => document.getElementById('skills')?.scrollIntoView({ block: 'center' }))
    await expect(offer).toBeVisible({ timeout: 4000 })
  }).toPass({ timeout: 40_000 })
  await offer.click()

  const chat = page.getByRole('dialog', { name: 'Ajay' })
  const ajay = chat.locator('[data-mood]')
  await expect(chat.getByRole('log')).toContainText('Redux Toolkit')
  await expect(ajay).toHaveAttribute('data-mood', 'explain')

  const input = chat.getByRole('textbox', { name: 'Ask Ajay a question' })
  await input.fill('Do you play crickt?')
  await expect(ajay).toHaveAttribute('data-mood', 'listen')
  // He only thinks for a moment, so note every mood as it happens instead of trying to catch it.
  await ajay.evaluate((el: HTMLElement) => {
    const moods: (string | undefined)[] = []
    new MutationObserver(() => moods.push(el.dataset.mood)).observe(el, { attributeFilter: ['data-mood'] })
    Object.assign(window, { moods })
  })
  await input.press('Enter')
  await expect(chat.getByRole('log')).toContainText('badminton')
  expect(await page.evaluate(() => (window as unknown as { moods: string[] }).moods)).toContain('think')
  await expect(ajay).toHaveAttribute('data-mood', 'smile')

  await input.fill('qwerty zxcv')
  await input.press('Enter')
  await expect(ajay).toHaveAttribute('data-mood', 'unsure')
  await expect(chat.getByRole('link', { name: 'Email me' }).last()).toHaveAttribute('href', /^mailto:/)

  await chat.getByRole('button', { name: 'Say hi to the animated Ajay' }).click()
  await expect(ajay).toHaveAttribute('data-mood', 'surprised')

  await page.keyboard.press('Escape')
  await expect(chat).toBeHidden()
  await expect(page.getByRole('button', { name: /^Ask me/ })).toBeFocused()
})

test('a menu link lands on its section', async ({ page, isMobile }) => {
  if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('link', { name: 'Skills', exact: true }).first().click()
  await expect
    .poll(() => page.evaluate(() => Math.abs((document.getElementById('skills')?.getBoundingClientRect().top ?? 1e4))), {
      timeout: 10_000,
    })
    .toBeLessThan(40)
})

test('dismissing the speech bubble keeps it away', async ({ page }) => {
  await page.evaluate(() => document.getElementById('skills')?.scrollIntoView({ block: 'center' }))
  await page.getByRole('button', { name: 'Dismiss chat suggestions' }).click()
  await page.evaluate(() => document.getElementById('contact')?.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(2000)
  await expect(page.getByRole('button', { name: 'Dismiss chat suggestions' })).toHaveCount(0)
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

test('a project opens its full story and gives focus back', async ({ page }) => {
  const open = page.getByRole('button', { name: 'How it works: Airline Ground Operations Platform' })
  await open.click()
  const panel = page.getByRole('dialog', { name: 'Airline Ground Operations Platform' })
  await expect(panel.getByText('Problem')).toBeVisible()
  await expect(panel.getByText('My part')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(open).toBeFocused()
})

test('the page never scrolls sideways', async ({ page }) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
})

test('with reduced motion every stop still shows its words and its island', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await expect(page.locator('canvas[data-engine][data-ready]')).toBeAttached({ timeout: 30_000 })
  for (const step of await page.locator('[data-stop]').all()) {
    await step.evaluate((el) => el.scrollIntoView())
    await expect(step.getByRole('heading').first()).toBeInViewport()
    await expect(step.locator('[data-fade]')).toHaveCSS('opacity', '1')
  }
})

test('if the chat cannot load, the page stays and says so', async ({ page }) => {
  await page.route('**/assets/AssistantPanel-*.js', (route) => route.abort())
  const ask = page.getByRole('button', { name: /^Ask me/ })
  await page.evaluate(() => document.getElementById('about')?.scrollIntoView())
  await ask.click()
  await expect(page.getByText('The chat didn’t load.')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toBeAttached()

  await page.unroute('**/assets/AssistantPanel-*.js')
  await ask.click()
  await expect(page.getByRole('dialog', { name: 'Ajay' })).toBeVisible()
})

test('a page left open during an update refreshes itself and opens the chat', async ({ page, baseURL }) => {
  // The old chat file is gone, and the site now serves a page with different scripts.
  let refreshed = false
  await page.route('**/assets/AssistantPanel-*.js', (route) => (refreshed ? route.continue() : route.fulfill({ status: 404 })))
  await page.route(baseURL!, async (route) => {
    if (route.request().resourceType() !== 'fetch') return route.continue()
    refreshed = true
    await route.fulfill({ contentType: 'text/html', body: '<script type="module" src="/new.js"></script>' })
  })
  await page.evaluate(() => document.getElementById('about')?.scrollIntoView())
  await page.getByRole('button', { name: /^Ask me/ }).click()
  await expect(page.getByRole('dialog', { name: 'Ajay' })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('heading', { level: 1 })).toBeAttached()
})

test('a click on the sea throws a stone, a click on words does not', async ({ page }) => {
  const sea = page.locator('canvas[data-engine][data-ready]')
  await expect(sea).toBeAttached({ timeout: 30_000 })
  await page.evaluate(() => document.getElementById('about')?.scrollIntoView())
  await page.waitForTimeout(2500)
  await page.getByRole('heading', { name: 'I make complex work feel simple.' }).click()
  await expect(sea).not.toHaveAttribute('data-stones')
  const { width, height } = page.viewportSize()!
  await page.mouse.click(width * 0.5, height * (width > height ? 0.8 : 0.52))
  await expect(sea).toHaveAttribute('data-stones', '1')
})

test('the footer is readable and nothing covers its links', async ({ page }) => {
  await page.goto('./')
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
  const footer = page.getByRole('contentinfo')
  await expect(footer).toBeInViewport()
  expect(await footer.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
  // Long enough for the chat to make its suggestion.
  await page.waitForTimeout(2500)
  const covered = await footer.getByRole('link').evaluateAll((links) =>
    links
      .filter((link) => {
        const box = link.getBoundingClientRect()
        return !link.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))
      })
      .map((link) => link.textContent),
  )
  expect(covered).toEqual([])
})
