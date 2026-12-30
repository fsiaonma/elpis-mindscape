const test = require('node:test')
const assert = require('node:assert/strict')
const { summarizeForm, describeFollow, invitationData } = require('../dist/domain/follow')
const { ground, checked } = require('../dist/domain/generation')
const { converse } = require('../dist/skills/guide.skill')
const form = () => summarizeForm('phq9', [0, 1, 3, 2, 0, 0, 0, 0, 0], 'daily', false)
const intro = () => ({
  opening: '从刚才的感受开始。',
  lines: [],
  replies: [],
  follow: form(),
})
test('only the two most frequent topics, frequency bands and broad impact survive', () => {
  const f = form()
  assert.deepEqual(f, {
    stage: 0,
    scope: 'local',
    state: 'marked',
    impact: 'significant',
    topics: [
      { key: 'sleep', often: true },
      { key: 'energy', often: true },
    ],
  })
  assert.equal(summarizeForm('phq9', [null, 0, 0, 0, 0, 0, 0, 0, 1], '', false), undefined)
  assert.equal(summarizeForm('gad', [1, 0, 0, 0, 0, 0, 0], 'some', true).impact, 'unknown')
  assert.equal(summarizeForm('gad', [1, 0, 0, 0, 0, 0, 0], '', true).topics[0].often, false)
  assert.match(describeFollow(f), /生活明显受到影响/)
  assert.doesNotMatch(invitationData(intro(), []), /PHQ|分数|题号|总分|score|values|daily/)
})
test('missing responses, zero results, unsafe context and requests to listen cannot trigger an invitation', () => {
  for (const n of [null, 0]) {
    const follow = summarizeForm('gad', [n, 0, 0, 0, 0, 0, 0], '', false)
    assert.deepEqual(follow.topics, [])
    assert.throws(() => ground({ ...intro(), follow }))
  }
  for (const line of ['不想听建议，先听我说', '我想伤害自己', '别问了']) {
    assert.throws(() => ground({ ...intro(), lines: [line], replies: ['好。'] }))
  }
})
test('completion is an event with no fabricated turn. Malformed events and wrong engines are rejected', async () => {
  assert.equal(ground(intro()).evidence[0].id, 'sleep')
  for (const stage of [-1, 0.2, 1, 4])
    assert.throws(() => ground({ ...intro(), follow: { ...form(), stage } }))
  assert.throws(() => ground({ ...intro(), lines: ['一个多出的发言'] }))
  assert.throws(() =>
    ground({
      ...intro(),
      follow: { ...form(), topics: [{ key: 'fake', often: true }] },
    }),
  )
  await assert.rejects(converse({ ...intro(), follow: { ...form(), scope: 'cloud' } }), /denied/)
})
test('an invitation must use the clues without a diagnosis, fabricated detail or advice', () => {
  const valid = '这两周，睡觉这件事最让你费心的地方是什么？'
  assert.equal(checked(intro(), { reply: valid, citation: 0 }).reply, valid)
  for (const reply of [
    '考试让你累了吗？',
    '晚自习后脑子里总响着旋律，挺累人的吧？',
    '你觉得自己怎么样？',
    '你得了10分，睡眠怎么样？',
    '睡不着的时候在想什么？',
    '你一定很累，最近睡得怎么样？',
    '睡得怎样？累不累？',
  ]) {
    assert.throws(() => checked(intro(), { reply, citation: 0 }))
  }
  assert.throws(() => checked(intro(), { reply: valid, citation: 1 }))
})
test('a concrete request uses current information and must cite the server evidence', () => {
  const p = {
    ...intro(),
    lines: ['今晚睡前有什么办法？'],
    follow: { ...form(), stage: 2 },
  }
  assert.ok(ground(p).advice)
  assert.ok(ground(p).evidence.some((e) => e.id === 'sleep'))
  assert.throws(() => checked(p, { reply: '可以试试。', citation: 0 }))
  const heard = { ...p, lines: ['我只想说说，先别问我'] }
  assert.ok(ground(heard).listen)
  assert.throws(() => checked(heard, { reply: '你想说什么？', citation: 0 }))
  const corrected = ground({ ...p, lines: ['不是睡觉，是我和父母吵架了'] })
  assert.equal(corrected.correct, true)
  assert.equal(corrected.evidence[0].id, 'family')
})
test('a possible future incident stays out of referral drafts', () => {
  const { contactHistory } = require('../dist/domain/follow')
  const worry = '我最怕的是拉错一小节，老师就会当着全班说我。'
  const p = {
    ...intro(),
    lines: [worry, '昨晚睡不着', '我想预约儿少门诊'],
    replies: ['你担心被当众批评。', '我在听。'],
    follow: { ...form(), stage: 3 },
  }
  assert.deepEqual(contactHistory(p.lines), p.lines.slice(1))
  assert.throws(() => checked(p, { reply: '我拉错小节被当众批评，想预约。', citation: 1 }))
  assert.throws(() =>
    checked({ ...p, lines: [worry], replies: [] }, { reply: '你肯定挺难受的。', citation: 0 }),
  )
  assert.ok(checked(p, { reply: '我昨晚睡不着，想预约门诊。', citation: 1 }))
})
test('short assent retrieves evidence only after a concrete invitation to try a step', () => {
  const p = {
    ...intro(),
    lines: ['练琴后常常睡不着', '好呀'],
    replies: ['要不要一起想个小办法？'],
    follow: { ...form(), stage: 2 },
  }
  assert.ok(ground(p).advice)
  assert.equal(ground(p).evidence[0].id, 'sleep')
  assert.throws(() => checked(p, { reply: '试一试吧。', citation: 0 }))
  assert.equal(ground({ ...p, replies: ['愿意再聊一会儿吗？'] }).advice, false)
  assert.equal(ground({ ...p, lines: ['练琴后常常睡不着', '我不想试，只想让你听我说'] }).advice, false)
})

test('listening does not invent actions or motives after a questionnaire', () => {
  const p = {
    opening: '说到最近的感受。',
    lines: ['我只是怕老师会说我', '先听我说，不要问我。'],
    replies: ['你最担心的是什么？'],
  }
  for (const phrase of ['你想躲进被子里。', '你是在保护自己。', '所有人盯着你的感觉很难受。']) {
    assert.throws(() => checked(p, { reply: phrase, citation: 0 }), /unreported/)
  }
  assert.equal(checked(p, { reply: '好，我先听你说。', citation: 0 }).reply, '好，我先听你说。')
})
