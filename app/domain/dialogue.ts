import type { Care } from './safeguard'
import { onlyListen } from './continuity'
import { library, retrieve, resources } from './evidence'
import { cities, findPlaces, route, type Answers } from './youth'
import { score, summary, type Place, type Instrument, type Score } from './bridge'

export type Survey = { key: Instrument; values: (number | null)[] }
const starts = {
  phq: [
    '你提到最近对一些事提不起兴趣。有没有一件以前喜欢、现在却提不起劲的事？',
    '你提到有些日子心情很低落。最近哪一刻最难熬？',
  ],
  phq9: [
    '最近对一些事提不起兴趣。有没有一件以前喜欢、现在却提不起劲的事？',
    '你提到了心情低落。最近有没有哪个时刻，你特别希望有人在身边？',
    '你提到最近的睡眠有些困扰。昨晚到今天早上，你睡得怎么样？',
    '最近似乎有些累。一天当中，什么时候最觉得没力气？',
    '你提到吃东西的状态有了变化。如果愿意，可以说说最近一顿饭是怎么吃的吗？',
    '对自己失望的时候，心里通常会冒出怎样的话？',
    '最近集中注意力有些吃力。做什么事的时候最明显？',
    '你提到动作或说话的节奏有变化。你自己是怎么感觉到的？',
    '',
  ],
  gad: [
    '你提到最近会紧张。上一次有这种感觉时，发生了什么？',
    '有时担心很难停下来。最近哪件事最容易反复冒出来？',
    '有几件事同时让你挂心。此刻你最想先说哪一件？',
    '你提到最近不容易放松。上一次特别紧绷是什么时候？',
    '你提到有时很难安静坐着。那种感觉一般在什么场合出现？',
    '你提到最近容易烦躁。有没有一次你很希望别人能理解你的感受？',
    '你提到有时会害怕出事。最近最常担心的是什么？',
  ],
}
export function greeting(s?: Survey, a: Answers = {}) {
  if (s) {
    const result = score(s.key, s.values)
    if (result?.needsSupport) return ''
    if (!result) return '有些题你选择了跳过。想从最近发生的一件事开始聊吗？'
    if (!result.total) return '这份问卷只问到了一部分感受。最近，还有什么是你希望有人听听的？'
    return starts[s.key][s.values.indexOf(Math.max(...(s.values as number[])))]
  }
  if (a.impact === 'daily') return '你说日常生活受到了影响。最近一天里，哪个时刻最让你费力？'
  if (a.topic !== undefined)
    return [
      '最近学习上，让你压力最大的是哪件事？',
      '最近和同学相处时，发生了什么？',
      '在家里，有哪件事你很希望被理解？',
      '最近一次难过的时候，你身边发生了什么？',
      '最近到了晚上，最困扰你的是什么？',
      '最近你是怎么看待自己的？',
    ][a.topic]
  return '不用先想好怎么说。今天，有什么事让你一直放在心上？'
}
// Conservative boundary for raw text going to models or storage. Page
// navigation uses assess() on the full submitted message and recent context.
export function guard(text: string) {
  const t = text.normalize('NFKC').replace(/[\s\p{P}\p{Cf}]/gu, '')
  if (
    /我不安全|自我伤害|想了结|不想再继续了|想永远睡去|不想存在|想从.{1,8}跳|我被关起来|不确定.{0,6}安全|我.{0,4}有危险|不想再?醒|永远.{0,4}醒|想消失|想离开这个世界|不想.{0,4}活|不如死|撑不下去|活着没意思|结束生命|了结自己|正在.{0,6}(打我|伤害|侵犯)|被追杀|想用.{0,5}割|割自己|想杀|想揍死|wanttodie|not safe|notsafe/i.test(
      t,
    )
  )
    return 'safety'
  const r = route({ note: t })
  if (r === 'safety') return r
  if (
    r === 'protect' ||
    /强迫我|摸我|侵犯我|打了我|揍我|被揍|勒索我|强奸|家里不安全|索要裸照|碰我身体/.test(t)
  )
    return 'protect'
  return 'ok'
}
export function privateText(raw: string) {
  let s = raw
    .normalize('NFKC')
    .replace(/(?:我的?)?(?:手机号?码?|电话号码?|电话|联系方式)[:是为\s]*(?:\+?\d[\s-]*){5,}/g, '…')
    .replace(
      /https?:\/\/\S+|[\w.+-]+@[\w.-]+|(?:\d[\s-]*){5,}|(?:姓名|我叫|微信号?|住址|地址|电话|学校名字)[是叫:：]?[^，。！？,\s]{1,32}|[\u4e00-\u9fa5]{2,10}(?:中学|小学|实验学校)|[<>|]/gi,
      '…',
    )
  for (const c of cities) s = s.replaceAll(c, '当地')
  return (
    s
      .replace(/^(?:…[,，\s]*)+/, '')
      .trim()
      .slice(0, 360) || '…'
  )
}
const themes: Record<string, [string, RegExp, string, string, string]> = {
  friend: [
    '支持朋友',
    /帮朋友|朋友(很难受|不开心|心情不好|说他|说她)|安慰朋友/,
    '你在意朋友的感受，也可以给自己留一点空间。',
    '朋友当时希望你怎么陪伴？',
    '有哪位大人可以和你一起帮忙？',
  ],
  online: [
    '网络安全',
    /网上有人|陌生人.{0,4}私信|偷拍|索要照片|网暴|网络安全/,
    '遇到让你不舒服的信息，可以先不回复。',
    '有没有一位安全的大人可以陪你处理？',
    '你最担心接下来发生什么？',
  ],
  sleep: [
    '睡眠',
    /睡眠|睡不|失眠|入睡|早醒|熬夜|半夜|噩梦|睡着|睡得|睡觉/,
    '晚上想休息却睡不好，第二天还要继续上课，挺消耗精力的。',
    '躺下以后，最容易让你清醒的是什么？',
    '那一晚之后，第二天有什么变化？',
  ],
  exam: [
    '学业压力',
    /考试|考前|成绩|分数|作业|学习压力|考砸|高考|中考|排名|考不好/,
    '面对学习上的压力，很容易连休息时都松不下来。',
    '想到考试或成绩时，你最担心发生什么？',
    '如果能把学习上的一件事变轻一点，你会选哪件？',
  ],
  school: [
    '上学困难',
    /不想去?上学|不敢去学校|校门|厌学|拒学|返校|请假|去不了学校|没去学校|不想去学校|不愿上学|害怕上学/,
    '去学校这件事对你来说可能已经很费力了。',
    '从出门到进教室，哪一步最难？',
    '学校里有没有一个让你觉得稍微自在些的地方？',
  ],
  family: [
    '家庭相处',
    /爸|妈|父母|家长|家里|家庭|亲子/,
    '和家里人谈自己的感受，有时很难找到合适的时机。',
    '如果他们能先听完一句话，你最想说什么？',
    '上一次你想让家里人理解你时，发生了什么？',
  ],
  lonely: [
    '同伴关系',
    /同桌|同伴|合照|落单|没叫我|没带我|孤单|孤独|同学|朋友|人际|室友|失恋|分手|喜欢的人|没人理|不理我|排挤|没朋友|冷落|被孤立/,
    '和身边人的关系有了变化，有时连平常的小事都会变得很难。',
    '最近哪一次相处让你最在意？',
    '你希望和对方的关系有什么变化？',
  ],
  focus: [
    '注意力',
    /注意力|走神|听不进|集中不了|无法集中|没法上课/,
    '有时明明想听进去，思绪却总往别处跑。',
    '最难集中精神的时候，你通常在做什么？',
    '有没有哪个时刻，你反而比较能专心？',
  ],
  mood: [
    '情绪低落',
    /难过|低落|开心不起来|不开心|想哭|哭了|抑郁|没劲|没兴趣|提不起|没意思|没动力|很丧|很难受|不想动|空落落|好烦/,
    '提不起劲的时候，平常很小的事也可能需要花很多力气。',
    '一天里什么时候最难受？',
    '最近有什么小事，让你稍微轻松过一会儿吗？',
  ],
  worry: [
    '担心与紧张',
    /紧张|焦虑|心慌|担心|害怕|压力|不安|害怕|想太多/,
    '脑子里一直转着那些担心，确实很难休息。',
    '反复冒出来的那句话是什么？',
    '什么时候这种感觉会弱一些？',
  ],
  phone: [
    '手机与网络',
    /手机|短视频|游戏|沉迷|刷视频/,
    '有时候想停下来，却又忍不住再看一会儿。',
    '拿起手机之前，你通常是什么心情？',
    '什么情况下你比较容易放下手机？',
  ],
  food: [
    '饮食困扰',
    /吃不下|进食|节食|暴食|催吐|不敢吃饭|拒绝吃饭|过度减肥|减肥/,
    '吃饭这件事如果也成了负担，值得早点让身边的大人知道。',
    '你希望谁能陪你向医生说说这些变化？',
    '最近吃饭时，什么让你最不舒服？',
  ],
  image: [
    '自我认同',
    /身材|外貌|太胖|太丑|长相|自卑|讨厌自己/,
    '总拿自己和别人比，心里会很累。',
    '有没有哪一刻，你特别容易对自己不满意？',
    '你希望别人还看见你身上的什么？',
  ],
  loss: [
    '失去与想念',
    /去世|离世|过世|丧亲/,
    '想念一个人的感受可以很复杂，不用急着把它讲清楚。',
    '你最想让身边的人理解什么？',
    '什么时候你最希望有人陪着？',
  ],
}
const questions: Record<string, string> = {
  studyNight: '白天想到成绩和晚上躺下时相比，有什么不同？',
  firstMorning: '早上准备去学校时，最让你想停下来的是哪一刻？',
  conflict: '你希望家里人怎样回应，才会让你觉得被听见了？',
  disclose: '如果只告诉一个你信任的人，你希望对方先怎么帮你？',
  practical: '如果有人陪你一起联系，你希望是谁？',
  request: '你希望这次咨询先帮你解决哪一件事？',
  duration: '这种感觉大概从什么时候开始的？',
  impact: '最近它对睡觉、上课或者和人相处有什么影响？',
  change: '你记得这种感觉变得明显之前，发生了什么吗？',
  detail: '如果只讲一个小片段，你会从哪一刻讲起？',
  safePerson: '身边有哪位让你安心的大人，可以陪你一起想办法？',
  voice: '如果有人能先听你说完，你最想让对方知道什么？',
  need: '此刻你最希望得到怎样的帮助？',
  tried: '你已经试过哪些办法，哪怕只帮到了一点点？',
  next: '如果只选一件今天能做到的小事，你想从哪里开始？',
  listen: '你愿意再说说，刚才那一刻心里是什么感觉吗？',
  place: '如果你愿意找专业支持，哪座城市对你比较方便？只说城市名就好。',
  contact: '第一次联系机构时，你最想先确认什么？',
  revise: '还有哪里是我没理解对的？',
  stop: '',
}
const leads: Record<string, string> = {
  examSleep: '白天要面对学习的压力，到了该休息的时候，心里也还装着这件事。这样来回，很难真正放松。',
  schoolFear: '想到进校门就开始害怕，光是早上出门都可能要费很大的劲。',
  familyStudy: '成绩已经让你挂心，还要面对家里人的反应，两边的压力挤在一起了。',
  together: '你已经说了不止一件让你费心的事。我们可以先挑最困扰你的那一件。',
  welcome: '你好，我是心屿，一个在这台设备上运行的 AI。你可以从今天的一件小事说起。',
  share: '好，我先听你说，不急着给办法。',
  reaction: '知道了，这次我们先把重点放回你想谈的事。',
  duration: '这段时间一直带着这件事，很不容易。',
  impact: '已经影响到平常的生活了，这值得认真对待。',
  hear: '我在听，你可以按自己的节奏说。',
  slow: '不用一次把所有事情都说清楚。',
  trust: '谢谢你愿意把这部分说出来。',
  correct: '刚才我理解偏了，我们按你现在说的来。',
  ask: '可以，我们先把找人帮忙这一步理清楚。',
  stuck: '一时不知道怎么说也没关系，先说一个画面就好。',
  small: '先从一个你觉得做得到的办法开始就好。',
  pause: '好，先停在这里。你可以随时结束并清空。',
  boundary:
    '我无法判断你是否患病，也不能建议用药。请让医生结合你的情况评估，已有的用药问题也请向开药医生确认。',
}
for (const [id, t] of Object.entries(themes)) {
  leads[id] = t[2]
  questions[id + 'A'] = t[3]
  questions[id + 'B'] = t[4]
}
export type Packet = {
  lines: string[]
  questions: string[]
  leads: string[]
  refs: string[]
  previous: string
  focus: string
}
export type Reply = {
  id: string
  cited?: boolean
  leadId: string
  phrase: string
  question: string
  source: { text: string; url: string; source: string; id: string }
}
export type Turn = {
  care?: Care
  fromSurvey?: boolean
  privateTurn?: boolean
  remote?: boolean
  failedCloud?: boolean
  text: string
  reply: Reply
  ai: boolean
  paused?: boolean
  boundary?: boolean
  listening?: boolean
}
export function material(p: Packet) {
  if (
    p.lines.some((t) => guard(t) !== 'ok') ||
    !p.lines.length ||
    !p.refs.length ||
    !p.questions.length ||
    !p.leads.length
  )
    throw Error('stop')
  const get = (dict: Record<string, string>, key: string) => {
    if (!Object.hasOwn(dict, key)) throw Error('key')
    return dict[key]
  }
  const evidence = p.refs.map((key) => {
    const [id, n] = key.split(':')
    const g = library.find((x) => x.id === id)
    if (!g || !g.facts[Number(n)]) throw Error('evidence')
    return { id, text: g.facts[Number(n)], source: g.source, url: g.url }
  })
  return {
    lines: p.lines.map(privateText),
    previous: p.previous ? get(questions, p.previous) : '',
    focus: p.focus ? themes[p.focus]?.[0] || '' : '',
    leads: p.leads.map((k) => get(leads, k)),
    questions: p.questions.map((k) => get(questions, k)),
    facts: evidence.map((e) => e.text),
    evidence,
  }
}
function area(line: string) {
  const picked = cities.filter(
    (c) => line.includes(c) && !line.includes('不在' + c) && !line.includes('不是' + c),
  )
  if (picked.length) return picked.sort((a, b) => line.lastIndexOf(b) - line.lastIndexOf(a))[0]
  if (
    /其他地区|杭州|天津|济南|大连|合肥|南昌|福州|沈阳|昆明|哈尔滨|宁波|珠海|青岛|长春|太原|南宁|兰州|贵阳|石家庄|海口|拉萨|乌鲁木齐|[\u4e00-\u9fa5]{2,6}市/.test(
      line,
    )
  )
    return '其他地区'
  return ''
}
const unique = (a: string[]) => Array.from(new Set(a))
export function plan(lines: string[], base: Answers = {}, past: Reply[] = [], s: Score = null) {
  const last = lines.at(-1) || ''
  const correction = /(?:^|[，。！,\s])(?:不是|不对|说错|说反|误会|其实是|换个话题)/
  const correct = correction.test(last)
  const hello = /^(你好|嗨|在吗|你是谁|hello|hi|我想聊聊|可以聊聊吗)[呀吗啊！!？?。]*$/i.test(last)
  let defer = false,
    latest = last
  let topics: string[] = [],
    city = '',
    kind = '',
    duration = base.duration || '',
    impact = base.impact || '',
    seek = impact === 'ask'
  for (const raw of lines) {
    let line = raw
    if (correction.test(raw)) {
      const change = raw.slice(raw.search(correction)).replace(/^[，。！,\s]/, '')
      line = change
        .replace(/^不是.*?(?:而是|[，,。；]|$)/, '')
        .replace(/^(?:不对|说错|说反|误会|其实是|换个话题)/, '')
      if (!cities.some((c) => change.startsWith('不是' + c))) {
        topics = []
        impact = base.impact || ''
        duration = base.duration || ''
        seek = false
        kind = ''
      }
    }
    latest = line
    if (city && ['不在', '不是', '离开', '不去'].some((prefix) => raw.includes(prefix + city))) city = ''
    city = area(raw.replace(/(?:不在|不是|离开|不去)(.{2,3})(?=了|[，,。]|$)/g, '')) || city
    if (/几周|几个月|半年|一年|一个月|[二两三四五六七八九十\d]+个?(星期|周|月|年)/.test(line))
      duration = 'weeks'
    else if (/几天|前天|昨天|这两天/.test(line)) duration = 'days'
    else if (/今天才|刚刚/.test(line)) duration = 'today'
    if (
      /没法上|没法睡|无法上|无法睡|影响(?:了|到|学习|上|日常|生活|睡)|耽误|不能上学|睡不着|失眠|不敢去学校|去不了学校|没去学校|听不进|吃不下|请假|连续.{0,3}没睡/.test(
        line,
      ) &&
      !/不影响|没影响|没什么影响|没有影响/.test(line)
    )
      impact = 'daily'
    if (/不影响|没影响|没什么影响|没有影响/.test(line)) impact = 'none'
    const request =
      line
        .split(/[,，。；]/)
        .filter((t) => /找|预约|门诊|咨询|医院|挂号|看病|看医生/.test(t))
        .at(-1) || line
    if (/不想找|不用找|先不找|不想去医院|暂时不去|先不去|不想预约|不需要咨询|不想咨询/.test(request)) {
      seek = false
      defer = true
      kind = ''
    } else if (
      /找.{0,5}(机构|咨询|医生|医院|专业|真人)|挂号|预约|门诊|去医院|想咨询|看医生|看病/.test(line)
    ) {
      defer = false
      seek = true
      if (/咨询师|心理咨询|面询|咨询机构/.test(request)) kind = '心理咨询'
      else if (/医生|医院|门诊|挂号/.test(request)) kind = '儿少门诊'
    }
    const active = Object.keys(themes).filter((k) => themes[k][1].test(line))
    if (active.includes('friend') && active.includes('lonely')) active.splice(active.indexOf('lonely'), 1)
    topics = unique([...active, ...topics]).slice(0, 4)
  }
  const listening = hello || onlyListen(lines)
  const boundary =
    /吃.{0,3}药|开药|用药|停药|药量|剂量|处方|诊断|确诊|什么病|是不是.{0,5}(抑郁|焦虑|有病|双相|障碍)|得了.{0,4}症/.test(
      last,
    )
  const pause = /不聊了|先停|别问了|结束对话/.test(last)
  const advice = /怎么办|怎么做|建议|方法|怎样做|怎么说|怎么开口|帮帮我|怎么才能/.test(last)
  const skip = /跳过|不想说|不想回答|换个问题/.test(last)
  const direct =
    boundary || seek || topics.includes('food') || summary({ impact, duration }, s) === 'professional'
  const focus = topics[0] || ''
  const seekingNow =
    seek &&
    (!past.length ||
      !past.some((r) => r.leadId === 'ask') ||
      !!area(last) ||
      /咨询|预约|医院|医生|门诊|挂号/.test(last))
  const primary = boundary ? 'visit' : seekingNow || /保密|陪同|费用|挂号/.test(last) ? 'first' : focus
  const hits = retrieve(privateText(latest)).filter((g) => !['gad', 'phq', 'bully'].includes(g.id))
  const ids = unique([
    primary,
    ...hits.slice(0, 1).map((g) => g.id),
    ...topics,
    ...resources(base, s).map((g) => g.id),
    'help',
    'first',
  ]).filter(Boolean)
  const seen = past.filter((p) => p.cited !== false).map((p) => p.source.text)
  const candidatesByTopic = ids.flatMap((id) =>
    library
      .filter((d) => d.id === id)
      .flatMap((g) => g.facts.map((text, i) => ({ id, key: id + ':' + i, text }))),
  )
  const fresh = candidatesByTopic.filter((v) => !seen.includes(v.text))
  const leading = fresh.filter((v) => v.id === ids[0])
  const related = fresh.filter((v) => topics.includes(v.id))
  const available = leading.length
    ? leading
    : related.length
      ? related
      : fresh.length
        ? fresh
        : candidatesByTopic.filter((v) => v.text !== seen.at(-1))
  const refs = available.slice(0, 5).map((v) => v.key)
  const specific =
    topics.includes('exam') && topics.includes('sleep')
      ? 'examSleep'
      : topics.includes('school') && topics.includes('worry')
        ? 'schoolFear'
        : topics.includes('family') && topics.includes('exam')
          ? 'familyStudy'
          : ''
  const asked = past.map((x) => x.id).filter((id) => Object.hasOwn(questions, id))
  const candidates = unique([
    ...(!duration ? ['duration'] : []),
    ...(!impact ? ['impact'] : []),
    ...(focus ? [focus + 'A', focus + 'B'] : ['detail', 'listen']),
    'voice',
    'tried',
    'need',
    'safePerson',
    'next',
    'change',
    'revise',
  ]).filter((x) => !asked.includes(x))
  let qs = candidates.slice(0, 4)
  if (!past.length && focus && !advice)
    qs = [focus + 'A', ...qs.filter((x) => x !== focus + 'A' && x !== focus + 'B')].slice(0, 3)
  if (skip) qs = candidates.filter((x) => ['need', 'voice', 'next', 'safePerson'].includes(x)).slice(0, 2)
  if (advice) qs = ['next', 'tried'].filter((x) => !asked.includes(x))
  if (direct && past.length && !advice && !seek && !boundary)
    qs = ['safePerson', 'need', 'next', ...qs].filter((x) => !asked.includes(x)).slice(0, 3)
  if (!past.length && !advice && specific)
    qs = [
      specific === 'examSleep' ? 'studyNight' : specific === 'schoolFear' ? 'firstMorning' : 'conflict',
      ...qs.filter((q) => q === 'duration' || q === 'impact'),
    ]
  if (seekingNow) qs = city ? ['contact', 'request', 'practical'] : ['place']
  if (hello) qs = ['detail', 'need']
  if (defer) qs = qs.filter((q) => !['safePerson', 'place', 'contact', 'practical'].includes(q))
  if (boundary) qs = ['safePerson']
  if (listening && !hello) qs = ['listen', 'voice'].filter((x) => !asked.includes(x))
  if (pause) qs = []
  qs = unique(qs.filter((x) => !asked.includes(x)))
  const leadPool = unique([
    focus,
    ...(impact === 'daily' ? ['impact'] : []),
    ...(duration === 'weeks' ? ['duration'] : []),
    'hear',
    'slow',
    'trust',
  ]).filter((x) => x && !past.slice(-3).some((r) => r.leadId === x))
  const fixed = pause
    ? 'pause'
    : boundary
      ? 'boundary'
      : hello
        ? 'welcome'
        : listening
          ? 'share'
          : correct
            ? 'correct'
            : seekingNow
              ? 'ask'
              : advice
                ? 'small'
                : specific && !past.some((r) => r.leadId === specific)
                  ? specific
                  : /不知道|说不清/.test(last)
                    ? 'stuck'
                    : ''
  const packet: Packet = {
    lines: lines.slice(-3).map(privateText),
    questions: qs.length ? qs : ['stop'],
    leads:
      fixed &&
      !past.slice(-1).some((r) => r.leadId === fixed && !['pause', 'boundary', 'share'].includes(fixed))
        ? [fixed]
        : leadPool.length
          ? leadPool.slice(0, 3)
          : ['hear'],
    refs,
    previous: asked.at(-1) || '',
    focus: focus || (s?.total ? (s.key === 'gad' ? 'worry' : 'mood') : ''),
  }
  return {
    packet,
    topics,
    labels: topics.map((t) => themes[t][0]),
    impact,
    duration,
    city,
    kind,
    seek,
    direct,
    boundary,
    pause,
    advice,
    listening,
    defer,
    correct,
  }
}
export type Plan = ReturnType<typeof plan>
export function answer(p: Plan, ids: number[]): Reply {
  const m = material(p.packet)
  const limits = [m.leads.length, m.questions.length, m.facts.length]
  if (ids.length !== 3 || !ids.every((n, i) => Number.isInteger(n) && n >= 0 && n < limits[i]))
    throw Error('selection')
  const [l, q, e] = ids
  return {
    leadId: p.packet.leads[l],
    id: p.packet.questions[q],
    phrase:
      m.leads[l] +
      (p.correct && p.labels[0] ? '你更想谈的是' + p.labels[0] + '。' : '') +
      (p.seek && p.city && p.city !== '其他地区' && p.packet.leads[l] === 'ask'
        ? '我先按你提到的' + p.city + '查找' + (p.kind || '青少年服务') + '。'
        : ''),
    question: m.questions[q],
    source: m.evidence[e],
  }
}
const tag: Record<string, RegExp> = {
  sleep: /睡眠/,
  school: /上学|拒学|校园|学习/,
  exam: /学习|学业/,
  family: /亲子|家庭/,
  lonely: /同伴|人际/,
  mood: /情绪/,
  worry: /焦虑|情绪/,
  focus: /学习困难|注意力/,
}
function fits(p: Place, a: Plan) {
  return a.topics.flatMap((id, i) => (tag[id]?.test(p.description) ? [a.labels[i]] : []))
}
export function explain(p: Place, a: Plan) {
  const same = fits(p, a)
  return (
    [
      a.kind === p.category ? '符合你想找的服务类型' : a.kind ? '服务类型不同，你想找的是' + a.kind : '',
      same.length ? '公开介绍涉及' + same.join('、') : '',
    ]
      .filter(Boolean)
      .join(' · ') || '该城市有青少年服务，具体方向请向机构核实'
  )
}
export function match(a: Plan, city: string, query = '', kind = '全部') {
  const wanted = a.kind || (a.direct ? '儿少门诊' : '心理咨询')
  function rank(p: Place) {
    return (p.category === wanted ? (a.kind ? 20 : 2) : 0) + fits(p, a).length * 3
  }
  return findPlaces(city, query)
    .filter((p) => kind === '全部' || p.category === kind)
    .sort((a, b) => rank(b) - rank(a))
}
