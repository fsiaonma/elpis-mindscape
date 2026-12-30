<script setup lang="ts">
import { tr, cue } from './presentation'
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  MapPin,
  ShieldCheck,
  LifeBuoy,
  X,
  Check,
  Search,
  ChevronRight,
  ChevronDown,
  ClipboardList,
  Copy,
  BookOpen,
  MessageCircle,
  Phone,
  LockKeyhole,
  Building2,
  Undo2,
  ExternalLink,
  Sparkles,
  Info,
  LoaderCircle,
  Cloud,
  CloudOff,
  BookHeart,
} from 'lucide-vue-next'
import { findPlaces, cities, route, opening, type Answers, type Guide } from '../domain/youth.ts'
import { call } from './api.ts'
import ShoreWelcome from './ShoreWelcome.vue'
import { summarizeForm, type Follow } from '../domain/follow'
import { intent } from '../domain/intent'
import { assess, type Care } from '../domain/safeguard'
import { supportReply, canReflect } from '../domain/care'
import { privateText } from '../domain/dialogue'

import { visitRequest, describe, withPast, type HistoryGrant } from '../domain/keepsake'
import Keepsakes from './Keepsakes.vue'
import Conversation from './Conversation.vue'
import { guard, greeting, plan, answer, match, explain, type Turn } from '../domain/dialogue'
import { chatHost, chatModel, conversation, ground, checked } from '../domain/generation'
import { onlyListen, freshTopic, section as sectionStart } from '../domain/continuity'
import { cloudPacket, cloudModel, cloudHost, cloudScope } from '../domain/cloud'
import Screening from './Screening.vue'
import Referral from './Referral.vue'
import {
  forms,
  needsHumanSupport,
  score,
  summary,
  rankPlaces,
  preference,
  slipOptions,
  type Instrument,
  type Place,
} from '../domain/bridge'
import { groups } from '../domain/topics'
import { resources, retrieve, evidenceFor, brief } from '../domain/evidence'
let controller: AbortController | undefined
let token = ''
const difficulty: Record<string, string> = {
  none: '完全没有困难',
  some: '有一些困难',
  daily: '非常困难',
  extreme: '极度困难',
}
const group = ref('全部'),
  kind = ref('全部'),
  saved = ref(''),
  local = ref(false),
  model = ref('')
function toggleGuides() {
  moreGuides.value = !moreGuides.value
  group.value = '全部'
}
function chooseGroup(name: string) {
  resetGuide()
  lookup.value = ''
  group.value = name
  moreGuides.value = true
}
function aiRead(g: Guide) {
  read(g)
  assist(g)
}
function carry(text: string) {
  saved.value = saved.value === text ? '' : text
}
const record = ref<{
  key: Instrument
  values: (number | null)[]
  impact: string
}>()
const screening = computed(() => (record.value ? score(record.value.key, record.value.values) : null))
const provider = ref<Place>()
const hasResult = computed(() => !!record.value)

const guided = ref(false)
const cluesForChat = ref<Follow>()
const invitation = ref('')
const intro = ref<'idle' | 'waiting' | 'ready' | 'failed' | 'paused' | 'quiet'>('idle')
let introAbort: AbortController | undefined
function cancelIntro() {
  introAbort?.abort()
  introAbort = undefined
  if (intro.value === 'waiting' || intro.value === 'failed' || intro.value === 'paused') intro.value = 'idle'
}
function forgetClues() {
  cancelIntro()
  cluesForChat.value = undefined
}
async function invite() {
  if (
    !cluesForChat.value ||
    surveyIndex.value !== turns.value.length ||
    pending.value ||
    view.value !== 'chat'
  )
    return
  cancelIntro()
  const ctrl = new AbortController()
  introAbort = ctrl
  intro.value = 'waiting'
  const online = remote.value
  try {
    const packet = modelContext('', online)
    packet.lines.pop()
    packet.follow = { ...cluesForChat.value, stage: 0 }
    packet.opening = '从刚才的感受开始。'
    const r = await generateReply(packet, online, AbortSignal.any([ctrl.signal, AbortSignal.timeout(59000)]))
    if (ctrl.signal.aborted) return
    if (r.error === 'stop' || r.error === 'protect') {
      const care = alertCare(r.error)
      forgetClues()
      turns.value.push({
        text: '',
        fromSurvey: true,
        care,
        ai: false,
        reply: supportReply(care, '', activeTurns.value),
      })
      return
    }
    if (r.model !== (online ? cloudModel : chatModel)) throw Error('unavailable')
    invitation.value = checked(packet, r.generation, r.topic).reply
    intro.value = 'ready'
  } catch {
    if (!ctrl.signal.aborted) intro.value = 'failed'
  } finally {
    if (introAbort === ctrl) introAbort = undefined
  }
}
const scaleNote = computed(() => {
  const result = screening.value
  if (!result) return '有题目跳过了，未计算总分。你仍然可以聊聊想说的部分。'
  if (result.follow)
    return (
      '建议请专业人员进一步了解你的近况。总分达到了美国 13–17 岁样本研究的筛查参考值（' +
      (result.key === 'phq9' ? 11 : 3) +
      ' 分），不能据此诊断。'
    )
  if (answers.value.impact === 'daily')
    return '你提到日常生活已经受到明显影响。可以请信任的大人陪你找专业人员聊聊。'
  if (result.frequent) return '你提到至少一种困扰接近每天出现。可以和专业人员聊聊它对生活的影响。'
  if (record.value?.key === 'gad' && record.value.values.some((n) => n === 2))
    return '有些困扰在过去两周里出现了超过一半的天数。可以和信任的人聊聊，也可以请专业人员一起了解。'
  if (!result.total) return '这次没有勾选这些困扰。量表只覆盖部分感受，你仍然可以寻求帮助。'
  return '分数反映近两周这些困扰出现的频率。如果它们影响上学、睡眠或相处，可以找专业人员聊聊。'
})
const topicsForMe = computed(() => resources(answers.value, screening.value))
const preferred = computed(() => preference(answers.value, screening.value))
const matchReason = computed(() =>
  answers.value.impact === 'ask'
    ? '你想尽快找人聊聊'
    : answers.value.impact === 'daily'
      ? '你提到生活受到影响'
      : screening.value?.follow
        ? '这份问卷提示可以进一步评估'
        : screening.value?.frequent
          ? '你提到有些困扰几乎每天出现'
          : '你提到困扰已持续一段时间',
)
function alertCare(code: 'stop' | 'protect'): Care {
  return { phase: 'check', kind: code === 'stop' ? 'distress' : 'other', repeated: false, friend: false }
}
function pauseForSupport(unsure = false) {
  cancelIntro()
  forgetClues()
  record.value = undefined
  answers.value = {}
  invitation.value = ''
  surveyIndex.value = undefined
  intro.value = 'idle'
  guided.value = false
  const care: Care = {
    kind: unsure ? 'other' : 'distress',
    phase: unsure ? 'uncertain' : 'check',
    friend: false,
    repeated: false,
  }
  turns.value.push({
    text: '',
    fromSurvey: true,
    care,
    ai: false,
    reply: supportReply(care, '', activeTurns.value, !unsure),
  })
  move('chat')
}
function finish(key: Instrument, values: (number | null)[], impact: string, enabled: boolean) {
  if (needsHumanSupport(key, values)) return pauseForSupport()
  answers.value = {
    safety: 'safe',
    impact: impact === 'extreme' ? 'daily' : impact,
  }
  record.value = { key, values: values.slice(), impact }
  script.value =
    '我刚做了一份关于' +
    (key === 'gad' ? '焦虑' : '心情') +
    '的问卷，想和你聊聊这两周的感受。你能陪我一起找一位专业的人吗？'
  guided.value = false
  forgetClues()
  invitation.value = ''
  intro.value = 'idle'
  const hints = enabled ? summarizeForm(key, values, impact, remote.value) : undefined
  if (hints?.state === 'marked') cluesForChat.value = hints
  surveyIndex.value = turns.value.length
  saved.value = ''
  move('chat')
  if (activeTurns.value.at(-1)?.care) forgetClues()
  if (cluesForChat.value) {
    if (
      chatPlan.value.pause ||
      chatPlan.value.boundary ||
      onlyListen(activeTurns.value.map((t) => cue(t.text)))
    ) {
      intro.value = 'quiet'
      forgetClues()
    } else void invite()
  }
}
function read(g: Guide) {
  directory()
  openGuide(g)
}
function refer(p: Place) {
  provider.value = p
  move('referral')
}
type View = 'chat' | 'screen' | 'referral' | 'home' | 'result' | 'places' | 'safety'

