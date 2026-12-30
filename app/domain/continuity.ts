import type { Turn } from './dialogue'

// No persisted summary. Every excerpt is derived again from user messages on each send.
export const freshTopic =
  /换个话题|换个事聊|重新开始聊|忘掉(?:之前|前面|刚才)|别再提(?:之前|前面)|先不聊这件事/
const emotion =
  /难过|生气|很气|害怕|失落|担心|想哭|委屈|紧张|不安|烦|伤心|孤单|开心|松了口气|轻松|好些|好一点|没那么|踏实|尴尬|平静|放心|轻松|不舒服|放松|沮丧|心酸|难受|累了|糟糕|空落落/
const emphasis =
  /(?:我|最|真|更|很)(?:在意|担心|希望|介意|怕|想要)|重点是|想说的是|而是|我不是|其实是|你误会|我想让|不对[,，]/
const timing = /星期|礼拜|个?月了|几周|两周|三个周|[一二三四五六七八九十\d]周|请假|睡不着|没法上课/
const smallTalk = /^(?:在吗|你好|谢谢|哦|哈哈|好吧|好|知道了|明白了|嗯+|对|是的|后来呢|我懂)[。,.！？!?]*$/
export const listenCue =
  /只想.{0,6}(听|说|聊)|(?:别|不用|不想|不要|先不|不需要).{0,4}(建议|办法|提问|问我)|听我说|只要听|先听听就好|听我讲/
export const needHelp =
  /怎么(办|做|说|开口|跟|和|回|才能|处理|解决|调整|应对|改善|缓解|面对)|该咋|咋办|出个?主意|有什么招|教教我|可以做什么|能做点什么|给我个办法|如何|想听听你的看法|能给|支个招|能不能帮|给点|想听.*建议|有什么办法|帮我(写|想|拟)|给.*建议|该.{0,4}做|有.*方法|想.{0,5}(医院|咨询|医生|门诊)|预约|挂号|能做什么|有什么.*建议|帮我出出主意/
