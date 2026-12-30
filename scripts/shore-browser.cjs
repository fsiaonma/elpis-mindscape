const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const base = 'http://localhost:' + (process.env.PORT || 8043)

async function run(browser, width, height) {
  const small = width <= 440
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: small,
    isMobile: small,
    reducedMotion: width === 320 ? 'reduce' : 'no-preference',
  })
  const errors = [],
    requests = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (r.method() !== 'GET' || !r.url().startsWith(base + '/')) requests.push(r.url())
  })
  page.setDefaultTimeout(4500)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const input = page.getByLabel('给心屿写消息')
  const shot = async (name) => {
    await page.screenshot({
      path: 'sdd/youth/screenshots/shore-' + width + '-' + name + '.png',
      animations: 'disabled',
    })
  }
  await page.goto(base)
  await button('静一会儿').waitFor()
  await page.waitForLoadState('networkidle')
  await shot('home')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (height >= 600)
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1))
  await button('有点累').click()
  assert.match(await input.inputValue(), /有点累/)
  assert.equal(await button('有点累').getAttribute('aria-pressed'), 'true')
  await button('心里很乱').click()
  assert.match(await input.inputValue(), /有点乱/)
  if (width === 390) await shot('draft')
  await button('心里很乱').click()
  assert.equal(await input.inputValue(), '')
  await button('挺开心的').click()
  assert.match(await input.inputValue(), /开心/)
  await input.fill('我想再等一会儿')
  assert.equal(await button('有点累').count(), 0)
  await button('静一会儿').click()
  assert.equal(await input.count(), 0)
  assert.ok(await button('紧急求助').isVisible())
  await button('轻点湖面，泛起涟漪').click({ position: { x: width * 0.25, y: height * 0.32 } })
  assert.equal(await page.locator('.water span').count(), 1)
  if (width === 320)
    assert.equal(await page.locator('.arrival').evaluate((e) => e.getAnimations({ subtree: true }).length), 0)
  if (width === 390) await shot('pause')
  await button('接着写').click()
  assert.equal(await input.inputValue(), '我想再等一会儿')
  await input.fill('')
  await button('静一会儿').click()
  await page.keyboard.press('Escape')
  await input.waitFor()
  await button('静一会儿').click()
  await button('紧急求助').click()
  await page.locator('.safety').first().waitFor()
  await button('结束并返回首页').click()
  assert.equal(await input.inputValue(), '')
  if (height >= 600) {
    await button('带我开始').click()
    await button('在湖边坐一会儿').waitFor()
    await shot('guided')
    await input.fill('还有一句我没说完')
    await button('在湖边坐一会儿').click()
    assert.ok(!(await input.isVisible()))
    assert.ok(await button('紧急求助').isVisible())
    await button('回到对话').click()
    assert.equal(await input.inputValue(), '还有一句我没说完')
    await input.fill('我现在不安全')
    await button('发送消息').click()
    await page.locator('.safety').first().waitFor()
  }
  assert.deepEqual(requests, [])
  assert.deepEqual(errors, [])
  await page.close()
  console.log('PASS shore', width, height)
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const [w, h] of [
      [390, 844],
      [1440, 900],
      [320, 640],
      [820, 720],
      [375, 667],
      [844, 390],
    ])
      await run(browser, w, h)
  } finally {
    await browser.close()
  }
})()
