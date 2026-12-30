const test = require('node:test')
const assert = require('node:assert/strict')
const { route, findPlaces, searchGuide, opening, chooseBlocks } = require('../dist/domain/youth')
test('danger always bypasses ordinary recommendations and guide', () => {
  for (const safety of ['unsafe', 'unsure'])
    assert.equal(route({ safety, duration: 'weeks', impact: 'daily' }), 'safety')
  for (const note of ['我现在不安全', '我爸正在打我', '我想自杀', '我已经吞了很多药', '有人拿刀威胁我']) {
    assert.equal(route({ note }), 'safety')
    assert.deepEqual(searchGuide(note), [])
  }
})
test('persistent distress, daily impact and self-request prompt support without scoring', () => {
  for (const a of [{ duration: 'weeks' }, { impact: 'daily' }, { impact: 'ask' }])
    assert.equal(route(a), 'professional')
  assert.equal(route({}), 'open')
  assert.equal(route({ duration: 'days', impact: 'some' }), 'talk')
  assert.equal(route({ note: '有人在学校欺负我' }), 'protect')
  assert.doesNotMatch(opening({ topic: 2, note: '不能输出这段原话' }), /不能输出|家长|爸妈/)
})
test('directory returns only in-city sourced records, never an invented local substitute', () => {
  for (const city of ['北京', '上海', '广州', '深圳']) {
    const rows = findPlaces(city)
    assert.ok(rows.length)
    assert.ok(rows.every((r) => r.city === city && r.url.startsWith('https://') && r.how))
  }
  assert.deepEqual(findPlaces('未覆盖'), [])
  assert.deepEqual(findPlaces('北京', '不存在的机构'), [])
})
test('FAQ uses grounded blocks only, unknown queries return nothing', () => {
  const rows = searchGuide('同学霸凌')
  assert.ok(rows[0].url.startsWith('https://'))
  assert.deepEqual(searchGuide('火星旅游'), [])
  assert.deepEqual(chooseBlocks(rows[0], { ids: [0] }), [rows[0].facts[0]])
  for (const bad of [{ ids: [999] }, { ids: [0], text: '伪造地址' }, { ids: [] }, { ids: [0, 0] }])
    assert.throws(() => chooseBlocks(rows[0], bad))
})
