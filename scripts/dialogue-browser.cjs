const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const base = 'http://localhost:' + (process.env.PORT || 8043)
async function run(b, mobile) {
  const page = await b.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
  })
  const posts = [],
    errors = [],
    external = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith(base + '/')) external.push(r.url())
    if (r.postData()) posts.push(r.postDataJSON())
  })
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  const see = (name) => page.getByText(name, { exact: false }).first().waitFor()
  page.setDefaultTimeout(20000)
  const input = page.getByLabel('给心屿写消息')
  const shot = async (name) => {
    await page.waitForTimeout(360)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name)
    await page.screenshot({
      path: 'sdd/youth/screenshots/' + (mobile ? 'mobile' : 'desktop') + '-' + name + '.png',
    })
  }
  async function send(t) {
    const count = await page.locator('.fromMe').count()
    await input.fill(t)
    const [res] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/reflect'), {
        timeout: 65000,
      }),
      mobile ? click('发送消息') : input.press('Enter'),
    ])
    const payload = await res.json()
    assert.equal(payload.model, 'Qwen3.5-4B', payload.error)
    assert.equal(typeof payload.generation.reply, 'string')
    assert.ok((payload.generation.reply.match(/[？?]/g) || []).length <= 1)
    assert.ok(!payload.selection)
    const post = posts.at(-1)
    assert.equal(post.mode, 'dialogue')
    assert.ok(post.packet.lines.length <= 4)
    assert.equal(post.packet.replies.length, post.packet.lines.length - 1)
    assert.equal(post.packet.replies.length, Math.min(count, 3))
    assert.ok(!post.packet.leads && !post.packet.questions)
    if (count)
      assert.equal(
        post.packet.replies.at(-1),
        require('../dist/domain/dialogue').privateText(
          await page
            .locator('.fromAi .bubble > p')
            .nth(count - 1)
            .innerText(),
        ),
      )
    assert.ok(!JSON.stringify(post).match(/上海|武汉|南京|13800138000|小林|PHQ|GAD/))
    await page.locator('.fromAi .bubble > p').nth(count).waitFor()
    const item = page.locator('.fromAi').last()
    const { reply, citation } = payload.generation
    console.log('PASS', mobile ? 'mobile' : 'desktop', count + 1, reply.length, citation)
    assert.ok((await item.innerText()).includes('本机千问'))
    assert.equal(await item.locator('.bubble > p').first().textContent(), reply)
    if (citation) {
      const src = require('../dist/domain/generation').ground(post.packet).evidence[citation - 1]
      const ref = item.locator('.sourceFold')
      await ref.locator('summary').click()
      assert.equal(await ref.locator('.quoteFact a').getAttribute('href'), src.url)
      assert.ok((await ref.innerText()).includes(src.text))
      await ref.locator('summary').click()
    } else assert.equal(await item.locator('.quoteFact').count(), 0)
    return payload.generation
  }
  await page.goto(base)
  await input.waitFor()
  await shot('writing')
  await click('工具')
  await click('专业心理问卷')
  await page.locator(mobile ? '.formCover.gad' : '.formCover.phq9').click()
  await click('我在 13–17 岁之间，现在安全')
  for (const n of mobile ? [0, 1, 0, 3, 1, 0, 1] : [3, 1, 0, 0, 0, 0, 0, 0, 0])
    await click(
      (mobile
        ? ['从来没有', '有几天', '刚超过一半天数', '接近每天']
        : ['完全没有', '有几天', '七天以上', '接近每天'])[n],
    )
  if (!mobile) await click('非常困难')
  await page.locator('.surveyReturn').waitFor()
  await page.locator('.surveyVoice').waitFor({ timeout: 65000 })
  const invitation = await page.locator('.surveyVoice').innerText()
  assert.match(invitation, /？$/)
  assert.equal(posts.at(-1).packet.follow.stage, 0)
  assert.deepEqual(posts.at(-1).packet.lines, [])
  assert.equal(posts.at(-1).packet.follow.topics[0].key, mobile ? 'relax' : 'interest')
  await shot('invitation')
  await send(mobile ? '我一想到去学校就想请假，在校门口就很害怕' : '最近考试总是睡不着，躺在床上会想起成绩')
  assert.equal(posts.at(-1).packet.opening, invitation)
  assert.equal(posts.at(-1).packet.follow.stage, 1)
  assert.doesNotMatch(JSON.stringify(posts), /score|values|PHQ|GAD|困难程度|非常困难/)
  await shot('dialogue')
  const guidance = await send(
    mobile ? '这种感觉三个星期了，我都不敢去学校' : '三个星期了，白天很难集中注意力，怎么办',
  )
  if (!mobile) assert.ok(guidance.citation)
  const referral = await send(mobile ? '我在武汉，想找医院看看' : '我在上海，我想预约儿少门诊')
  assert.ok(referral.citation)
  assert.equal(posts.at(-1).packet.lines.length, 3)
  const questions = await page.locator('.fromAi .bubble > p').allInnerTexts()
  assert.equal(new Set(questions).size, questions.length)
  await shot('chat-match')
  await page.locator('.inlineMatch').click()
  await see(mobile ? '武汉市精神卫生中心' : '上海市精神卫生中心')
  assert.match(await page.locator('.place').first().innerText(), mobile ? /武汉/ : /上海/)
  assert.match(await page.locator('.whyPlace').first().innerText(), /公开介绍涉及/)
  await click('准备转介')
  await page.getByRole('checkbox', { name: '想谈的事' }).check()
  const slip = await page.locator('.preview').innerText()
  assert.ok(!slip.includes('三个星期了') && !slip.match(/GAD|PHQ/))
  await click('换一家机构')
  await click('返回对话')
  await page.locator('.turnToggle').last().click()
  await click('修改上一条消息')
  assert.match(await input.inputValue(), /我在/)
  await send('不是考试，是和爸妈吵架，我在南京，想找心理咨询师')
  await page.locator('.inlineMatch').click()
  await see('南京市中小学心理援助中心')
  await click('返回对话')
  const n = posts.length
  await input.fill('有人一直在欺负我')
  await click('发送消息')
  await see('你现在安全吗')
  assert.equal(posts.length, n)
  await click('本次回顾')
  await click('结束并清空')
  await input.fill('我想伤害自己')
  await click('发送消息')
  await see('先让自己安全下来')
  assert.equal(posts.length, n)
  await click('结束并返回首页')
  await page.route('**/api/mind/reflect', (r) => r.fulfill({ json: { error: 'retry' } }))
  await input.fill('我叫小林，我的手机13800138000，今天不开心')
  await click('发送消息')
  await see('模型暂不可用')
  assert.doesNotMatch(JSON.stringify(posts.at(-1)), /小林|13800138000/)
  await page.unroute('**/api/mind/reflect')
  const retry = page.waitForResponse((r) => r.url().endsWith('/reflect'), {
    timeout: 65000,
  })
  await click('模型暂不可用，重新生成')
  const retried = await (await retry).json()
  assert.equal(retried.model, 'Qwen3.5-4B', (mobile ? 'mobile' : 'desktop') + ' ' + retried.error)
  await page.locator('.sentBy').filter({ hasText: '本机千问' }).waitFor()
  const before = posts.length
  await input.fill('我应该吃什么药')
  await click('发送消息')
  await see('也不能建议用药')
  await input.fill('先停一下，别问了')
  await click('发送消息')
  await see('好，先停在这里')
  assert.equal(posts.length, before)
  await input.fill('这次只是想听听建议')
  await click('发送消息')
  await click('停止生成')
  assert.equal(await input.inputValue(), '这次只是想听听建议')
  await page.reload()
  await input.waitFor()
  assert.equal(await input.inputValue(), '')
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0])
  if (!mobile) {
    const one = await send('排练结束，鼓手把我的谱架搬到最后一排，大家都笑了，我也跟着笑。')
    assert.match(one.reply, /笑|鼓手|谱架|排练|后排|最后一排/)
    const two = await send('其实我不介意坐哪，我怕他以为我也觉得这个玩笑很好笑。')
    assert.match(two.reply, /怕|笑|误会|他|鼓手/)
    const three = await send('我想私下跟他说，怎么开口？')
    assert.ok(three.citation)
    assert.match(three.reply, /谱架|排练|玩笑|笑|鼓手|后排/)
    await shot('nuance')
    const renew = page.waitForResponse((r) => r.url().endsWith('/reflect'), {
      timeout: 65000,
    })
    await click('重新生成回复')
    assert.equal((await (await renew).json()).model, 'Qwen3.5-4B')
    await page.locator('.fromAi .bubble > p').nth(2).waitFor()
    assert.equal(await page.locator('.fromMe').count(), 3)
    const four = await send('先不提办法了，我只想让你听我说。')
    assert.equal(four.citation, 0)
    assert.doesNotMatch(four.reply, /[？?]/)
    const five = await send('后来我还是在门口等他了')
    assert.equal(five.citation, 0)
    assert.doesNotMatch(five.reply, /[？?]/)
    assert.equal(posts.at(-1).packet.lines.length, 4)
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(external, [])
  console.log(
    'PASS',
    mobile ? 'mobile' : 'desktop',
    'free typing, context, correction, handoff, privacy, danger and retry',
  )
  await page.close()
}
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await Promise.all([run(b, false), run(b, true)])
  } finally {
    await b.close()
  }
})()
