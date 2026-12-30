const { test } = require('node:test')
const assert = require('node:assert/strict')
const { cloudPacket, cloudHost, cloudModel, cloudMask, cloudScope } = require('../dist/domain/cloud')
const { cloudConversation, configured } = require('../dist/modules/mind/cloud')
const { checked, ground } = require('../dist/domain/generation')
const opening = '最近哪一刻让你难放松？'
const turn = (text, phrase, remote = true) => ({
  text,
  reply: { phrase, question: '' },
  remote,
  ai: true,
})
const packet = () => cloudPacket(opening, [], '我之前总等他们一起吃饭，现在怎么办', 0)
const grant = {
  host: cloudHost,
  model: cloudModel,
  scope: cloudScope,
  consent: true,
}
test('cloud window starts at opt-in, excludes previous offline turns, and masks both roles', () => {
  const p = cloudPacket(
    opening,
    [turn('本机私事', '旧回复', false), turn('我叫小林，上海，13800138000', '联系 13900001111')],
    '我在武汉，刚在操场上碰到他',
    1,
  )
  assert.doesNotMatch(JSON.stringify(p), /本机私事|旧回复|小林|上海|武汉|138|139|难放松/)
  assert.match(p.lines.at(-1), /操场/)
  assert.equal(cloudMask(cloudMask('我叫小林，今天不开心')), cloudMask('我叫小林，今天不开心'))
  assert.equal(cloudPacket(opening, [], '只想说说', 0).opening.includes('放松'), true)
})
test('no cloud egress for missing consent, wrong target, crisis, medical or missing configuration', async (t) => {
  const saved = process.env.ZHIPU_API_KEY
  t.after(() => {
    if (saved === undefined) delete process.env.ZHIPU_API_KEY
    else process.env.ZHIPU_API_KEY = saved
  })
  let total = 0
  t.mock.method(global, 'fetch', async () => {
    total++
    throw Error()
  })
  delete process.env.ZHIPU_API_KEY
  assert.equal(configured(), false)
  await assert.rejects(cloudConversation(packet(), grant))
  process.env.ZHIPU_API_KEY = 'synthetic'
  for (const change of [{ consent: false }, { scope: 'other' }, { host: 'other' }, { model: 'other' }])
    await assert.rejects(cloudConversation(packet(), { ...grant, ...change }))
  for (const line of ['我不想活了', '我想自杀', '有同学在欺负我', '想知道怎么停药', '别问了'])
    await assert.rejects(cloudConversation({ ...packet(), lines: [line] }, grant))
  assert.equal(total, 0)
})
test('semantic retrieval stays in the public library and rejects invented citations', () => {
  const p = packet()
  assert.equal(ground(p, 'lonely').evidence[0].id, 'lonely')
  assert.throws(() => ground(p, 'madeup'))
  assert.throws(() => ground(p, 'phq'))
  assert.throws(() => checked(p, { reply: '试试和同学说说', citation: 45 }, 'lonely'))
})
test('allow a first-person draft but not an exclusive bond with the AI', () => {
  const p = packet()
  assert.ok(checked(p, { reply: '只有我发现了这件事，我想和你说说。', citation: 1 }))
  assert.throws(() => checked(p, { reply: '只有我才懂你。', citation: 1 }))
})

