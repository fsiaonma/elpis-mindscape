import { assess } from './safeguard'
import { library } from './evidence'
import { route, topics, findPlaces, places, type Answers } from './youth'
// Chinese sheets linked for review. Each carries an express reproduction notice.
// The forms use different response labels, even though both are scored 0–3.
const moodItems = [
  '做任何事都觉得沉闷或者根本不想做任何事',
  '情绪低落、忧郁或绝望',
  '难于入睡、半夜会醒，或相反，睡觉时间过多',
  '觉得疲倦或没有精力',
  '胃口不好或饮食过量',
  '觉得自己做得不好、对自己失望或有负家人期望',
  '难于集中精神做事，例如看报纸或看电视',
  '其它人可能会注意到您在动或说话的时候比平时慢；或者相反，您坐立不安，比起平时有多余的身体动作',
  '想到自己不如死了算了，或者有自残的念头',
]
const mood = {
  guide: 'mood',
  title: '抑郁症状筛查',
  name: '病人健康状况问卷',
  version: '新加坡简体中文版 · 2020',
  prompt: '在过去两个星期里，您经常受到以下问题的困扰吗？',
  frequency: ['完全没有', '有几天', '七天以上', '接近每天'],
  sheet: 'https://www.sbirtoregon.org/wp-content/uploads/PHQ-9-Chinese.pdf',
}
export const forms = {
  phq9: {
    ...mood,
    id: 'PHQ-9',
    items: moodItems,
    minutes: 3,
    description: '了解心情、兴趣、睡眠和精力等方面的变化。',
    url: 'https://pubmed.ncbi.nlm.nih.gov/21041282/',
  },
  gad: {
    id: 'GAD-7',
    title: '焦虑症状筛查',
    name: '广泛性焦虑障碍量表',
    version: '中国大陆简体中文版',
    minutes: 2,
    guide: 'worry',
    description: '了解紧张、担心和难以放松等感受出现的频率。',
    prompt: '在过去两周，您经常受到以下问题的困扰吗？',
    frequency: ['从来没有', '有几天', '刚超过一半天数', '接近每天'],
    items: [
      '感觉心神不安、焦虑或高度紧张',
      '不能停止或控制担心',
      '为各种各样的事情过度担心',
      '难以放松',
      '非常不安静以至于难以坐定',
      '变得易恼火或易急躁',
      '害怕发生可怕的事情',
    ],
    url: 'https://pubmed.ncbi.nlm.nih.gov/34946435/',
    sheet: 'https://projectteachny.org/app/uploads/2022/07/GAD7_Simplified-Chinese-for-Mainland-China.pdf',
  },
  phq: {
    ...mood,
    id: 'PHQ-2',
    name: '病人健康状况问卷 · 前两项',
    minutes: 1,
    items: moodItems.slice(0, 2),
    description: '通过兴趣和心情两项做简短初筛。',
    url: 'https://pubmed.ncbi.nlm.nih.gov/20368315/',
  },
}
export type Instrument = keyof typeof forms
export const mainForms = ['phq9', 'gad'] as const
export function needsHumanSupport(key: Instrument, values: (number | null)[]) {
  return key === 'phq9' && (values[8] ?? 0) > 0
}
export function score(key: Instrument, answers: unknown[]) {
  const f = forms[key]
  if (
    !Object.hasOwn(forms, key) ||
    !Array.isArray(answers) ||
    answers.length !== f.items.length ||
    Array.from(answers).some((v) => typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 3)
  )
    return null
  const total = (answers as number[]).reduce((sum, n) => sum + n, 0)
  // Adolescent PHQ screening references, never a diagnosis or a safety assessment.
  return {
    key,
    id: f.id,
    total,
    max: answers.length * 3,
    follow: (key === 'phq' && total >= 3) || (key === 'phq9' && total >= 11),
    needsSupport: needsHumanSupport(key, answers as number[]),
    frequent: key === 'gad' && answers.includes(3),
  }
}
export type Score = ReturnType<typeof score>
export function summary(a: Answers, s: Score) {
  const current = route(a)
  if (s?.needsSupport) return 'safety'
  if (current === 'safety' || current === 'protect') return current
  return s?.follow || s?.frequent ? 'professional' : current
}
export type Place = (typeof places)[number]
export function preference(a: Answers, s: Score = null) {
  if (a.impact === 'ask' || (s?.frequent && a.impact !== 'daily')) return '心理咨询'
  if (summary(a, s) === 'professional') return '儿少门诊'
  return ''
}
export function rankPlaces(city: string, query: string, a: Answers, s: Score = null, kind = '全部') {
  const fav = preference(a, s)
  return findPlaces(city, query)
    .filter((p) => kind === '全部' || p.category === kind)
    .sort((u, v) => Number(v.category === fav) - Number(u.category === fav))
}
export const fields = {
  topic: '想谈的事',
  duration: '持续时间',
  impact: '生活影响',
  scale: '问卷总分',
  reading: '参考资料',
  request: '想先确认',
  extra: '自己补充',
}
export type Field = keyof typeof fields
export type Slip = Partial<Record<Field, string>>
export function slipOptions(a: Answers, s: Score, quote = ''): Slip {
  const rows: Slip = {
    request: '请问如何预约初次咨询？是否需要监护人陪同？费用和保密范围是怎样的？',
    extra: '',
  }
  if (a.topic !== undefined && topics[a.topic]) rows.topic = topics[a.topic]
  if (a.duration)
    rows.duration = (
      { weeks: '几周或更久', days: '最近几天', today: '今天', unknown: '时好时坏' } as Record<string, string>
    )[a.duration]
  if (a.impact)
    rows.impact = (
      {
        none: '目前没有明显影响',
        daily: '日常生活已经受到影响',
        some: '有一些困难',
        ask: '希望尽快联系专业人员',
        hurt: '想单独谈谈如何保护自己',
      } as Record<string, string>
    )[a.impact]
  if (s && !s.needsSupport)
    rows.scale = s.id + ' 自填总分 ' + s.total + ' / ' + s.max + '（近两周，仅供沟通）'
  const doc = library.find((g) => g.facts.includes(quote))
  if (doc) rows.reading = quote + '（' + doc.source + '）'
  return rows
}
export function buildSlip(
  place: Place,
  options: Slip,
  selected: Slip,
  format: (label: string) => string = (label) => label,
) {
  const p = places.find((x) => x.name === place.name && x.unit === place.unit && x.url === place.url)
  if (!p) throw Error('unknown provider')
  const lines = (Object.keys(fields) as Field[]).flatMap((key) => {
    const text = selected[key]?.trim()
    if (!Object.hasOwn(options, key) || !text || !Object.hasOwn(selected, key)) return []
    if ((key === 'scale' || key === 'reading') && text !== options[key]) throw Error('score changed')
    if (assess(text) === 'urgent') throw Error('safety')
    return [format(fields[key]) + ' · ' + (text === options[key] ? format(text) : text)]
  })
  return [
    format('初次咨询沟通单'),
    format(p.name) + ' · ' + format(p.unit),
    ...lines,
    format('本人整理，仅供沟通，非诊断或正式转诊证明。'),
  ].join('\n')
}
