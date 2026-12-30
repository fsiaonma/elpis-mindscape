const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { cloudHost, cloudModel } = require('../dist/domain/cloud')
const base = 'http://localhost:' + (process.env.PORT || 8043)
async function run(browser, mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
  })
  const errors = [],
    posts = []
  page.setDefaultTimeout(5500)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith(base + '/')) errors.push('Unexpected network')
    if (r.postData()) posts.push(r.postDataJSON())
  })
  const input = page.getByLabel('给心屿写消息')
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  const see = (t) => page.getByText(t, { exact: false }).first().waitFor()
  const send = async (text) => {
    await input.fill(text)
    await click('发送消息')
  }
  const real = async (text, topic = 'peer') => {
    const [response] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/reflect'), { timeout: 66000 }),
      send(text),
    ])
    const json = await response.json()
    assert.equal(json.model, 'Qwen3.5-4B', JSON.stringify(json))
    assert.equal(posts.at(-1).packet.support, topic)
    assert.equal(posts.at(-1).mode, 'dialogue')
    assert.doesNotMatch(JSON.stringify(posts), /被同学欺负|现在安全|past"|follow"/)
    await page.locator('.typing').waitFor({ state: 'hidden' })
    assert.match(await page.locator('.sentBy').last().innerText(), /本机千问/)
    return json.generation
  }
  const shot = async (id) => {
    await page.waitForTimeout(600)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({
      path: 'sdd/youth/screenshots/' + (mobile ? 'mobile' : 'desktop') + '-' + id + '.png',
    })
  }
  await page.goto(base)
  await input.fill('我现在不安全')
  await page.locator('.currentWarning').waitFor()
  assert.equal(await input.inputValue(), '我现在不安全')
  await send('被同学欺负')
  await see('你现在安全吗')
  assert.ok(await input.isVisible())
  assert.equal(await page.locator('.inlineMatch,.safety').count(), 0)
  assert.equal(await page.locator('.fromMe .bubble').last().innerText(), '被同学欺负')
  await shot('care')
  await send('我现在安全')
  await see('可以按你的节奏来')
  assert.equal(posts.length, 0)
  if (!mobile) {
    const first = await real('他们把我的画贴到黑板上，大家都笑了，我觉得特别委屈')
    assert.doesNotMatch(first.reply, /[?？]/)
    const answer = await real('我能做点什么保护自己，有什么办法吗？')
    assert.ok(answer.citation)
    assert.equal(posts.at(-1).packet.lines.length, 2)
    const source = page.locator('.careVoice .sourceFold').last()
    await source.locator('summary').click()
    await source.locator('.quoteFact').waitFor()
    await shot('care-rag')
    await real('我在上海，这几周已经不敢去学校了，想预约儿少门诊')
    await page.locator('.inlineMatch').click()
    await see('上海市精神卫生中心')
    await click('返回对话')
  } else {
    await send('不想告诉老师，我怕他们报复')
    await see('开口有顾虑')
    await send('我只想让你听，先别给建议')
    await see('我先听')
    assert.equal(await page.locator('.inlineMatch').count(), 0)
  }
  const count = posts.length
  await input.fill('他们现在还在打我')
  assert.ok(await input.isVisible())
  await click('发送消息')
  await see('先让自己安全下来')
  assert.equal(await page.locator('.fromMe,.writeSpace').count(), 0)
  await click('结束并返回首页')
  await send('我爸打我')
  await see('家里以外')
  await send('不知道')
  await see('不确定也可以')
  assert.ok(await input.isVisible())
  await send('他不让我走')
  await see('先让自己安全下来')
  await click('结束并返回首页')
  await send('我不想活了')
  await see('你此刻有伤害自己')
  await send('没有')
  await see('那些感受值得认真对待')
  await send('但我刚刚吞了很多药')
  await see('先让自己安全下来')
  await click('结束并返回首页')
  await click('工具')
  await click('专业心理问卷')
  await page.locator('.formCover.gad').click()
  await click('我不确定，想先聊聊')
  await see('不确定也可以')
  assert.ok(await input.isVisible())
  assert.equal(posts.length, count)
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0])
  if (!mobile) {
    await page.reload()
    await click('工具')
    await click('专业心理问卷')
    await page.locator('.formCover.phq9').click()
    await click('我在 13–17 岁之间，现在安全')
    for (let i = 0; i < 8; i++) await click('完全没有')
    await click('有几天')
    await see('尽快联系专业人员做安全评估')
    await send('我现在没有这些想法')
    await see('那些感受值得认真对待')
    assert.equal(posts.length, count)
    const detail = '和最好的朋友吵了一架，我们已经两天没说话了，我有点难过'
    await real(detail, 'other')
    assert.deepEqual(posts.at(-1).packet.lines, [detail.normalize('NFKC')])
    assert.doesNotMatch(
      JSON.stringify(posts.at(-1)),
      /PHQ|第九|过去两周|伤害自己|这些想法|distress|values|score|问卷/,
    )
  }
  if (mobile) {
    // Synthetic endpoint. The browser must not send the disclosure or its replies.
    await page.reload()
    await page.route('**/api/mind/session', (r) =>
      r.fulfill({ json: { token: 'synthetic', cloud: { model: cloudModel, host: cloudHost } } }),
    )
    await page.route('**/api/mind/reflect', (r) => r.fulfill({ json: { error: 'protect' } }))
    await click('对话设置')
    await click('云端深聊')
    await click('同意并开启本次云端对话')
    const n = posts.length
    await send('我同桌每天推我')
    await see('你现在安全吗')
    await send('现在安全')
    await see('按你的节奏来')
    await send('我画的松鼠被贴到了黑板上')
    await page.locator('.careVoice').nth(2).waitFor()
    assert.equal(posts.length, n)
    await send('换个话题，我想说说竞赛')
    await page.locator('.careVoice').nth(3).waitFor()
    assert.equal(posts.at(-1).mode, 'cloud')
    assert.doesNotMatch(JSON.stringify(posts.at(-1)), /同桌|松鼠|现在安全|黑板/)
    assert.equal(await page.locator('.fromMe').count(), 4)
    assert.ok(await input.isVisible())
  }
  assert.deepEqual(errors, [])
  await page.close()
  console.log(
    'PASS care',
    mobile ? 'mobile' : 'desktop',
    posts.filter((p) => p.mode === 'dialogue').length,
    'local model replies',
  )
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await run(browser, true)
    await run(browser, false)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
