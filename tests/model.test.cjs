const test = require('node:test')
const assert = require('node:assert/strict')
const { readEntry } = require('../dist/modules/mind/model')
const skill = require('../dist/skills/read.skill').default
test('permission before model, closed schema, no provider errors or text in Skill result', async (t) => {
  const text = '合成样例小鸟落在书桌上，我很开心'
  const sent = []
  let kind = 'good'
  Object.assign(process.env, {
    MINDSCAPE_API_KEY: 'unit-test',
    MINDSCAPE_MODEL: 'test',
    MINDSCAPE_ENDPOINT: 'https://example.invalid/mock',
  })
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    sent.push(JSON.parse(opts.body))
    if (kind === 'timeout') throw new DOMException('timeout', 'TimeoutError')
    const content = kind === 'good' ? JSON.stringify({ event: '小鸟落在书桌上', feeling: '很开心' }) : kind
    return Response.json({ choices: [{ message: { content } }] })
  })
  let fields
  const grant = {
    text,
    mode: 'model',
    consent: true,
    send: (value) => {
      fields = value
    },
  }
  await assert.rejects(readEntry({ ...grant, consent: false }))
  await assert.rejects(readEntry({ ...grant, text: '我现在准备跳楼' }))
  await assert.rejects(skill.execute({ consent: true }, { agentName: 'mind' }))
  assert.equal(sent.length, 0)
  const ctx = { agentName: 'mind', context: { take: () => grant } }
  assert.deepEqual(await skill.execute({}, ctx), { ok: true })
  assert.deepEqual(fields, { event: '小鸟落在书桌上', feeling: '很开心' })
  assert.deepEqual(
    sent[0].messages.filter((x) => x.role === 'user'),
    [{ role: 'user', content: text }],
  )
  for (kind of ['timeout', 'no json', '{"event":"添加的话"}', '{"event":"小鸟","fear":"推断"}']) {
    fields = undefined
    assert.deepEqual(await skill.execute({}, ctx), { ok: false })
    assert.equal(fields, undefined)
  }
  delete process.env.MINDSCAPE_API_KEY
  await assert.rejects(readEntry(grant), /missing/)
})
