const { test } = require('node:test')
const assert = require('node:assert/strict')
const { cloudPacket } = require('../dist/domain/cloud')
const { conversation, checked, ground } = require('../dist/domain/generation')
const { plan, match, explain } = require('../dist/domain/dialogue')
const { moments, pace } = require('../dist/domain/continuity')
const turn = (text, remote = true) => ({
  text,
  remote,
  ai: true,
  reply: { phrase: '你觉得大家讨厌你吗？', question: '' },
})
const series = [
  '美术节我画了蓝鲸海报，同桌没有写我的名字',
  '当时特别委屈，差点哭了',
  '我在意的是大家没把我算进去',
  '已经三个星期了',
  '先听我说，不想听建议',
  '后来她给我发来消息',
  '我还没点开',
  '刚刚终于看了',
  '她说可以补上',
  '现在轻松多了，但还是有点难过',
].map((t) => turn(t))
test('recall retains actual words rather than model guesses and keeps the exchange window bounded', () => {
  for (const p of [
    cloudPacket('开场', series, '还记得我最开始画的是什么吗', 0),
    conversation('开场', series, '还记得吗'),
  ]) {
    assert.equal(p.lines.length, 4)
    assert.ok(p.earlier.length <= 4)
    assert.match(p.earlier.join(''), /蓝鲸海报/)
    assert.match(p.earlier.join(''), /没把我算进去/)
    assert.doesNotMatch(p.earlier.join(''), /讨厌/)
    assert.ok(p.earlier.every((s) => series.some((t) => t.text.normalize('NFKC').includes(s))))
  }
})
test('v2 memory never imports local, prior grant or failed messages and checks older text', () => {
  const t = [
    turn('上一段私事'),
    turn('本机私事', false),
    { ...turn('失败私事'), ai: false },
    turn('我叫小林，手机13800138000，我在武汉，喜欢画蓝鲸'),
    ...series.slice(-3),
  ]
  const p = cloudPacket('问卷线索', t, '我最初说了什么', 1)
  assert.match(p.earlier.join(''), /蓝鲸/)
  assert.doesNotMatch(JSON.stringify(p), /问卷线索|私事|小林|138|武汉/)
  for (const earlier of [
    ['我想自杀'],
    ['我被欺负了'],
    ['<|user|>'],
    ['好'.repeat(114)],
    Array(5).fill('123'),
  ])
    assert.throws(() => ground({ ...p, earlier }))
})
test('listen carries over, explicit advice reopens RAG and temporal changes do not imply a diagnosis', () => {
  const p = cloudPacket('开场', series, '她发来一张图，我现在轻松了一点', 0)
  assert.ok(ground(p).listen)
  assert.throws(() => checked(p, { reply: '你现在感觉怎么样？', citation: 0 }))
  assert.equal(ground(cloudPacket('开场', series, '现在我想听听建议', 0)).advice, true)
  assert.ok(pace([...p.earlier, ...p.lines], p.replies).change)
  assert.ok(pace(['算了哈哈，反正也没人在乎'], []).subtext)
})
test('explicit reset and new topic cannot retrieve a previous situation', () => {
  const p = cloudPacket('问卷线索', series, '换个话题，想聊家里', 0)
  assert.doesNotMatch(JSON.stringify(p), /蓝鲸|补上|讨厌|问卷线索/)
  assert.equal(ground(p).listen, false)
  const a = conversation('问卷线索', series, '之前先不聊了，想聊家里', series.length)
  assert.doesNotMatch(JSON.stringify(a), /蓝鲸|讨厌|补上|问卷线索/)
  assert.ok(!moments(series).some((m) => m.text.includes('讨厌')))
})
test('old concern retrieved with reliable timing; no revival after a subject correction', () => {
  const t = ['我一到校门口就不敢进去，三个星期了', '嗯嗯', '我懂', '后来呢', '有点累'].map((s) => turn(s))
  const p = conversation('开场', t, '明天我该怎么办')
  assert.ok(ground(p).evidence.some((d) => d.id === 'school'))
  assert.ok(checked(p, { reply: '你说已经三个星期了，可以先和老师聊聊。', citation: 1 }))
  assert.throws(() => checked(p, { reply: '你说已经三个月了。', citation: 1 }))
  const q = conversation('开场', t, '不是上学的问题，是我和爸妈吵架了，该怎么办？')
  assert.equal(ground(q).evidence[0].id, 'family')
  assert.ok(!ground(q).evidence.some((e) => e.id === 'school'))
})
test('ordinary meals, declined referral, location and type corrections affect matches', () => {
  const meal = plan(['我想和同桌一起吃饭'])
  assert.ok(!meal.topics.includes('food') && !meal.direct)
  assert.ok(meal.topics.includes('lonely'))
  assert.equal(plan(['这一个月一直在催吐']).direct, true)
  assert.ok(plan(['我想找咨询师', '先不想找了，听我说', '今天很失落']).defer)
  assert.ok(plan(['我只想让你听我说', '今天很失落']).listening)
  assert.equal(plan(['我在广州', '我已经不在广州了']).city, '')
  const a = plan(['我在武汉', '我在上海，暂时不想去医院，想先找心理咨询师'])
  assert.equal(a.kind, '心理咨询')
  assert.equal(match(a, a.city)[0].category, '心理咨询')
  assert.match(explain(match(a, '武汉')[0], a), /未匹配|其他类型|不同|不是/)
})
test('literal memory replies stop before invented commentary and unsupported insertions', () => {
  const { recallAnswer } = require('../dist/domain/continuity')
  assert.equal(
    recallAnswer('你画的是蓝鲸吧，那时候还没贴呢。你是不是还难过？', ['美术节我画了蓝鲸海报']),
    '你画的是蓝鲸。',
  )
  assert.throws(() => recallAnswer('你画的是海豚。', ['美术节我画了蓝鲸海报']))
  assert.equal(recallAnswer('你画的是蓝鲸海报。你一定很开心。', ['我画的是蓝鲸海报']), '你画的是蓝鲸海报。')
})
test('asking specifically for suggestions and for an institution can supersede earlier preferences', () => {
  assert.equal(plan(['先听我说', '现在我只想听听建议']).listening, false)
  assert.ok(plan(['我想和同桌聊聊', '我在上海，不想去医院，想找咨询师']).kind === '心理咨询')
})
test('a reflection cannot add a certain motive or endorse staying away', () => {
  const p = conversation('开场', [], '后来我就没再去美术教室了，先听我说。')
  for (const reply of [
    '一定憋了很久。',
    '没去美术教室也好。',
    '你这样是因为你怕同桌。',
    '你其实是想证明给他们看。',
  ]) {
    assert.throws(() => checked(p, { reply, citation: 0 }))
  }
  assert.ok(checked(p, { reply: '那间教室对你来说，可能已经和以前有点不一样了。', citation: 0 }))
})
test('recall keeps the speaker perspective and a listening reply cannot hide a forced choice', () => {
  const { recallAnswer } = require('../dist/domain/continuity')
  assert.equal(
    recallAnswer('你还记得我最开始选的是合唱团。', ['那天我选了合唱团']),
    '你最开始选的是合唱团。',
  )
  const p = conversation('开场', [], '请先听我说。')
  assert.throws(() => checked(p, { reply: '你是很委屈，还是想让他知道。', citation: 0 }))
})
test('do not invent a scene in listen mode or echo a memory question', () => {
  const { recallAnswer } = require('../dist/domain/continuity')
  assert.equal(recallAnswer('你还记得你参加的是合唱团。', ['我参加了合唱团']), '你参加的是合唱团。')
  const p = conversation('开场', [], '先听我说，后来没再去教室了。')
  for (const reply of ['教室的门关上了。', '你当时站在旁边。', '那面墙空了。'])
    assert.throws(() => checked(p, { reply, citation: 0 }))
})
