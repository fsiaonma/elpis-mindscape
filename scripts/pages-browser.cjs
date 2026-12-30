const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const root = path.resolve('dist/pages')
const prefix = '/elpis-mindscape/'
const live = process.argv.includes('--live')
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
}
const serve = http.createServer((req, res) => {
  let p = new URL(req.url, 'http://localhost').pathname
  if (p.endsWith('/')) p += 'index.html'
  const target = path.resolve(root, p.slice(prefix.length))
  if (
    !p.startsWith(prefix) ||
    !target.startsWith(root + path.sep) ||
    !fs.existsSync(target) ||
    !fs.statSync(target).isFile()
  ) {
    res.writeHead(404)
    res.end()
    return
  }
  res.writeHead(200, { 'Content-Type': mime[path.extname(target)] })
  fs.createReadStream(target).pipe(res)
})
async function test(browser, base, width, height) {
  const phone = width <= 760
  const p = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone })
  const errors = []
  p.setDefaultTimeout(live ? 30000 : 5000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  p.on('request', (r) => {
    if (r.method() !== 'GET' || !r.url().startsWith(base)) errors.push(r.method() + ' ' + r.url())
  })
  const btn = (name) => p.getByRole('button', { name }).first()
  const flow = async (id) => {
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      id + ' overflow ' + width,
    )
    if (id && [1440, 390].includes(width))
      await p.screenshot({ path: '.test-run/' + (live ? 'public-' : 'local-') + width + '-' + id + '.png' })
  }
  await p.goto(base)
  const brand = await p.locator('header .brand').innerText()
  assert.match(brand, /心屿/)
  if (!phone) assert.match(brand, /Mindscape/)
  const headline = await p.getByRole('heading', { level: 1 }).innerText()
  assert.match(headline.replace(/\s/g, ''), /心屿.*青少年.*AI心理支持/)
  assert.match(await p.locator('.hero-content p').innerText(), /心理问卷.*梳理情绪.*咨询机构/s)
  assert.ok(await p.locator('link[href$="icon.svg"]').count())
  const icon = await p.request.get(base + 'icon.svg')
  assert.ok(icon.ok())
  assert.match(await icon.text(), /<svg /)
  const checkElpis = async () => {
    const link = p.locator('header a.elpis')
    assert.ok(await link.isVisible())
    assert.equal(await link.getAttribute('href'), 'https://fsiaonma.github.io/elpis/')
    assert.equal(await link.getAttribute('target'), '_blank')
  }
  await checkElpis()
  const nav = p.locator('header nav a:visible')
  assert.deepEqual((await nav.allInnerTexts()).slice(0, 3), ['认识心屿', '本地运行', '在线体验'])
  assert.equal(await nav.nth(2).getAttribute('href'), 'demo/')
  assert.equal(await p.locator('a[href="demo/"]').count(), 3)
  for (const link of await p.locator('a[href="demo/"]').all())
    assert.match(await link.innerText(), /在线体验/)
  assert.ok(await p.locator('header').evaluate((el) => el.scrollWidth <= el.clientWidth))
  await flow('home')
  await p.locator('#about').scrollIntoViewIfNeeded()
  for (const button of await p.locator('[data-art]').all()) {
    await button.click()
    const key = await button.getAttribute('data-art')
    await p.locator('#screen').evaluate((el) => el.decode())
    assert.equal(await p.locator('#screen').getAttribute('src'), key + '.png')
    await flow('')
  }
  await p.locator('header a[href="#start"]').click()
  await p.waitForURL('**/#start')
  assert.match(await p.locator('pre').innerText(), /npm run model:install/)
  await nav.nth(2).click()
  await p.waitForURL('**/demo/')
  await checkElpis()
  assert.match(await p.title(), /在线体验/)
  await p.locator('#stage h2').waitFor()
  const editor = p.getByRole('textbox', { name: '给心屿写消息' })
  const send = btn('发送消息')
  await editor.waitFor()
  assert.ok(await send.isDisabled())
  await flow('demo')
  await editor.fill('   ')
  assert.ok(await send.isDisabled())
  await editor.fill('我现在安全了，但有些委屈')
  await editor.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  assert.equal(await p.locator('#history article').count(), 1)
  await editor.press('Enter')
  await p.getByText('我现在安全了，但有些委屈', { exact: true }).waitFor()
  assert.equal(await p.locator('#counter').innerText(), '02 / 07')
  assert.equal(await editor.inputValue(), '')
  await editor.fill('只想让你听')
  await editor.press('Shift+Enter')
  assert.ok((await editor.inputValue()).includes('\n'))
  await send.click()
  await p.getByText('好，我先听。', { exact: false }).waitFor()
  assert.equal(await p.locator('#history article').count(), 3)
  await flow('typed')
  await editor.fill('<img src=x onerror=alert(1)>')
  await send.click()
  assert.equal(await p.locator('#history .me img').count(), 0)
  assert.equal(await p.locator('#history .me').last().innerText(), '<img src=x onerror=alert(1)>')
  assert.ok(!p.url().includes('?'))
  await btn('上一步').click()
  assert.equal(await p.locator('#history article').count(), 3)
  await btn('重新开始').click()
  await editor.fill('我现在不安全')
  assert.ok(await editor.isVisible())
  await send.click()
  await p.getByRole('alert').waitFor()
  assert.equal(await p.locator('.me').count(), 0)
  await btn('重新开始').click()
  assert.equal(await p.locator('#history article').count(), 1)
  assert.equal(await editor.inputValue(), '')
  const next = () => p.locator('#actions button.primary').click()
  await next()
  await btn('想跟老师说').click()
  await p.getByText('试着找一句开场白').waitFor()
  await btn('上一步').click()
  await next()
  await p.getByText('有些话，说出来就好').waitFor()
  await next()
  await p.locator('summary').last().click()
  assert.ok(await p.locator('details[open]').count())
  await next()
  await p.locator('summary').last().click()
  assert.match(await p.locator('#stage a').getAttribute('href'), /unicef.org/)
  await next()
  assert.match(await p.locator('.clinic a').getAttribute('href'), /smhc.org.cn/)
  await next()
  await p.locator('label').last().click()
  assert.match(await p.locator('.clinic').last().innerText(), /单独聊/)
  await p.locator('label').first().click()
  assert.doesNotMatch(await p.locator('.clinic').last().innerText(), /同伴关系/)
  await flow('slip')
  await btn('重新开始').click()
  assert.equal(await p.locator('#counter').innerText(), '01 / 07')
  assert.deepEqual(await p.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0])
  await p.getByText('返回官网').click()
  await p.waitForURL(base)
  assert.deepEqual(errors, [])
  await p.close()
  console.log(
    'PASS',
    base,
    width,
    height,
    'Elpis link, home, icon, screens, typing, IME, escaping, both story paths, evidence, handoff, reset, no external requests',
  )
}
;(async () => {
  fs.mkdirSync('.test-run', { recursive: true })
  if (!live) await new Promise((resolve) => serve.listen(0, '127.0.0.1', resolve))
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const base = (live ? 'https://fsiaonma.github.io' : 'http://127.0.0.1:' + serve.address().port) + prefix
    for (const [w, h] of [
      [1440, 900],
      [390, 844],
      ...(live
        ? []
        : [
            [320, 650],
            [768, 1024],
            [1024, 720],
          ]),
    ])
      await test(browser, base, w, h)
  } finally {
    await browser.close()
  }
})()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => serve.close())
