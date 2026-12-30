// Full local application stack. Replace only the final, external HTTPS call.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const { serverStart } = require('@fsiaonma/elpis')
const { randomUUID } = require('node:crypto')
const endpoint = 'https://model.invalid/v1/chat/completions'
const marker = randomUUID().slice(0, 8)
const before = '上次看画展的私人记录' + marker
const current = '合成试验' + marker + '，散步经过灯塔，我有些惆怅'
const calls = []
const events = []
const originalFetch = globalThis.fetch
Object.assign(process.env, {
  _ENV: 'production',
  IP: '127.0.0.1',
  PORT: process.env.MINDSCAPE_TEST_PORT || '9043',
  MINDSCAPE_ENDPOINT: endpoint,
  MINDSCAPE_GUIDE_PROVIDER: 'remote',
  MINDSCAPE_API_KEY: 'synthetic-test-key',
  MINDSCAPE_MODEL: 'synthetic-only',
})
globalThis.fetch = async (url, init) => {
  assert.equal(url, endpoint)
  calls.push(JSON.parse(init.body))
  const fields =
    calls.length === 1
      ? { event: '虚构的段落' }
      : calls.length === 2
        ? { event: '散步经过灯塔', feeling: '有些惆怅' }
        : calls.length === 3
          ? { ids: [88], text: '不可信来源' }
          : { ids: [0, 3] }
  return Response.json({ choices: [{ message: { content: JSON.stringify(fields) } }] })
}
async function run() {
  const app = await serverStart({ name: '心屿', homePage: '/view/mind', aiRuntime: true })
  let browser
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true })
    const p = await browser.newPage()
    p.setDefaultTimeout(5000)
    p.on('pageerror', (error) => events.push(error.message))
    const base = 'http://127.0.0.1:' + process.env.PORT
    await p.route('**/*', (route) =>
      route
        .request()
        .url()
        .startsWith(base + '/')
        ? route.continue()
        : route.abort(),
    )
    const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
    const input = p.getByLabel('写下经历')
    await p.goto(base + '/view/journal')
    await input.fill(before)
    await click('帮我梳理')
    await click('确认记录')
    await click('设为私密')
    await click('写新记录')
    await click('隐私设置')
    await p.getByText('在线模型', { exact: false }).last().click()
    await click('完成')
    await input.fill(current)
    await click('帮我梳理')
    await p.locator('dialog').getByText('model.invalid', { exact: false }).waitFor()
    await click('关闭')
    assert.equal(calls.length, 0)
    await click('帮我梳理')
    await click('同意本次发送')
    await p.getByText('原文已保留', { exact: false }).waitFor()
    assert.equal(await input.inputValue(), current)
    await click('重新尝试')
    await click('同意本次发送')
    await p.getByText('待你确认', { exact: false }).waitFor()
    assert.equal(calls.length, 2)
    for (const body of calls) {
      assert.equal(body.messages.length, 2)
      assert.deepEqual(body.messages[1], { role: 'user', content: current })
      assert.ok(!JSON.stringify(body).includes(before))
    }
    assert.ok(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('灯塔'))
    await click('确认记录')
    await p.reload()
    await p.locator('.nodeTitle').filter({ hasText: '散步经过灯塔' }).waitFor()
    await click('咨询提纲')
    assert.ok(!(await p.locator('.sheet').innerText()).includes(before))
    await p.locator('.pick input').first().check()
    await click('预览提纲')
    assert.equal(await p.locator('pre').innerText(), '下次想谈的事\n发生的事 · 散步经过灯塔')
    await p.goto(base)
    await click('工具')
    await click('咨询与求助')
    await p.getByLabel('搜索指南与机构').fill('我在学校被霸凌了' + marker)
    await click('被同学欺负了，怎么求助？')
    await click('AI 摘选重点')
    await click('留在本地')
    assert.equal(calls.length, 2)
    await click('AI 摘选重点')
    await click('同意本次发送')
    await p.getByText('暂时无法摘选', { exact: false }).waitFor()
    await click('AI 摘选重点')
    await click('同意本次发送')
    await p.locator('.highlight').first().waitFor()
    assert.equal(await p.locator('.highlight a').count(), 2)
    assert.equal(calls.length, 4)
    for (const c of calls.slice(2)) {
      assert.ok(!JSON.stringify(c).includes(marker))
      const query = JSON.parse(c.messages[1].content)
      assert.equal(query.title, '被同学欺负了，怎么求助？')
      assert.ok(query.paragraphs.length > 3)
    }
    console.log(
      'PASS youth guide: real Agent/Skill, synthetic provider, no search terms, bad evidence blocked, consent and retry',
    )
    await p.getByLabel('搜索指南与机构').fill('PHQ-2' + marker)
    await click('PHQ-2 的分数代表什么？')
    await click('AI 摘选重点')
    await click('同意本次发送')
    await p.locator('.highlight a').first().waitFor()
    assert.equal(calls.length, 5)
    const payload = JSON.parse(calls.at(-1).messages[1].content)
    assert.ok(!JSON.stringify(payload).includes(marker))
    assert.ok(!JSON.stringify(payload).includes('GAD-7'))
    assert.equal(payload.title, 'PHQ-2 的分数代表什么？')
    assert.equal(
      new Set(await p.locator('.highlight a').evaluateAll((els) => els.map((e) => e.href))).size,
      2,
    )
    console.log('PASS PHQ-2 public evidence, citations across two documents, no raw query')
    assert.deepEqual(events, [])
    console.log(
      'PASS Chrome → signed Nest API → Elpis Agent → read-entry → synthetic provider → validation, retry, storage and export',
    )
  } finally {
    await browser?.close()
    await app.close()
    globalThis.fetch = originalFetch
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
