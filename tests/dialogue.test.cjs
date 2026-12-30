const { test } = require('node:test')
const assert = require('node:assert/strict')
const {
  greeting,
  plan,
  privateText,
  match,
  explain,
  material,
  answer,
  guard,
} = require('../dist/domain/dialogue')
test('screen shapes a single invitation, no diagnosis on skipped/zero answers', () => {
  assert.match(greeting({ key: 'gad', values: [0, 0, 0, 3, 0, 0, 0] }), /放松/)
  assert.match(greeting({ key: 'phq', values: [3, 0] }), /兴趣/)
  assert.doesNotMatch(greeting({ key: 'phq', values: [null, 3] }), /低落|绝望/)
  assert.doesNotMatch(greeting({ key: 'phq', values: [0, 0] }), /低落|兴趣/)
})
test('open dialogue keeps details, respects topic correction, and routes by local need', () => {
  const series = ['一到考试前就睡不着', '持续三个星期了，白天没法上课', '我在上海，想去医院']
  const p = plan(series)
  assert.equal(p.city, '上海')
  assert.equal(p.duration, 'weeks')
  assert.equal(p.impact, 'daily')
  assert.ok(p.topics.includes('sleep') && p.topics.includes('exam'))
  assert.ok(p.seek)
  const first = match(p, '上海')[0]
  assert.equal(first.unit, '儿少科')
  assert.match(explain(first, p), /睡眠/)
  const other = plan([...series, '不是考试，是和爸妈吵架，我想找心理咨询师'])
  assert.equal(other.topics[0], 'family')
  assert.ok(!other.topics.includes('exam'))
  assert.equal(match(other, '上海')[0].category, '心理咨询')
  assert.equal(plan(['我在杭州，想找咨询师']).city, '其他地区')
  assert.equal(match(p, '其他地区').length, 0)
})
test('danger and abuse bypass normal processing, no raw contact data in local request', () => {
  for (const t of [
    '我不想活了',
    '我现在想伤害自己',
    '我打算今晚结束生命',
    '我不安全',
    '我想消失，永远不要醒来',
  ])
    assert.equal(guard(t), 'safety')
  assert.equal(guard('有同学一直欺负我'), 'protect')
  assert.doesNotMatch(
    privateText('我叫小林，我在武汉，我的手机是13800138000，test@example.com'),
    /小林|138|武汉|example/,
  )
  assert.equal(plan(['我应该吃什么药']).boundary, true)
})
test('evidence and questions are constrained and do not repeat', () => {
  const a = plan(['最近都睡不着'])
  const m = material(a.packet)
  const reply = answer(a, [0, 0, 0])
  assert.ok(reply.source.url.startsWith('https://'))
  assert.ok(m.facts.includes(reply.source.text))
  const next = plan(['最近都睡不着', '这几周都是这样'], {}, [reply])
  assert.ok(!next.packet.questions.includes(reply.id))
  assert.throws(() => answer(a, [9, 25, 15]))
  assert.throws(() => material({ ...a.packet, lines: ['想自杀'] }))
})

test('no repeated evidence on follow-up, permission to just talk and ability to stop', () => {
  const lines = ['一到校门口就害怕', '这种感觉三个星期了，我都不敢去学校']
  const a = plan(lines.slice(0, 1))
  const reply = answer(a, [0, 0, 0])
  const b = plan(lines, {}, [reply])
  assert.ok(!material(b.packet).facts.includes(reply.source.text))
  assert.equal(plan(['只想让你听我说']).listening, true)
  assert.equal(plan(['我不想找咨询师']).defer, true)
  const pause = plan(['别问了'])
  assert.ok(pause.pause && !answer(pause, [0, 0, 0]).question)
  assert.equal(plan(['我是不是得了抑郁症']).boundary, true)
})
test('no stale referral after correction, no fallback to a different city', () => {
  const a = plan(['考试失眠三个星期了', '不是考试，是和家里吵架'])
  assert.deepEqual(a.labels, ['家庭相处'])
  assert.equal(a.impact, '')
  assert.equal(a.duration, '')
  assert.equal(plan(['我在广州', '换个话题，我想在苏州找心理咨询师']).city, '苏州')
  assert.ok(match(a, '北京').every((p) => p.city === '北京'))
  assert.ok(plan(['朋友心情不好，我怎么帮朋友']).topics[0] === 'friend')
})
