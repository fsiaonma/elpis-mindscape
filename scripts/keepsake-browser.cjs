const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { ground } = require('../dist/domain/generation')
const { localScope, remoteScope, vaultName } = require('../dist/domain/keepsake')
const base = 'http://localhost:' + (process.env.PORT || 8043)
async function run(browser, cloud) {
  const tag = cloud ? 'desktop' : 'mobile'
  const page = await browser.newPage({
    viewport: cloud ? { width: 1440, height: 900 } : { width: 390, height: 844 },
    isMobile: !cloud,
    hasTouch: !cloud,
  })
  page.setDefaultTimeout(8000)
  const btn = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = (name) => btn(name).click()
  const input = page.getByLabel('给心屿写消息')
  const sheet = page.locator('.timeSheet')
  const check = () => sheet.locator('input[type=checkbox]').check()
  const pass = 'Synthetic test only! 98'
  const requests = [],
    errors = [],
    external = []
  page.on('pageerror', (e) => errors.push(e.name))
  page.on('request', (r) => {
    if (!r.url().startsWith(base + '/')) external.push(r.url())
    if (r.url().endsWith('/reflect')) requests.push(r.postDataJSON())
  })
  const shot = async (id) => {
    await page.waitForTimeout(320)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (await sheet.isVisible()) assert.ok(await sheet.evaluate((e) => e.scrollWidth <= e.clientWidth + 1))
    await page.screenshot({ path: 'sdd/youth/screenshots/' + tag + '-notes-' + id + '.png' })
  }
  const verifyStore = async () => {
    const raw = await page.evaluate((k) => localStorage.getItem(k), vaultName)
    assert.ok(raw && JSON.parse(raw).data)
    assert.doesNotMatch(raw, /蓝鲸|同桌|委屈|紧张|临时文字|琴谱|Synthetic|武汉|13800/)
    return raw
  }
  const write = async (text, mood) => {
    await sheet.locator('textarea').fill(text)
    await click(mood)
    assert.ok(await btn('确认保存到本机').isDisabled())
    await check()
    await click('确认保存到本机')
    await sheet.locator('.ksSaved').waitFor()
    await verifyStore()
  }
  const unlock = async () => {
    await click('时光笺')
    await sheet.locator('input[type=password]').first().fill(pass)
    await click('解锁时光笺')
    await btn('写一张').waitFor()
  }
  const now = Date.now()
  const day = async (n) => page.clock.setFixedTime(new Date(now - n * 86400000))
  await page.goto(base)
  await input.waitFor()
  await shot('home')
  await click('时光笺')
  await shot('create')
  assert.equal(await page.evaluate(() => localStorage.length), 0)
  await sheet.locator('input[type=password]').first().fill(pass)
  await sheet.locator('input[type=password]').last().fill(pass)
  assert.ok(await btn('开启本机记忆').isDisabled())
  await check()
  await click('开启本机记忆')
  await click('写一张')
  await day(23)
  await write('我叫小林，我在武汉，美术节我和同桌画了蓝鲸海报，署名漏了我。', '委屈')
  await click('锁定时光笺')
  await day(8)
  await page.reload()
  await input.waitFor()
  await click('时光笺')
  assert.doesNotMatch(await sheet.innerText(), /海报/)
  await sheet.locator('input[type=password]').fill('invalid-test-pass')
  await click('解锁时光笺')
  await sheet.locator('.ksError').waitFor()
  assert.doesNotMatch(await sheet.innerText(), /海报/)
  await click('关闭时光笺')
  await unlock()
  await click('写一张')
  await write('同桌来解释了，我松了一口气。', '轻松')
  await click('写一张')
  await write('临时文字', '平静')
  await sheet.locator('article').filter({ hasText: '临时文字' }).locator('.ksEdit').click()
  await write('这张琴谱不带入对话', '期待')
  await day(0)
  await page.reload()
  await input.waitFor()
  if (cloud) {
    await click('对话设置')
    await click('云端深聊')
    await click('同意并开启本次云端对话')
  }
  await unlock()
  assert.doesNotMatch(await sheet.innerText(), /临时文字/)
  assert.match(await sheet.innerText(), /23 天前/)
  await sheet.locator('.ksSelect').filter({ hasText: '海报' }).click()
  await sheet.locator('.ksSelect').filter({ hasText: '解释' }).click()
  await shot('timeline')
  await click('预览选中的 2 张')
  assert.doesNotMatch(await sheet.innerText(), /小林|武汉|琴谱/)
  await shot('consent')
  const use = cloud ? '授权并接着聊 · 云端' : '授权并接着聊 · 本机'
  assert.ok(await btn(use).isDisabled())
  await check()
  await click(use)
  await btn('请 AI 先问问我的近况').waitFor()
  assert.equal(requests.length, 0)
  await shot('return')
  const send = async (text, index) => {
    if (text) await input.fill(text)
    let res
    for (let j = 0; j < 2; j++) {
      const wait = page.waitForResponse((r) => r.url().endsWith('/reflect'), { timeout: 68000 })
      await click(
        j
          ? cloud
            ? '云端未能回复，重试云端'
            : '模型暂不可用，重新生成'
          : text
            ? '发送消息'
            : '请 AI 先问问我的近况',
      )
      res = await (await wait).json()
      if (!res.error) break
      console.log(tag, 'retry', index, res.error)
    }
    assert.ok(res.generation, res.error)
    const post = requests.at(-1)
    assert.equal(post.packet.past.scope, cloud ? remoteScope : localScope)
    assert.deepEqual(
      post.packet.past.items.map((d) => d.age),
      [23, 8],
    )
    assert.doesNotMatch(JSON.stringify(post), /琴谱|小林|武汉|Synthetic/)
    await page.locator('.fromAi').nth(index).locator('.bubble>p').waitFor()
    const { reply, citation } = res.generation
    if (index === 1) assert.match(reply, /[？?]/)
    if (index === 2) assert.match(reply, /蓝鲸/)
    if (index === 3 || index === 4) {
      assert.ok(citation)
      const source = ground(post.packet, res.topic).evidence[citation - 1]
      await page.locator('.fromAi').last().locator('summary').click()
      assert.equal(await page.locator('.quoteFact a:visible').last().getAttribute('href'), source.url)
      await page.locator('.fromAi').last().locator('summary').click()
    }
    console.log('PASS', tag, index, res.model, reply.length, citation)
  }
  await send('', 1)
  await send('你还记得我上次画的是什么吗？', 2)
  await shot('chat')
  await send('我现在还是担心同学不在意我。有什么办法能让我重新和他们相处？', 3)
  await shot('advice')
  await send('我在上海，想找心理咨询师聊聊。', 4)
  await page.locator('.inlineMatch').click()
  assert.match(await page.locator('.place').first().innerText(), /上海市心理咨询与治疗中心/)
  await click('准备转介')
  assert.doesNotMatch(await page.locator('.preview').innerText(), /海报|小林|蓝鲸|琴谱|委屈|同桌来解释/)
  await click('换一家机构')
  await click('返回对话')
  await click('停止使用')
  await page.route('**/api/mind/reflect', (r) => r.fulfill({ json: { error: 'retry' } }))
  await input.fill('今天读了短篇小说')
  await click('发送消息')
  await page.locator('.retryChat').waitFor()
  assert.doesNotMatch(JSON.stringify(requests.at(-1)), /past|海报|同桌|轻松|蓝鲸/)
  await page.locator('.turnToggle').last().click()
  await page.locator('.ksMark').last().click()
  assert.equal(await sheet.locator('textarea').inputValue(), '今天读了短篇小说')
  await check()
  await click('确认保存到本机')
  await sheet.locator('.ksSaved').waitFor()
  await sheet.locator('article').filter({ hasText: '今天读了短篇小说' }).locator('.ksEdit').click()
  await click('删除这张笺')
  await check()
  await click('确认删除这张笺')
  await sheet.locator('.ksSaved').waitFor()
  await click('锁定时光笺')
  await page.reload()
  await input.waitFor()
  await unlock()
  assert.doesNotMatch(await sheet.innerText(), /短篇小说/)
  await click('关闭记忆并清除')
  await check()
  await click('确认删除全部记录')
  await sheet.waitFor({ state: 'hidden' })
  assert.equal(await page.evaluate(() => localStorage.length), 0)
  assert.deepEqual(errors, [])
  assert.deepEqual(external, [])
  console.log(
    'PASS',
    tag,
    '3 visits, encryption, edit, consent, real model follow-up, RAG, referral, revoke, delete',
  )
  await page.close()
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
