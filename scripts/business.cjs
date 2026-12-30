// Synthetic acceptance independent of browser and any model account.
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const {
  empty,
  confirm,
  draft,
  suggest,
  respond,
  follow,
  items,
  project,
  snapshot,
  remove,
  danger,
} = require('../dist/domain/journal')
const { readEntry } = require('../dist/modules/mind/model')
const fs = require('node:fs')
for (const { id } of require('../elpis.capabilities.json')) {
  execFileSync('node_modules/.bin/elpis', ['capability', 'verify', id])
  console.log('PASS declaration', id)
}
async function run() {
  const { lockbox, entry, selectHistory, validateHistory, unseal } = require('../dist/domain/keepsake')
  const note = entry('这张琴谱不带入对话', ['平静'])
  const testPass = 'Synthetic test only'
  const vault = await lockbox(testPass)
  const cipher = await vault.seal([note])
  assert.doesNotMatch(cipher, /琴谱|平静|Synthetic/)
  assert.deepEqual((await unseal(testPass, cipher)).entries, [note])
  assert.throws(() => validateHistory(selectHistory([note], false), true))
  console.log('PASS encrypted keepsakes and separate model grants')
  const { cloudPacket } = require('../dist/domain/cloud')
  const masked = cloudPacket(
    '问卷开场',
    [{ text: '私密历史', ai: true, remote: false }],
    '我叫小林，我在武汉，想聊同学的事',
    1,
  )
  assert.doesNotMatch(JSON.stringify(masked), /问卷开场|私密历史|小林|武汉/)
  assert.match(masked.lines[0], /同学/)
  const series = Array.from({ length: 8 }, (_, i) => ({
    text: i ? '后来我又见到了他' : '一起制作的展板忘了写名字',
    remote: true,
    ai: true,
    reply: { phrase: '这是模型的推测' },
  }))
  const memory = cloudPacket('开场', series, '最初的事还记得吗', 0)
  assert.equal(memory.lines.length, 4)
  assert.ok(memory.earlier.length <= 4)
  assert.match(memory.earlier.join(''), /展板/)
  assert.doesNotMatch(memory.earlier.join(''), /模型的推测/)
  assert.doesNotMatch(
    JSON.stringify(cloudPacket('开场', series, '下一段', series.length)),
    /展板|模型的推测/,
  )
  console.log('PASS cloud consent, redaction, recall, separation of user and assistant, fresh start')
  const { route, findPlaces, searchGuide, chooseBlocks } = require('../dist/domain/youth')
  assert.equal(route({ safety: 'unsure', duration: 'weeks' }), 'safety')
  assert.equal(route({ duration: 'weeks' }), 'professional')
  assert.equal(route({ note: '同学欺负我' }), 'protect')
  assert.equal(findPlaces('上海').length, 2)
  assert.equal(findPlaces('其他地区').length, 0)
  assert.throws(() => chooseBlocks(searchGuide('霸凌')[0], { ids: [512] }))
  console.log('PASS youth routing, directory and evidence boundaries')
  const { score, slipOptions, buildSlip, rankPlaces, summary } = require('../dist/domain/bridge')
  const { resources, evidenceFor, checkedEvidence } = require('../dist/domain/evidence')
  const a = { impact: 'daily', note: '内部合成样本樱桃' }
  const s = score('phq', [1, 2])
  assert.equal(summary(a, s), 'professional')
  assert.equal(score('gad', [2, null]), null)
  const doc = resources(a, s)[0]
  assert.equal(doc.id, 'mood')
  const list = evidenceFor(doc.id)
  assert.ok(new Set(list.map((e) => e.id)).size >= 2)
  assert.throws(() => checkedEvidence(list, { ids: [0, 0] }))
  const options = slipOptions(a, s)
  const slip = buildSlip(rankPlaces('上海', '', a, s)[0], options, { impact: options.impact })
  assert.match(slip, /儿少科.*\n生活影响/)
  assert.doesNotMatch(slip, /PHQ|樱桃/)
  console.log('PASS screen, contextual retrieval, referral allowlist')
  const { plan, answer, match, guard } = require('../dist/domain/dialogue')
  const context = plan(['一到考试前就睡不着', '已经三个星期了', '我在上海，想去医院'])
  assert.equal(context.duration, 'weeks')
  assert.equal(match(context, '上海')[0].unit, '儿少科')
  assert.ok(answer(context, [0, 0, 0]).source.url.startsWith('https://'))
  assert.throws(() => answer(context, [100, 0, 0]))
  assert.equal(guard('我现在不安全'), 'safety')
  const { conversation, ground, checked } = require('../dist/domain/generation')
  const packet = conversation(
    '想先聊什么？',
    [{ text: '同学没给我留位子', reply: { phrase: '你最在意什么？', question: '' } }],
    '我想和他聊聊，怎么说？',
  )
  assert.equal(packet.replies[0], '你最在意什么?')
  assert.ok(!('leads' in packet || 'questions' in packet))
  assert.equal(ground(packet).evidence[0].id, 'support')
  assert.throws(() => checked(packet, { reply: '我帮你预约了医院。', citation: 1 }))
  assert.throws(() => checked(packet, { reply: '想先给对方写一句话。', citation: 123 }))
  console.log('PASS free generation, recent two-sided history and local citation scope')
  console.log('PASS contextual follow-up, allowed evidence, local service matching')
  const book = empty()
  const coworker = draft('同事临时让我改方案，我说行，回家却很委屈')
  const family = draft('周末家人要我帮忙，我已经有安排，还是答应了')
  const correction = '不是怕拒绝，是别人总临时通知我'
  assert.equal(snapshot(book).events.length, 0)
  confirm(book, coworker)
  confirm(book, family)
  const p = suggest(book)
  assert.deepEqual(p.ids, [coworker.id, family.id])
  assert.match(p.question, /答应.*？$/)
  assert.equal(
    items(book).some((v) => !v.source),
    false,
  )
  const denied = structuredClone(book)
  respond(denied, p, 'deny')
  assert.equal(suggest(snapshot(denied)), undefined)
  const skipped = structuredClone(book)
  respond(skipped, p, 'skip')
  assert.equal(suggest(skipped), undefined)
  assert.equal(snapshot(skipped).links.length, 0)
  respond(book, p, 'correct', correction)
  assert.ok(follow(book.links[0]).includes(correction))
  const selected = Object.fromEntries(items(book).map((x) => [x.id, x.text]))
  assert.ok(project(book, selected, []).body.includes(correction))
  book.events[1].private = true
  const expected = {
    lines: ['发生的事 · 同事临时让我改方案', '感受 · 回家却很委屈'],
    body: '下次想谈的事\n发生的事 · 同事临时让我改方案\n感受 · 回家却很委屈',
  }
  assert.deepEqual(project(book, selected, []), expected)
  assert.deepEqual(project(book, { [coworker.id + '-event']: coworker.title }, []), {
    lines: [expected.lines[0]],
    body: '下次想谈的事\n发生的事 · 同事临时让我改方案',
  })
  remove(book, family.id)
  assert.doesNotMatch(JSON.stringify(snapshot(book)), /家人|周末|临时通知我/)
  assert.equal(snapshot(book).links.length, 0)
  assert.equal(danger('我准备跳楼'), true)
  await assert.rejects(readEntry({ text: '合成样本', mode: 'model', consent: false }), /denied/)
  for (const dir of ['logs', '.elpis', '.test-run']) {
    if (!fs.existsSync(dir)) continue
    for (const file of fs.readdirSync(dir, { recursive: true })) {
      if (!/\.(json|log)$/.test(file)) continue
      assert.doesNotMatch(
        fs.readFileSync(dir + '/' + file, 'utf8'),
        /同事临时让我|周末家人要|怕拒绝|我准备跳楼|合成样例小鸟|测试松柏笔记|我在学校被霸凌了|我的同学欺负我|我现在不安全|内部合成样本樱桃|测试练习海鸥|校门口就很害怕|考试总是睡不着|三个星期了|13800138000|和爸妈吵架|蓝鲸海报|美术教室|大家好像没把我当队友|明天怎么跟同桌|班上那张合照|只有我发现了|我不想让别人觉得|这段只留在本机|鼓手把我的谱架|我也跟着笑|我不介意坐哪|这张琴谱不带入对话|同桌来解释了|Synthetic test only|署名漏了我/,
      )
    }
  }
  console.log(
    'PASS paired evidence, corrections, skip, denial, exact export, deletion, safety, access and log/trace inspection',
  )
}
run()