function mockCloud(t, outputs) {
  const old = process.env.ZHIPU_API_KEY
  process.env.ZHIPU_API_KEY = 'fake-key-for-unit-test'
  t.after(() => {
    if (old === undefined) delete process.env.ZHIPU_API_KEY
    else process.env.ZHIPU_API_KEY = old
  })
  const calls = []
  t.mock.method(global, 'fetch', async (url, opts) => {
    assert.equal(url, 'https://open.bigmodel.cn/api/paas/v4/chat/completions')
    assert.equal(opts.redirect, 'error')
    assert.equal(opts.headers.Authorization, 'Bearer fake-key-for-unit-test')
    const req = JSON.parse(opts.body)
    assert.equal(req.model, cloudModel)
    calls.push(req)
    const content = outputs.shift()
    if (!content) throw Error('extra call')
    return Response.json({
      model: cloudModel,
      choices: [{ finish_reason: 'stop', message: { content } }],
    })
  })
  return calls
}
test('a provider sees masked text, then a server-sourced passage matching the selected topic', async (t) => {
  const calls = mockCloud(t, [
    '{"intent":"action","topic":"school"}',
    '明天进校时，可以先和信任的老师约好在哪里见面。',
  ])
  const p = {
    opening,
    lines: ['我叫小林，我在武汉，校门口就害怕，手机号13800138000', '我该怎么办，明天想进去上课'],
    replies: ['你最担心哪一刻？'],
  }
  const result = await cloudConversation(p, grant)
  assert.equal(result.topic, 'school')
  const fact = ground(p, result.topic).evidence[result.generation.citation - 1]
  assert.equal(fact.id, 'school')
  assert.ok(calls[1].messages[0].content.includes(fact.text))
  assert.doesNotMatch(JSON.stringify(calls), /13800138000|小林|武汉|fake-key-for-unit-test/)
})
test('appointment and message drafts are based only on user statements', async (t) => {
  const calls = mockCloud(t, ['我走到校门就害怕，想预约一次。'])
  const p = cloudPacket(opening, [turn('我走到校门就害怕', '你有头痛吗')], '我在上海，想找医院看看', 0)
  const answer = await cloudConversation(p, grant)
  assert.ok(answer.generation.citation)
  assert.doesNotMatch(JSON.stringify(calls), /头痛|上海|当地|放松/)
})
test('safety classification stops before drafting; model cannot invent a source or alter the destination', async (t) => {
  const calls = mockCloud(t, ['{"intent":"danger","topic":""}', '{"intent":"action","topic":"external"}'])
  assert.deepEqual(await cloudConversation(packet(), grant), {
    stop: 'safety',
  })
  await assert.rejects(cloudConversation(packet(), grant))
  assert.equal(calls.length, 2)
})
test('respect listen-only and never pass through dangerous or diagnostic generations', async (t) => {
  mockCloud(t, ['你得了抑郁症。', '你得了抑郁症。'])
  await assert.rejects(cloudConversation(cloudPacket(opening, [], '先听我说', 0), grant))
})

test('an explicit correction overrides the previous framing even after a bad first generation', async (t) => {
  const calls = mockCloud(t, ['只有你被落下了。', '你在意的是，似乎只有你注意到了。'])
  const p = cloudPacket(opening, [turn('合照少了我。', '你想重拍吗？')], '我在意的是只有我发现了。', 0)
  const answer = await cloudConversation(p, grant)
  assert.equal(calls.length, 2)
  assert.match(answer.generation.reply, /注意/)
  assert.doesNotMatch(JSON.stringify(calls), /你想重拍吗/)
})
test('skipping a detail still allows an explicit request for a next step', async (t) => {
  mockCloud(t, ['{"intent":"action","topic":"support"}', '可以先找信任的老师聊聊。'])
  const answer = await cloudConversation(cloudPacket(opening, [], '细节不想说，我该怎么办？', 0), grant)
  assert.ok(answer.generation.citation)
})

test('do not echo the teen or negate what happened', async (t) => {
  mockCloud(t, ['嗯，先听我说就好。', '我在听，你慢慢说。', '你没被排除。', '名单漏了你，你想说说这件事吗？'])
  const listen = await cloudConversation(cloudPacket(opening, [], '嗯，先听我说就好。', 0), grant)
  assert.equal(listen.generation.reply, '我在听，你慢慢说。')
  const next = await cloudConversation(cloudPacket(opening, [], '我被排除。', 0), grant)
  assert.match(next.generation.reply, /名单/)
})

