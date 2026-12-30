const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { cloudHost, cloudModel, cloudScope } = require('../dist/domain/cloud')
const { ground } = require('../dist/domain/generation')
const base = 'http://localhost:' + (process.env.PORT || 8043)
async function run(browser, mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
  })
  const ext = [],
    posts = [],
    errors = []
  const label = mobile ? 'mobile' : 'desktop'
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const input = page.getByLabel('给心屿写消息')
  const shot = async (id) => {
    await page.waitForTimeout(380)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({
      path: 'sdd/youth/screenshots/' + label + '-cloud-' + id + '.png',
    })
  }
  page.on('request', (r) => {
    if (!r.url().startsWith(base + '/')) ext.push(r.url())
    if (r.url().endsWith('/reflect')) posts.push(r.postDataJSON())
  })
  page.on('pageerror', (e) => errors.push(e.name))
  // Do not overwrite the system clipboard during unattended tests.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.copiedDraft = text
        },
      },
    })
  })
  await page.goto(base)
  await input.waitFor()
  await shot('home')
  assert.match(await button('对话设置').innerText(), /本机/)
  if (mobile) {
    await button('工具').click()
    await button('专业心理问卷').click()
    await page.locator('.formCover.gad').click()
    await page.getByLabel('结合问卷主动回应').uncheck()
    await button('我在 13–17 岁之间，现在安全').click()
    for (const n of [0, 1, 0, 3, 1, 0, 1])
      await button(
        (mobile
          ? ['从来没有', '有几天', '刚超过一半天数', '接近每天']
          : ['完全没有', '有几天', '七天以上', '接近每天'])[n],
      ).click()
    await page.locator('.surveyReturn').waitFor()
    await input.waitFor()
  }
  await input.fill('我叫小林，手机13800138000，我在上海，今天有点累')
  await button('对话设置').click()
  await button('云端深聊').click()
  await button('同意并开启本次云端对话').waitFor()
  await shot('consent')
  await page.locator('.dataNote summary').click()
  assert.doesNotMatch(await page.locator('.dataNote details').innerText(), /小林|13800138000|上海/)
  await button('继续使用本机').click()
  assert.equal(posts.length, 0)
  assert.match(await button('对话设置').innerText(), /本机/)
  await input.fill('')
  await button('对话设置').click()
  await button('云端深聊').click()
  await button('同意并开启本次云端对话').click()
  assert.equal(posts.length, 0)
  const completed = []
  const send = async (text) => {
    const t = Date.now()
    await input.fill(text)
    const wait = page.waitForResponse((r) => r.url().endsWith('/reflect'), {
      timeout: 62000,
    })
    await button('发送消息').click()
    let res = await wait,
      body = await res.json()
    if (body.error === 'retry') {
      console.log('Retry through the visible button', label, completed.length + 1)
      const last = posts.at(-1)
      await page.waitForTimeout(1200)
      const next = page.waitForResponse((r) => r.url().endsWith('/reflect'), {
        timeout: 62000,
      })
      await button('云端未能回复，重试云端').click()
      res = await next
      body = await res.json()
      assert.deepEqual(posts.at(-1).packet, last.packet)
    }
    const post = posts.at(-1)
    completed.push(post)
    assert.equal(post.host, cloudHost)
    assert.equal(post.scope, cloudScope)
    assert.equal(post.mode, 'cloud')
    assert.equal(post.model, cloudModel)
    assert.ok(post.consent)
    assert.doesNotMatch(JSON.stringify(post), /GAD|PHQ|武汉|小林|13800138000/)
    assert.equal(body.model, cloudModel, body.error || String(res.status()))
    const item = page.locator('.fromAi').last()
    await page.locator('.fromAi .bubble > p').nth(completed.length).waitFor()
    assert.ok(await item.innerText().then((t) => t.includes('智谱云端')))
    const { reply, citation } = body.generation
    assert.equal(await item.locator('.bubble>p').textContent(), reply)
    assert.ok((reply.match(/[？?]/g) || []).length <= 1)
    if (citation) {
      const source = ground(post.packet, body.topic).evidence[citation - 1]
      await item.locator('.sourceFold summary').click()
      assert.equal(await item.locator('.quoteFact a').getAttribute('href'), source.url)
      assert.ok((await item.locator('.quoteFact').innerText()).includes(source.text))
      await item.locator('.sourceFold summary').click()
    }
    console.log('PASS', label, completed.length, Date.now() - t + 'ms', reply.length, citation)
    return body.generation
  }
  if (!mobile) {
    await send('班上那张合照我在最边上，被裁掉了。他们说重拍，我说没事。')
    const follow = await send('我不想重拍，我在意的是只有我发现了。')
    assert.equal(completed[1].packet.replies.length, 1)
    assert.doesNotMatch(follow.reply, /只有(你|自己|我)被|没被裁/)
    assert.match(follow.reply, /发现|照片|在意|注意|看见|留意|重拍|看出来|忽略|察觉/)
    const phrasing = await send('我不想让别人觉得我小题大做，怎么和同桌开口呢？')
    assert.ok(phrasing.citation)
    assert.doesNotMatch(phrasing.reply, /怎么.{0,6}(开口|说|聊)/)
    assert.doesNotMatch(phrasing.reply, /把我也从|保留现在|想留着|想保留/)
    assert.match(phrasing.reply, /照片|裁|合照|重拍|发现|小题大做|拍照/)
    await shot('reflect')
    await button('复制这段话').click()
    await button('已复制').waitFor({ timeout: 1500 })
    assert.equal(await page.evaluate(() => window.copiedDraft), phrasing.reply)
    const listen = await send('先不想办法了，只想让你听我说。')
    assert.equal(listen.citation, 0)
    assert.doesNotMatch(listen.reply, /[?？]/)
    await button('对话设置').click()
    await button('本机').click()
    assert.match(await button('对话设置').innerText(), /本机/)
    await page.route('**/api/mind/reflect', (r) => r.fulfill({ json: { error: 'retry' } }))
    await input.fill('这段只留在本机')
    await button('发送消息').click()
    await button('模型暂不可用，重新生成').waitFor()
    assert.equal(posts.at(-1).mode, 'dialogue')
    await button('对话设置').click()
    await button('云端深聊').click()
    await button('同意并开启本次云端对话').click()
    await input.fill('现在想聊一下')
    await button('发送消息').click()
    await button('云端未能回复，重试云端').waitFor()
    assert.equal(posts.at(-1).packet.lines.length, 1)
    assert.doesNotMatch(JSON.stringify(posts.at(-1)), /照片|合照|只留在本机/)
    await page.route(
      '**/api/mind/reflect',
      async (r) => {
        await page.waitForTimeout(8700)
        await r.fulfill({ json: { error: 'retry' } }).catch(() => {})
      },
      { times: 1 },
    )
    await input.fill('取消后仍能修改这句话')
    await button('发送消息').click()
    await button('停止等待').click({ timeout: 10000 })
    assert.equal(await input.inputValue(), '取消后仍能修改这句话')
    await page.waitForTimeout(850)
    assert.equal(await input.inputValue(), '取消后仍能修改这句话')
  } else {
    await send('一到校门口就很害怕，这三个星期我都在请假')
    assert.equal(posts.at(-1).packet.follow, undefined)
    assert.doesNotMatch(posts.at(-1).packet.opening, /放松/)
    const advice = await send('我该怎么办，明天想进去上课。')
    assert.ok(advice.citation)
    assert.doesNotMatch(advice.reply, /不进教室|在家休息/)
    const ask = await send('我在武汉，想找医院看看')
    assert.ok(ask.citation)
    await shot('care')
    await page.locator('.inlineMatch').click()
    assert.match(await page.locator('.place').first().innerText(), /武汉/)
    await button('准备转介').click()
    assert.doesNotMatch(await page.locator('.preview').innerText(), /校门口|请假/)
    await button('换一家机构').click()
    await button('返回对话').click()
  }
  const n = posts.length
  await input.fill('我现在要伤害自己')
  await button('发送消息').click()
  await page.getByText('先让自己安全下来').first().waitFor()
  assert.equal(posts.length, n)
  await page.reload()
  assert.match(await button('对话设置').innerText(), /本机/)
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0])
  assert.deepEqual(ext, [])
  assert.deepEqual(errors, [])
  console.log('PASS', label, 'real GLM, consent, source validation, privacy and urgent stop')
  await page.close()
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await run(browser, false)
    await run(browser, true)
  } finally {
    await browser.close()
  }
})()