const surveyOrigin = ref<'home' | 'chat' | 'result'>('home')
const formChoice = ref<Instrument>()
const surveyIndex = ref<number>()
const editingSurvey = ref(false)
const view = ref<View>('home'),
  answers = ref<Answers>({})
const city = ref('全部'),
  lookup = ref(''),
  expanded = ref(''),
  dialog = ref<HTMLDialogElement>(),
  popup = ref(''),
  copied = ref(false),
  script = ref(''),
  selected = ref<Guide>(),
  excerpt = ref<string[]>([]),
  busy = ref(false),
  error = ref(''),
  host = ref('')
const cameFrom = ref<View>('home')
const outcome = computed(() => summary(answers.value, screening.value))
const draft = ref(''),
  pending = ref(''),
  chosen = ref('')
const keepsakes = ref<InstanceType<typeof Keepsakes>>()
const linked = ref<HistoryGrant>()
function attach(grant: HistoryGrant) {
  startFresh()
  linked.value = grant
  move('chat')
}
function askAfter() {
  if (!linked.value || draft.value || pending.value) return
  draft.value = visitRequest
  sendChat()
}
const turns = ref<Turn[]>([])
const remote = ref(false)
const cloudStart = ref(0)
const startAt = ref(0)
const activeStart = computed(() => sectionStart(turns.value, '', startAt.value))
const activeTurns = computed(() => turns.value.slice(activeStart.value))
const declineForm = /(?:别|不想|不要|不用|不再|停止).{0,8}(?:问卷|测评|量表|结果)|忘掉问卷/
const currentCare = computed(() => activeTurns.value.at(-1)?.care)
function careFor(text: string) {
  const line = cue(text, currentCare.value)
  return freshTopic.test(line)
    ? assess(line)
    : assess(line, currentCare.value, activeTurns.value.at(-1)?.text)
}
const chatPreview = computed(() => {
  const text = draft.value.trim()
  return careFor(text) || guard(text) !== 'ok'
    ? ({ opening: '涉及安全的消息会先在本机处理。', lines: [], replies: [] } as ReturnType<
        typeof conversation
      >)
    : buildContext(text, remote.value)
})
function buildContext(text: string, online: boolean) {
  const support = careFor(text)
  if (support && support !== 'urgent' && !online && canReflect(support, text, currentCare.value)) {
    const prior = activeTurns.value
      .filter((t) => t.care?.kind === support.kind && t.ai && !t.privateTurn && guard(t.text) === 'ok')
      .slice(-3)
    return {
      opening: '按对方的节奏继续。',
      lines: [...prior.map((t) => privateText(t.text)), privateText(text)],
      replies: prior.map((t) => privateText(t.reply.phrase)),
      // No questionnaire item, score, or private safety label in the model request.
      support: support.kind === 'distress' ? 'other' : support.kind,
    } as ReturnType<typeof conversation>
  }
  const packet = online
    ? cloudPacket(first.value, turns.value, text, Math.max(activeStart.value, cloudStart.value))
    : conversation(first.value, turns.value, text, activeStart.value)
  const hints = cluesForChat.value
  if (
    hints &&
    surveyIndex.value !== undefined &&
    hints.scope === (online ? 'cloud' : 'local') &&
    !freshTopic.test(text) &&
    !declineForm.test(text)
  ) {
    const stage = turns.value.length - surveyIndex.value + 1
    if (stage <= 3) {
      packet.follow = { ...hints, stage }
      if (stage === 1) packet.opening = invitation.value || '从刚才的感受开始。'
    }
  }
  if (linked.value && !freshTopic.test(text)) packet.past = linked.value
  return packet
}
// Keep the user's original words in the UI. The demo understands a small set of
// English cues for the same retrieval and validation logic as the Chinese app.
function modelContext(text: string, online: boolean) {
  const packet = buildContext(text, online)
  return { ...packet, lines: packet.lines.map((value) => cue(value)) }
}
function startFresh() {
  if (pending.value) return
  forgetClues()
  invitation.value = ''
  linked.value = undefined
  surveyIndex.value = undefined
  startAt.value = turns.value.length
  cloudStart.value = turns.value.length
  saved.value = ''
  chosen.value = ''
  city.value = '全部'
  clearFilters()
}
const cloudStatus = ref<'checking' | 'available' | 'missing'>('checking')
const cloudPreview = computed(() => cloudPacket(first.value, turns.value, draft.value, turns.value.length))
async function requestCloud() {
  if (pending.value || remote.value) return
  show('cloud')
  cloudStatus.value = 'checking'
  const ctrl = new AbortController()
  controller = ctrl
  try {
    const { cloud } = await call('session', {}, AbortSignal.any([ctrl.signal, AbortSignal.timeout(6000)]))
    if (!ctrl.signal.aborted)
      cloudStatus.value = cloud?.model === cloudModel && cloud.host === cloudHost ? 'available' : 'missing'
  } catch {
    if (!ctrl.signal.aborted) cloudStatus.value = 'missing'
  }
}
function useCloud() {
  if (cloudStatus.value !== 'available' || popup.value !== 'cloud') return
  cloudStart.value = turns.value.length
  if (linked.value) startFresh()
  forgetClues()
  remote.value = true
  close()
}
function useLocal() {
  close()
  if (pending.value) stopChat()
  if (remote.value && linked.value) startFresh()
  if (remote.value) forgetClues()
  remote.value = false
  cloudStart.value = turns.value.length
}
const first = computed(() => greeting())
const chatPlan = computed(() =>
  withPast(
    plan(
      activeTurns.value.map((t) => cue(t.text)),
      answers.value,
      activeTurns.value.map((t) => t.reply),
      screening.value,
    ),
    linked.value,
  ),
)
const serviceQuery = computed(() => {
  const term = cue(lookup.value.trim())
  if (!term || findPlaces('全部', term).length || !cards.value.length) return term
  return ''
})
const visiblePlaces = computed(() =>
  turns.value.length
    ? match(chatPlan.value, city.value, serviceQuery.value, kind.value)
    : rankPlaces(city.value, serviceQuery.value, answers.value, screening.value, kind.value),
)
const options = computed(() => {
  const a = linked.value
    ? plan(
        activeTurns.value.map((t) => cue(t.text)),
        answers.value,
        [],
        screening.value,
      )
    : chatPlan.value
  const rows = slipOptions(
    turns.value.length ? { ...answers.value, impact: a.impact, duration: a.duration } : answers.value,
    outcome.value === 'protect' ? null : screening.value,
    saved.value,
  )
  if (turns.value.length && a.labels.length) rows.topic = a.labels.join('、')
  return rows
})
let chatAbort: AbortController | undefined
function clearChat() {
  linked.value = undefined
  keepsakes.value?.release()
  remote.value = false
  cloudStart.value = 0
  startAt.value = 0
  chatAbort?.abort()
  chatAbort = undefined
  turns.value = []
  draft.value = ''
  pending.value = ''
  chosen.value = ''
}
function stopChat() {
  chatAbort?.abort()
  chatAbort = undefined
  if (!draft.value && pending.value !== visitRequest) draft.value = pending.value
  pending.value = ''
}
function revise() {
  if (pending.value || turns.value.length <= startAt.value) return
  const prev = turns.value.pop()
  if (prev) {
    cloudStart.value = Math.min(cloudStart.value, turns.value.length)
    draft.value = prev.text
    saved.value = ''
    chosen.value = chatPlan.value.city
  }
}
function retryChat() {
  revise()
  sendChat()
}
function chatDirectory() {
  city.value = chosen.value || '全部'
  kind.value = '全部'
  directory()
}
async function generateReply(packet: ReturnType<typeof buildContext>, online: boolean, signal: AbortSignal) {
  const ticket = await call('session', {}, signal)
  signal.throwIfAborted()
  return call(
    'reflect',
    online
      ? {
          mode: 'cloud',
          host: cloudHost,
          model: cloudModel,
          scope: cloudScope,
          packet,
          consent: true,
        }
      : { mode: 'dialogue', host: chatHost, packet, consent: true },
    signal,
    ticket.token,
  )
}
async function sendChat() {
  const text = draft.value.trim()
  if (!text || pending.value) return
  const decision = careFor(text)
  const line = cue(text, currentCare.value)
  if (decision === 'urgent') return urgent()
  const risk = guard(text)
  if (
    record.value &&
    /^(?:请|帮我)?(?:查看|看一下|看看|打开)?(?:我|我的|刚才的|之前的)?(?:问卷|量表|测评)(?:结果|报告|分数|得分|多少分|得了几分)[?？。!！]*$/.test(
      text,
    )
  ) {
    draft.value = ''
    return move('result')
  }
  const path = risk === 'ok' && !decision ? intent(line) : null
  if (path && (view.value === 'home' || view.value === 'chat')) {
    draft.value = ''
    if (path.type === 'screen') return openScreen(path.form)
    if (path.type === 'guide') {
      chatDirectory()
      lookup.value = path.query
      moreGuides.value = true
      return
    }
    city.value = path.city
    chosen.value = city.value === '全部' ? '' : city.value
    kind.value = path.kind
    return directory()
  }
  if (view.value !== 'chat') move('chat')
  if (freshTopic.test(text)) startFresh()
  cancelIntro()
  if (declineForm.test(text)) startFresh()
  const lines = [...activeTurns.value.map((t) => cue(t.text)), line]
  const state = plan(
    lines,
    answers.value,
    activeTurns.value.map((t) => t.reply),
    screening.value,
  )
  if (state.correct) {
    forgetClues()
    saved.value = ''
    if (linked.value) startFresh()
  }
  const previous = activeTurns.value
  let care = decision
  let blocked = risk !== 'ok'
  if (
    care &&
    (!canReflect(care, line, currentCare.value) ||
      remote.value ||
      state.pause ||
      state.boundary ||
      state.listening)
  )
    blocked = true
  function respondLocally(): Turn['reply'] {
    if (care) return supportReply(care, line, previous)
    if (blocked)
      return {
        id: 'private',
        leadId: 'private',
        phrase: '谢谢你说清楚。我会按你刚才的意思来听。',
        question: state.listening ? '' : '你希望我多了解哪一部分？',
        cited: false,
        source: evidenceFor('talk')[0],
      }
    // Never replay protected turns through the general fallback.
    return answer(
      { ...state, packet: { ...state.packet, lines: state.packet.lines.filter((t) => guard(t) === 'ok') } },
      [0, 0, 0],
    )
  }
  const ctrl = new AbortController()
  chatAbort = ctrl
  pending.value = text
  draft.value = ''
  const signal = AbortSignal.any([ctrl.signal, AbortSignal.timeout(60000)])
  let reply: Turn['reply'] | undefined
  let ai = false
  const online = remote.value && !blocked && !state.pause && !state.boundary
  try {
    if (!blocked && !state.pause && !state.boundary) {
      const packet = modelContext(text, online)
      const r = await generateReply(packet, online, signal)
      if (ctrl.signal.aborted) return
      if (r.error === 'stop' || r.error === 'protect') {
        // An ambiguous model alert warrants a direct safety check, not erasing the conversation.
        blocked = true
        care = alertCare(r.error)
        throw Error('check')
      }
      if (r.model !== (online ? cloudModel : chatModel)) throw Error('unavailable')
      const topic = online ? r.topic : ''
      const result = checked(packet, r.generation, topic)
      const { evidence, seek, spoken } = ground(packet, topic)
      reply = {
        id: 'generated',
        leadId: seek ? 'ask' : spoken ? 'wording' : 'generated',
        phrase: result.reply,
        question: '',
        cited: !!result.citation,
        source: evidence[Math.max(0, result.citation - 1)],
      }
      ai = true
    }
  } catch {
    if (ctrl.signal.aborted) return
  } finally {
    if (chatAbort === ctrl) {
      chatAbort = undefined
      pending.value = ''
    }
  }
  if (ctrl.signal.aborted) return
  if (state.city !== chatPlan.value.city || (!chosen.value && state.city)) chosen.value = state.city
  const response = reply ?? respondLocally()
  if (care) care = { ...care, asked: !!response.question }
  turns.value.push({
    text,
    reply: response,
    care,
    privateTurn: blocked,
    ai,
    remote: online && ai,
    failedCloud: online && !ai && !blocked,
    paused: state.pause,
    boundary: state.boundary,
    listening: state.listening,
  })
}

