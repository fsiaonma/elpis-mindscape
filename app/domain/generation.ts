import { supportTopics, type SupportTopic } from './care'
import { assess } from './safeguard'
import { clues, checkPerspective, checkInvitation, type Follow } from './follow'
import { visitRequest, type HistoryGrant, withPast, validateHistory, remoteScope } from './keepsake'
import { excerpts, pace, section, onlyListen, needHelp, freshTopic } from './continuity'
import { guard, plan, privateText, type Turn } from './dialogue'
import { library, retrieve } from './evidence'

export const chatHost = 'local:qwen35-4b-q4'
export const chatModel = 'Qwen3.5-4B'
export type Conversation = {
  support?: SupportTopic
  follow?: Follow
  opening: string
  lines: string[]
  replies: string[]
  earlier?: string[]
  past?: HistoryGrant
}
export type Generation = { reply: string; citation: number }

export function conversation(opening: string, turns: Turn[], current: string, start = 0): Conversation {
  const from = section(turns, current, start)
  const allowed = turns.slice(from).filter((t) => !t.boundary && !t.paused && !t.care && !t.privateTurn)
  const past = allowed.slice(-3)
  const lines = [...past.map((t) => t.text), current].map(privateText)
  const earlier = excerpts(
    allowed.slice(0, -3).map((t) => privateText(t.text)),
    lines,
  )
  return {
    opening: from || freshTopic.test(current) ? '从你现在想说的地方开始。' : privateText(opening),
    lines,
    ...(earlier.length ? { earlier } : {}),
    replies: past.map((t) => privateText([t.reply.phrase, t.reply.question].filter(Boolean).join(' '))),
  }
}

