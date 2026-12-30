const { chromium } = require('playwright-core')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      const p = await browser.newPage({ viewport: { width, height } })
      p.on('pageerror', (err) => console.log('error', err.message))
      await p.goto('http://localhost:8043/view/journal')
      await p.waitForTimeout(700)
      console.log((await p.locator('body').innerText()).slice(0, 120))
      await p.screenshot({ path: '.test-run/home' + width + '.png', fullPage: true })
      await p.locator('.sample').click({ timeout: 3000 })
      await p.screenshot({ path: '.test-run/map' + width + '.png', fullPage: true })
    }
  } finally {
    await browser.close()
  }
})()