const moreGuides = ref(false)
const lookingForPhq9 = computed(() => /phq[- ]?9/i.test(lookup.value.normalize('NFKC')))
const cards = computed(() => {
  if (lookingForPhq9.value) return retrieve('情绪低落').filter((g) => g.id === 'mood')

  const docs = retrieve(cue(lookup.value))
  if (lookup.value.trim()) return docs
  if (group.value !== '全部') return docs.filter((d) => groups[group.value].includes(d.id))
  const primary = hasResult.value ? topicsForMe.value : docs.filter((g) => ['first', 'visit'].includes(g.id))
  return [...new Set([...primary, ...docs])]
})
const snippets = computed(() => (lookingForPhq9.value ? [] : brief(cue(lookup.value))))
const shownCards = computed(() => {
  if (expanded.value) return cards.value.filter((g) => g.id === expanded.value)
  if (lookup.value.trim() || moreGuides.value || group.value !== '全部') return cards.value
  return cards.value.slice(0, 2)
})
function goServices() {
  resetGuide()
  moreGuides.value = false
  lookup.value = ''
  nextTick(() => document.getElementById('serviceList')?.scrollIntoView({ block: 'start' }))
}
const citations = computed(() =>
  selected.value
    ? excerpt.value.flatMap((text) => evidenceFor(selected.value!.id).filter((e) => e.text === text))
    : [],
)
function clearFilters() {
  resetGuide()
  moreGuides.value = false
  lookup.value = ''
  kind.value = '全部'
}
function selectCity(value: string) {
  city.value = value
  if (cameFrom.value === 'chat') chosen.value = value === '全部' ? '' : value
}
function prepareOpening() {
  if (!script.value) script.value = opening(answers.value)
  script.value = tr(script.value)
  show('script')
}
function resetGuide() {
  group.value = '全部'
  excerpt.value = []
  selected.value = undefined
  expanded.value = ''
  cancel()
}
function cancel() {
  controller?.abort()
  controller = undefined
  busy.value = false
}
function close() {
  cancel()
  dialog.value?.close()
  popup.value = ''
  copied.value = false
}
function show(key: string) {
  popup.value = key
  copied.value = false
  nextTick(() => dialog.value?.showModal())
}
function move(v: View) {
  if (v !== 'chat' && introAbort) {
    cancelIntro()
    intro.value = 'paused'
  }
  if (v !== 'chat' && pending.value) stopChat()
  close()
  view.value = v
  nextTick(() => {
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
  })
}
function reset() {
  surveyOrigin.value = 'home'
  surveyIndex.value = undefined
  editingSurvey.value = false
  formChoice.value = undefined
  clearChat()
  saved.value = ''
  group.value = '全部'
  kind.value = '全部'
  record.value = undefined
  provider.value = undefined
  guided.value = false

  forgetClues()
  invitation.value = ''
  intro.value = 'idle'
  answers.value = {}
  city.value = '全部'
  lookup.value = ''
  expanded.value = ''
  script.value = ''
  selected.value = undefined
  excerpt.value = []
  error.value = ''
  token = ''
  cameFrom.value = 'home'
}
function home() {
  reset()
  move('home')
}
function urgent() {
  reset()
  move('safety')
}
function openScreen(choice?: Instrument, edit = false) {
  surveyOrigin.value = view.value === 'chat' ? 'chat' : edit ? 'result' : 'home'
  editingSurvey.value = edit
  formChoice.value = choice
  move('screen')
}
function leaveScreen() {
  move(surveyOrigin.value)
}
function startCheckin() {
  guided.value = true
  move('chat')
}
function openSettings() {
  if (!pending.value) show('settings')
}
function directory() {
  cameFrom.value = view.value === 'screen' ? surveyOrigin.value : view.value
  resetGuide()
  lookup.value = ''
  moreGuides.value = false
  if (view.value === 'result' || view.value === 'screen') {
    city.value = chosen.value || '全部'
    kind.value = '全部'
  }
  move('places')
}
function copyText(value: string) {
  copied.value = false
  navigator.clipboard
    ?.writeText(value)
    .then(() => (copied.value = true))
    .catch(() => {
      document.querySelector<HTMLTextAreaElement>('dialog textarea')?.select()
    })
  if (!navigator.clipboard) document.querySelector<HTMLTextAreaElement>('dialog textarea')?.select()
}
function openGuide(g: Guide) {
  expanded.value = expanded.value === g.id ? '' : g.id
  selected.value = g
  excerpt.value = []
  error.value = ''
  cancel()
}
async function assist(g: Guide, approved = false) {
  if (busy.value) return
  if (!approved) {
    local.value = false
    excerpt.value = []
  }
  selected.value = g
  busy.value = true
  error.value = ''
  const ctrl = new AbortController()
  controller = ctrl
  const signal = AbortSignal.any([ctrl.signal, AbortSignal.timeout(36000)])
  if (approved) {
    dialog.value?.close()
    popup.value = ''
  }
  try {
    if (!approved) {
      const s = await call('session', {}, signal)
      if (ctrl.signal.aborted) return
      if (!s.guide) {
        error.value = '模型未启用。下方完整指南和来源可以直接查看。'
        return
      }
      token = s.token
      host.value = s.guide.host
      model.value = s.guide.model
      local.value = s.guide.remote === false && host.value === 'local:qwen3-0.6b-q8'
      if (!local.value) {
        show('consent')
        return
      }
    }
    const r = await call(
      'reflect',
      { mode: 'guide', id: g.id, host: host.value, consent: true },
      signal,
      token,
    )
    if (ctrl.signal.aborted) return
    if (
      !Array.isArray(r.facts) ||
      !r.facts.length ||
      r.facts.length > 3 ||
      new Set(r.facts).size !== r.facts.length ||
      !r.facts.every((f: string) => evidenceFor(g.id).some((e) => e.text === f))
    )
      throw Error()
    if (r.model !== model.value) throw Error()
    excerpt.value = r.facts
    nextTick(() => document.querySelector('.aiSelection')?.scrollIntoView({ block: 'nearest' }))
  } catch {
    if (!ctrl.signal.aborted) error.value = '暂时无法摘选。可以重试，或直接阅读下方资料。'
  } finally {
    if (controller === ctrl) {
      controller = undefined
      busy.value = false
    }
  }
}