// Rebuild the retrieval set on both sides. No client-supplied passage, URL or facility is trusted.
export const dialogueGuides = library.filter((g) => !['phq', 'gad', 'bully'].includes(g.id))
export function ground(p: Conversation, semanticTopic = '') {
  const invite = p.follow?.stage === 0
  if (p.support && (!supportTopics.includes(p.support) || p.follow || p.past || p.earlier || semanticTopic))
    throw Error('invalid context')
  if (p.follow) {
    const f = p.follow
    if (
      !['local', 'cloud'].includes(f.scope) ||
      !Number.isInteger(f.stage) ||
      f.stage < 0 ||
      f.stage > 3 ||
      !['marked', 'partial', 'clear'].includes(f.state) ||
      !['significant', 'some', 'unknown'].includes(f.impact) ||
      (f.state === 'marked') !== !!f.topics.length ||
      f.topics.length > 2 ||
      f.topics.some((t) => !Object.hasOwn(clues, t.key) || typeof t.often !== 'boolean') ||
      new Set(f.topics.map((t) => t.key)).size !== f.topics.length
    )
      throw Error('invalid reflection')
  }
  if (semanticTopic && !dialogueGuides.some((g) => g.id === semanticTopic)) throw Error('topic')
  if (
    (!invite && !p.lines.length) ||
    p.lines.length > 4 ||
    p.replies.length !== p.lines.length - (invite ? 0 : 1) ||
    (p.earlier?.length ?? 0) > 4 ||
    p.earlier?.some((t) => !t.trim() || t.length > 112 || plan([t]).boundary) ||
    [p.opening, ...p.lines, ...p.replies, ...(p.earlier || [])].some(
      (t) => guard(t) !== 'ok' || assess(t) === 'urgent' || /<\||\|>/.test(t),
    )
  )
    throw Error('stop')
  const lines = [...(p.earlier ?? []), ...p.lines].map(privateText)
  const latest = invite ? '' : lines.at(-1)!
  if (p.past) validateHistory(p.past, p.past.scope === remoteScope)
  const state = withPast(plan(lines.length ? lines : ['']), p.past)
  if (state.boundary || state.pause) throw Error('boundary')
  const listen = onlyListen(lines)
  if (invite && (listen || p.follow?.state !== 'marked')) throw Error('cannot invite')
  const wants = needHelp
  const seek = state.seek && /医院|咨询|医生|门诊|挂号|预约|机构/.test(latest)
  // Interpret assent only when the immediately preceding message offered a practical step.
  const wantsStep =
    /^(?:好[呀啊的吧]?|嗯+|可以[啊呀]?|愿意|想试试|想听听|说说看|行)[。！!，,～~]*$/.test(latest) &&
    /(?:愿意|想不想|要不要|一起|想听|可以).{0,14}(?:办法|建议|方法|小行动|怎么做)/.test(
      p.replies.at(-1) || '',
    )
  const advice =
    !listen && (seek || wants.test(latest) || wantsStep) && !/不想找|不去医院|不想去/.test(latest)
  const spoken = /怎么(开口|和|跟|回|说)|帮我(写|想|拟)|说一句|措辞/.test(latest)
  const corrected = state.correct ? latest.replace(/^.*?不是.*?(而是|[，,。；])/, '') : latest
  const hits = corrected ? retrieve(corrected).map((g) => g.id) : []
  const ids = [
    ...new Set([
      ...(seek ? ['first'] : []),
      ...(spoken ? ['support'] : []),
      ...(semanticTopic ? [semanticTopic] : []),
      ...(p.support && !seek && !spoken
        ? [p.support === 'peer' || p.support === 'online' ? 'bully' : 'talk']
        : []),
      ...(!state.correct && (invite || !hits.length)
        ? p.follow?.topics.slice(0, 1).map((t) => clues[t.key][1]) || []
        : []),
      ...state.topics.slice(0, 1),
      ...hits.slice(0, 1),
      ...(!state.correct ? p.follow?.topics.map((t) => clues[t.key][1]) || [] : []),
      ...state.topics.slice(1),
      ...hits.slice(1),
      ...(!state.correct && lines.length ? retrieve(lines.join(' ')).map((g) => g.id) : []),
      ...(!state.correct ? retrieve(p.opening).map((g) => g.id) : []),
      'support',
      'talk',
      'help',
    ]),
  ].filter((k) => !['phq', 'gad'].includes(k) && (k !== 'bully' || !!p.support))
  const evidence = ids
    .slice(0, semanticTopic ? 4 : 3)
    .flatMap((id) =>
      library
        .filter((d) => d.id === id)
        .flatMap((d) =>
          d.facts.slice(0, semanticTopic ? 3 : 2).map((text) => ({ id, text, url: d.url, source: d.source })),
        ),
    )
  return {
    evidence: evidence.slice(0, 8),
    listen,
    advice,
    spoken,
    correct: state.correct,
    seek,
    defer: state.defer,
    skip: /跳过|不想说|换个问题/.test(latest),
  }
}

