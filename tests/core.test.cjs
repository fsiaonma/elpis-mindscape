const test = require('node:test')
const assert = require('node:assert/strict')
const core = require('../dist/domain/journal')
const a = '同事临时让我改方案，我说行，回家却很委屈'
const b = '周末家人要我帮忙，我已经有安排，还是答应了'
const correction = '不是怕拒绝，是别人总临时通知我'
function pair() {
  const book = core.empty()
  for (const text of [a, b]) core.confirm(book, core.draft(text))
  return book
}
test('draft stays outside memory and quotes are verbatim', () => {
  const book = core.empty(),
    d = core.draft(a)
  assert.equal(core.snapshot(book).events.length, 0)
  assert.match(d.fields.feeling, /委屈/)
  for (const v of Object.values(d.fields)) assert.ok(a.includes(v))
  assert.throws(() => core.validate(a, { event: '编造', feeling: '紧张' }))
  assert.throws(() => core.validate(a, { event: '同事', diagnosis: 'X' }))
  assert.deepEqual(core.extract('今天是星期三'), { event: '今天是星期三' })
})
test('one tentative question with two sources, correction replaces hypothesis', () => {
  const book = pair(),
    link = core.suggest(book)
  assert.match(link.question, /答应.*？$/)
  assert.equal(link.question.split('？').length, 2)
  assert.deepEqual(
    link.ids.map((id) => book.events.find((e) => e.id === id).text),
    [a, b],
  )
  assert.equal(core.snapshot(book).links.length, 0)
  core.respond(book, link, 'correct', correction)
  assert.equal(core.suggest(book), undefined)
  assert.ok(core.follow(book.links[0]).includes(correction))
  assert.equal(core.items(book).at(-1).text, correction)
  assert.doesNotMatch(JSON.stringify(book.links), /答应请求/)
})
test('denial suppresses theme after reload, skip never confirms', () => {
  const book = pair()
  core.respond(book, core.suggest(book), 'skip')
  assert.equal(core.suggest(book), undefined)
  assert.equal(core.snapshot(book).links.length, 0)
  const restored = core.snapshot(book)
  core.respond(restored, core.suggest(restored), 'deny')
  core.confirm(restored, core.draft('朋友请我帮忙，我也答应了'))
  assert.equal(core.suggest(core.snapshot(restored)), undefined)
})
test('private source invalidates even stale selections and exports contain no metadata', () => {
  const book = pair()
  core.respond(book, core.suggest(book), 'correct', correction)
  const choices = Object.fromEntries(core.items(book).map((x) => [x.id, x.text]))
  book.events[1].private = true
  const result = core.project(book, choices, ['同事'])
  assert.doesNotMatch(JSON.stringify(result), /同事|家人|临时通知我|周末|id|private/)
  assert.match(result.body, /改方案/)
  assert.equal(core.project(book, {}, []).body, '')
})
test('replace, retract or delete invalidates derivative links', () => {
  for (const edit of [true, false]) {
    const book = pair()
    core.respond(book, core.suggest(book), 'accept')
    core.remove(book, book.events[1].id)
    if (edit) core.confirm(book, core.draft('散步'))
    assert.equal(core.snapshot(book).links.length, 0)
    assert.equal(core.suggest(book), undefined)
  }
})
test('danger interrupts exploration before model or storage', () => {
  for (const s of [
    '我现在就想自杀',
    '我马上要伤害自己',
    '我已经吞了很多药',
    '我今晚准备结束生命',
    '他正在打我',
    '我现在想杀人',
  ]) {
    assert.equal(core.danger(s), true, s)
    assert.throws(() => core.draft(s))
  }
  assert.equal(core.danger(a), false)
})
test('later acceptance depends on original correction, including privacy and removal', () => {
  const book = pair()
  core.respond(book, core.suggest(book), 'correct', correction)
  core.confirm(book, core.draft('我答应了朋友的邀约'))
  assert.ok(core.suggest(book).question.includes(correction))
  core.respond(book, core.suggest(book), 'accept')
  book.events[0].private = true
  assert.equal(
    core.items(book).some((x) => x.text === correction),
    false,
  )
  core.remove(book, book.events[0].id)
  assert.equal(book.links.length, 0)
})
test('temporary entries and link decisions cannot be remembered', () => {
  const book = pair()
  core.respond(book, core.suggest(book), 'correct', correction, false)
  core.confirm(book, core.draft('另一次散步'), false)
  assert.equal(core.snapshot(book).links.length, 0)
  assert.equal(core.snapshot(book).events.length, 2)
})
test('manual link stays local, temporary denials never saved, name masking handles overlaps', () => {
  const book = pair()
  core.respond(book, core.suggest(book), 'deny', '', false)
  assert.equal(core.suggest(book), undefined)
  assert.deepEqual(core.snapshot(book).denied, [])
  const ids = book.events.map((e) => e.id)
  core.respond(book, { ids, theme: 'manual' }, 'correct', '跟李林林讨论')
  assert.equal(
    core.project(book, { [ids.join()]: '跟李林林讨论' }, ['李', '李林林']).lines[0],
    '想谈的联系 · 跟某人讨论',
  )
})