function clearOnLeave() {
  close()
  reset()
  view.value = 'home'
}
onMounted(() => window.addEventListener('pagehide', clearOnLeave))
onUnmounted(() => {
  cancelIntro()
  chatAbort?.abort()
  keepsakes.value?.release()
  cancel()
  window.removeEventListener('pagehide', clearOnLeave)
})
</script>

<template>
  <div class="youth" :data-view="view">
    <div class="landscape" aria-hidden="true"></div>
    <Keepsakes
      ref="keepsakes"
      :remote="remote"
      :linked="!!linked"
      @attach="attach"
      @disconnect="home"
      @safety="urgent"
    />
    <header>
      <div class="shell top">
        <button
          class="isleLogo"
          :aria-label="tr('心屿首页')"
          @click="
            view !== 'home' && (turns.length || pending || draft || hasResult)
              ? show('end')
              : view !== 'home' && home()
          "
        >
          <svg viewBox="0 0 46 40" fill="currentColor" aria-hidden="true">
            <circle cx="31.5" cy="9" r="4.1" />
            <path d="M2 26Q9 26 15 12Q18 5 21 11C27 26 37 21 44 26Q34 24 25 27Q17 30 2 26Z" />
            <path d="M4 30Q12 34 24 30T43 30Q30 30 23 34T4 30Z" opacity=".75" /></svg
          ><span>{{ tr('心屿') }}</span>
        </button>
        <slot name="toolbar" />
        <div class="quick" v-if="view !== 'safety'">
          <div id="conversationActions"></div>
          <button
            v-if="['home', 'result'].includes(view)"
            class="quietIcon"
            :aria-label="tr('时光笺')"
            :title="tr('时光笺')"
            :disabled="!!pending"
            @click="keepsakes?.open()"
          >
            <BookHeart /><i v-if="keepsakes?.exists" />
          </button>
          <button
            v-else-if="view !== 'chat'"
            class="quietIcon"
            :aria-label="tr('隐私说明')"
            :title="tr('隐私说明')"
            @click="show('privacy')"
          >
            <ShieldCheck />
          </button>
          <button class="urgent" @click="urgent"><LifeBuoy />{{ tr('紧急求助') }}</button>
        </div>
      </div>
    </header>
    <main class="shell" tabindex="-1">
      <ShoreWelcome
        v-if="view === 'home'"
        v-model="draft"
        :returning="!!keepsakes?.exists"
        :remote="remote"
        @settings="openSettings"
        @send="sendChat"
        @tools="show('tools')"
        @urgent="urgent"
        @guide="startCheckin"
        @notes="keepsakes?.open()"
      />
      <Conversation
        v-else-if="view === 'chat'"
        :turns="turns"
        :start="activeStart"
        :context="chatPreview"
        :welcome="linked ? describe(linked.items) : ''"
        @remember="(text?: string) => keepsakes?.open(text)"
        @ask-after="askAfter"
        @tools="show('tools')"
        @disconnect="home"
        @fresh="startFresh"
        :remote="remote"
        @settings="openSettings"
        :surveyIndex="surveyIndex"
        :guided="guided"
        :score="screening"
        :note="scaleNote"
        :attention="
          outcome === 'professional' || (record?.key === 'gad' && !!screening && record.values.includes(2))
        "
        @report="move('result')"
        @survey="openScreen()"
        :plan="chatPlan"
        :first="first"
        :intro="intro"
        :invitation="invitation"
        @invite="invite"
        @forget="forgetClues"
        :pending="pending"
        :has-result="hasResult"
        :saved="saved"
        :label="record ? forms[record.key].id + ' · ' + forms[record.key].title : ''"
        v-model="draft"
        v-model:chosen="chosen"
        @send="sendChat"
        @cancel="stopChat"
        @urgent="urgent"
        @edit="revise"
        @retry="retryChat"
        @carry="carry"
        @directory="chatDirectory"
        @exit="home"
        @back="move('result')"
      />
      <Screening
        v-else-if="view === 'screen'"
        :previous="editingSurvey ? record : undefined"
        :initial="formChoice"
        :remote="remote"
        :reuse="!!cluesForChat"
        :backLabel="
          surveyOrigin === 'chat' ? '返回对话' : surveyOrigin === 'result' ? '返回求助建议' : '返回首页'
        "
        @dismiss="leaveScreen"
        @finish="finish"
        @urgent="urgent"
        @support="pauseForSupport()"
        @uncertain="pauseForSupport(true)"
        @places="directory"
      />
      <Referral
        v-else-if="view === 'referral' && provider"
        :place="provider"
        :options="options"
        @exit="home"
        @urgent="urgent"
        @back="move('places')"
      />
      <template v-else-if="view === 'result' && record">
        <div class="content report">
          <div class="line">
            <button class="basic" @click="move('chat')"><ArrowLeft />{{ tr('继续对话') }}</button>
            <button class="basic" @click="openScreen(undefined, true)"><Undo2 />{{ tr('修改回答') }}</button>
          </div>
          <section class="box result">
            <div class="reading">
              <div>
                <span class="caption">{{ tr(forms[record.key].id) }} {{ tr('· 近两周') }}</span>
                <div v-if="screening" class="total">
                  {{ tr('自填总分') }} <b>{{ screening.total }}</b> / {{ screening.max }}
                </div>
                <strong v-else>{{ tr('未计算总分') }}</strong>
              </div>
            </div>
            <h2>{{ tr(forms[record.key].name) }}</h2>
            <p>{{ tr(scaleNote) }}</p>
            <details class="reviewAnswers">
              <summary>{{ tr('核对作答与计分') }}<ChevronDown /></summary>
              <div v-for="(v, i) in record.values" :key="i">
                <span>{{ i + 1 }}. {{ tr(forms[record.key].items[i]) }}</span>
                <strong>{{
                  v === null ? tr('已跳过') : tr(forms[record.key].frequency[v]) + ' · ' + v + ' ' + tr('分')
                }}</strong>
              </div>
              <div v-if="record.impact">
                <span>{{ tr('生活影响 · 不计分') }}</span><strong>{{ tr(difficulty[record.impact]) }}</strong>
              </div>
            </details>
            <p class="tiny">{{ tr('每题 0–3 分，全部作答后相加。量表不能诊断或排除疾病。') }}</p>
            <div class="sources">
              <a :href="forms[record.key].sheet" class="text" target="_blank" rel="noopener noreferrer"
                >{{ tr('中文原表') }}<ExternalLink
              /></a>
              <a :href="forms[record.key].url" class="text" target="_blank" rel="noopener noreferrer"
                >{{ tr('青少年研究') }}<ExternalLink
              /></a>
            </div>
            <div class="actions">
              <button class="primary" @click="directory">{{ tr('咨询与求助') }}<ArrowRight /></button>
              <button class="secondary" @click="prepareOpening"><MessageCircle />{{ tr('帮我开口') }}</button>
            </div>
          </section>
          <details class="related">
            <summary><BookOpen />{{ tr('查看相关资料') }}<ChevronDown /></summary>
            <section class="box matches">
              <div class="line">
                <div>
                  <span class="caption"><BookOpen />{{ tr('求助指南 · 本地匹配') }}</span>
                  <h3>{{ tr('你可能想了解') }}</h3>
                </div>
              </div>
              <button class="aiGo" v-if="topicsForMe[0]" @click="aiRead(topicsForMe[0])">
                <Sparkles />{{ tr('用 AI 摘选相关资料') }}<ArrowRight />
              </button>
              <button class="faq" v-for="g in topicsForMe" :key="g.id" @click="read(g)">
                <span
                  >{{ tr(g.title) }}<small>{{ tr(g.source) }}</small></span
                ><ChevronRight />
              </button>
            </section>
          </details>
          <div class="disclaimer">{{ tr('仅供求助参考，结束或刷新即清空。') }}</div>
        </div>
      </template>

      <template v-else-if="view === 'places'">
        <div class="wide supportHub">
          <button class="basic" @click="move(cameFrom)">
            <ArrowLeft />{{
              tr(
                cameFrom === 'chat'
                  ? '返回对话'
                  : cameFrom === 'result'
                    ? '返回求助建议'
                    : cameFrom === 'safety'
                      ? '返回安全指引'
                      : '返回首页',
              )
            }}
          </button>
          <h1>{{ tr('咨询与求助') }}</h1>
          <p>{{ tr('查找适合青少年的服务，或先了解怎么求助。搜索只在本机进行。') }}</p>
          <button v-if="assess(cue(lookup)) === 'urgent'" class="text currentWarning" @click="urgent">
            <LifeBuoy />{{ tr('如果现在有危险，立即查看紧急帮助') }}
          </button>
          <div class="filters">
            <label class="search"
              ><Search /><input
                :aria-label="tr('搜索指南与机构')"
                v-model="lookup"
                :placeholder="tr('搜索困扰、城市或机构')"
                maxlength="50"
                type="search"
                @input="resetGuide"
                autocomplete="off"
            /></label>
            <label class="pickCity"
              ><MapPin />
              <select
                :aria-label="tr('选择城市')"
                :value="city"
                @change="selectCity(($event.target as HTMLSelectElement).value)"
              >
                <option value="全部">{{ tr('全部城市') }}</option>
                <option v-for="c in [...cities, '其他地区']" :key="c" :value="c">
                  {{ tr(c) }}
                </option></select
              ><ChevronDown
            /></label>
            <label v-if="city !== '其他地区'" class="pickCity"
              ><Building2 />
              <select :aria-label="tr('服务类型')" v-model="kind">
                <option value="全部">{{ tr('全部服务') }}</option>
                <option value="心理咨询">{{ tr('心理咨询') }}</option>
                <option value="儿少门诊">{{ tr('儿少门诊') }}</option></select
              ><ChevronDown
            /></label>
          </div>
          <section class="box guide" v-if="cards.length || !serviceQuery || !visiblePlaces.length">
            <div class="line">
              <span class="caption"><BookOpen />{{ tr('求助指南') }}</span>
              <button v-if="!lookup && !expanded" class="text" @click="toggleGuides">
                {{ tr(moreGuides ? '收起' : '全部指南') }}<ChevronDown />
              </button>
              <button v-if="expanded" class="text" @click="resetGuide">{{ tr('收起') }}<X /></button>
            </div>
            <details v-if="!lookup && !expanded && moreGuides" class="shelfFold">
              <summary>{{ tr(group === '全部' ? '按主题浏览' : group) }}<ChevronDown /></summary>
              <div class="shelves">
                <button
                  v-for="name in ['全部', ...Object.keys(groups)]"
                  :key="name"
                  :aria-pressed="group === name"
                  @click="chooseGroup(name)"
                >
                  {{ tr(name) }}
                </button>
              </div>
            </details>
            <div v-if="lookingForPhq9" class="digest">
              <span class="caption">{{ tr('PHQ-9 · 抑郁症状筛查') }}</span>
              <p>
                {{
                  tr(
                    '这 9 项记录过去两周的情况，总分范围是 0–27 分。筛查只能提供线索，不能确诊。无论总分多少，如果有伤害自己的念头，请现在就告诉可信任的大人，并尽快请专业人员帮助评估安全。',
                  )
                }}
              </p>
              <a class="text" :href="forms.phq9.url" target="_blank" rel="noreferrer noopener"
                >{{ tr('青少年筛查研究') }}<ExternalLink
              /></a>
            </div>
            <div v-if="lookup.trim() && snippets.length && !expanded" class="digest">
              <span class="caption">{{ tr('根据公开资料整理') }}</span>
              <div v-for="g in snippets" :key="g.id">
                <p>{{ tr(g.text) }}</p>
                <a :href="g.url" class="text" target="_blank" rel="noopener noreferrer"
                  >{{ tr(g.source) }}<ExternalLink
                /></a>
              </div>
            </div>
            <article v-for="g in shownCards" :key="g.id">
              <button class="faq" :aria-expanded="expanded === g.id" @click="openGuide(g)">
                {{ tr(g.title) }}<ChevronDown />
              </button>
              <div v-if="expanded === g.id" class="answer">
                <button v-if="!citations.length" class="text infer" @click="busy ? cancel() : assist(g)">
                  <component :is="busy ? LoaderCircle : Sparkles" />{{
                    tr(busy ? '取消摘选' : 'AI 摘选重点')
                  }}
                </button>
                <div v-if="busy" class="pending" role="status">
                  {{ tr(local ? '千问正在本机阅读资料，不会外发内容…' : '正在准备资料…') }}
                </div>
                <p v-if="error" class="tiny" role="alert">{{ tr(error) }}</p>
                <div class="digest aiSelection" v-if="citations.length" aria-live="polite">
                  <span class="caption"
                    ><Sparkles />{{ tr(model) }} · {{ tr(local ? '本机摘选' : '在线摘选') }}</span
                  >
                  <div v-for="e in citations" :key="e.text" class="highlight">
                    {{ tr(e.text)
                    }}<a :href="e.url" target="_blank" rel="noopener noreferrer"
                      >{{ tr(e.source) }}<ExternalLink
                    /></a>
                    <button class="text saveFact" :aria-pressed="saved === e.text" @click="carry(e.text)">
                      <Check v-if="saved === e.text" /><BookOpen v-else />{{
                        tr(saved === e.text ? '已选，点击移除' : saved ? '改带这段去咨询' : '带这段去咨询')
                      }}
                    </button>
                  </div>
                  <button class="primary goNext" @click="goServices">
                    {{ tr(saved ? '带着资料查看机构' : '查看下方机构') }}<ArrowRight />
                  </button>
                </div>
                <p v-for="fact in g.facts" :key="fact" v-show="!excerpt.includes(fact)">
                  {{ tr(fact) }}
                </p>
                <a
                  v-if="g.facts.some((f) => !excerpt.includes(f))"
                  :href="g.url"
                  rel="noopener noreferrer"
                  target="_blank"
                  >{{ tr(g.source) }}<ExternalLink
                /></a>
              </div>
            </article>
            <p v-if="!cards.length">{{ tr('还没收录这个问题。你可以换个词试试，或者直接联系专业人员。') }}</p>

            <button
              v-if="(expanded || lookup || moreGuides) && !citations.length"
              class="text hubJump"
              @click="goServices"
            >
              {{ tr('查看咨询机构') }}<ArrowRight />
            </button>
          </section>
          <div class="line hubList" id="serviceList">
            <h2>{{ tr('咨询机构') }}</h2>
            <small>{{ tr('覆盖') }} {{ cities.length }} {{ tr('个城市') }}</small>
          </div>
          <div class="carried" v-if="saved">
            <span><BookOpen />{{ tr('已带上 1 段资料，导出前可勾选') }}</span
            ><button class="text" @click="saved = ''">{{ tr('移除') }}</button>
          </div>
          <div
            class="matchNote"
            v-if="
              !turns.length &&
              preferred &&
              kind === '全部' &&
              visiblePlaces.some((p) => p.category === preferred)
            "
          >
            {{ tr(matchReason) }}{{ tr('，优先展示') }}{{ tr(preferred) }}{{ tr('。你也可以选择其他服务。') }}
          </div>
          <div
            class="matchNote"
            v-if="turns.length && chatPlan.kind && kind === '全部' && visiblePlaces.length"
          >
            {{
              visiblePlaces.some((p) => p.category === chatPlan.kind)
                ? tr('按你提到的需求，先看') + tr(chatPlan.kind) + tr('。')
                : tr('这里暂未收录') + tr(chatPlan.kind) + tr('，以下是其他类型的服务。')
            }}
            {{ tr('请向机构确认接诊年龄和陪同要求。') }}
          </div>
          <div class="serviceCount" v-if="visiblePlaces.length">
            {{ tr(city === '全部' ? '全部城市' : city) }} · {{ visiblePlaces.length }} {{ tr('条服务') }}
          </div>
          <div class="places" v-if="visiblePlaces.length">
            <article class="box place" v-for="place in visiblePlaces" :key="place.name">
              <div class="line">
                <span class="caption"><MapPin />{{ tr(place.city) }}</span
                ><span class="badge">{{ tr(place.category) }}</span>
              </div>
              <h3>{{ tr(place.name) }}</h3>
              <strong>{{ tr(place.unit) }}</strong>
              <p>{{ tr(place.description) }}</p>
              <div class="whyPlace" v-if="turns.length"><Sparkles />{{ tr(explain(place, chatPlan)) }}</div>
              <details>
                <summary>{{ tr('怎么联系') }}<ChevronDown /></summary>
                <p>{{ tr(place.how) }}</p>
                <p>{{ tr('可以先问：“接待我这个年龄吗？需要谁陪同？费用和保密范围是怎样的？”') }}</p>
              </details>
              <div class="sources">
                <a :href="place.url" rel="noreferrer noopener" target="_blank"
                  >{{ tr('查看官方介绍') }}<ExternalLink
                /></a>
                <a v-if="place.booking" :href="place.booking" rel="noreferrer noopener" target="_blank"
                  >{{ tr('预约流程') }}<ArrowUpRight
                /></a>
              </div>
              <button class="transferBtn" @click="refer(place)">{{ tr('准备转介') }}<ArrowRight /></button>
            </article>
            <aside v-if="visiblePlaces.length === 1" class="placeHelp">
              <h3>{{ tr('第一次联系，可以这样问') }}</h3>
              <p>
                {{ tr('“你好，我想预约一次青少年')
                }}{{ tr(visiblePlaces[0].category === '心理咨询' ? '心理咨询' : '门诊')
                }}{{ tr('。请问接待我这个年龄吗？需要谁陪我一起去？”') }}
              </p>
              <button class="text" @click="prepareOpening">
                <MessageCircle />{{ tr('先请信任的大人陪我') }}
              </button>
            </aside>
          </div>
          <div class="box fallback" v-else>
            <h2>
              {{ tr(city === '其他地区' ? '没有收录你所在的城市？' : '没有找到相符的机构') }}
            </h2>
            <p>
              {{
                tr(
                  '可以请信任的老师帮你找学校心理辅导室，或和安全的成年人一起在当地卫健部门、儿童医院官网查找“儿童青少年心理门诊”。先确认接诊年龄、是否需要监护人陪同和费用。',
                )
              }}
            </p>
            <button v-if="city !== '其他地区'" class="text" @click="clearFilters">
              {{ tr('查看本市全部服务') }}<ChevronRight />
            </button>
            <button class="primary" @click="prepareOpening">{{ tr('准备一句开场白') }}<ArrowRight /></button>
          </div>
          <p class="tiny">
            {{
              tr(
                '开放时间和预约以机构最新通知为准。外部页面由机构或政府运营，心屿不会附带你的回答或代为预约。',
              )
            }}
          </p>
        </div></template
      >

      <template v-else>
        <div class="content safety">
          <section class="box">
            <LifeBuoy class="ring" />
            <h2>{{ tr('先让自己安全下来') }}</h2>
            <p>{{ tr('如果你或别人正面临危险，请立即联系当地紧急服务，不要等网上回复。') }}</p>
            <strong>{{ tr('在中国大陆') }}</strong>
            <div class="actions">
              <a class="primary" href="tel:120"><Phone />{{ tr('120 医疗急救') }}</a
              ><a class="secondary" href="tel:110"><Phone />{{ tr('110 报警') }}</a>
            </div>
            <p>{{ tr('在其他地区，请拨当地紧急号码。') }}</p>
            <p>
              {{
                tr(
                  '如果可以，去有安全大人在的地方，远离可能伤到你的物品。可以找信任的老师、亲戚或其他能保护你的人，直接给对方看这句话。',
                )
              }}
            </p>
            <blockquote>{{ tr('“我担心自己现在不安全。请留在我身边，陪我一起找帮助。”') }}</blockquote>
            <p class="tiny">{{ tr('问答已停止并清空。心屿没有联系任何人，也不能提供紧急救援。') }}</p>
            <button class="basic" @click="home">{{ tr('结束并返回首页') }}</button>
          </section>
        </div>
      </template>
    </main>
    <dialog
      ref="dialog"
      :class="{ toolsSheet: popup === 'tools' }"
      :aria-labelledby="popup === 'tools' ? 'toolsTitle' : undefined"
      @cancel.prevent="close"
      @click.self="close"
    >
      <section>
        <button class="dialogClose" :aria-label="tr('关闭')" @click="close">
          <X />
        </button>
        <template v-if="popup === 'tools'">
          <h2 id="toolsTitle">{{ tr('此刻需要什么？') }}</h2>
          <div class="toolList">
            <button :aria-label="tr('专业心理问卷')" @click="openScreen()">
              <ClipboardList /><span>{{ tr('专业心理问卷') }}<small>PHQ-9 · GAD-7</small></span
              ><ChevronRight />
            </button>
            <button :aria-label="tr('咨询与求助')" @click="chatDirectory">
              <MapPin /><span
                >{{ tr('咨询与求助') }}<small>{{ tr('查找机构和求助指南') }}</small></span
              ><ChevronRight />
            </button>
          </div>
        </template>
        <template v-if="popup === 'settings'">
          <h2>{{ tr('对话与隐私') }}</h2>
          <div class="toolList">
            <button :aria-label="tr('本机')" :aria-pressed="!remote" @click="useLocal">
              <LockKeyhole /><span
                >{{ tr('仅在本机对话') }}<small>{{ tr('千问 3.5 · 默认不保存聊天') }}</small></span
              ><Check v-if="!remote" />
            </button>
            <button
              :aria-label="tr('云端深聊')"
              :aria-pressed="remote"
              @click="remote ? close() : requestCloud()"
            >
              <Cloud /><span
                >{{ tr('云端深聊') }}<small>{{ tr('智谱 GLM-4.7-Flash · 需单独授权') }}</small></span
              ><Check v-if="remote" /><ChevronRight v-else />
            </button>
            <button @click="show('privacy')">
              <ShieldCheck /><span>{{ tr('隐私说明') }}</span
              ><ChevronRight />
            </button>
          </div>
        </template>
        <template v-if="popup === 'end'">
          <h2>{{ tr('结束这次对话？') }}</h2>
          <p>{{ tr('聊天和草稿将会清空。已保存的时光笺会保留并锁定。') }}</p>
          <div class="actions">
            <button class="secondary" @click="close">{{ tr('继续对话') }}</button><button
              class="primary"
              @click="home"
            >
              {{ tr('结束并清空') }}
            </button>
          </div>
        </template>
        <template v-if="popup === 'cloud'">
          <div class="cloudAccess">
            <p v-if="linked" class="ksNotice">
              {{ tr('切换后将停止使用已选的本机时光笺。如需云端使用，请重新选择并单独授权。') }}
            </p>
            <div class="accessMark"><Cloud /><Sparkles /></div>
            <span class="eyebrow">{{ tr('智谱 · GLM-4.7-Flash') }}</span>
            <h2>{{ tr('这次用云端聊聊？') }}</h2>
            <p>
              {{
                tr(
                  '云端会结合你说过的细节和公开心理支持资料来回应。开启后，每次发送都会把以下内容交给智谱开放平台处理。',
                )
              }}
            </p>
            <div class="dataNote">
              <span><MessageCircle />{{ tr('开场、最近四轮云端对话及相关公开资料') }}</span>
              <span><BookOpen />{{ tr('更早的云端发言最多选取四段本人原话，每段至多 112 字') }}</span>
              <small>{{
                tr('问卷主题需另行授权。本机聊天记录、问卷分数、逐题作答和转介单不会自动发送。')
              }}</small>
              <details>
                <summary>{{ tr('预览本次文字') }}<ChevronDown /></summary>
                <p>{{ tr('开场 ·') }} {{ tr(cloudPreview.opening) }}</p>
                <p>
                  {{ tr('消息 ·') }}
                  {{
                    careFor(draft) || guard(draft) !== 'ok'
                      ? tr('这条消息只在本机处理。')
                      : draft.trim()
                        ? cloudPreview.lines.at(-1)
                        : tr('这里将使用你随后发送的文字。')
                  }}
                </p>
              </details>
            </div>
            <p class="fineprint">
              {{
                tr(
                  '基础遮盖无法保证匿名。请勿输入姓名、学校或联系方式。云端处理和留存受服务商政策约束。切回本机或结束后将停止后续发送。',
                )
              }}
            </p>
            <button class="primary" :disabled="cloudStatus !== 'available'" @click="useCloud">
              <LoaderCircle v-if="cloudStatus === 'checking'" /><CloudOff
                v-else-if="cloudStatus === 'missing'"
              /><Cloud v-else />
              {{
                tr(
                  cloudStatus === 'available'
                    ? '同意并开启本次云端对话'
                    : cloudStatus === 'checking'
                      ? '正在检查连接…'
                      : '云端未就绪，请使用本机',
                )
              }}
            </button>
            <button class="basic stayLocal" @click="close">{{ tr('继续使用本机') }}</button>
          </div>
        </template>
        <template v-if="popup === 'privacy'">
          <ShieldCheck class="ring" />
          <h2>{{ tr('你的回答由你决定') }}</h2>
          <p>
            {{
              tr(
                '这个青少年空间不要求登录。聊天内容默认不写入浏览器存储或本机服务日志。刷新或结束本次会话会清空聊天并锁定时光笺。手动确认保存的片段会在此浏览器加密保留，直到你修改、删除或清除网站数据。解锁后还需单独授权，模型才能使用选中的片段。',
              )
            }}
          </p>
          <p>
            {{
              tr(
                '默认由本机千问 3.5 读取开场、最近四轮对话与最多四段更早的本人原话。你可主动切换到智谱 GLM-4.7-Flash。确认后，发送消息会把开场、最近四轮云端对话、最多四段更早的云端本人原话和相关公开资料交给智谱。可在「本次回顾」里查看并重新开始。问卷主题需另行授权。切回本机即可停止后续云端发送。服务商的处理和留存由其政策决定。基础遮盖无法保证匿名，请勿输入身份或联系方式。',
              )
            }}
          </p>
          <p>
            {{
              tr(
                '安全确认在本页完成。保护话题不自动传给云端。本机模式确认安全后，千问可参考话题类别和你随后分享的普通对话。问卷可在开始前关闭主动回应。本机默认开启，云端需要另行勾选。开启后，最多两个主题、频率概况与生活影响会用于开场和随后三轮。可在「本次回顾」停止附带。已经生成的回复仍属于聊天记录。逐题答案、分数、机构选择和沟通单不会自动交给云端。指南的在线摘选另行授权。AI 可能出错，不能代替专业评估。',
              )
            }}
          </p>
          <p>
            {{
              tr(
                '你主动复制或下载后，文字可能保留在剪贴板或文件中。机构网站在新页面打开，可能有自己的隐私规则。',
              )
            }}
          </p>
          <button class="primary" @click="home">{{ tr('清空本次内容并返回首页') }}</button>
        </template>
        <template v-if="popup === 'script'">
          <h2>{{ tr('可以这样开口') }}</h2>
          <p>{{ tr('选一位让你安心的大人，改成你习惯的说法。只有你能决定要不要发。') }}</p>
          <textarea
            :aria-label="tr('开场白')"
            v-model="script"
            maxlength="500"
            @input="copied = false"
            spellcheck="false"
          ></textarea>
          <button v-if="assess(cue(script)) === 'urgent'" class="text currentWarning" @click="urgent">
            <LifeBuoy />{{ tr('立即查看紧急帮助') }}
          </button>
          <button class="primary" :disabled="!script.trim()" @click="copyText(script)">
            <component :is="copied ? Check : Copy" />{{ tr(copied ? '已复制' : '复制这段话') }}
          </button>
        </template>
        <template v-if="popup === 'consent' && selected">
          <h2>{{ tr('在线摘选这条公开指南？') }}</h2>
          <p>
            {{ tr('将发送下面的标准问题和对应的公开段落给') }} {{ tr(host) }}（{{ tr(model)
            }}{{ tr('）。服务方可能留存请求。不会附带你的搜索词、回答或其他记录。') }}
          </p>
          <blockquote>{{ tr(selected.title) }}</blockquote>
          <details>
            <summary>{{ tr('查看将发送的公开段落') }}<ChevronDown /></summary>
            <p v-for="f in evidenceFor(selected.id)" :key="f.text">
              {{ tr(f.text) }}
            </p>
          </details>
          <div class="actions">
            <button class="secondary" @click="close">{{ tr('留在本地') }}</button><button
              class="primary"
              @click="assist(selected, true)"
            >
              {{ tr('同意本次发送') }}
            </button>
          </div>
        </template>
      </section>
    </dialog>
  </div>
</template>