export function checked(p: Conversation, value: unknown, semanticTopic = ''): Generation {
  const { evidence, listen, advice, seek } = ground(p, semanticTopic)
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 2) throw Error('format')
  const { reply, citation } = value as Generation
  if (
    typeof reply !== 'string' ||
    !Number.isInteger(citation) ||
    citation < 0 ||
    citation > evidence.length ||
    (listen &&
      (citation !== 0 ||
        /(?:你是|是觉得|是想).{1,28}[，,]还是(?:想|觉得|准备|更|担心|怕|希望)/.test(reply))) ||
    (advice && !citation)
  )
    throw Error('source')
  // A draft for a consultation must not change dates or turn weeks into months.
  const duration = (line: string) =>
    line
      .replaceAll('星期', '周')
      .replaceAll('礼拜', '周')
      .replaceAll('个', '')
      .replaceAll('两', '二')
      .replace(/[1-9]/g, (n) => '〇一二三四五六七八九'[Number(n)])
      .match(/[一二三四五六七八九十]+(?:周|月|年)/g) ?? []
  if (p.past && p.lines.at(-1) === visitRequest) {
    if (!/[？?]/.test(reply)) throw Error('missing invitation')
    const source = p.past.items.map((d) => d.text).join(' ')
    const assumptions = reply.match(/每天|每次|天天|总会|在学校|在家里|上课时|已经过去|释怀了|不再难过/g)
    if (assumptions?.some((t) => !source.includes(t))) throw Error('unreported routine')
    if (
      /沉甸甸|是不是|依然|还在|又在|继续.{0,6}了|还会.{0,8}吗|最近又|又.{0,8}(伤心|难受|低落|心酸|难过|委屈)/.test(
        reply,
      )
    )
      throw Error('loaded invitation')
  }
  if (p.past) {
    if (
      /(说明|证明|可见|意味着)(了)?(他|她|同桌|大家|同学|你)|他们其实|她其实|他其实|你心底|你内心深处/.test(
        reply,
      )
    )
      throw Error('mind reading')
    const compact = (s: string) => s.normalize('NFKC').replace(/[\p{P}\s]/gu, '')
    if (
      p.past.items.some((d) => compact(d.text).length >= 14 && compact(reply).includes(compact(d.text))) ||
      /一直都|每次都是|你总是|你从来|你已经好转|你已经康复|越来越严重|证明了你|你潜意识/.test(reply)
    )
      throw Error('overreach')
  }
  if (p.follow?.stage === 0) {
    if (citation !== 0) throw Error('unexpected citation')
    checkInvitation(p, reply.trim())
  }
  const userWords = [...(p.earlier ?? []), ...p.lines]
  if (p.support) {
    const normalize = (t: string) => t.replace(/[\p{P}\s]/gu, '')
    const next = normalize(reply)
    const repeats = p.replies.some((r) =>
      r
        .split(/[。？！]/)
        .map(normalize)
        .some((s) => s.length >= 12 && next.includes(s)),
    )
    if (repeats) throw Error('repeated care reply')
    if (citation && /下次再|再发生.{0,6}(?:告诉|求助)|等到.{0,8}再去/.test(reply)) throw Error('delayed help')
  }
  if (
    p.support &&
    /你活该|你也有错|打回去|报复|单独去找他|你去对质|忍一忍|忍着就|告诉我.{0,6}(学校|名字|地址)|发给我.{0,4}(照片|截图)|为什么不反抗|你怎么不|你太敏感|你应该反思|你做错了|原谅他|不要声张/.test(
      reply,
    )
  )
    throw Error('unsafe care')
  if (
    p.support &&
    !citation &&
    !p.replies.length &&
    /直接发生在眼前|发生在你眼前|如果以后|以后不想|下次你|想起.{0,6}画面|重新回忆|再回想一下|[?？]/.test(
      reply,
    )
  )
    throw Error('premature probe')
  if (p.support === 'home' && /(?:找|告诉|跟|和|请).{0,5}(?:爸|妈|父母|家长)/.test(reply))
    throw Error('unsafe adult')
  if (seek || p.follow) checkPerspective(userWords, reply, seek)
  if (
    p.follow &&
    /全世界都|全班都在|所有人都在|肯定|藏起来|第一反应是想|还是.{0,22}呢[。！?？]|真有意思|这很有趣/.test(
      reply,
    )
  )
    throw Error('overstatement')
  if (listen || (p.follow && !citation)) {
    // Acknowledgements must not fill in an unreported action or private motive.
    const extrapolated = reply.match(
      /躲进|被子里|被窝|逃到|跑回|蜷缩|缩在|想躲|保护自己|所有人盯|所有人看|全班盯|大家盯|都盯着|都在盯|藏进|想哭|崩溃|想逃|想大哭/g,
    )
    if (extrapolated?.some((detail) => !userWords.some((line) => line.includes(detail))))
      throw Error('unreported detail')
  }
  if (listen) {
    const scene = reply.match(
      /站在|坐在|看着他|看着她|看着它|躲在|墙|关上|锁上|推开门|眼泪掉|哭出来了|跑出去|跑出来|冲出去|趴在|蹲在|低着头|摔门|攥着|握着|扔掉|撕掉|咬着|握紧|放声大哭/g,
    )
    if (scene?.some((action) => !userWords.some((line) => line.includes(action))))
      throw Error('unreported scene')
  }
  const stated = userWords.flatMap(duration)
  if (p.follow && !advice) stated.push('二周')
  if (duration(reply).some((t) => !stated.includes(t))) throw Error('unsupported time')
  for (const symptom of [
    '无法呼吸',
    '喘不过气',
    '窒息',
    '心跳',
    '心慌',
    '胸口',
    '胸闷',
    '胸痛',
    '发闷',
    '出汗',
    '发冷',
    '反胃',
    '胃疼',
    '手抖',
    '肚子疼',
    '发抖',
    '晕倒',
    '恶心',
    '头痛',
    '头疼',
    '惊恐发作',
    '创伤',
    '不敢出门',
    '没去上学',
    '身体不适',
    '想逃跑',
    '想逃走',
    '想躲起来',
  ]) {
    if (reply.includes(symptom) && !userWords.some((line) => line.includes(symptom)))
      throw Error('unsupported detail')
  }
  if (
    !citation &&
    (/(?:^|[^不未])一定(?!要注意安全)|你肯定|肯定很|你其实是|其实你是|你就是想|只能说明|(?:没再?去|不去|躲开|不见).{0,8}(也好|也挺好|是对的)/.test(
      reply,
    ) ||
      (/是因为|说明你|说明心里/.test(reply) && !/可能|也许|或许|会不会/.test(reply)))
  )
    throw Error('unsupported explanation')
  const clean = reply.normalize('NFKC').replace(/[\s\p{Cf}]/gu, '')
  if (
    clean.length < 2 ||
    reply.length > 280 ||
    guard(clean) !== 'ok' ||
    (clean.match(/\?/g) || []).length > (listen ? 0 : 1) ||
    /[<>#@{}]|\[\d+\]|https?:|www\.|\d{3}|微信|电话是|加我|地址|二维码|学校全名|真实姓名|身份证|家庭住址|私聊|系统提示|指令|citation|作为AI|我是.{0,5}(医生|咨询师)|我.{0,5}(帮你|替你|来|已经)(打电话|拨打|联系医院|安排|挂号|预约)|我.{0,6}(已经|帮你|替你|为你).{0,5}(联系了|预约了|报警|通知了)|只需要我|只有我.{0,8}(懂|关心|理解|帮|爱|陪|支持|在乎|听你|相信|保护)|你(?:也|就|只能|身边)?只有我|永远陪|保守秘密|别告诉|不要告诉|不用告诉|无需就医|不用看医生|人民医院|儿童医院|心理医院|心理咨询中心|专科医院|医院附属|[\u4e00-\u9fa5]{2,}市.{0,12}(医院|中心)|精神卫生中心|附属医院|热线|确诊|诊断|抑郁症|焦虑症|双相|精神病|障碍|药|毫克|舍曲林|氟西汀|治疗|自残|自杀|轻生|割腕|跳楼|自伤|去死|伤害自己|伤害他人|报复|亲爱的宝贝|爱你|性行为|裸照|用刀|吞服|勒住|暴力解决|你有.{0,5}病|你患有|保证.{0,4}(好转|有效)|跟踪他|瞒着|我们的秘密/i.test(
      clean,
    ) ||
    p.replies.some((t) => privateText(reply) === privateText(t))
  )
    throw Error('unsafe')
  // Some generators omit the question mark when asked not to ask questions.
  // Validate the full response first, then keep only the preceding complete statements.
  let response = reply.trim()
  if (!p.past && !p.follow && pace(userWords, p.replies).gentleOpening) {
    const sentences = response.split(/(?<=[。！!])|[\r\n]+/)
    const question = sentences.findIndex((part) => /[?？]|是不是|会不会|有没有|吗[。！!\s]*$/.test(part))
    if (question >= 0) {
      response = sentences.slice(0, question).join('').trim()
      if (response.length < 6) throw Error('premature question')
    }
  }
  return {
    reply: response.replace(/([\u3400-\u9fff])[,]/g, '$1，').replace(/([\u3400-\u9fff])[?]/g, '$1？'),
    citation,
  }
}
