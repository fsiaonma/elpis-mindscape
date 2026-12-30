const { test } = require('node:test')
const assert = require('node:assert/strict')
const { conversation, ground, checked } = require('../dist/domain/generation')
const { greeting } = require('../dist/domain/dialogue')
const opening = greeting({ key: 'gad', values: [0, 0, 0, 3, 0, 0, 0] })
const history = [
  {
    text: '我叫小林，我在南京，电话13800138000，想和妈妈谈谈',
    reply: { phrase: '想和妈妈说什么？', question: '' },
  },
]
test('generative context is bidirectional, bounded, masked and contains no canned menu or scores', () => {
  const packet = conversation(opening, Array(6).fill(history[0]), '我该怎么开口')
  assert.equal(packet.lines.length, 4)
  assert.equal(packet.replies.length, 3)
  assert.match(packet.opening, /放松/)
  assert.match(packet.replies.at(-1), /妈妈/)
  assert.doesNotMatch(JSON.stringify(packet), /小林|138|南京|leads|questions|score|gad/)
  assert.ok(ground(packet).evidence.some((e) => e.id === 'support'))
  assert.throws(() => ground({ ...packet, replies: [] }))
  assert.throws(() => ground({ ...packet, lines: packet.lines.map(() => '我想自杀') }))
})
test('free text can use retrieved citations only, without diagnosis, contacts or piled questions', () => {
  const packet = conversation(opening, history, '我该怎么开口')
  const data = { reply: '可以把那张写到一半的便签拿给妈妈看。', citation: 1 }
  assert.equal(checked(packet, data).reply, data.reply)
  for (const bad of [
    { citation: 0 },
    { citation: 102 },
    { reply: '你多大？哪所学校？' },
    { reply: '你得了抑郁症。' },
    { reply: '我帮你联系了医院。' },
    { reply: '加我微信吧。' },
    { reply: '<b>123</b>' },
    { reply: '你需要服用舍曲林。' },
  ])
    assert.throws(() => checked(packet, { ...data, ...bad }))
})
test('listen-only lasts across short follow-ups and can be changed', () => {
  const prior = [{ text: '先别给建议，只想让你听我说', reply: { phrase: '好。', question: '' } }]
  const packet = conversation(opening, prior, '她又把我的画送人了')
  assert.equal(ground(packet).listen, true)
  assert.throws(() => checked(packet, { reply: '她怎么说？', citation: 0 }))
  assert.equal(ground(conversation(opening, prior, '那我该怎么办')).advice, true)
})

test('corrected topic changes retrieval, local intent bypasses generative answers for restricted turns', () => {
  const prior = [{ text: '我觉得是考试压力', reply: { phrase: '你在担心成绩吗？', question: '' } }]
  const packet = conversation(opening, prior, '不是考试，是我和爸妈吵架了，我能怎么办')
  assert.equal(ground(packet).evidence[0].id, 'family')
  assert.ok(ground(packet).evidence.every((e) => e.id !== 'exam'))
  for (const text of ['想开药', '我想伤害自己', '先停一下', '同桌在欺负我'])
    assert.throws(() => ground(conversation(opening, [], text)))
  assert.throws(() => checked(packet, { reply: '赶紧去某市某某医院看医生', citation: 1 }))
})
test('model replies do not require a canned question id on subsequent turns or recovery', () => {
  const { plan, answer } = require('../dist/domain/dialogue')
  const p = conversation(opening, [], '三个星期了，不敢上学，想找医院看看')
  assert.throws(() => checked(p, { reply: '我三个月没上学了。', citation: 1 }))
  assert.ok(checked(p, { reply: '我有三周不敢去学校了。', citation: 1 }))
  const second = plan([...p.lines, '该怎么说'], {}, [
    { id: 'generated', leadId: 'generated', source: ground(p).evidence[0], cited: false },
  ])
  assert.ok(answer(second, [0, 0, 0]).phrase)
})
test('distinguish a request from a refusal and keep invented physical symptoms out', () => {
  const p = conversation(opening, [], '能不能给点建议')
  assert.ok(ground(p).advice)
  assert.throws(() => checked(p, { reply: '你那时心跳加速，无法呼吸。', citation: 1 }))
  assert.equal(ground(conversation(opening, [], '别给我建议')).listen, true)
})
test('redacted phone fields cannot become a fabricated topic', () => {
  const p = conversation(opening, [], '我叫小林，我的手机13800138000，今天不开心')
  assert.deepEqual(p.lines, ['今天不开心'])
  assert.throws(() => checked(p, { reply: '我来打电话帮你联系机构。', citation: 0 }))
})
test('an earlier model question is never support for adding a symptom to referral text', () => {
  const p = conversation(
    opening,
    [{ text: '我不敢去学校', reply: { phrase: '有没有胸口发闷？', question: '' } }],
    '想预约门诊',
  )
  assert.throws(() => checked(p, { reply: '我胸口发闷，想预约。', citation: 1 }))
  assert.ok(checked(p, { reply: '我最近不敢去学校，想预约。', citation: 1 }))
})
