const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const base = 'http://localhost:' + (process.env.PORT || 8043)
const a = '同事临时让我改方案，我说行，回家却很委屈'
const b = '周末家人要我帮忙，我已经有安排，还是答应了'
const correction = '不是怕拒绝，是别人总临时通知我'
const root = 'sdd/mvp/screenshots/'
async function flow(browser, width, height) {
  const mobile = width < 740,
    tag = mobile ? 'mobile' : 'desktop'
  const context = await browser.newContext({
    viewport: { width, height },
    permissions: ['clipboard-read', 'clipboard-write'],
    hasTouch: mobile,
    isMobile: mobile,
  })
  const p = await context.newPage()
  p.setDefaultTimeout(3500)
  const errors = [],
    requests = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => requests.push([r.url(), r.postData()]))
  const button = (name) => p.getByRole('button', { name, exact: true })
  const click = async (name) => button(name).first().click()
  const shot = async (name) => {
    await p.waitForTimeout(300)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await p.screenshot({ path: root + tag + '-' + name + '.png' })
  }
  const storage = () => p.evaluate(() => JSON.stringify(localStorage))
  const write = async (text) => {
    await p.getByLabel('写下经历').fill(text)
    await click('帮我梳理')
  }
  const record = async (text) => {
    await write(text)
    await click('确认记录')
  }
  const visible = async (s) => p.getByText(s, { exact: false }).first().waitFor()
  try {
    await p.goto(base+'/view/journal')
    await visible('今天有件事想理一理')
    await shot('home')
    await click('体验合成示例')
    await visible('答应别人的请求')
    assert.equal(await storage(), '{}')
    await click('跳过')
    assert.equal(await p.locator('.connection').count(), 0)
    await click('自己添加联系')
    await p.locator('dialog textarea').fill('想先聊时间安排')
    await click('确认联系')
    await visible('我写下的联系')
    await click('撤回联系')
    assert.equal(await storage(), '{}')
    await click('退出示例')
    await write(a)
    assert.equal(await storage(), '{}')
    await p.reload()
    await visible('今天有件事想理一理')
    await record(a)
    await click('写新记录')
    await record(b)
    await visible('答应别人的请求')
    assert.doesNotMatch(await storage(), /答应别人的请求/)
    if (mobile) {
      await click('折叠记录')
      await p.locator('.connection').scrollIntoViewIfNeeded()
    }
    await shot('map')
    await click('查看两处原话')
    assert.deepEqual(
      await p.locator('.connection blockquote').evaluateAll((xs) => xs.map((x) => x.lastChild.textContent)),
      [a, b],
    )
    await click('修正')
    await p.locator('dialog textarea').fill(correction)
    await click('确认修正')
    await visible('关于「' + correction + '」')
    await p.reload()
    await visible(correction)
    if (mobile) await p.locator('.connection').scrollIntoViewIfNeeded()
    await shot('corrected')
    await click('咨询提纲')
    await p.locator('.pick').filter({ hasText: correction }).locator('input').check()
    await click('预览提纲')
    assert.ok((await p.locator('pre').innerText()).includes(correction))
    await click('回到地图')
    if (mobile && (await button('展开记录').count())) await click('展开记录')
    await p.locator('.node').filter({ hasText: '周末家人' }).getByText('设为私密').click()
    await click('咨询提纲')
    assert.doesNotMatch(await p.locator('.sheet').innerText(), /家人|通知我|周末/)
    await p.locator('.pick input').first().check()
    await p.getByLabel('修改发生的事').fill('小林临时让我改方案')
    await p.getByPlaceholder('输入要替换', { exact: false }).fill('小林')
    await p.getByPlaceholder('可选，写下').fill('临时变动')
    await click('预览提纲')
    await shot('outline')
    await click('复制提纲')
    assert.equal(
      await p.evaluate(() => navigator.clipboard.readText()),
      '下次想谈的事\n想先聊 · 临时变动\n发生的事 · 某人临时让我改方案',
    )
    await click('回到地图')
    await p.locator('.nodeTitle').filter({ hasText: '周末家人' }).click()
    await click('删除')
    await click('确认删除')
    await p.reload()
    await visible('改方案')
    assert.doesNotMatch(await storage(), /家人|通知我|周末/)
    await p.locator('.chips button').first().click()
    await visible('记录原话')
    assert.match(await p.locator('mark').innerText(), /委屈/)
    await click('修改原文')
    await record('散步时见到一只鸟，我很开心')
    assert.doesNotMatch(await storage(), /同事|委屈/)
    await click('原话')
    await click('撤回')
    await click('确认撤回')
    assert.doesNotMatch(await storage(), /散步/)
    await click('隐私设置')
    await p.getByRole('switch').click()
    await click('完成')
    await record(a)
    assert.doesNotMatch(await storage(), /同事/)
    await p.reload()
    await visible('今天有件事想理一理')
    await p.getByLabel('写下经历').fill('我现在准备跳楼')
    await visible('请立即联系当地紧急服务')
    await click('结束本次梳理')
    assert.equal(requests.filter((r) => r[1] || !r[0].startsWith(base + '/')).length, 0)
    assert.doesNotMatch(JSON.stringify(requests), /同事|家人|跳楼|临时通知/)
    await click('隐私设置')
    await p.getByText('在线模型', { exact: false }).last().click()
    await click('完成')
    // Always keep the test synthetic if someone has since installed a real provider.
    await p.route('**/api/mind/session', async (route) => {
      const response = await route.fetch()
      const data = await response.json()
      assert.ok(data.token)
      await route.fulfill({ json: { host: null } })
    })
    const stamp = Date.now().toString()
    const status = await p.evaluate(
      async (headers) =>
        (
          await fetch('/api/mind/reflect', {
            method: 'POST',
            headers,
            body: JSON.stringify({ mode: 'sample' }),
          })
        ).status,
      {
        'Content-Type': 'application/json',
        s_t: stamp,
        s_sign: require('md5')('klx05hb3n1c9ujp8uhxbs2ikkiowp212_' + stamp),
      },
    )
    assert.equal(status, 403)
    await write('测试松柏笔记')
    await visible('本机尚未配置模型')
    assert.equal(await p.getByLabel('写下经历').inputValue(), '测试松柏笔记')
    await p.route('**/api/mind/session', (route) =>
      route.fulfill({ json: { host: 'example.invalid', token: 'fake' } }),
    )
    await p.route('**/api/mind/reflect', (route) =>
      route.fulfill({ json: { fields: { event: '没有这句话' } } }),
    )
    await click('重新尝试')
    await visible('同意本次发送')
    assert.equal(requests.filter((r) => r[1]?.includes('松柏')).length, 0)
    await click('同意本次发送')
    await visible('原文已保留')
    await click('本地梳理')
    await visible('待你确认')
    await click('隐私设置')
    await click('清空本机数据')
    await click('确认清空')
    assert.equal(await storage(), '{}')
    await p.reload()
    await visible('今天有件事想理一理')
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      tag,
      width,
      height,
      'writing → citations → correction → export → edit/retract/delete/reload, opt-out, safety, missing/invalid model, no unauthorised traffic, clear',
    )
  } finally {
    await context.close()
  }
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await flow(browser, 1440, 900)
    await flow(browser, 390, 844)
    await require('./http.cjs').check()
  } finally {
    await browser.close()
  }
})()
