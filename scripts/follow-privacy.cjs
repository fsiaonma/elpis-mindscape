// Browser boundary checks use a fake endpoint. Nothing is sent to either model.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const base = 'http://localhost:' + (process.env.PORT || 8043)
const { cloudHost, cloudModel } = require('../dist/domain/cloud')
async function run(b) {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const calls = [],
    errors = []
  const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
  const input = p.getByLabel('给心屿写消息')
  p.setDefaultTimeout(5500)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (!r.url().startsWith(base + '/')) errors.push('external request')
  })
  await p.route('**/api/mind/session', (r) =>
    r.fulfill({ json: { token: 'synthetic', cloud: { model: cloudModel, host: cloudHost } } }),
  )
  let release
  await p.route('**/api/mind/reflect', async (r) => {
    const body = r.request().postDataJSON()
    calls.push(body)
    const invite = body.packet.follow?.stage === 0
    if (invite && body.mode === 'dialogue')
      await new Promise((resolve) => {
        release = resolve
      })
    await r
      .fulfill({
        json: {
          model: body.mode === 'cloud' ? cloudModel : 'Qwen3.5-4B',
          generation: {
            reply: invite ? '这两周哪一刻最难放松下来？' : '你愿意分享多少都可以。',
            citation: 0,
          },
        },
      })
      .catch(() => {})
  })
  const send = async (t) => {
    await input.fill(t)
    await click('发送消息')
    await p.locator('.typing').waitFor({ state: 'hidden' })
  }
  async function complete(mode, grant = true) {
    await click('工具')
    await click('专业心理问卷')
    await p.locator('.formCover.gad').click()
    const checkbox = p.getByLabel('结合问卷主动回应')
    assert.equal(await checkbox.isChecked(), mode === 'local')
    await checkbox.setChecked(grant)
    await click('我在 13–17 岁之间，现在安全')
    for (const n of [0, 0, 0, 2, 0, 0, 0]) await p.locator('.meter .choice').nth(n).click()
    await p.locator('.surveyReturn').waitFor()
  }
  await p.goto(base)
  await send('本机秘密小提琴')
  await click('对话设置')
  await click('云端深聊')
  await click('同意并开启本次云端对话')
  await complete('cloud', false)
  await send('我在篮球队')
  assert.equal(calls.length, 2)
  assert.equal(calls.at(-1).packet.follow, undefined)
  await complete('cloud')
  await p.locator('.surveyVoice').waitFor()
  assert.equal(calls.at(-1).packet.follow.scope, 'cloud')
  assert.deepEqual(calls.at(-1).packet.lines, ['我在篮球队'])
  assert.doesNotMatch(JSON.stringify(calls.slice(1)), /小提琴|score|values|GAD/)
  await click('本次回顾')
  await p.locator('.scopePreview summary').click()
  await click('停止附带问卷线索')
  await click('继续聊聊')
  await send('想谈谈昨天的事')
  assert.equal(calls.at(-1).packet.follow, undefined)
  assert.doesNotMatch(calls.at(-1).packet.opening, /放松/)
  await p.reload()
  await send('我只想让你听我说，别问我')
  await complete('local')
  await p.getByText('先不提问。', { exact: false }).waitFor()
  assert.equal(calls.length, 5)
  await p.reload()
  await input.fill('还没发送的草稿')
  const event = p.waitForRequest((r) => r.url().endsWith('/reflect'))
  await complete('local')
  await event
  assert.doesNotMatch(JSON.stringify(calls.at(-1)), /草稿/)
  await send('我想先说我自己的事')
  release()
  await p.waitForTimeout(200)
  assert.equal(await p.locator('.surveyVoice,.retryIntro').count(), 0)
  assert.equal(await p.locator('.fromMe').count(), 1)
  assert.equal(calls.at(-1).packet.follow.stage, 1)
  await click('一起想个小办法')
  assert.match(await input.inputValue(), /建议/)
  assert.equal(calls.length, 7)
  await click('紧急求助')
  assert.equal(await p.locator('.surveyReturn').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS separate cloud opt-in, scoped memory, revoke, listen-only, interrupt, unsent draft and reset',
  )
}
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await run(b)
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