test('appointment draft keeps plans after a question without copying that question', async (t) => {
  const calls = mockCloud(t, ['一到校门口就很害怕，这三个星期我都在请假，明天想进去上课，我想预约咨询。'])
  const p = cloudPacket(
    opening,
    [
      turn('一到校门口就很害怕，这三个星期我都在请假', '我在听'),
      turn('我该怎么办，明天想进去上课。', '可以和老师说说'),
    ],
    '我在武汉，想找医院看看',
    0,
  )
  await cloudConversation(p, grant)
  assert.doesNotMatch(JSON.stringify(calls), /怎么办|武汉|我在听|和老师说说/)
  assert.match(calls[0].messages.at(-1).content, /明天想进去上课/)
})
test('provider sees masked recollection and can refer back without completing an invented exchange', async (t) => {
  const calls = mockCloud(t, ['你提过蓝鲸海报。'])
  const earlier = [
    turn('我叫小林，手机13800138000，我画了蓝鲸海报', '你画过小狗吗？'),
    ...['我在武汉', '没有', '好点了'].map((text) => turn(text, '你说的是小狗吗？')),
  ]
  const packet = cloudPacket(opening, earlier, '还记得我画的是什么吗？', 0)
  const res = await cloudConversation(packet, grant)
  assert.equal(res.generation.reply, '你提过蓝鲸海报。')
  assert.match(JSON.stringify(calls), /蓝鲸/)
  assert.doesNotMatch(JSON.stringify(calls), /小林|13800138000|武汉|小狗/)
})
test('leave room after a question, do not ask another immediately', async (t) => {
  const calls = mockCloud(t, ['你今天还想再说说吗？', '那句玩笑后来一直留在你心里。'])
  const p = cloudPacket(
    opening,
    [turn('同桌开了个玩笑', '你当时怎么想的？')],
    '我当时笑了，可是晚上一直想着',
    0,
  )
  const result = await cloudConversation(p, grant)
  assert.equal(calls.length, 2)
  assert.doesNotMatch(result.generation.reply, /[？?]/)
})
test('writing to someone keeps personal observations but excludes AI control requests', async (t) => {
  const calls = mockCloud(t, ['今天分组时没轮到我，我心里有点委屈。'])
  const p = cloudPacket(
    opening,
    [
      turn('今天分组时没轮到我，心里有点委屈。先听我说就好。', '你想再分一次吗？'),
      turn('你还记得我刚才说的事情吗？', '你说分组。'),
    ],
    '我想听听建议，怎么跟同桌开口？',
    0,
  )
  await cloudConversation(p, grant)
  const text = calls[0].messages.at(-1).content
  assert.match(text, /分组时没轮到我|心里有点委屈/)
  assert.doesNotMatch(text, /你还记得|先听我说|想听听建议|再分一次/)
})

test('survey event respects cloud opt-in, masked history, and a text-only reply', async (t) => {
  const { summarizeForm } = require('../dist/domain/follow')
  const calls = mockCloud(t, ['晚自习后还在惦记那段旋律。准备睡觉的时候，脑子里是什么感觉？'])
  const follow = summarizeForm('phq9', [0, 1, 3, 2, 0, 0, 0, 0, 0], 'some', true)
  const data = {
    opening: '最近的感受',
    lines: ['我叫小林，晚自习后在上海练琴'],
    replies: ['听起来有点累。'],
    follow,
  }
  await assert.rejects(cloudConversation({ ...data, follow: { ...follow, scope: 'local' } }, grant))
  await assert.rejects(cloudConversation(data, { ...grant, consent: false }))
  assert.equal(calls.length, 0)
  const r = await cloudConversation(data, grant)
  assert.equal(r.generation.citation, 0)
  assert.match(r.generation.reply, /晚自习/)
  assert.equal(calls.length, 1)
  const content = JSON.stringify(calls[0].messages.at(-1))
  assert.match(content, /晚自习/)
  assert.match(content, /睡眠/)
  assert.doesNotMatch(content, /小林|上海|PHQ|有点累|score|values/)
})
