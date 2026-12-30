// Synthetic isolated browser profile. No message is sent to a model.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { lockbox, entry, vaultName } = require('../dist/domain/keepsake')
const base = 'http://localhost:' + (process.env.PORT || 8043)
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const context = await browser.newContext({ viewport: { width: 375, height: 800 } })
    const page = await context.newPage()
    page.setDefaultTimeout(6000)
    const events = []
    context.on('request', (r) => {
      if (r.url().endsWith('/reflect')) events.push(r.postDataJSON())
    })
    await context.route('**/api/mind/reflect', (r) => r.fulfill({ json: { error: 'retry' } }))
    const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
    const sheet = page.locator('.timeSheet')
    const pass = 'synthetic-privacy-2026'
    const key = await lockbox(pass)
    const raw = await key.seal([entry('合成样例小鸟，昨天排练没赶上。', ['委屈'])])
    const stored = () => page.evaluate((name) => localStorage.getItem(name), vaultName)
    const write = () => page.evaluate(([name, value]) => localStorage.setItem(name, value), [vaultName, raw])
    const unlock = async () => {
      await click('时光笺')
      await sheet.locator('input[type=password]').fill(pass)
      await click('解锁时光笺')
      await sheet.locator('.ksSelect').waitFor()
    }
    const join = async () => {
      await unlock()
      await sheet.locator('.ksSelect').click()
      await click('预览选中的 1 张')
      await sheet.locator('input[type=checkbox]').check()
      await click('授权并接着聊 · 本机')
      await page.locator('.usingNotes').waitFor()
    }
    await page.clock.install()
    await page.goto(base)
    await write()
    await join()
    await page.clock.fastForward(601000)
    await page.locator('.usingNotes').waitFor({ state: 'hidden' })
    assert.equal(await stored(), raw)
    await join()
    const second = await context.newPage()
    await second.goto(base)
    await second.evaluate((k) => localStorage.removeItem(k), vaultName)
    await page.locator('.usingNotes').waitFor({ state: 'hidden' })
    assert.equal(await stored(), null)
    await write()
    await join()
    await page.getByLabel('给心屿写消息').fill('换个话题，明天想去公园')
    await click('发送消息')
    await page.locator('.retryChat').waitFor()
    assert.equal(events.length, 1)
    assert.doesNotMatch(JSON.stringify(events[0]), /past|小鸟|排练|委屈/)
    await page.reload()
    await unlock()
    await click('写一张')
    await sheet.locator('textarea').fill('我想伤害自己')
    await sheet.locator('.currentWarning').click()
    await page.getByText('先让自己安全下来', { exact: true }).first().waitFor()
    assert.equal(await stored(), raw)
    assert.equal(events.length, 1)
    console.log(
      'PASS 10-minute idle lock, cross-tab revocation, topic reset, safety interruption without save or model call',
    )
  } finally {
    await browser.close()
  }
})()
