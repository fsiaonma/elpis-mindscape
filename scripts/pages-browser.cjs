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
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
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
      await p.screenshot({
        animations: 'disabled',
        path: '.test-run/' + (live ? 'public-' : 'local-') + width + '-' + id + '.png',
      })
  }
  const changeLanguage = async (lang) => {
    await p.locator('#language,.demoTools button').click()
    assert.equal(await p.locator('html').getAttribute('lang'), lang)
    assert.equal(new URL(p.url()).search, lang === 'en' ? '?lang=en' : '')
    assert.ok(await p.locator('header').evaluate((el) => el.scrollWidth <= el.clientWidth))
  }
  await p.goto(base)
  assert.equal(await p.locator('html').getAttribute('lang'), 'zh-CN')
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
  const field = p.locator('.writingLine textarea')
  const send = async (message) => {
    await field.fill(message)
    await field.press('Enter')
  }
  const active = async (view) => p.locator('.youth[data-view="' + view + '"]').waitFor()
  const englishView = async (id) => {
    assert.doesNotMatch(await p.locator('main').innerText(), /[\u4e00-\u9fff]/u, id)
    await flow(id)
  }
  await active('home')
  assert.match(await p.title(), /在线体验/)
  await btn('有点累').click()
  assert.match(await field.inputValue(), /有点累/)
  await field.fill('想慢慢说')
  await btn('静一会儿').click()
  await btn('接着写').click()
  assert.equal(await field.inputValue(), '想慢慢说')
  await field.fill('')
  await flow('demo')
  await field.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  await send('被同学欺负')
  await active('chat')
  assert.match(await p.locator('.follow').innerText(), /安全吗/)
  await send('我现在安全了')
  await p.locator('.fromAi').nth(1).waitFor()
  await flow('care')
  await send('我现在不安全')
  await active('safety')
  assert.equal(await p.locator('.fromMe').count(), 0)
  await btn('结束并返回首页').click()
  await btn('工具').click()
  await btn('专业心理问卷').click()
  await p.locator('.formCover.phq9').click()
  await p.locator('.choices .primary').click()
  for (let i = 0; i < 9; i++)
    await p
      .locator('.choice')
      .nth(i === 8 ? 1 : 0)
      .click()
  await active('chat')
  assert.match(await p.locator('.follow').innerText(), /伤害自己/)
  assert.equal(await p.locator('.total').count(), 0)
  await p.reload()
  await active('home')
  await p.locator('.demoTools a').click()
  await p.waitForURL(base)
  await changeLanguage('en')
  assert.deepEqual((await nav.allInnerTexts()).slice(0, 3), ['About', 'Run locally', 'Try demo'])
  await checkElpis()
  await nav.nth(2).click()
  await p.waitForURL(base + 'demo/?lang=en')
  await active('home')
  assert.match(await p.title(), /Interactive demo/)
  await englishView('demo-en')
  await btn('Tired').click()
  await changeLanguage('zh-CN')
  assert.match(await field.inputValue(), /有点累/)
  await changeLanguage('en')
  assert.match(await field.inputValue(), /tired/)
  await field.fill('I feel stressed about exams')
  await field.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  await active('home')
  await field.press('Enter')
  await p.locator('.renewChat').waitFor()
  await field.fill('My own draft')
  await changeLanguage('zh-CN')
  assert.equal(await field.inputValue(), 'My own draft')
  await changeLanguage('en')
  await field.fill('')
  await englishView('chat-en')
  await btn('Tools').click()
  await btn('Questionnaires').click()
  await englishView('forms-en')
  await p.locator('.formCover.gad').click()
  await englishView('intro-en')
  await p.locator('.choices .primary').click()
  for (let i = 0; i < 7; i++) {
    if (i === 2) {
      await changeLanguage('zh-CN')
      await changeLanguage('en')
    }
    assert.match(await p.locator('.meter .caption').innerText(), new RegExp(i + 1 + ' / 7'))
    if (i === 3) await englishView('question-en')
    await p
      .locator('.choice')
      .nth(i === 3 ? 3 : 0)
      .click()
  }
  await p.locator('.surveyVoice').waitFor()
  assert.match(await p.locator('.surveyVoice').innerText(), /relax/i)
  await englishView('feedback-en')
  await send('What can I do?')
  await p.locator('.sourceFold').last().waitFor()
  await p.locator('.sourceFold summary').last().click()
  await englishView('source-en')
  await p.locator('.reportFold').click()
  await active('result')
  assert.equal(await p.locator('.total b').innerText(), '3')
  await p.locator('.reviewAnswers summary').click()
  await englishView('report-en')
  await p.locator('.report .primary').first().click()
  await active('places')
  await p.locator('.pickCity select').first().selectOption({ label: 'Shanghai' })
  await p.locator('.pickCity select').last().selectOption({ label: 'Youth clinic' })
  await p.locator('.faq').first().click()
  await p.locator('.infer').click()
  await p.locator('.aiSelection').waitFor()
  await p.locator('.saveFact').first().click()
  await englishView('guide-en')
  await p.locator('.goNext').click()
  assert.equal(await p.locator('.place').count(), 1)
  await englishView('places-en')
  await p.locator('.transferBtn').click()
  await active('referral')
  for (const box of await p.locator('.fieldRow input').all()) await box.check()
  await p.locator('.fieldRow textarea').last().fill('A note of my own')
  await changeLanguage('zh-CN')
  assert.match(await p.locator('.preview').innerText(), /自填总分 3/)
  await changeLanguage('en')
  assert.match(await p.locator('.preview').innerText(), /A note of my own/)
  assert.match(await p.locator('.preview').innerText(), /GAD-7 score 3/)
  await englishView('referral-en')
  await btn('End and clear').click()
  await active('home')
  await btn('Chat settings').click()
  await btn('Cloud chat').click()
  await btn('Enable simulated cloud chat').click()
  await send('I feel tired')
  await p.locator('.renewChat').waitFor()
  assert.match(await p.locator('.sentBy').last().innerText(), /Cloud demo/)
  await p.reload()
  await active('home')
  await btn('Notes').click()
  const notes = p.locator('dialog.timeSheet')
  for (const box of await notes.locator('[type=password]').all()) await box.fill('fiction-only-2026')
  await notes.locator('[type=checkbox]').check()
  await notes.locator('.primary').click()
  await btn('New note').click()
  await notes.locator('textarea').fill('I painted a lake today.')
  await notes.locator('[type=checkbox]').check()
  await notes.locator('.primary').click()
  await notes.locator('.ksSelect').waitFor()
  assert.doesNotMatch(await notes.innerText(), /[\u4e00-\u9fff]/)
  assert.deepEqual(await p.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0])
  await p.reload()
  await active('home')
  await btn('Notes').click()
  assert.equal(await notes.locator('[type=password]').count(), 2)
  await btn('Close notes').click()
  await send("I'm not safe right now")
  await active('safety')
  await englishView('safety-en')
  await p.locator('.demoTools a').click()
  await p.waitForURL(base + '?lang=en')
  await changeLanguage('zh-CN')
  assert.equal(p.url(), base)
  assert.deepEqual(await p.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0])
  assert.deepEqual(errors, [])
  await p.close()
  console.log(
    'PASS',
    base,
    width,
    height,
    'Chinese default, English toggle, drafts, Elpis link, home, icon, screens, typing, IME, PHQ-9, GAD-7, evidence, handoff, mock cloud, volatile notes, safety, no external requests',
  )
}
;(async () => {
  fs.mkdirSync('.test-run', { recursive: true })
  if (!live) await new Promise((resolve) => serve.listen(0, '127.0.0.1', resolve))
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const base = (live ? 'https://fsiaonma.github.io' : 'http://127.0.0.1:' + serve.address().port) + prefix
    const sizes = [
      [1440, 900],
      [390, 844],
      ...(live
        ? []
        : [
            [320, 650],
            [768, 1024],
            [1024, 720],
          ]),
    ]
    await Promise.all(sizes.map(([w, h]) => test(browser, base, w, h)))
  } finally {
    await browser.close()
  }
})()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => serve.close())
