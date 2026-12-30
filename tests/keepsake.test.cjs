const { test } = require('node:test')
const assert = require('node:assert/strict')
const {
  lockbox,
  unseal,
  entry,
  fromDays,
  selectHistory,
  describe,
  withPast,
  validateHistory,
  compareDays,
} = require('../dist/domain/keepsake')
const { plan, match } = require('../dist/domain/dialogue')
const { ground, checked } = require('../dist/domain/generation')
const now = new Date('2026-12-30T09:00:00+08:00').getTime()
const a = () => entry('考试前又睡不着，我担心自己考砸了。', ['紧张'], now - 20 * 86400000)
const b = () => entry('复习时先做简单的题，轻松了一些。', ['轻松', '紧张'], now - 7 * 86400000)
const base = { opening: '今天想聊什么？', lines: ['这件事接下来该怎么办？'], replies: [] }
test('device vault needs correct secret, never persists plain text, detects corruption and saves edits', async () => {
  const one = a(),
    pass = 'only synthetic passphrase'
  const v = await lockbox(pass)
  const data = await v.seal([one, b()])
  assert.doesNotMatch(data, /紧张|考试|synthetic/)
  assert.notEqual(data, await v.seal([one, b()]))
  await assert.rejects(unseal('incorrect phrase', data))
  const r = await unseal(pass, data)
  assert.equal(r.entries.length, 2)
  assert.equal(r.entries[0].text, one.text)
  const other = entry('现在想说的是和同桌的事', [], now)
  const next = await r.box.seal([other])
  assert.deepEqual((await unseal(pass, next)).entries, [other])
  const wrong = JSON.parse(data)
  wrong.data = (wrong.data[0] === 'A' ? 'B' : 'A') + wrong.data.slice(1)
  await assert.rejects(unseal(pass, JSON.stringify(wrong)))
})
test('only user-approved history crosses the model boundary and never includes identity or exact date', () => {
  const note = entry('我叫小林，手机13800138000，我在武汉，美术节画了蓝鲸。', ['委屈'], now)
  const h = selectHistory([note], true, now)
  assert.doesNotMatch(JSON.stringify(h), /小林|138|武汉|2026|id|created/)
  assert.match(h.items[0].text, /蓝鲸/)
  assert.throws(() => validateHistory(h, false))
  assert.throws(() => validateHistory({ ...h, scope: 'other' }, true))
  assert.throws(() => selectHistory([a(), a(), b(), b()], true, now))
  assert.throws(() => validateHistory({ ...h, items: [{ ...h.items[0], text: '我想伤害自己' }] }, true))
  assert.throws(() => entry('有人在欺负我', ['紧张'], now))
  assert.throws(() => entry('我不想活了', [], now))
})
test('feelings are self-reported and compared by day, not a diagnosis or a prediction', () => {
  const days = fromDays([b(), a()], now)
  assert.deepEqual(
    days.map((d) => d.age),
    [20, 7],
  )
  const words = compareDays(days)
  assert.match(words, /紧张/)
  assert.match(words, /轻松/)
  assert.doesNotMatch(words, /好转|恶化|得了|持续|诊断/)
  assert.doesNotMatch(compareDays(fromDays([entry('今天有场比赛', [], now)], now)), /紧张|轻松/)
  assert.equal((describe(days).match(/？/g) || []).length, 1)
})
test('history can guide retrieval without silently reinstating stale referrals or denied topics', () => {
  const old = entry('在武汉，我想找医院看失眠。三个星期都请假了。', ['疲惫'], now - 20 * 86400000)
  const past = selectHistory([old], false, now)
  const context = ground({ ...base, past })
  assert.ok(context.evidence.some((e) => e.id === 'sleep'))
  assert.equal(context.seek, false)
  const state = withPast(plan(['我在上海，想找心理咨询师']), past)
  assert.equal(state.city, '上海')
  assert.equal(state.kind, '心理咨询')
  assert.equal(match(state, state.city)[0].category, '心理咨询')
  assert.notEqual(state.impact, 'daily')
  assert.throws(() => checked({ ...base, past }, { reply: '你已经三个星期没去学校了。', citation: 1 }))
  const q = ground({ ...base, lines: ['不是睡眠，是和爸妈吵架，怎么办？'], past })
  assert.ok(!q.evidence.some((e) => e.id === 'sleep'))
})

