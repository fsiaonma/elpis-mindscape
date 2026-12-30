// Only these fixed concepts can cross the form boundary. The security item
// is never a signal. The original answers and the score stay in the view.
import type { Instrument } from './bridge'
import type { Conversation } from './generation'
export const clues = {
  interest: ['做事少了兴趣', 'mood', '兴趣|提不起|喜欢|想做|没劲'],
  mood: ['心情低落', 'mood', '低落|心情|情绪|难过|失落|难受'],
  sleep: ['睡眠方面有困扰，具体表现未知', 'sleep', '睡|醒|夜里|入眠|休息'],
  energy: ['精力不足', 'break', '累|疲|精力|力气|没劲|精神'],
  appetite: ['食欲有变化，方向未知', 'food', '胃口|吃|饭|食欲'],
  worth: ['对自己失望', 'mood', '自己|失望|自责|自信'],
  focus: ['集中注意有困难', 'focus', '专注|集中|走神|分心|注意|神游'],
  pace: ['动作或说话节奏有变化，方向未知', 'help', '节奏|动作|说话|速度'],
  tense: ['紧张不安', 'worry', '紧|焦虑|担心|不安|慌'],
  worries: ['担心难以停下来', 'worry', '担心|放心|想|忧|不安|焦虑'],
  many: ['有好几件挂心的事', 'worry', '挂心|担心|在意|放心|牵挂|心事|忧|想'],
  relax: ['难以放松', 'worry', '放松|松下来|紧|绷|歇|心静|静下来'],
  restless: ['坐立不安', 'worry', '坐|不安|静|躁'],
  irritable: ['容易烦躁', 'worry', '急|烦|脾气|气|火|躁'],
  fear: ['担心有不好的事发生', 'worry', '担心|害怕|怕|不安|恐惧|忧'],
} as const
export type Clue = keyof typeof clues
const mood: Clue[] = ['interest', 'mood', 'sleep', 'energy', 'appetite', 'worth', 'focus', 'pace']
const worry: Clue[] = ['tense', 'worries', 'many', 'relax', 'restless', 'irritable', 'fear']
export type Follow = {
  scope: 'local' | 'cloud'
  stage: number
  state: 'marked' | 'clear' | 'partial'
  impact: 'significant' | 'some' | 'unknown'
  topics: { key: Clue; often: boolean }[]
}
export function summarizeForm(
  key: Instrument,
  values: (number | null)[],
  impact: string,
  cloud: boolean,
): Follow | undefined {
  const keys = key === 'gad' ? worry : key === 'phq' ? mood.slice(0, 2) : mood
  if (values.length !== (key === 'phq9' ? 9 : keys.length) || (key === 'phq9' && (values[8] ?? 0) > 0)) return
  const info: Follow = {
    scope: cloud ? 'cloud' : 'local',
    stage: 0,
    state: 'partial',
    impact: 'unknown',
    topics: [],
  }
  if (Array.from(values).some((v) => v === null || !Number.isInteger(v) || v < 0 || v > 3)) return info
  info.topics = keys
    .map((key, i) => ({ key, n: values[i]! }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 2)
    .map(({ key, n }) => ({ key, often: n >= 2 }))
  info.state = info.topics.length ? 'marked' : 'clear'
  if (info.topics.length && key === 'phq9')
    info.impact = ['daily', 'extreme'].includes(impact)
      ? 'significant'
      : impact === 'some'
        ? 'some'
        : 'unknown'
  return info
}
export function describeFollow(f: Follow) {
  if (f.state === 'partial') return '有跳过的题目，不推测跳过的内容或具体症状。'
  if (f.state === 'clear') return '没有勾选这些困扰，不表示其他困扰不存在。'
  return (
    '近两周：' +
    f.topics.map((t) => clues[t.key][0] + (t.often ? '（较常出现）' : '（偶尔出现）')).join('；') +
    (f.impact === 'significant'
      ? '。日常生活明显受到影响'
      : f.impact === 'some'
        ? '。日常生活有些受影响'
        : '')
  )
}
export function followTask(f: Follow) {
  if (f.stage === 0)
    return '问卷刚完成。请直接对本人说一小段自然温和的中文。用两句短句，像聊天一样口语化，尽量在60字内。说到本人提过的一个具体细节，再问一个和线索有关的小问题。无需评价，不复述原句，不给两个选项，以问号结束。两件事未必有关，不能把一件事当成另一件事的原因。没有过去片段和聊天时，直接从一条线索问起，不要说你刚才说。已知道出现频率，别再确认有没有、多久和频率。问题用『什么』『怎么』『哪』提问，问细节或感受，不以『吗』结尾。不要给建议、分数、诊断或总结，不称呼少年，不提问卷和资料，不编故事。'
  if (f.stage === 1)
    return '对方刚回答了你的问题。只讲眼下的这一句话，不必把话题拉回之前的困扰。听清他怎样回答了上一个问题，接住新的细节。必要时只问一个很小的问题，了解当时最在意什么。避免重问、给感受定性或连续盘问。'
  if (f.stage === 2)
    return '留意话里前后的变化。如果对方还在展开经历，挑一个他刚提到的细节，用一个简短的开放问题邀请他谈谈生活影响或期待的支持。一次只谈一个点。不要重复问卷或追问已回答的事。'
  return '跟随他现在最想说的事。适合时问他愿不愿意一起想一个可以试的小办法。不要追问已经说过的细节，不勉强他行动。'
}
export function invitationData(p: Conversation, prior: string[]) {
  const words = [...(p.earlier || []), ...p.lines]
  return JSON.stringify({
    本人授权的过去片段: prior,
    这次本人说过的话: words,
    刚刚由本人填写的线索: describeFollow(p.follow!),
  })
}
export function checkInvitation(p: Conversation, reply: string) {
  const f = p.follow!
  if (
    !/[?？]$/.test(reply) ||
    !/什么|怎么|怎样|哪|如何|几时|啥|多大|多长/.test(reply.split(/[。！!]/).at(-1) || '') ||
    reply.length > 135 ||
    /分数|量表|得分|问卷|筛查|你一定|看来你|这说明|是因为|害得|连累|导致你|建议你|试着|是不是|对吗|对吧|你可以|你应该|[0-9]+分|少年|你提到过你|这让你|让你最近|使你|那就|一定很|肯定很|[吗吧][?？]$|有没有|有意思|好玩|还是.{1,18}[?？]|常出现/.test(
      reply,
    )
  )
    throw Error('invitation')
  if (f.topics.length && !f.topics.some((t) => new RegExp(clues[t.key][2]).test(reply)))
    throw Error('missed clue')
  const words = [...(p.earlier || []), ...p.lines].join(' ')
  if (
    !words &&
    !p.past &&
    /刚刚提到|之前说|刚才说|考试|爸妈|妈妈|爸爸|同学|老师|朋友|作业|成绩|家长|校园|学校|上课|上学/.test(reply)
  )
    throw Error('invented event')
  const reported = [words, ...(p.past?.items || []).map((i) => i.text)].join(' ')
  const assumptions = reply.match(
    /失眠|睡不着|睡不好|睡太多|醒得早|早醒|暴食|吃不下|瘦了|胖了|考砸|被批评|罚站|被骂|被孤立|被排挤|吵架/g,
  )
  if (assumptions?.some((phrase) => !reported.includes(phrase))) throw Error('invented detail')
  if (
    p.replies.some(
      (line) =>
        line
          .split(/[。！!]/)
          .at(-1)
          ?.replace('?', '？') === reply.split(/[。！!]/).at(-1),
    )
  )
    throw Error('repeated question')
}

// A fear about the future is not an event to report to an intake desk.
const uncertain = /万一|如果|假如|要是|担心|最怕|害怕(?:会|被|自己|他|她)|怕.{0,8}(?:就会|万一|被|会被)/
export function contactHistory(lines: string[]) {
  return lines.filter((t) => !uncertain.test(t))
}
export function checkPerspective(lines: string[], reply: string, contact: boolean) {
  const uncertainLines = lines.filter((t) => uncertain.test(t))
  if (!uncertainLines.length) return
  const certain = contactHistory(lines).join(' ')
  if (!contact && /担心|害怕|万一|怕|顾虑|如果|可能|想到/.test(reply)) return
  // The note is editable but should not silently turn a feared consequence into a fact.
  for (const phrase of reply.match(
    /当众|当着|批评|指责|被骂|嘲笑|挨骂|拉错|考砸|取笑|拒绝|被罚|赶出|孤立|讨厌|嫌弃|分手|打我|不要我|放弃我/g,
  ) || []) {
    if (!certain.includes(phrase)) throw Error('unconfirmed event')
  }
  if (!contact) return
  for (const line of uncertainLines) {
    for (const [, word] of line.matchAll(/(?=([一-龥]{4}))/g)) {
      if (word && reply.includes(word) && !certain.includes(word)) throw Error('uncertain detail')
    }
  }
}
