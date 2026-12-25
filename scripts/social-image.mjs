/**
 * The picture shown when the site is shared on LinkedIn, WhatsApp and so on: the voyage's first view
 * with the name on it. Needs the site running (npm run build, npm run preview), then:
 *   node scripts/social-image.mjs
 */
import { chromium } from '@playwright/test'

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.addInitScript(() => localStorage.setItem('portfolio-theme', 'light'))
await page.goto('http://localhost:4173/Portfolio.github.io/')
await page.waitForSelector('canvas[data-engine][data-ready]')
await page.addStyleTag({
  content: `
    header, [class*=dock], [class*=actions], [class*=socials], [class*=sail] { display: none !important }
    [data-stop=top] > div { padding: 0 0 0 64px !important; max-width: none !important }
    [data-stop=top] [data-fade] { width: 460px !important }
    h1 { font-size: 108px !important }
    h1 + p { margin-top: 18px !important; font-size: 41px !important; font-weight: 600; line-height: 1.2 !important; color: var(--text) !important }
    h1 + p small { display: block; margin-top: 14px; font-size: 27px; font-weight: 450; color: var(--text-muted) }
  `,
})
await page.evaluate(() => {
  document.querySelector('h1').textContent = 'Ajay R'
  document.querySelector('h1 + p').innerHTML = 'Frontend Developer<small>React.js and TypeScript</small>'
})
// Time for the headline to fade in and the islands ahead to arrive.
await page.waitForTimeout(4000)
await page.screenshot({ path: 'public/share-voyage.jpg', type: 'jpeg', quality: 88 })
await browser.close()
