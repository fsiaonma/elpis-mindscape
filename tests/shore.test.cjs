const { test } = require('node:test')
const assert = require('node:assert/strict')
const { pace, pacingGuide } = require('../dist/domain/continuity')

test('A one-line feeling leaves space without imposing a preference on later messages', () => {
  for (const opening of ['我今天有点累。', '我心里有点乱。', '今天有件开心的事。', '我有一点紧张']) {
    assert.equal(pace([opening], []).space, true)
    assert.match(pacingGuide([opening], []), /不提问/)
    assert.equal(pace([opening, '可以问我了'], ['慢慢说。']).space, false)
    assert.equal(pace(['先聊别的', opening], ['好。']).gentleOpening, false)
  }
  assert.match(pacingGuide(['今天有件开心的事。'], []), /开心/)
  for (const text of ['我有点累怎么办？', '我今天有点累，想找咨询师', '开心不起来', '我现在不安全', '我很累但也很开心']) {
    assert.equal(pace([text], []).gentleOpening, false)
  }
})

test('An unpunctuated follow-up cannot slip through the opening pause', () => {
  const { checked } = require('../dist/domain/generation')
  const packet = { opening: '慢慢说。', lines: ['今天有件开心的事。'], replies: [] }
  const value = { reply: '听起来是件很开心的事。具体是什么事吗', citation: 0 }
  assert.equal(checked(packet, value).reply, '听起来是件很开心的事。')
  assert.throws(() => checked(packet, { reply: '是不是放假了', citation: 0 }), /premature/)
  assert.equal(checked({ ...packet, lines: ['我想聊聊生日'] }, value).reply, value.reply)
})
