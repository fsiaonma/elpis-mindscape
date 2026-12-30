const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const base = 'http://localhost:' + (process.env.PORT || 8043)
async function run(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    reducedMotion: width === 320 ? 'reduce' : 'no-preference',
    hasTouch: width <= 800,
    isMobile: width <= 800,
  })
  const errors = [],
    posts = []
  page.setDefaultTimeout(4200)
  page.on('pageerror', (e) => errors.push(e.name))
  page.on('request', (r) => {
    if (r.method() === 'POST') posts.push(r.url())
  })
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = (name) => button(name).click()
  const input = page.getByLabel('给心屿写消息')
  const shot = async (name) => {
    await page.waitForTimeout(670)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (width === 1440 || width === 390)
      await page.screenshot({
        path: 'sdd/youth/screenshots/' + (width === 1440 ? 'desktop' : 'mobile') + '-entry-' + name + '.png',
      })
  }
  await page.goto(base)
  await input.waitFor()
  assert.equal(await page.locator('nav').count(), 0)
  assert.equal(await button('专业心理问卷').count(), 0)
  assert.ok(await button('紧急求助').isVisible())
  if (width === 320) {
    assert.equal(
      await page.locator('.arrival').evaluate((el) => el.getAnimations({ subtree: true }).length),
      0,
    )
  }
  await shot('home')
  await click('工具')
  assert.deepEqual(
    await page.locator('.toolsSheet .toolList button').evaluateAll((nodes) => nodes.map((n) => n.ariaLabel)),
    ['专业心理问卷', '咨询与求助'],
  )
  await shot('tools')
  await page.keyboard.press('Escape')
  await page.locator('dialog[open]').waitFor({ state: 'hidden' })
  assert.ok(await button('工具').evaluate((e) => document.activeElement === e))
  await input.fill('我今天')
  await input.dispatchEvent('keydown', {
    key: 'Enter',
    code: 'Enter',
    isComposing: true,
  })
  await input.press('Shift+Enter')
  assert.equal(await input.inputValue(), '我今天\n')
  await input.fill('今天有点累')
  const text = await input.inputValue()
  assert.match(text, /今天有点累/)
  assert.equal(posts.length, 0)
  await click('工具')
  await click('咨询与求助')
  await page.getByLabel('搜索指南与机构').fill('PHQ-9')
  await page.getByText('这 9 项记录', { exact: false }).waitFor()
  await click('返回首页')
  assert.equal(await input.inputValue(), text)
  let attempts = 0
  const voice = '你刚才说今天有点累。什么时候最提不起兴趣？'
  await page.route('**/api/mind/reflect', (r) => {
    const packet = r.request().postDataJSON().packet
    if (packet.follow?.stage === 0) {
      assert.deepEqual(packet.lines, [text])
      assert.doesNotMatch(JSON.stringify(packet), /还有一句|score|values|PHQ/)
      if (++attempts === 2)
        return r.fulfill({
          json: {
            model: 'Qwen3.5-4B',
            generation: { reply: voice, citation: 0 },
          },
        })
    }
    return r.fulfill({ json: { error: 'retry' } })
  })
  await click('发送消息')
  await page.locator('.retryChat').waitFor()
  await input.fill('还有一句没说完')
  await click('工具')
  await click('咨询与求助')
  await page.getByLabel('搜索指南与机构').fill('睡眠')
  await page.locator('.guide .faq').first().click()
  await click('查看咨询机构')
  await click('返回对话')
  assert.equal(await input.inputValue(), '还有一句没说完')
  assert.equal(await page.locator('.fromMe .bubble').first().innerText(), text)
  await click('工具')
  await click('专业心理问卷')
  await click('返回对话')
  assert.equal(await input.inputValue(), '还有一句没说完')
  await click('工具')
  await click('专业心理问卷')
  await page.locator('.formCover.phq9').click()
  await click('我在 13–17 岁之间，现在安全')
  await click('有几天')
  for (let j = 0; j < 8; j++) await click('完全没有')
  await click('完全没有困难')
  await click('重新生成问卷回应')
  assert.equal(await page.locator('.surveyVoice').innerText(), voice)
  await click('在湖边坐一会儿')
  assert.equal(await input.isVisible(), false)
  await click('回到对话')
  await page.locator('.surveyReturn').waitFor()
  assert.equal(await input.inputValue(), '还有一句没说完')
  await shot('return')
  assert.equal(await page.locator('header button:visible').count(), 3)
  await click('本次回顾')
  await click('返回问卷与建议')
  await click('继续对话')
  assert.equal(await input.inputValue(), '还有一句没说完')
  assert.equal(posts.length, 6)
  await input.fill('我的问卷结果')
  await click('发送消息')
  await click('继续对话')
  assert.equal(posts.length, 6)
  const submitted = page.waitForRequest((r) => r.url().endsWith('/reflect'))
  await input.fill('放学后，以前想画画，现在不想了')
  await click('发送消息')
  const request = (await submitted).postDataJSON()
  assert.match(request.packet.opening, /提不起兴趣/)
  assert.doesNotMatch(JSON.stringify(request), /PHQ|总分|values|score|完全没有困难|做任何事都觉得沉闷/)
  assert.equal(request.packet.lines[0], text)
  await page.locator('.retryChat').last().waitFor()
  await click('本次回顾')
  await click('结束并清空')
  await input.fill('做一份焦虑问卷')
  await click('发送消息')
  await page.getByText('GAD-7 · 7 题').first().waitFor()
  await click('暂不填写')
  await input.fill('查上海的心理咨询机构')
  await click('发送消息')
  await page.locator('.place').first().waitFor()
  assert.equal(await page.getByLabel('选择城市').inputValue(), '上海')
  assert.equal(await page.getByLabel('服务类型').inputValue(), '心理咨询')
  await shot('lookup')
  await click('返回首页')
  await input.fill('查睡眠指南')
  await click('发送消息')
  assert.equal(await page.getByLabel('搜索指南与机构').inputValue(), '睡眠')
  await click('返回首页')
  await click('对话设置')
  await button('云端深聊').waitFor()
  await click('本机')
  assert.equal(await input.inputValue(), '')
  await click('紧急求助')
  await page.getByText('先让自己安全下来', { exact: true }).first().waitFor()
  assert.equal(await button('工具').count(), 0)
  assert.equal(posts.length, 8)
  assert.deepEqual(errors, [])
  console.log('PASS single composer, tool sheet, Escape, draft and history, urgent exit', width)
  await page.close()
}
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const [w, h] of [
      [1440, 900],
      [390, 844],
      [320, 640],
      [820, 720],
    ])
      await run(b, w, h)
  } finally {
    await b.close()
  }
})()
