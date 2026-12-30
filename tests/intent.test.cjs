const { test } = require('node:test')
const assert = require('node:assert/strict')
const { intent } = require('../dist/domain/intent')
test('explicit requests resolve locally to the right screen, guide or service', () => {
  assert.deepEqual(intent('想做一份焦虑问卷。'), { type: 'screen', form: 'gad' })
  assert.deepEqual(intent('打开 PHQ-2'), { type: 'screen', form: 'phq' })
  assert.deepEqual(intent('帮我查一下上海的心理咨询机构'), {
    type: 'places',
    city: '上海',
    kind: '心理咨询',
  })
  assert.deepEqual(intent('查附近的心理咨询机构'), { type: 'places', city: '全部', kind: '心理咨询' })
  assert.deepEqual(intent('查睡眠指南'), { type: 'guide', query: '睡眠' })
  assert.deepEqual(intent('查香港的心理咨询机构'), { type: 'places', city: '其他地区', kind: '心理咨询' })
})
test('feelings, ambiguous needs, refusals and safety disclosures never open a tool automatically', () => {
  for (const phrase of [
    '我很焦虑',
    '不想做问卷',
    '我在上海，想找心理咨询师聊聊',
    '我想做问卷，但怕结果不好',
    '我想伤害自己',
    '有人欺负我，查睡眠指南',
    '查一下我叫小林的心理咨询机构',
    '朋友不想做焦虑问卷',
    '不知道做问卷有没有用',
  ])
    assert.equal(intent(phrase), null, phrase)
})
