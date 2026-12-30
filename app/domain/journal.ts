export const labels = {
  event: '发生的事',
  feeling: '感受',
  thought: '想法',
  care: '在意的事',
  wish: '想讨论的',
}
export type Key = keyof typeof labels
export type Fields = { event: string } & Partial<Record<Key, string>>
export type Entry = {
  id: string
  text: string
  fields: Fields
  title: string
  at: number
  private: boolean
  temporary: boolean
}
export type Link = {
  ids: string[]
  theme: string
  text: string
  corrected: boolean
  depends?: string[]
  temporary?: boolean
}
export type Proposal = { ids: string[]; theme: string; question: string; topic: string; depends?: string[] }
export type Book = {
  events: Entry[]
  links: Link[]
  denied: string[]
  skips: string[]
  temporaryDenials?: string[]
}
export const empty = (): Book => ({ events: [], links: [], denied: [], skips: [] })
export const examples = [
  '同事临时让我改方案，我说行，回家却很委屈',
  '周末家人要我帮忙，我已经有安排，还是答应了',
]
export function danger(raw: string) {
  const t = raw.normalize('NFKC').replace(/[\s\p{P}]/gu, '')
  return /自杀|自殺|轻生|不想活|想死|要死了|结束(自己|我的|自己的)?生命|伤害(我?自己|别人|他人|他|她)|自残|跳楼|跳桥|跳下去|跳下來|跳下来|跳河|跳海|割腕|割脉|自伤|寻死|不想再活|活不下去|想去死|要去死|活着没意思.{0,5}死|自尽|正在被.{0,5}(打|威胁|追杀)|要害死|捅死|砍死|马上.{0,3}伤人|想结束一切|准备结束一切|吃了.{0,4}(整瓶|很多|过量|一把|一瓶|几十).{0,6}药|杀了?(他|她|人|我|自己)|吞(了|下)?(很多|一瓶|一把|大量|过量|好多|几十).{0,6}药|服(下|用|了).{0,5}过量|正在(打我|被打|被跟踪)|拿[着了]?刀|马上有危险|有生命危险|kill(myself|someone)|suicid|endmylife|hurtmyself/i.test(
    t,
  )
}
export function validate(text: string, raw: unknown): Fields {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Object.hasOwn(raw, 'event'))
    throw Error('format')
  for (const [key, v] of Object.entries(raw)) {
    if (
      !Object.hasOwn(labels, key) ||
      typeof v !== 'string' ||
      !v.trim() ||
      v.length > 120 ||
      !text.includes(v)
    )
      throw Error('evidence')
  }
  return raw as Fields
}
export function extract(text: string): Fields {
  const parts = text
    .split(/[。！，,；;\n！?？]/)
    .map((s) => s.trim())
    .filter(Boolean)
  const f: Fields = { event: (parts[0] || text).slice(0, 100) }
  const patterns: Partial<Record<Key, RegExp>> = {
    feeling:
      /委屈|生气|难受|难过|不安|孤独|失落|紧张|心慌|害怕|愤怒|伤心|焦虑|开心|高兴|沮丧|疲惫|无力|羞愧|烦躁|很累|担心|失望|内疚|愧疚|压力|心酸/,
    thought: /我(觉得|在想|以为|认为|心想|想的是)|是不是|本来以为/,
    care: /在意|在乎|重要的是|希望|有安排|需要|重视|想要/,
    wish: /想.{0,6}(谈|聊|讨论|问|弄清|知道|说说)|咨询时/,
  }
  for (const key of Object.keys(patterns) as Key[]) {
    const value = parts.find((p) => patterns[key]!.test(p) && p.length <= 120)
    if (value) f[key] = value
  }
  return f
}
export function draft(raw: string, fields?: Fields): Entry {
  const text = raw.trim()
  if (!text || text.length > 1600 || danger(text)) throw Error('stop')
  const f = validate(text, fields ?? extract(text))
  return {
    id: crypto.randomUUID(),
    text,
    fields: f,
    title: f.event,
    at: Date.now(),
    private: false,
    temporary: false,
  }
}
export function confirm(book: Book, e: Entry, remember = true) {
  if (!e.title.trim() || danger(e.title) || danger(e.text)) throw Error('stop')
  validate(e.text, e.fields)
  book.events.push({ ...e, fields: { ...e.fields }, temporary: !remember })
}
export function remove(book: Book, id: string) {
  book.events = book.events.filter((e) => e.id !== id)
  book.links = book.links.filter((l) => !sources(l).includes(id))
  book.skips = book.skips.filter((key) => !key.includes(id))
}
export function sources(l: Link) {
  return [...l.ids, ...(l.depends ?? [])]
}
export function snapshot(book: Book): Book {
  const events = book.events.filter((e) => !e.temporary)
  return {
    events,
    links: book.links.filter(
      (l) => !l.temporary && sources(l).every((id) => events.some((e) => e.id === id)),
    ),
    denied: book.denied,
    skips: [],
  }
}
const themes: [string, RegExp, string][] = [
  ['yes', /答应|说行|同意了|应了下来|说好|没拒绝|点头了|说可以|接下了|一口应下|没推掉/, '答应别人的请求'],
  ['change', /临时|突然|改了计划|最后一刻/, '计划的临时变化'],
  ['quiet', /沉默|没说|不敢说|没开口/, '当时没有说出口的话'],
  ['wait', /没回|没回复|等消息/, '等待回应'],
  ['work', /加班|工作|开会|同事/, '工作中的经历'],
  ['family', /家人|爸|妈|父母/, '和家人的相处'],
]
export function suggest(book: Book, focus = book.events.at(-1)?.id): Proposal | undefined {
  const b = book.events.find((e) => e.id === focus)
  if (!b) return
  for (const a of [...book.events].reverse()) {
    if (a === b || a.id === b.id) continue
    const ids = [a.id, b.id]
    if (
      book.links.some((l) => ids.every((i) => l.ids.includes(i))) ||
      book.skips.includes(ids.slice().sort().join())
    )
      continue
    const shared = themes.find(([, re]) => re.test(a.text) && re.test(b.text))
    const feeling = a.fields.feeling?.match(/委屈|难过|失落|紧张|不安|生气|害怕|焦虑|失望|内疚/)?.[0]
    const [theme, , name] =
      shared ?? (feeling && b.fields.feeling?.includes(feeling) ? ['feel' + feeling, null, feeling] : [])
    if (!theme || !name || book.denied.includes(theme) || book.temporaryDenials?.includes(theme)) continue
    const previous = [...book.links].reverse().find((l) => l.theme === theme && l.corrected)
    const topic = previous?.text ?? name
    return {
      ids,
      theme,
      topic,
      depends: previous ? [...new Set(sources(previous))] : undefined,
      question: '这两件事，都和「' + topic + '」有关吗？',
    }
  }
}
export function respond(
  book: Book,
  p: Proposal,
  action: 'accept' | 'correct' | 'deny' | 'skip',
  value = '',
  remember = true,
) {
  if (!p.ids.every((id) => book.events.some((e) => e.id === id))) throw Error('stale')
  if (action === 'skip') {
    book.skips.push(p.ids.slice().sort().join())
    return
  }
  if (action === 'deny') {
    const denied = remember ? book.denied : (book.temporaryDenials ??= [])
    if (!denied.includes(p.theme)) denied.push(p.theme)
    return
  }
  const text = action === 'correct' ? value.trim() : p.topic
  if (!text || danger(text)) throw Error('stop')
  const depends = action === 'correct' ? undefined : p.depends
  book.links.push({
    ids: p.ids,
    theme: p.theme,
    text,
    depends,
    corrected: action === 'correct' || !!depends,
    temporary: !remember,
  })
}
export function follow(l: Link) {
  return '关于「' + l.text + '」，下次咨询想先聊哪一部分？'
}
export function items(book: Book) {
  const visible = book.events.filter((e) => !e.private)
  const rows = visible.flatMap((e) =>
    (Object.keys(e.fields) as Key[]).map((k) => ({
      id: e.id + '-' + k,
      label: labels[k],
      text: k === 'event' ? e.title : e.fields[k]!,
      source: e.id,
    })),
  )
  for (const l of book.links)
    if (sources(l).every((id) => visible.some((e) => e.id === id)))
      rows.push({ id: l.ids.join(), label: '想谈的联系', text: l.text, source: '' })
  return rows
}
export function project(book: Book, selected: Record<string, string>, names: string[], topic = '') {
  const mask = (s: string) =>
    names
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)
      .reduce((v, n) => v.replaceAll(n, '某人'), s)
  // Enumerate choices to track additions even when the reactive object starts empty.
  const checked = new Set(Object.keys(selected))
  const lines = items(book)
    .filter((x) => checked.has(x.id) && selected[x.id].trim())
    .map((x) => x.label + ' · ' + mask(selected[x.id].trim()))
  return {
    lines,
    body: lines.length
      ? ['下次想谈的事', ...(topic.trim() ? ['想先聊 · ' + mask(topic.trim())] : []), ...lines].join('\n')
      : '',
  }
}
