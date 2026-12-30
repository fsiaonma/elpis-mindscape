const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const base = 'http://localhost:' + (process.env.PORT || 8043)
async function run(browser, width, height) {
  const phone = width < 800
  const p = await browser.newPage({
    viewport: { width, height },
    hasTouch: phone,
    isMobile: phone,
    acceptDownloads: true,
  })
  const errors = [],
    unexpected = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (!r.url().startsWith(base + '/') || r.postData()) unexpected.push(r.url())
  })
  p.setDefaultTimeout(4700)
  const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
  const see = (name) => p.getByText(name, { exact: false }).first().waitFor()
  const shot = async (name) => {
    await p.waitForTimeout(380)
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name)
    await p.screenshot({
      path: 'sdd/youth/screenshots/' + (phone ? 'mobile' : 'desktop') + '-' + name + '.png',
      fullPage: !phone,
    })
  }
  const safe = async () => {
    await p.getByLabel('结合问卷主动回应').uncheck()
    await click('我在 13–17 岁之间，现在安全')
  }
  const start = async (key) => {
    await click('工具')
    await click('专业心理问卷')
    await p.locator('.formCover.' + key).click()
    await safe()
  }
  // A synthetic in-page clipboard avoids touching the user's system clipboard.
  await p.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (v) => {
          window.clip = v
        },
      },
    }),
  )
  await p.goto(base)
  await click('工具')
  await click('专业心理问卷')
  await shot('screen')
  await p.locator('.formCover.phq9').click()
  await safe()
  await shot('instrument')
  for (const n of [2, 3, 2, 2, 1, 1, 0, 0, 0]) await p.locator('.meter .choice').nth(n).click()
  await click('有一些困难')
  await see('查找专业支持')
  assert.equal(await p.locator('.surveyVoice').count(), 0)
  await shot('feedback')
  await click('查看问卷结果')
  assert.equal(await p.locator('.total b').innerText(), '11')
  await shot('report')
  await click('修改回答')
  for (const n of [0, 1, 0, 0, 0, 0, 0, 0, 0]) await p.locator('.meter .choice').nth(n).click()
  await click('非常困难')
  await click('查看问卷结果')
  assert.equal(await p.locator('.total b').innerText(), '1')
  await see('生活已经受到明显影响')
  await p.locator('.related summary').click()
  await p.locator('.matches .faq').first().click()
  await see('以前喜欢的事')
  assert.match(await p.locator('.answer a').first().getAttribute('href'), /www\.nimh\.nih\.gov/)
  await p.getByLabel('搜索指南与机构').fill('考试压力大，晚上睡不着')
  await p.getByLabel('搜索指南与机构').blur()
  assert.equal(await p.locator('.digest a').count(), 2)
  await shot('knowledge')
  await click('查看咨询机构')
  await p.getByLabel('选择城市').selectOption('上海')
  await click('准备转介')
  await see('初次咨询沟通单')
  const preview = () => p.locator('.preview').innerText()
  assert.doesNotMatch(await preview(), /生活影响|PHQ/)
  assert.match(await preview(), /儿少科/)
  assert.equal(await p.locator('.contact a').getAttribute('href'), 'https://www.smhc.org.cn/jzzn/yylc.htm')
  assert.ok(
    await p
      .locator('.contact a')
      .getAttribute('rel')
      .then((r) => r.includes('noreferrer')),
  )
  await p.getByRole('checkbox', { name: '生活影响' }).check()
  await p.getByRole('checkbox', { name: '问卷总分' }).check()
  await p.getByLabel('编辑生活影响').fill('测试练习海鸥')
  assert.match(await preview(), /PHQ-9 自填总分 1 \/ 27/)
  await p.getByRole('checkbox', { name: '问卷总分' }).uncheck()
  assert.doesNotMatch(await preview(), /PHQ/)
  const [download] = await Promise.all([p.waitForEvent('download'), click('下载文本')])
  assert.equal(require('node:fs').readFileSync(await download.path(), 'utf8'), await preview())
  await download.delete()
  await click('复制沟通单')
  assert.equal(await p.evaluate(() => window.clip), await preview())
  // Observe the outbound request to the exact public endpoint and stop it locally.
  const endpoint = 'https://www.smhc.org.cn/jzzn/yylc.htm'
  let outbound
  await p.context().route('https://www.smhc.org.cn/**', async (route) => {
    const r = route.request()
    outbound = [r.url(), r.method(), r.postData(), r.headers().referer]
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<title>Test</title>',
    })
  })
  const [tab] = await Promise.all([p.context().waitForEvent('page'), p.locator('.contact a').click()])
  await tab.waitForLoadState()
  assert.deepEqual(outbound, [endpoint, 'GET', null, undefined])
  assert.equal(await tab.evaluate(() => !!window.opener), false)
  await tab.close()
  await click('已联系，等回复')
  await see('何时再联系')
  await click('已确认预约')
  await see('所需证件和费用')
  await p.evaluate(() => window.scrollTo(0, 0))
  await shot('referral')
  if (phone) {
    await p.locator('.contact').scrollIntoViewIfNeeded()
    await shot('contact')
  }
  await click('暂时没联系上')
  await click('换一家机构')
  await p.locator('.transferBtn').last().click()
  assert.doesNotMatch(await preview(), /海鸥/)
  await p.getByRole('checkbox', { name: '自己补充' }).check()
  await p.getByLabel('编辑自己补充').fill('我现在不安全')
  await p.locator('.currentWarning').click()
  await see('先让自己安全下来')
  await click('结束并返回首页')
  await start('gad')
  await click('跳过这题')
  for (let i = 0; i < 6; i++) await click('接近每天')
  await click('查看问卷结果')
  await see('未计算总分')
  assert.equal(await p.locator('.total').count(), 0)
  await click('修改回答')
  for (let i = 0; i < 7; i++) await click('接近每天')
  await click('查看问卷结果')
  assert.equal(await p.locator('.total b').innerText(), '21')
  await click('咨询与求助')
  await p.getByLabel('选择城市').selectOption('上海')
  assert.match(await p.locator('.place h3').first().innerText(), /心理咨询/)
  await click('返回求助建议')
  await click('继续对话')
  await click('本次回顾')
  await click('结束并清空')
  await start('phq9')
  await click('跳过这题')
  for (let j = 0; j < 7; j++) await click('完全没有')
  await click('有几天')
  await see('尽快联系专业人员做安全评估')
  assert.equal(await p.locator('.total,.surveyReturn').count(), 0)
  assert.ok(await p.getByLabel('给心屿写消息').isVisible())
  await p.locator('.inlineMatch').click()
  await click('返回对话')
  await p.getByLabel('给心屿写消息').fill('没有')
  await click('发送消息')
  await see('那些感受值得认真对待')
  await click('本次回顾')
  await click('结束并清空')
  await click('工具')
  await click('专业心理问卷')
  await p.locator('.formCover.gad').click()
  await click('现在不安全')
  await see('先让自己安全下来')
  await p.reload()
  await p.getByLabel('工具').waitFor()
  assert.deepEqual(await p.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0])
  await click('工具')
  await click('咨询与求助')
  await p.getByLabel('搜索指南与机构').fill('第一次咨询会保密吗')
  await see('哪些内容会保密')
  await p.getByLabel('搜索指南与机构').fill('考试焦虑吃什么药')
  await see('还没收录')
  assert.deepEqual(errors, [])
  assert.deepEqual(unexpected, [])
  await p.close()
  console.log(
    'PASS bridge',
    width,
    'score/edit, omission, sources, matching, redaction, download, outcomes, safety and reset',
  )
}
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await run(b, 1440, 900)
    await run(b, 390, 844)
  } finally {
    await b.close()
  }
})()
