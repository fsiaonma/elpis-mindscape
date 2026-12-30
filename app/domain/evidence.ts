import { moreGuides, links } from './topics'
import { guides, route, type Guide, type Answers } from './youth'
import type { Score } from './bridge'

export const library: Guide[] = [
  ...guides,
  {
    id: 'exam',
    title: '一到考试就紧张，怎么开口？',
    terms: '考试 考前 学习 压力 成绩 作业 学业 紧张 复习 中考 高考 担心',
    facts: [
      '可以把最担心的那场考试说给老师或信任的大人听，请他们一起把复习计划拆成小步。',
      '如果考试压力已经影响睡眠或上学，可以请老师陪你联系学校心理老师或专业人员。',
    ],
    source: '英国 NHS · 考试压力',
    url: 'https://www.nhs.uk/mental-health/children-and-young-adults/advice-for-parents/help-your-child-beat-exam-stress/',
  },
  {
    id: 'sleep',
    title: '睡不着，白天没精神怎么办？',
    terms: '睡觉 睡不着 失眠 熬夜 早醒 晚上 睡眠 没精神 困倦 夜里',
    facts: [
      '可以试着把每天入睡和起床的时间固定下来，周末也尽量保持相近。',
      '睡前可以给自己留一点不看屏幕的时间。也可以记下睡眠变化，方便咨询时描述。',
    ],
    source: '美国 CDC · 学生睡眠与健康',
    url: 'https://www.cdc.gov/healthy-schools/sleep/',
  },
  {
    id: 'mood',
    title: '以前喜欢的事，最近都提不起兴趣',
    terms: '情绪 低落 难过 兴趣 抑郁 绝望 不开心 伤心 心情 没劲 提不起劲 快乐 想哭 PHQ-2',
    facts: [
      '如果好几周都觉得低落，或对以前喜欢的事渐渐没了兴趣，值得告诉你信任的大人。',
      '可以说说你最先注意到的变化，例如不再想参加喜欢的活动，或很难集中注意力。',
    ],
    source: '美国 NIMH · 青少年情绪与兴趣',
    url: 'https://www.nimh.nih.gov/health/publications/teen-depression',
  },
  {
    id: 'worry',
    title: '反复担心、紧张，很难放松',
    terms: '焦虑 担心 紧张 害怕 放松 烦躁 坐立不安 担忧 想太多 上学 GAD-7',
    facts: [
      '可以从一个具体的时刻说起，描述当时在担心什么，以及担心怎样影响了你。',
      '如果担心常常妨碍学校、家庭或社交生活，可以请信任的大人帮忙联系专业人员。',
    ],
    source: '英国 NHS · 儿童和青少年的焦虑',
    url: 'https://www.nhs.uk/mental-health/children-and-young-adults/advice-for-parents/anxiety-disorders-in-children/',
  },
  {
    id: 'image',
    title: '总是和别人比较，越来越不喜欢自己',
    terms: '身材 自我 自信 自卑 长相 外表 比较 外貌 认同 社交媒体',
    facts: [
      '网上的照片可能经过挑选和修饰。可以留意哪些内容让你看完后更否定自己。',
      '如果比较外表让你很难受，可以找一个愿意倾听的人，聊聊外表之外你在意的事情。',
    ],
    source: '联合国儿童基金会 · 青少年与身体形象',
    url: 'https://www.unicef.org/parenting/mental-health/teens-body-image',
  },
  {
    id: 'phq',
    title: 'PHQ-2 的分数代表什么？',
    terms: 'PHQ-2 情绪筛查 分数 结果 问卷',
    facts: [
      '一项针对 13–17 岁青少年的研究用 3 分作为进一步评估的参考。自填结果不能确定是否存在抑郁症。',
      '即使低于这个参考值，感到困扰时仍然可以求助。',
    ],
    source: 'Richardson 等 · Pediatrics 2010',
    url: 'https://pubmed.ncbi.nlm.nih.gov/20368315/',
  },
  {
    id: 'gad',
    title: 'GAD-7 的结果能说明什么？',
    terms: 'GAD-7 焦虑筛查 分数 结果 问卷',
    facts: [
      '这份问卷记录近两周焦虑相关困扰出现的频率。中国青少年样本的研究支持其作为测量工具。',
      '不同年龄和人群的分数分布可能不同。这里展示总分，不用一个分界值判断你是否患病。',
    ],
    source: '中国青少年样本研究 · Healthcare 2021',
    url: 'https://pubmed.ncbi.nlm.nih.gov/34946435/',
  },
  ...moreGuides,
]
// A small lexical index. Weight exact concepts with BM25 and prefer coverage of different documents.
const vocabulary = [...new Set(library.flatMap((g) => g.terms.toLowerCase().split(' ')))]
const docs = library.map((g) => {
  const text = [g.title, g.terms, ...g.facts].join(' ').toLowerCase()
  const counts = vocabulary.map((t) => text.split(t).length - 1)
  return { g, counts, len: counts.reduce((a, b) => a + b, 0) }
})
const mean = docs.reduce((n, d) => n + d.len, 0) / docs.length
const idf = vocabulary.map((_, i) =>
  Math.log((docs.length + 1) / (docs.filter((d) => d.counts[i]).length + 0.5)),
)
export function retrieve(raw: string) {
  if (route({ note: raw }) === 'safety') return []
  const q = raw.normalize('NFKC').toLowerCase().trim()
  if (!q) return library
  if (/吃什么药|用什么药|开药|用药|剂量|停药|确诊|处方|药量/.test(q)) return []
  const terms = vocabulary.map((t, i) => (q.includes(t) ? i : -1)).filter((i) => i >= 0)
  return docs
    .map(({ g, counts, len }) => {
      const score = terms.reduce(
        (s, i) => s + (idf[i] * 2.2 * counts[i]) / (counts[i] + 1.2 * (0.25 + (0.75 * len) / mean)),
        0,
      )
      const scale = g.id === 'phq' || g.id === 'gad'
      const exact = q.replaceAll('-', '').includes(g.id === 'gad' ? 'gad7' : 'phq2')
      if (scale && !exact && !/分数|问卷|筛查|结果/.test(q)) return { g, score: 0 }
      const lead = g.terms.split(' ').some((t) => q.startsWith(t.toLowerCase())) ? 1.7 : 0
      return {
        g,
        score: score + lead + (g.title.toLowerCase().includes(q) ? 5 : 0) + (scale && exact ? 12 : 0),
      }
    })
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((d) => d.g)
    .slice(0, 5)
}
export function resources(a: Answers, s: Score) {
  const primary =
    route(a) === 'protect'
      ? 'bully'
      : s?.key === 'phq' || s?.key === 'phq9'
        ? 'mood'
        : s?.key === 'gad'
          ? 'worry'
          : ['exam', 'talk', 'talk', 'mood', 'sleep', 'image'][a.topic ?? -1]
  const ids = [
    primary,
    ...retrieve(a.note || '')
      .slice(0, a.note ? 2 : 0)
      .map((g) => g.id),
    s?.key === 'phq9' ? undefined : s?.key,
    'help',
    'first',
  ]
  return [...new Set(ids)].flatMap((id) => library.filter((g) => g.id === id)).slice(0, 3)
}
// Only public, predefined question IDs cross the network, never the original query.
export function evidenceFor(id: string) {
  const g = library.find((x) => x.id === id)
  if (!g) return []
  // Keep instrument explanations and safety guidance in their own context.
  const allowed: Record<string, string[]> = {
    ...links,
    phq: ['mood', 'help'],
    gad: ['worry', 'help'],
    bully: ['talk', 'help'],
    first: ['help', 'talk'],
    help: ['first', 'talk'],
    talk: ['first', 'help'],
    sleep: ['help', 'first'],
    image: ['talk', 'help'],
    mood: ['phq', 'help'],
    worry: ['gad', 'help'],
    exam: ['worry', 'sleep', 'help'],
  }
  const pool = allowed[id] || []
  const related = retrieve(g.terms).filter((x) => pool.includes(x.id))
  const docs = [g, ...related, ...pool.flatMap((key) => library.filter((d) => d.id === key))]
    .filter((x, i, list) => list.findIndex((y) => y.id === x.id) === i)
    .slice(0, 3)
  return docs.flatMap((d) => d.facts.map((text) => ({ id: d.id, text, source: d.source, url: d.url })))
}
export function checkedEvidence<T>(list: T[], result: unknown) {
  const r = result as { ids: number[] }
  if (
    !r ||
    !Object.hasOwn(r, 'ids') ||
    Object.keys(r).length !== 1 ||
    !Array.isArray(r.ids) ||
    !r.ids.length ||
    r.ids.length > 3 ||
    new Set(r.ids).size !== r.ids.length ||
    r.ids.some((i) => !Number.isInteger(i) || i < 0 || i >= list.length)
  )
    throw Error('bad citations')
  return r.ids.map((i) => list[i])
}

// Rank within the matching articles as well. Excerpts are always verbatim library text.
export function brief(raw: string) {
  const q = raw.normalize('NFKC').trim().toLowerCase()
  if (!q) return []
  const terms = vocabulary.flatMap((word, i) => (q.includes(word) ? [{ word, weight: idf[i] }] : []))
  const rank = (text: string) =>
    terms.reduce((n, t) => n + (text.toLowerCase().includes(t.word) ? t.weight : 0), 0)
  return retrieve(q)
    .slice(0, 2)
    .map((g) => {
      const text = g.facts.slice().sort((a, b) => rank(b) - rank(a))[0]
      return { id: g.id, text, url: g.url, source: g.source }
    })
}