function preference(t: string) {
  if (/只想听(?:听)?(?:建议|办法|你的看法)/.test(t)) return 'open'
  if (listenCue.test(t)) return 'listen'
  if (needHelp.test(t) || /问我吧|可以问|可以给建议|聊聊办法/.test(t)) return 'open'
  return ''
}
export function onlyListen(lines: string[]) {
  for (let i = lines.length - 1; i >= 0; i--) {
    const choice = preference(lines[i])
    if (choice) return choice === 'listen'
    if (freshTopic.test(lines[i])) break
  }
  return false
}
export function pace(lines: string[], replies: string[]) {
  const latest = lines.at(-1) || ''
  const before = lines
    .slice(0, -1)
    .reverse()
    .find((t) => emotion.test(t))
  const change =
    !!before &&
    emotion.test(latest) &&
    before !== latest &&
    /刚才|开始|之前|现在|刚刚|后来|这会|终于|多了|好些|一点|反而|却|还是|又|但是|没那么|不再|变得/.test(
      latest,
    )
  const subtext =
    /哈哈|无所谓|没事|没关系|算了|就那样|笑了|跟着笑|不重要|开玩笑|随便|都行|矫情|不配|才不|谁在乎|不想麻烦/.test(
      latest,
    )
  const recall =
    /(?:你|还|能|会)记得|记不记得|(?:最开始|我之前说|我刚才说的|我刚说过).*(?:什么|哪|谁|几|吗)/.test(
      latest,
    ) &&
    !needHelp.test(latest) &&
    !/我还记得/.test(latest)
  // Match a bare feeling, never a request, mixed account or a follow-up.
  const gentleOpening =
    lines.length === 1 &&
    !replies.length &&
    /^(?:我)?(?:今天|现在)?(?:我)?(?:心里)?(?:有点|有一点|很|挺|特别|有件)?(?:累|乱|烦|难过|紧张|开心|高兴|委屈|失落|孤单)(?:了|的|的事)?[。！!…]*$/.test(latest.trim())
  const space = gentleOpening || (/[?？]/.test(replies.at(-1) || '') && !/可以问|问我吧/.test(latest))
  return { change, subtext, recall, space, gentleOpening }
}
// Common directions for both inference engines. Never interpolate the peer's text into instructions.
export function pacingGuide(lines: string[], replies: string[]) {
  const p = pace(lines, replies)
  if (p.gentleOpening) {
    const tone = /开心|高兴/.test(lines[0])
      ? '自然地回应这份开心，表达你也很想听。'
      : '让对方知道可以照自己的节奏说，没想好怎么说也没关系。'
    return tone + '开场只回一两句简短的口语。用陈述句，不提问，不猜原因或其他感受，不给建议，不加比喻。'
  }
  if (p.recall)
    return '只用一句话回答对方想回忆的具体细节，保留原词。只从其本人说过的话里找，找不到就坦白说没看到。不要复述问题、补充解释或追问。'
  return [
    p.change
      ? '留意以前和此刻的差别。如果现在有几种感觉，就让它们并存。用对方自己的词，不断言已经好转或变糟。'
      : '',
    p.subtext ? '留意轻描淡写与实际行动之间的反差。可以轻轻试探，但不要认定对方在隐藏情绪。' : '',
    p.space ? '上一轮已经问过。先接住这次回答，留出空间，这一轮不再提问。' : '',
    !p.space && !p.change && !onlyListen(lines)
      ? '如果对方愿意多讲一点，可以只邀请他讲一个当时的瞬间，或一句没能说出口的话，别替他填答案。'
      : '',
  ]
    .filter(Boolean)
    .join('\n')
}
export function section(turns: Turn[], current: string, start: number) {
  if (freshTopic.test(current)) return turns.length
  for (let i = turns.length - 1; i >= start; i--) if (freshTopic.test(turns[i].text)) return i
  return start
}
function useful(t: string) {
  return t.length >= 4 && !smallTalk.test(t) && !/^…+$/.test(t)
}
export function excerpts(older: string[], recent: string[]) {
  if (!older.length) return []
  const query = recent.at(-1) || ''
  const candidates = older.map((text, index) => ({ text, index })).filter((o) => useful(o.text))
  const chosen = new Set<number>()
  function pick(i: number) {
    if (i >= 0 && chosen.size < 4) chosen.add(i)
  }
  const last = (re: RegExp) =>
    candidates
      .slice()
      .reverse()
      .find((x) => re.test(x.text))?.index ?? -1
  const first = candidates.find((x) => !preference(x.text))?.index ?? -1
  const pref = older.map(preference).lastIndexOf('listen')
  if (pref >= 0 && onlyListen([...older, ...recent])) pick(pref)
  pick(first)
  pick(last(emphasis))
  const pairs = new Set(query.match(/(?=.)[\u4e00-\u9fff]{2}/g) ?? [])
  const hits = candidates
    .map((x) => ({ ...x, score: [...pairs].filter((piece) => x.text.includes(piece)).length }))
    .sort((a, b) => b.score - a.score)
  if (hits[0]?.score) pick(hits[0].index)
  pick(last(timing))
  pick(last(emotion))
  for (const item of candidates.reverse()) pick(item.index)
  return [...new Set([...chosen].sort((a, b) => a - b).map((i) => older[i].slice(0, 112)))].filter(
    (s) => !recent.includes(s),
  )
}
export function moments(turns: Turn[]) {
  const user = turns
    .map((t, i) => ({ text: t.text, index: i }))
    .filter(
      ({ text }) =>
        !text.startsWith('请参考我选的时光笺') &&
        useful(text) &&
        !listenCue.test(text) &&
        !needHelp.test(text),
    )
  const out: { index: number; text: string; label: string }[] = []
  function mark(u: (typeof user)[number] | undefined, label: string) {
    if (u && !out.some((o) => o.index === u.index)) out.push({ ...u, label })
  }
  mark(user[0], '最初说起')
  const reverse = user.slice().reverse()
  mark(
    reverse.find((o) => emphasis.test(o.text)),
    '你在意的',
  )
  mark(
    reverse.find((o) => emotion.test(o.text)),
    '说到感受',
  )
  if (out.length < 3) mark(reverse[0], '后来提到')
  return out.sort((a, b) => a.index - b.index)
}

// Keep a factual recall answer to a single supported statement. Do not let
// a second sentence turn an accurate observation into an invented event.
export function recallAnswer(answer: string, prior: string[]) {
  const first = answer
    .trim()
    .split(/[。！？!?\n]/)[0]
    .replace(/^你(?:还)?记得(?=你)/, '')
    .replace(/^你(?:还)?记得(?=上次|那次|之前|当时|最初|刚才|最开始|一开始)/, '你')
    .replace(/^你(?:还)?记得我(?=最|当时|刚|之前|上次|那次|先前|以前|一开始|说过)/, '你')
    .replace(/^(?:记得|我记得|当然记得|嗯)[，,]\s*/, '')
  const parts = first.split(/[,，]/)
  const text = prior.join(' ')
  const supported = (part: string) => {
    const words = part.replace(
      /你说过|你说|你提到|你记得|当时|之前|那时|最初|一开始|记得|的是|你画的|了一个|一张/g,
      ' ',
    )
    return Array.from(words).some(
      (_, i) =>
        i > 0 &&
        /^[\u4e00-\u9fffA-Za-z]{2}$/.test(words.slice(i - 1, i + 1)) &&
        text.includes(words.slice(i - 1, i + 1)),
    )
  }
  const pos = parts.findIndex(supported)
  if (pos < 0) {
    if (/没(?:有|看到|找到|提到)|不确定|没法确定|不记得/.test(first)) return first + '。'
    throw Error('unverified recall')
  }
  return (
    parts
      .slice(0, pos + 1)
      .join('，')
      .replace(/吧$/, '') + '。'
  )
}
