// Isolated context, synthetic narrative, real local inference only.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const base = 'http://localhost:' + (process.env.PORT || 8043)
async function run(b) {
  const p = await b.newPage({ viewport: { width: 1360, height: 880 } })
  const posts = [],
    errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (!r.url().startsWith(base + '/')) errors.push('external')
    if (r.url().endsWith('/reflect')) posts.push(r.postDataJSON())
  })
  const snap = async (name) => {
    await p.waitForTimeout(630)
    await p.screenshot({ path: 'sdd/youth/screenshots/follow-' + name + '.png' })
  }
  p.setDefaultTimeout(8500)
  const field = p.getByLabel('给心屿写消息')
  const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
  await p.goto(base)
  async function send(line, stage) {
    await field.fill(line)
    const wait = p.waitForResponse((r) => r.url().endsWith('/reflect'), {
      timeout: 65000,
    })
    await click('发送消息')
    const body = await (await wait).json()
    assert.equal(body.model, 'Qwen3.5-4B', body.error)
    assert.equal(posts.at(-1).packet.follow?.stage, stage)
    await p.locator('.typing').waitFor({ state: 'hidden' })
    assert.equal(await p.locator('.fromAi p[data-message]').last().innerText(), body.generation.reply)
    console.log('local', stage, body.generation)
    return body.generation
  }
  const scene = '晚自习后还要练小提琴，脑子里总响着那段旋律。'
  await send(scene)
  await field.fill('还有一件事想慢慢说')
  await click('工具')
  await click('专业心理问卷')
  await p.locator('.formCover.phq9').click()
  assert.ok(await p.getByLabel('结合问卷主动回应').isChecked())
  await click('我在 13–17 岁之间，现在安全')
  for (const n of [0, 1, 3, 2, 0, 0, 0, 0, 0]) await p.locator('.meter .choice').nth(n).click()
  await click('有一些困难')
  await p.locator('.surveyVoice,.retryIntro').waitFor({ timeout: 65000 })
  const post = posts.at(-1)
  assert.equal(post.packet.follow.stage, 0)
  assert.deepEqual(
    post.packet.follow.topics.map((t) => t.key),
    ['sleep', 'energy'],
  )
  assert.equal(post.packet.follow.impact, 'some')
  assert.equal(post.packet.lines.length, 1)
  assert.match(post.packet.lines[0], /小提琴/)
  assert.equal(await field.inputValue(), '还有一件事想慢慢说')
  if (await p.locator('.retryIntro').count()) throw Error('invitation rejected')
  await snap('welcome')
  const opening = await p.locator('.surveyVoice').innerText()
  console.log('invitation', opening)
  assert.match(opening, /旋律|琴|晚自习|曲子|乐曲|练习/)
  assert.match(opening, /睡|醒|夜里|休息|累|疲|精力|没劲|精神|力气/)
  const one = await send('其实我最怕的是拉错一小节，老师就会当着全班说我。', 1)
  assert.equal(posts.at(-1).packet.opening, opening)
  assert.notEqual(one.reply, opening)
  assert.equal(one.citation, 0)
  await snap('thread')
  const two = await send('昨晚又这样，躺下以后一直睡不着。今晚睡前有什么办法能试试？', 2)
  assert.ok(two.citation)
  const source = p.locator('.fromAi').last().locator('.sourceFold')
  await source.locator('summary').click()
  assert.ok((await source.locator('a').first().getAttribute('href')).startsWith('https://'))
  await snap('source')
  const three = await send('这个情况已经有三个星期了，我在上海，想预约儿少门诊。', 3)
  assert.ok(three.citation)
  assert.doesNotMatch(three.reply, /当众|批评|拉错|被骂|当着全班/)
  await p.locator('.inlineMatch').click()
  assert.equal(await p.getByLabel('选择城市').inputValue(), '上海')
  assert.match(await p.locator('.place').first().innerText(), /儿少门诊/)
  await click('准备转介')
  assert.doesNotMatch(await p.locator('.preview').innerText(), /小提琴|PHQ|一小节/)
  await click('换一家机构')
  await click('返回对话')
  await send('现在只想让你听我说，先不要问我。')
  assert.doesNotMatch(JSON.stringify(posts), /PHQ|GAD|还有一件事想慢慢说|values|score|有一些困难/)
  assert.ok(posts.every((row) => row.mode === 'dialogue'))
  assert.deepEqual(errors, [])
  console.log('PASS local history, invitation, follow-up, RAG, referral, expiry')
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