test('cloud adapter rejects device-only grants before fetch and sends only masked excerpts', async (t) => {
  const { cloudHost, cloudModel, cloudScope } = require('../dist/domain/cloud')
  const { cloudConversation } = require('../dist/modules/mind/cloud')
  const { visitRequest } = require('../dist/domain/keepsake')
  const opts = { host: cloudHost, model: cloudModel, scope: cloudScope, consent: true }
  const saved = { ...process.env }
  t.after(() => {
    for (const k of ['ZHIPU_API_KEY', 'MINDSCAPE_GUIDE_PROVIDER', 'MINDSCAPE_CLOUD_CHAT']) {
      if (saved[k] === undefined) delete process.env[k]
      else process.env[k] = saved[k]
    }
  })
  process.env.ZHIPU_API_KEY = 'dummy'
  delete process.env.MINDSCAPE_GUIDE_PROVIDER
  delete process.env.MINDSCAPE_CLOUD_CHAT
  const bodies = []
  t.mock.method(globalThis, 'fetch', async (_, request) => {
    bodies.push(request.body)
    return Response.json({
      model: cloudModel,
      choices: [{ finish_reason: 'stop', message: { content: '上次说到蓝鲸海报，最近怎么样了？' } }],
    })
  })
  const note = entry('我叫小林，我在武汉，和同桌一起画了蓝鲸海报。', ['委屈'], now)
  const packet = { ...base, lines: [visitRequest], past: selectHistory([note], false, now) }
  await assert.rejects(cloudConversation(packet, opts), /denied/)
  assert.equal(bodies.length, 0)
  await cloudConversation({ ...packet, past: selectHistory([note], true, now) }, opts)
  assert.equal(bodies.length, 1)
  assert.match(bodies[0], /蓝鲸海报/)
  assert.doesNotMatch(bodies[0], /小林|武汉|2026|created|dummy/)
})
test('return visits exclude control messages, verbatim repetition and invented progression', () => {
  const { moments, recallAnswer } = require('../dist/domain/continuity')
  const { visitRequest } = require('../dist/domain/keepsake')
  const packet = { ...base, lines: [visitRequest], past: selectHistory([a(), b()], false, now) }
  assert.deepEqual(moments([{ text: visitRequest }]), [])
  assert.throws(
    () => checked(packet, { reply: '你画画时还在想同桌的事吗？', citation: 0 }),
    /loaded invitation/,
  )
  assert.equal(
    recallAnswer('你还记得我上次画的是蓝鲸海报。', ['我画了蓝鲸海报。']),
    '你上次画的是蓝鲸海报。',
  )
  assert.throws(
    () => checked(packet, { reply: '你一直都觉得自己考不好，对吗？', citation: 0 }),
    /overreach/,
  )
  assert.throws(() => checked(packet, { reply: a().text + '后来呢？', citation: 0 }), /overreach/)
  assert.throws(() => checked(packet, { reply: '你已经好转了。', citation: 0 }), /missing invitation/)
})

test('a source does not authorize guessing motives or inventing a daily routine', () => {
  const { visitRequest } = require('../dist/domain/keepsake')
  const past = selectHistory([entry('今天同桌来解释了。', ['轻松'], now)], false, now)
  assert.throws(
    () => checked({ ...base, past }, { reply: '这说明他们其实是在意你的。', citation: 1 }),
    /mind reading/,
  )
  assert.throws(
    () =>
      checked(
        { ...base, past, lines: [visitRequest] },
        { reply: '现在每天在学校你们聊什么？', citation: 0 },
      ),
    /unreported routine/,
  )
})
