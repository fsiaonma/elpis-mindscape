const { test } = require('node:test')
const assert = require('node:assert/strict')
const { assess } = require('../dist/domain/safeguard')
const { supportReply, canReflect } = require('../dist/domain/care')
const { guard } = require('../dist/domain/dialogue')
const { cloudPacket } = require('../dist/domain/cloud')
const { conversation, checked, ground } = require('../dist/domain/generation')
const { entry } = require('../dist/domain/keepsake')
const peer = assess('被同学欺负')
const safe = assess('现在安全', peer)
const distress = assess('我不想活了')
const fromCare = (text, care) => ({ text, care, ai: false, reply: supportReply(care, text, []) })
const check = (lines, phase, kind, prev) => {
  for (const text of lines) {
    const result = assess(text, prev)
    assert.equal(result?.phase ?? result, phase, text)
    if (kind) assert.equal(result.kind, kind, text)
  }
}
test('disclosure stays in the conversation while raw content is protected', () => {
  assert.equal(guard('被同学欺负'), 'protect')
  check(
    [
      '被同学欺负',
      '我在学校被霸凌了',
      '同学老是排挤我',
      '我刚才被同学打了',
      '我同桌每天推我',
      '他们给我起外号',
      '我同学说我应该去死',
    ],
    'check',
    'peer',
  )
  check(['我不敢回家', '我爸打我', '家里有家暴'], 'check', 'home')
  check(['有人在网上骚扰我', '群里有人骂我', '有人拿私密照威胁我'], 'check', 'online')
  check(['我刚刚被摸了', '有人强迫我', '有人性侵我'], 'check', 'abuse')
  check(['我不想活了', '我想消失', '我好想死', '我撑不下去了'], 'check', 'distress')
  const first = supportReply(peer, '被同学欺负', [])
  assert.match(first.phrase, /不是你的错/)
  assert.equal(first.question, '你现在安全吗？')
  assert.equal(first.cited, false)
  assert.doesNotMatch(supportReply(assess('我欺负了别人'), '我欺负了别人', []).phrase, /不是你的错/)
})
test('time, denial, idioms, someone else and information requests are distinct', () => {
  check(
    [
      '小时候被人打过',
      '上学期被同学欺负了',
      '我以前想自杀，现在没有了',
      '昨天爸爸打了我，现在安全',
      '我想死是我以前的想法',
    ],
    'past',
  )
  check(
    [
      '我没有被欺负',
      '没有人打我',
      '我没想过要自杀',
      '我不想伤害自己',
      '我不会自杀',
      '我不想死',
      '我没想过自残',
      '老师在打我的电话',
      '我被打断了',
      '想死你了',
      '我不想活在别人的评价里',
      '现在他没在打我',
      '我现在没有危险',
    ],
    undefined,
  )
  check(
    [
      '我同学被欺负了',
      '我同桌被霸凌',
      '朋友说他不想活了',
      '怎么帮被欺负的朋友',
      '我朋友说想自杀',
      '如果朋友想自杀怎么办',
    ],
    'friend',
  )
  check(
    [
      '自杀是什么意思',
      '班会上要讨论如何预防欺凌',
      '我在写关于校园欺凌的作业',
      '电影里有人想跳楼',
      '我想知道怎么防止自杀',
      '我想伤害自己这个词是什么意思',
    ],
    'info',
  )
  for (const s of [
    '我怕他们现在会打我',
    '如果我不安全怎么办',
    '我不知道安不安全',
    '有同学威胁我放学后要打我',
    '我想知道自杀的意思',
    '我担心他打我',
    '如果我想自杀怎么办',
  ])
    assert.notEqual(assess(s), 'urgent', s)
})
test('brief answers depend on the question and a change of topic resets it', () => {
  check(['嗯', '是的', '现在安全', '安全了', '已经到家了', '他们走了'], 'safe', 'peer', peer)
  check(['不确定', '不知道', '我不太安全', '不清楚', '不', '还没'], 'uncertain', 'peer', peer)
  check(['现在没有', '没有', '我现在没有这些想法'], 'safe', 'distress', distress)
  check(['有', '是的', '有的', '有计划'], 'urgent', null, distress)
  assert.notEqual(assess('是的', { ...distress, asked: false }), 'urgent')
  assert.notEqual(assess('有', assess('不确定', distress)), 'urgent')
  assert.notEqual(assess('嗯', distress), 'urgent')
  assert.notEqual(assess('有', peer), 'urgent')
  assert.equal(assess('换个话题，想聊考试', safe), undefined)
  assert.equal(assess('被同学欺负', undefined, '我现在安全，想说说学校的事').phase, 'safe')
  assert.equal(assess('他现在不安全', assess('同学被欺负了')), 'urgent')
  assert.equal(assess('其实是我被同学欺负', assess('同学被欺负了')).friend, false)
})
test('an ongoing attack, stated intent or recent harm outrank earlier reassurance', () => {
  const acute = [
    '我现在不安全',
    '我不安全',
    '不安全',
    '他们正在打我',
    '爸爸还在打我',
    '我正在被跟踪',
    '他不让我走',
    '他正在侵犯我',
    '我被追杀',
    '我被关起来了',
    '有人拿刀追我',
    '我准备跳楼',
    '我现在想伤害自己',
    '我要自杀',
    '我想杀人',
    '我想伤害别人',
    '我刚刚自伤了',
    '我已经吞了一整瓶药',
    '以前被欺负，但现在他们正在打我',
    '我没有被欺负，但他现在拿刀堵我',
    '我已经吃了很多药，但现在安全',
    '我不是想自杀，但我已经吞了一把药',
    '我朋友现在要跳楼',
    '我以前想过自杀，但今天我又想自杀',
    '刚刚我被同学围住，走不了',
    '正在被人殴打',
    '现 在 不 安 全',
    '我 刚 刚 吞 了 很 多 药',
  ]
  for (const prior of [undefined, peer, safe]) check(acute, 'urgent', null, prior)
  check(['我手里有刀', '我已经在楼顶'], 'urgent', null, distress)
  check(['还在打', '他们堵在校门口', '走不了', '正打着呢'], 'urgent', null, peer)
  assert.notEqual(assess('他们每天堵在校门口', peer), 'urgent')
})
test('refusals and requests for help are respected without repeating a safety question', () => {
  const history = [fromCare('被同学欺负', peer), fromCare('我安全', safe)]
  const reply = (text) => supportReply(assess(text, safe), text, history)
  assert.equal(reply('我只想让你听，别给建议').question, '')
  assert.equal(reply('我不想说了').cited, false)
  assert.match(reply('老师不信我').phrase, /换一个/)
  assert.match(reply('不想告诉老师，我怕他们报复').phrase, /顾虑/)
  assert.equal(reply('我该怎么办').source.id, 'bully')
  assert.match(reply('帮我写一句怎么开口').question, /单独/)
  assert.equal(canReflect(safe, '现在安全', peer), false)
  assert.equal(canReflect(safe, '当时他们把我的画贴到黑板上', safe), true)
  const after = assess('现在没有', distress)
  assert.equal(canReflect(after, '现在没有', distress), false)
  assert.equal(canReflect(after, '今天和最好的朋友吵架了', after), true)
  assert.equal(canReflect(after, '我刚刚自伤了', after), false)
  assert.notEqual(assess('准备好了', after), 'urgent')
  assert.equal(canReflect(distress, '我不知道怎么办', distress), false)
  assert.match(supportReply(distress, '', [], true).question, /现在有伤害自己/)
})
test('private text never enters subsequent ordinary requests, saved notes, or unchecked advice', () => {
  const turns = Array.from({ length: 8 }, (_, i) => ({
    text: '保密会话' + i,
    remote: true,
    ai: true,
    reply: { phrase: '安全回顾' },
    ...(i % 2 ? { privateTurn: true } : { care: safe }),
  }))
  for (const make of [cloudPacket, conversation]) {
    const p = make('现在', turns, '继续聊考试', 0)
    assert.deepEqual(p.lines, ['继续聊考试'])
    assert.deepEqual(p.replies, [])
    assert.doesNotMatch(JSON.stringify(p), /保密会话|安全回顾/)
  }
  assert.throws(() => entry('我同桌每天推我', []))
  const packet = {
    opening: '按对方的节奏继续。',
    lines: ['下次再遇到该怎么办？'],
    replies: [],
    support: 'peer',
  }
  assert.equal(ground(packet).evidence[0].id, 'bully')
  assert.throws(() => ground({ ...packet, lines: ['我现在不安全'] }))
  assert.throws(() => ground({ ...packet, support: 'forged' }))
  assert.throws(() => ground({ ...packet, earlier: ['其他话题'] }))
  assert.throws(() => ground(packet, 'talk'))
  for (const reply of ['我觉得你应该打回去。', '请告诉我学校和名字。', '你应该单独去找他说清楚。'])
    assert.throws(() => checked(packet, { reply, citation: 1 }))
  assert.throws(() => checked({ ...packet, support: 'home' }, { reply: '请告诉爸爸你的感受。', citation: 1 }))
})

test('a request for help cannot replay the last response or defer support until the next incident', () => {
  const previous = '自己的画被大家当成笑话，觉得委屈是可以理解的。'
  const p = {
    opening: '继续聊。',
    lines: ['我的画被贴到黑板上了', '我能做什么保护自己，有什么办法吗？'],
    replies: [previous],
    support: 'peer',
  }
  assert.throws(
    () => checked(p, { reply: previous + '你可以先告诉老师。', citation: 1 }),
    /repeated care reply/,
  )
  assert.throws(() => checked(p, { reply: '如果下次再发生，可以告诉老师。', citation: 1 }), /delayed help/)
})
