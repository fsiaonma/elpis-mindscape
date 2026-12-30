const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { ground } = require('../dist/domain/generation')
const { cloudScope, cloudModel } = require('../dist/domain/cloud')
const base = 'http://localhost:' + (process.env.PORT || 8043)
async function run(browser, cloud) {
  const label = cloud ? 'desktop' : 'mobile'
  const page = await browser.newPage({
    viewport: cloud ? { width: 1440, height: 900 } : { width: 390, height: 844 },
    isMobile: !cloud,
    hasTouch: !cloud,
  })
  const input = page.getByLabel('给心屿写消息')
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const ext = [],
    errors = []
  page.on('pageerror', (e) => errors.push(e.name))
  page.on('request', (r) => {
    if (!r.url().startsWith(base + '/')) ext.push(r.url())
  })
  await page.goto(base)
  await input.waitFor()
  const shot = async (key) => {
    await page.waitForTimeout(350)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: 'sdd/youth/screenshots/' + label + '-memory-' + key + '.png' })
  }
  if (cloud) {
    await button('对话设置').click()
    await button('云端深聊').click()
    await button('同意并开启本次云端对话').click()
  }
  const lines = [
    '美术节我画了一张蓝鲸海报，同桌贴出去时漏了我的名字。我还笑着说没事。',
    '我最在意的是大家好像没把我当队友。',
    '当时特别委屈，差点哭了。先听我说就好。',
    '后来我没再去美术教室。',
    '今天她来解释了，我松了口气，可还是有点难过。',
    '你还记得我最开始画的是什么吗？',
    '现在我想听听建议，明天怎么跟同桌开口？',
    '我在上海，想找心理咨询师聊聊同学关系。',
  ]
  async function send(text, i) {
    await input.fill(text)
    let body, packet
    for (let attempt = 0; attempt < 2; attempt++) {
      const wait = page.waitForResponse((r) => r.url().endsWith('/reflect'), { timeout: 65000 })
      await button(
        attempt ? (cloud ? '云端未能回复，重试云端' : '模型暂不可用，重新生成') : '发送消息',
      ).click()
      const r = await wait
      body = await r.json()
      const post = r.request().postDataJSON()
      if (attempt) assert.deepEqual(post.packet, packet)
      packet = post.packet
      if (cloud) assert.equal(post.scope, cloudScope)
      if (body.error !== 'retry') break
      console.log(label, 'retry', i)
    }
    assert.equal(body.model, cloud ? cloudModel : 'Qwen3.5-4B', body.error)
    const { reply, citation } = body.generation
    await page.locator('.fromAi').nth(i).locator('.bubble>p').waitFor()
    assert.equal(await page.locator('.fromAi').last().locator('.bubble>p').textContent(), reply)
    if (i >= 4 && i < 8) assert.ok(packet.earlier?.some((s) => s.includes('蓝鲸')))
    if (i >= 2 && i <= 5) {
      assert.doesNotMatch(reply, /[?？]/)
      assert.equal(citation, 0)
      assert.equal(await page.locator('.inlineMatch').count(), 0)
    }
    if (i === 5) assert.match(reply, /蓝鲸/)
    if (i === 6 || i === 7) {
      assert.ok(citation)
      const source = ground(packet, body.topic).evidence[citation - 1]
      assert.equal(source.id, i === 6 ? 'support' : 'first')
      if (i === 6) {
        assert.match(reply, /海报|名字|队友|美术|蓝鲸|署名/)
        if (!cloud) {
          assert.match(reply, /^“我[^？?]+”$/)
          assert.doesNotMatch(reply, /希望|想让你|能帮我|请你|能不能帮|吗[。！”]/)
        }
      }
      const summary = page.locator('.fromAi').last().locator('.sourceFold summary')
      await summary.click()
      assert.equal(await page.locator('.quoteFact a:visible').getAttribute('href'), source.url)
      await summary.click()
    }
    if (i === 8) assert.doesNotMatch(JSON.stringify(packet), /海报|队友|同桌|蓝鲸|咨询师/)
    console.log('PASS', label, i + 1, reply.length, citation, packet.earlier?.length || 0)
  }
  for (const [i, text] of lines.entries()) {
    await send(text, i)
    if (i === 4) {
      await shot('change')
      await button('本次回顾').click()
      await shot('review')
      const review = page.locator('.reviewSheet')
      await review.locator('summary').click()
      assert.match(await review.locator('details').innerText(), /蓝鲸/)
      await review.locator('.memoryPath button').first().click()
      assert.ok(
        await page
          .locator('[data-turn="0"]')
          .evaluate(
            (el) => el.getBoundingClientRect().top >= 0 && el.getBoundingClientRect().bottom <= innerHeight,
          ),
      )
    }
    if (i === 5) await shot('recall')
    if (i === 6) await shot('advice')
  }
  await page.locator('.inlineMatch').click()
  assert.match(await page.locator('.place').first().innerText(), /上海市心理咨询与治疗中心/)
  await button('准备转介').click()
  assert.doesNotMatch(await page.locator('.preview').innerText(), /美术节|海报|蓝鲸|同桌/)
  await button('换一家机构').click()
  await button('返回对话').click()
  await button('本次回顾').click()
  await button('从下一句重新聊').click()
  await button('确认重新开始').click()
  await page.getByText('从这里重新聊 · 已放下前面的对话').waitFor()
  assert.equal(await page.locator('.inlineMatch').count(), 0)
  await send('想聊一下明天的英语考试', 8)
  await page.reload()
  await input.waitFor()
  assert.equal(await input.inputValue(), '')
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0])
  assert.deepEqual(errors, [])
  assert.deepEqual(ext, [])
  await page.close()
  console.log('PASS', label, 'recall, jump, advice, referral, context boundary, reload')
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    if (!process.argv.includes('--local')) await run(browser, true)
    if (!process.argv.includes('--cloud')) await run(browser, false)
  } finally {
    await browser.close()
  }
})()
