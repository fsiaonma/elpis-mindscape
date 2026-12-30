// No substitutions for the browser, API, Elpis, or model. Intercept only the final hospital navigation.
const { chromium } = require('playwright-core')
const { randomUUID } = require('node:crypto')
const assert = require('node:assert/strict')
const { evidenceFor } = require('../dist/domain/evidence')
const base = 'http://localhost:' + (process.env.PORT || 8043)
async function run(b, phone) {
  const page = await b.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: phone,
    hasTouch: phone,
  })
  page.setDefaultTimeout(6200)
  const errors = [],
    posts = [],
    unexpected = []
  const marker = randomUUID().slice(0, 10)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith(base + '/')) unexpected.push(r.url())
    if (r.postData()) posts.push(r.postDataJSON())
  })
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  async function shot(name) {
    await page.waitForTimeout(380)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    await page.screenshot({
      path: 'sdd/youth/screenshots/' + (phone ? 'mobile' : 'desktop') + '-' + name + '.png',
    })
  }
  async function infer(action, id) {
    const start = Date.now()
    const [response] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/api/mind/reflect'), {
        timeout: 37000,
      }),
      action(),
    ])
    const r = await response.json()
    assert.equal(r.model, 'Qwen3-0.6B', r.error)
    assert.equal(r.facts.length, 2)
    const evidence = evidenceFor(id)
    const ids = r.facts.map((f) => evidence.findIndex((e) => e.text === f))
    assert.ok(ids.every((i) => i >= 0) && ids[0] !== ids[1])
    assert.equal(evidence[ids[0]].id, id)
    await page.locator('.aiSelection').waitFor()
    assert.equal(await page.locator('.highlight a').count(), 2)
    assert.deepEqual(posts.at(-1), {
      mode: 'guide',
      id,
      host: 'local:qwen3-0.6b-q8',
      consent: true,
    })
    assert.ok(!JSON.stringify(posts).includes(marker))
    console.log('PASS', phone ? 'mobile' : 'desktop', r.model, id, ids, Date.now() - start, 'ms')
    return r.facts
  }
  await page.goto(base)
  await click('工具')
  await click('专业心理问卷')
  await page.locator(phone ? '.formCover.gad' : '.formCover.phq9').click()
  await page.getByLabel('结合问卷主动回应').uncheck()
  await click('我在 13–17 岁之间，现在安全')
  for (const n of phone ? [1, 3, 2, 0, 1, 1, 1] : [2, 1, 0, 0, 0, 0, 0, 0, 0])
    await click(
      (phone
        ? ['从来没有', '有几天', '刚超过一半天数', '接近每天']
        : ['完全没有', '有几天', '七天以上', '接近每天'])[n],
    )
  if (!phone) await click('非常困难')
  await page.locator('.surveyReturn').waitFor()
  await click('查看问卷结果')
  assert.equal(await page.locator('.total b').innerText(), phone ? '9' : '3')
  assert.deepEqual(posts, [])
  await page.locator('.related summary').click()
  let facts = await infer(() => click('用 AI 摘选相关资料'), phone ? 'worry' : 'mood')
  if (!phone) {
    await page.getByLabel('搜索指南与机构').fill('返校后每天到校门口就不敢去学校 ' + marker)
    await click('一想到上学就害怕，怎么和老师说？')
    facts = await infer(() => click('AI 摘选重点'), 'school')
  }
  await page.locator('.saveFact').first().click()
  await page.locator('.faq[aria-expanded=true]').evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await shot('rag')
  await click('带着资料查看机构')
  await page.getByLabel('选择城市').selectOption(phone ? '南京' : '武汉')
  await page.getByLabel('服务类型').selectOption(phone ? '儿少门诊' : '心理咨询')
  await page.getByText('没有找到相符的机构').waitFor()
  await click('查看本市全部服务')
  await page.getByLabel('服务类型').selectOption(phone ? '心理咨询' : '儿少门诊')
  await page.evaluate(() => scrollTo(0, 0))
  await shot('regional')
  await click('准备转介')
  const preview = () => page.locator('.preview').innerText()
  assert.ok(!(await preview()).includes(facts[0]))
  await page.getByRole('checkbox', { name: '参考资料' }).check()
  if (!phone) await page.getByRole('checkbox', { name: '生活影响' }).check()
  const actual = await preview()
  assert.ok(actual.includes(facts[0]) && !actual.includes(facts[1]) && !actual.includes(marker))
  assert.doesNotMatch(actual, /PHQ|GAD/)
  await page.locator('.preview').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await shot('handoff')
  const expected = phone
    ? 'https://edu.nanjing.gov.cn/xwdt/yw/202409/t20240904_4756973.html'
    : 'https://www.wuhanpsy.com/list_127.html'
  const link = page.locator('.contact a')
  assert.equal(await link.getAttribute('href'), expected)
  let result
  await page.context().route('https://**/*', async (route) => {
    const r = route.request()
    result = [r.url(), r.method(), r.postData(), r.headers().referer]
    await route.fulfill({ status: 200, body: 'test' })
  })
  const [external] = await Promise.all([page.context().waitForEvent('page'), link.click()])
  await external.waitForLoadState()
  assert.deepEqual(result, [expected, 'GET', null, undefined])
  await external.close()
  await click('已联系，等回复')
  await click('结束并清空')
  await click('工具')
  await click('咨询与求助')
  await click('全部指南')
  await page.locator('.shelfFold summary').click()
  await click('关系与安全')
  assert.equal(await page.locator('.guide article').count(), 7)
  await click('查看咨询机构')
  assert.equal(await page.locator('.carried').count(), 0)
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0])
  assert.deepEqual(errors, [])
  assert.deepEqual(unexpected, [])
  assert.equal(posts.length, phone ? 2 : 4)
  console.log(
    'PASS live referral',
    phone ? '南京' : '武汉',
    'quote, export controls, safe official navigation, clear',
  )
  await page.close()
}
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await run(b, false)
    await run(b, true)
  } finally {
    await b.close()
  }
})()
