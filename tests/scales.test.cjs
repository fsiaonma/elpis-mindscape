const { test } = require('node:test')
const assert = require('node:assert/strict')
const {
  score,
  needsHumanSupport,
  forms,
  mainForms,
  summary,
  slipOptions,
} = require('../dist/domain/bridge')
const { greeting } = require('../dist/domain/dialogue')
const { intent } = require('../dist/domain/intent')
const { resources } = require('../dist/domain/evidence')
test('published instruments retain separate frequency labels and distinct versions', () => {
  assert.deepEqual(mainForms, ['phq9', 'gad'])
  assert.equal(forms.phq9.items.length, 9)
  assert.equal(forms.gad.items.length, 7)
  assert.deepEqual(forms.phq9.frequency, ['完全没有', '有几天', '七天以上', '接近每天'])
  assert.deepEqual(forms.gad.frequency, ['从来没有', '有几天', '刚超过一半天数', '接近每天'])
  assert.deepEqual(forms.phq.items, forms.phq9.items.slice(0, 2))
  for (const t of ['做一份抑郁问卷', 'PHQ9', '打开 PHQ-9', '心情量表']) assert.equal(intent(t).form, 'phq9')
  assert.equal(intent('我不想做 PHQ-9'), null)
})
test('PHQ-9 totals, reference boundary, incomplete forms and multi-item prompts', () => {
  const low = score('phq9', [2, 3, 2, 2, 1, 0, 0, 0, 0])
  const high = score('phq9', [2, 3, 2, 2, 1, 1, 0, 0, 0])
  assert.equal(low.total, 10)
  assert.equal(low.follow, false)
  assert.equal(high.total, 11)
  assert.equal(high.max, 27)
  assert.equal(high.follow, true)
  assert.equal(score('phq9', Array(9).fill(3)).total, 27)
  assert.equal(summary({}, high), 'professional')
  assert.equal(resources({}, high)[0].id, 'mood')
  assert.equal(score('phq9', [1, 2]), null)
  assert.equal(score('phq9', Array(9).fill(null)), null)
  assert.equal(score('phq9', Array(9).fill(4)), null)
  assert.equal(score('phq9', Array(8)), null)
  const cues = [/兴趣/, /低落/, /睡眠/, /累/, /吃东西/, /失望/, /注意力/, /节奏/]
  for (let index = 0; index < cues.length; index++) {
    const values = Array(9).fill(0)
    values[index] = 2
    const prompt = greeting({ key: 'phq9', values })
    assert.match(prompt, cues[index])
    assert.doesNotMatch(prompt, /PHQ|分数|诊断|[0-9]/)
    values[8] = null
    assert.match(greeting({ key: 'phq9', values }), /跳过/)
  }
})
test('any endorsement on item nine interrupts even a skipped or low-scoring form', () => {
  for (const answer of [1, 2, 3]) {
    const values = Array(8).fill(0).concat(answer)
    const s = score('phq9', values)
    assert.ok(needsHumanSupport('phq9', values))
    assert.equal(summary({}, s), 'safety')
    assert.equal(slipOptions({}, s).scale, undefined)
    assert.equal(greeting({ key: 'phq9', values }), '')
    values[0] = null
    assert.ok(needsHumanSupport('phq9', values))
    assert.equal(score('phq9', values), null)
  }
  assert.ok(!needsHumanSupport('phq9', Array(9).fill(0)))
  assert.ok(!needsHumanSupport('gad', Array(7).fill(3)))
})
