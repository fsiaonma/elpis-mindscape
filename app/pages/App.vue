<script setup lang="ts">
import { computed, ref, nextTick, watch } from 'vue'
import {
  PenLine,
  Waypoints,
  NotebookText,
  Settings2,
  ChevronRight,
  ArrowRight,
  LockKeyhole,
  Plus,
  X,
  Check,
  ChevronDown,
  CloudOff,
  Trash2,
  Undo2,
  Pencil,
  Quote,
  EyeOff,
  Eye,
  Copy,
  ArrowLeft,
  Clock3,
  Leaf,
  ShieldCheck,
  LoaderCircle,
  Cloud,
  FilePenLine,
  Bookmark,
  BookOpen,
} from 'lucide-vue-next'
import Lake from './Lake.vue'
import {
  empty,
  draft,
  confirm,
  remove,
  suggest,
  follow,
  respond,
  snapshot,
  items,
  project,
  labels,
  examples,
  danger,
  type Book,
  type Entry,
  type Key,
  type Link,
} from '../domain/journal.ts'
import { call } from './api.ts'
const tabs = ['写记录', '事件地图', '咨询提纲']
const page = ref(0),
  modal = ref(''),
  demo = ref(false),
  memory = ref(true),
  online = ref(false),
  warning = ref(''),
  toast = ref('')
const database = 'mindscape.v1',
  memKey = database + '.remember'
const journal = ref<Book>(empty()),
  sample = ref<Book>(empty())
const book = computed(() => (demo.value ? sample.value : journal.value))
const text = ref(''),
  message = ref(''),
  busy = ref(false),
  pending = ref<Entry>(),
  editing = ref(''),
  focus = ref(''),
  source = ref<Entry>(),
  highlight = ref(''),
  correction = ref(''),
  editingLink = ref<Link>(),
  showQuotes = ref(false)
const chosen = ref<Record<string, string>>({}),
  edits = ref<Record<string, string>>({}),
  names = ref(''),
  topic = ref(''),
  preview = ref(false)
const options = computed(() => items(book.value))
const output = computed(() =>
  project(book.value, chosen.value, names.value.split(/[，,、\s]+/), topic.value),
)
const events = computed(() => book.value.events)
const active = computed(() => events.value.find((e) => e.id === focus.value) || events.value.at(-1))
const selectedPair = ref(''),
  other = ref('')
const related = computed(() =>
  [...book.value.links].reverse().filter((l) => l.ids.includes(active.value?.id || '')),
)
const link = computed(
  () => related.value.find((l) => l.ids.join() === selectedPair.value) || related.value[0],
)
const possible = computed(() => suggest(book.value, active.value?.id))
const proposal = computed(() => (selectedPair.value && link.value ? undefined : possible.value))
const others = computed(() =>
  events.value.filter((e) => e !== active.value && !related.value.some((l) => l.ids.includes(e.id))),
)
function connect() {
  other.value = others.value[0]?.id || ''
  correction.value = ''
  editingLink.value = undefined
  modal.value = 'manual'
}
function manual() {
  if (!active.value || !other.value || !correction.value.trim() || interrupt(correction.value)) return
  const ids = [other.value, active.value.id]
  respond(
    book.value,
    { ids, theme: 'manual', topic: '', question: '' },
    'correct',
    correction.value,
    memory.value,
  )
  selectedPair.value = ids.join()
  showQuotes.value = false
  modal.value = ''
  persist()
}
const pair = computed(() => proposal.value || link.value)
const nodes = computed(() =>
  events.value.filter((e) => (pair.value ? pair.value.ids.includes(e.id) : e === active.value)),
)
const collapsed = ref<string[]>([])
const mobile = window.matchMedia('(max-width:740px)')
const fold = (id: string) => {
  collapsed.value = collapsed.value.includes(id)
    ? collapsed.value.filter((i) => i !== id)
    : [...collapsed.value, id]
}
const now = new Date(),
  date =
    now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' }) +
    '  ' +
    now.toLocaleDateString('zh-CN', { weekday: 'long' })
const when = (e: Entry) =>
  new Date(e.at).toLocaleString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
function restore() {
  try {
    memory.value = localStorage.getItem(memKey) !== 'off'
    const value = JSON.parse(localStorage.getItem(database) || 'null')
    journal.value = value ? snapshot(value) : empty()
    if (journal.value.events.length) {
      page.value = 1
      select('')
    }
  } catch {
    warning.value = '无法读取本机记忆。请检查浏览器存储权限。'
  }
}
restore()
window.addEventListener('storage', (e) => {
  if (e.key === database || e.key === memKey || e.key === null) location.reload()
})
let timer: number
function notify(s: string) {
  toast.value = s
  clearTimeout(timer)
  timer = window.setTimeout(() => (toast.value = ''), 3200)
}
function resetOutline() {
  chosen.value = {}
  edits.value = {}
  names.value = ''
  topic.value = ''
  preview.value = false
}
function persist() {
  resetOutline()
  if (demo.value) return
  try {
    const data = snapshot(journal.value)

    localStorage.setItem(database, JSON.stringify(data))
    warning.value = ''
  } catch {
    warning.value = '未能写入本机。请检查浏览器存储空间，旧记录可能仍然存在。'
  }
}
function toggleMemory() {
  try {
    localStorage.setItem(memKey, memory.value ? 'off' : 'on')
    memory.value = !memory.value
  } catch {
    warning.value = '浏览器未开放本地存储。'
  }
}
function select(id: string) {
  selectedPair.value = ''
  focus.value = id
  showQuotes.value = false
  collapsed.value = mobile.matches
    ? events.value.filter((e) => e.id !== (id || events.value.at(-1)?.id)).map((e) => e.id)
    : []
}
function go(n: number) {
  stop()
  modal.value = ''
  page.value = n
  message.value = ''
  window.scrollTo(0, 0)
}
function dropDraft() {
  stop()
  text.value = ''
  editing.value = ''
  message.value = ''
}
function switchLink(id: string) {
  selectedPair.value = id
  showQuotes.value = false
}
function makePrivate(e: Entry) {
  e.private = !e.private
  persist()
}
function newEntry() {
  if (demo.value) exitDemo()
  go(0)
  nextTick(() => document.querySelector('textarea')?.focus())
}
function trySample() {
  sample.value = empty()
  for (const [i, t] of examples.entries()) {
    const e = draft(t)
    e.at -= 86400000 * (2 - i)
    confirm(sample.value, e)
  }
  demo.value = true
  resetOutline()
  select('')
  go(1)
}
function exitDemo() {
  demo.value = false
  sample.value = empty()
  select('')
  resetOutline()
  go(0)
}
let running: AbortController | undefined,
  token = '',
  host = ref('')
function stop() {
  running?.abort()
  running = undefined
  busy.value = false
}
function interrupt(s: string) {
  if (!danger(s)) return false
  stop()
  modal.value = 'safety'
  return true
}
async function analyze(mode: 'local' | 'check' | 'model') {
  if (!text.value.trim() || busy.value || interrupt(text.value)) return
  message.value = ''
  modal.value = ''
  if (mode === 'local') {
    pending.value = draft(text.value)
    return
  }
  const ctrl = new AbortController()
  running = ctrl
  busy.value = true
  const signal = AbortSignal.any([ctrl.signal, AbortSignal.timeout(22000)])
  try {
    if (mode === 'check') {
      const info = await call('session', {}, signal)
      if (ctrl.signal.aborted) return
      if (!info.host) {
        message.value = '本机尚未配置模型。内容仍在这里，可以改用本地梳理，或配置后重试。'
        return
      }
      token = info.token
      host.value = info.host
      modal.value = 'consent'
      return
    }
    const result = await call(
      'reflect',
      { mode: 'model', text: text.value, consent: true, host: host.value },
      signal,
      token,
    )
    if (ctrl.signal.aborted) return
    if (result.error === 'stop') {
      modal.value = 'safety'
      return
    }
    if (!result.fields) throw Error()
    pending.value = draft(text.value, result.fields)
  } catch {
    if (!ctrl.signal.aborted)
      message.value = '模型超时或返回内容无法核对。原文已保留，可以重试或在本地梳理。'
  } finally {
    if (running === ctrl) stop()
  }
}
function save() {
  const e = pending.value
  if (!e || !e.title.trim() || interrupt(e.title)) return
  if (editing.value) {
    const old = events.value.find((v) => v.id === editing.value)
    e.private = old?.private ?? false
    e.at = old?.at ?? e.at
    remove(book.value, editing.value)
  }
  confirm(book.value, e, memory.value)
  book.value.events.sort((a, b) => a.at - b.at)
  select(e.id)
  editing.value = ''
  text.value = ''
  pending.value = undefined
  persist()
  go(1)
}
function inspect(e: Entry, value = '') {
  source.value = e
  highlight.value = value
  modal.value = 'source'
}
function revise() {
  const e = source.value!
  text.value = e.text
  editing.value = e.id
  pending.value = undefined
  go(0)
}
function discard(retract = false) {
  const e = source.value!
  remove(book.value, e.id)
  if (editing.value === e.id) {
    editing.value = ''
    text.value = ''
    pending.value = undefined
  }
  persist()
  select('')
  modal.value = ''
  source.value = undefined
  if (retract && !demo.value) {
    text.value = e.text
    pending.value = undefined
    editing.value = ''
    go(0)
    notify('已撤回并移除关联，原话仅留在当前输入框。')
  } else notify('已删除记录及其关联。')
}
function invalidate(l: Link) {
  book.value.links = book.value.links.filter(
    (x) => x !== l && !l.ids.every((id) => x.depends?.includes(id)),
  )
}
function decide(action: 'accept' | 'deny' | 'skip' | 'correct') {
  if (action === 'correct' && interrupt(correction.value)) return
  if (editingLink.value && action === 'correct') {
    const l = editingLink.value
    invalidate(l)
    respond(book.value, { ...l, topic: l.text, question: '' }, action, correction.value, memory.value)
  } else if (proposal.value) respond(book.value, proposal.value, action, correction.value, memory.value)
  if (action === 'correct' || action === 'accept')
    selectedPair.value = book.value.links.at(-1)?.ids.join() ?? ''
  editingLink.value = undefined
  modal.value = ''
  showQuotes.value = false
  if (action !== 'skip') persist()
  if (action === 'skip') notify('已跳过，这次不再询问。')
  if (action === 'deny') notify('已放下这条推测，不再以这个主题提问。')
}
function correct(l?: Link) {
  editingLink.value = l
  correction.value = l?.text || ''
  modal.value = 'correct'
}
function unlink(l: Link) {
  invalidate(l)
  selectedPair.value = ''
  book.value.skips.push(l.ids.slice().sort().join())
  persist()
}
function clear() {
  stop()
  try {
    localStorage.removeItem(database)
    localStorage.removeItem(memKey)
  } catch {
    warning.value = '无法清除本机存储，请检查浏览器权限。'
    return
  }
  journal.value = empty()
  text.value = ''
  editing.value = ''
  pending.value = undefined
  source.value = undefined
  editingLink.value = undefined
  correction.value = ''
  memory.value = true
  online.value = false
  exitDemo()
  notify('已清空本机记录和提纲。')
}
function toggle(id: string, original: string) {
  if (id in chosen.value) delete chosen.value[id]
  else chosen.value[id] = edits.value[id] ?? original
}
async function copy() {
  if (!output.value.body || interrupt(output.value.body)) return
  try {
    await navigator.clipboard.writeText(output.value.body)
    notify('提纲已复制，请留意系统剪贴板。')
  } catch {
    notify('请选中预览文字手动复制。')
  }
}
function dismiss() {
  if (modal.value !== 'safety') modal.value = ''
}
function endSafety() {
  text.value = ''
  pending.value = undefined
  correction.value = ''
  editing.value = ''
  resetOutline()
  exitDemo()
}
watch(
  [text, correction, topic, () => pending.value?.title, () => Object.values(chosen.value).join('。')],
  (values) => {
    const urgent = values.find((v) => v && danger(v))
    if (modal.value !== 'safety' && urgent) interrupt(urgent)
  },
)
watch(modal, async (value) => {
  const dlg = document.querySelector('dialog')
  if (!value) {
    dlg?.close()
    return
  }
  await nextTick()
  if (dlg && !dlg.open) dlg.showModal()
})
</script>

<template>
  <header>
    <div class="bar">
      <button class="brand" @click="demo ? exitDemo() : go(0)" aria-label="心屿首页">
        <svg viewBox="0 0 52 48" width="50" height="46" fill="none">
          <circle cx="33" cy="13" r="7.5" fill="#e99a61" />
          <path d="M3 30Q11 27 17 15Q21 9 25 16Q32 28 47 30Q20 26 3 30" fill="#327d72" />
          <path
            d="M5 34 Q15 30 27 34 T47 33 M12 39 Q19 37 25 39 T39 39"
            stroke="#327d72"
            stroke-width="2.5"
            stroke-linecap="round"
          /></svg
        >心屿
      </button>
      <nav>
        <button
          v-for="(t, i) in tabs"
          :key="t"
          :class="{ active: page === i }"
          @click="i === 0 && demo ? exitDemo() : go(i)"
        >
          <component :is="[PenLine, Waypoints, NotebookText][i]" />{{ t }}
        </button>
      </nav>
      <div class="right">
        <button class="mode" @click="modal = 'settings'">
          <span class="dot" :class="{ orange: online && !demo }" />{{
            demo ? '合成示例' : online ? '在线模型' : '本地模式'
          }}</button
        ><i /><button class="icon" aria-label="隐私设置" @click="modal = 'settings'"><Settings2 /></button>
      </div>
    </div>
  </header>
  <div v-if="demo" class="notice">
    合成示例 · 本地规则，不会存入你的记录<button @click="exitDemo">退出示例 <X /></button>
  </div>
  <div v-if="warning" class="notice">{{ warning }}</div>
  <main v-if="page === 0" class="home">
    <Lake />
    <section class="writer" v-if="!pending">
      <div class="date">{{ date }}</div>
      <h1>{{ editing ? '重新写下这件事' : '今天有件事想理一理' }}</h1>
      <p class="lead">从一件小事写起，几句话就好。</p>
      <div class="paper">
        <textarea
          v-model="text"
          aria-label="写下经历"
          placeholder="写下发生的事，或者那一刻的感受……"
          maxlength="1600"
          :disabled="busy"
          spellcheck="false"
          @keydown.ctrl.enter="analyze(online ? 'check' : 'local')"
          @keydown.meta.enter="analyze(online ? 'check' : 'local')"
        ></textarea>
        <div class="tools">
          <button class="privacy" @click="modal = 'settings'">
            <LockKeyhole />{{ online ? '发送前逐次确认' : memory ? '仅保存在本机' : '仅限本次使用' }}
          </button>
          <span class="counter">{{ text.length }} / 1600</span>
          <button v-if="busy" class="primary" @click="stop"><LoaderCircle class="spin" />停止</button>
          <button
            v-else
            class="primary"
            :disabled="!text.trim()"
            @click="analyze(online ? 'check' : 'local')"
          >
            {{ message ? '重新尝试' : '帮我梳理' }}<ArrowRight />
          </button>
        </div>
      </div>
      <div v-if="message" role="alert" class="notice">
        {{ message }}<button @click="analyze('local')">本地梳理</button>
      </div>
      <button v-if="text || editing" class="under" @click="dropDraft"><X />停止并放下这次书写</button>
      <button v-else class="sample" @click="trySample"><BookOpen />体验合成示例<ChevronRight /></button>
    </section>
    <section class="review card" v-else>
      <span class="eyebrow"><FilePenLine />待你确认 · 暂未保存</span>
      <h2>这样记下来，合适吗？</h2>
      <blockquote>{{ pending.text }}</blockquote>
      <label>事件标题 · 可改成自己的转述<input maxlength="120" v-model="pending.title" /></label>
      <div v-for="k in Object.keys(pending.fields) as Key[]" :key="k" class="fragment">
        <span>{{ labels[k] }} · 原话</span>{{ pending.fields[k]
        }}<button
          v-if="k !== 'event'"
          class="icon"
          :aria-label="'移除' + labels[k]"
          @click="delete pending!.fields[k]"
        >
          <X />
        </button>
      </div>
      <p class="muted">
        确认后{{ memory ? '原文与以上内容将保存在本机' : '仅在本次使用中可见' }}。{{
          editing ? '旧的联系和提纲会移除。' : ''
        }}
      </p>
      <div class="actions">
        <button @click="pending = undefined"><ArrowLeft />继续修改</button
        ><button class="primary" :disabled="!pending.title.trim()" @click="save"><Check />确认记录</button>
      </div>
    </section>
    <div class="homefoot" v-if="!pending"><Leaf />这里是咨询前的自我梳理空间，不提供诊断与治疗。</div>
  </main>
  <main v-else-if="!events.length" class="home blank">
    <Lake />
    <section class="writer">
      <h1>{{ page === 1 ? '事件地图' : '下次想谈的事' }}</h1>
      <p class="lead">
        确认第一条记录后，就可以在这里{{ page === 1 ? '回看原话，探索联系' : '挑选想带去咨询的内容' }}。
      </p>
      <button class="primary" @click="newEntry"><PenLine />写一条记录</button
      ><button class="sample" @click="trySample"><BookOpen />体验合成示例<ChevronRight /></button>
    </section>
  </main>
  <main v-else-if="page === 1" class="workspace">
    <div class="sectionTitle">
      <h2>事件地图</h2>
      <button class="primary" @click="newEntry"><Plus />写新记录</button>
    </div>
    <div class="map">
      <aside>
        <div class="legend"><Clock3 />时间线</div>
        <div class="rail">
          <button
            v-for="e in [...events].reverse()"
            :key="e.id"
            :class="{ current: active === e }"
            @click="select(e.id)"
          >
            <small>{{ when(e) }} <LockKeyhole v-if="e.private" /></small><strong>{{ e.title }}</strong>
          </button>
        </div>
      </aside>
      <div class="board">
        <div class="key">
          <span>点击节点查看原话</span><span><b />已确认</span><span><b class="dotted" />待确认</span>
        </div>
        <div v-if="related.length + (possible ? 1 : 0) > 1" class="switchLinks">
          <button v-if="possible" :class="{ selected: proposal }" @click="switchLink('')">待确认</button>
          <button
            v-for="l in related"
            :key="l.ids.join()"
            :class="{ selected: !proposal && l === link }"
            @click="switchLink(l.ids.join())"
          >
            {{ l.text }}
          </button>
        </div>
        <div class="branches" :class="{ two: nodes.length === 2 }">
          <div v-for="(e, i) in nodes" :key="e.id" class="branch">
            <article class="node card" :class="{ folded: collapsed.includes(e.id) }">
              <button
                class="fold icon"
                :aria-expanded="!collapsed.includes(e.id)"
                :aria-label="collapsed.includes(e.id) ? '展开记录' : '折叠记录'"
                @click="fold(e.id)"
              >
                <ChevronDown />
              </button>
              <button class="nodeTitle" @click="inspect(e, e.fields.event)">
                <span class="eyebrow"
                  ><Bookmark />{{ when(e) }} {{ e.private ? '· 私密' : ''
                  }}{{ e.temporary ? '· 临时' : '' }}</span
                ><strong>{{ e.title }}</strong
                ><ChevronRight />
              </button>
              <div class="chips">
                <template v-for="k in Object.keys(e.fields) as Key[]" :key="k"
                  ><button v-if="k !== 'event'" @click="inspect(e, e.fields[k])">
                    {{ labels[k] }} · {{ e.fields[k] }}
                  </button></template
                >
              </div>
              <div class="nodeFoot">
                <button @click="inspect(e)"><Quote />原话</button
                ><button @click="makePrivate(e)">
                  <component :is="e.private ? Eye : EyeOff" />{{ e.private ? '取消私密' : '设为私密' }}
                </button>
              </div>
            </article>
            <div v-if="pair" class="stem" :class="{ tentative: proposal, second: i }"></div>
          </div>
        </div>
        <section v-if="pair" class="connection card">
          <template v-if="proposal">
            <div class="eyebrow"><Waypoints />可能的联系 · 待确认</div>
            <h3>{{ proposal.question }}</h3>
          </template>
          <template v-else-if="link"
            ><div class="eyebrow">
              <Check />{{
                link.theme === 'manual' ? '我写下的联系' : link.corrected ? '我的修正' : '已确认的联系'
              }}
            </div>
            <h3>{{ link.text }}</h3></template
          >
          <button class="linkbtn" @click="showQuotes = !showQuotes">
            <Quote />{{ showQuotes ? '收起原话' : '查看两处原话' }}<ChevronDown />
          </button>
          <div v-if="showQuotes">
            <blockquote v-for="e in nodes" :key="e.id">
              <small>{{ when(e) }}</small>{{ e.text }}
            </blockquote>
          </div>
          <div class="actions" v-if="proposal">
            <button class="primary" @click="decide('accept')"><Check />是的</button
            ><button class="outline" @click="correct()"><Pencil />修正</button
            ><button @click="decide('deny')">没有联系</button><button @click="decide('skip')">跳过</button>
          </div>
          <div v-else-if="link">
            <p v-if="link.depends?.length" class="muted">
              沿用了此前确认的修正，原关联也会影响这条联系的可见性。
            </p>
            <p class="prompt">{{ follow(link) }}</p>
            <div class="actions">
              <button class="primary" @click="go(2)">整理提纲<ArrowRight /></button
              ><button @click="correct(link)">修改</button><button @click="unlink(link)">撤回联系</button>
            </div>
          </div>
        </section>
        <div v-else class="hint">
          <Leaf />{{
            events.length === 1
              ? '再写一件事，就可以看看它们之间有没有联系。'
              : '暂时让这些经历各自留在这里。'
          }}<button @click="go(2)">整理咨询提纲 <ArrowRight /></button>
        </div>
        <button v-if="others.length && !proposal" class="manual" @click="connect">
          <Plus />自己添加联系
        </button>
      </div>
    </div>
  </main>
  <main v-else class="workspace outlinePage">
    <div class="sectionTitle">
      <h2>下次想谈的事</h2>
      <button @click="go(1)"><ArrowLeft />回到地图</button>
    </div>
    <div class="sheet card" v-if="!preview">
      <p class="muted"><LockKeyhole />只带走你勾选的内容，私密记录及关联已排除。不会自动发送。</p>
      <div v-if="!options.length" class="hint">当前没有可选内容。可回到地图更改记录的私密设置。</div>
      <template v-else>
        <label>我想先聊<input v-model="topic" maxlength="100" placeholder="可选，写下这次的主题" /></label>
        <div v-for="row in options" :key="row.id" class="pick">
          <label
            ><input
              type="checkbox"
              :checked="row.id in chosen"
              @change="toggle(row.id, row.text)"
            /><span>{{ row.label }}</span
            >{{ row.text }}</label
          >
          <input
            v-if="row.id in chosen"
            :aria-label="'修改' + row.label"
            v-model="chosen[row.id]"
            maxlength="180"
            @input="edits[row.id] = ($event.target as HTMLInputElement).value"
          />
        </div>
        <label
          >隐藏姓名<input v-model="names" placeholder="输入要替换为「某人」的姓名，用逗号隔开"
        /></label>
        <div class="actions">
          <button
            class="primary"
            :disabled="!output.body"
            @click="!interrupt(output.body) && (preview = true)"
          >
            <Eye />预览提纲
          </button>
        </div>
      </template>
    </div>
    <div class="sheet card" v-else>
      <div class="eyebrow"><NotebookText />复制内容预览</div>
      <pre>{{ output.body }}</pre>
      <div class="actions">
        <button @click="preview = false"><Pencil />返回修改</button
        ><button class="primary" @click="copy"><Copy />复制提纲</button>
      </div>
    </div>
  </main>
  <dialog @cancel.prevent="dismiss" @click.self="dismiss">
    <div class="dialogBody">
      <button class="close icon" v-if="modal !== 'safety'" aria-label="关闭" @click="dismiss"><X /></button>
      <template v-if="modal === 'settings'">
        <h2>隐私与模式</h2>
        <p class="muted">仅供成年人在咨询前自我梳理。记录保存在当前浏览器，未加密，请在私人设备使用。</p>
        <button class="choice" :class="{ selected: !online }" @click="online = false">
          <CloudOff /><span>本地模式<small>离线规则匹配，不调用 AI，不发送原文。</small></span
          ><Check v-if="!online" />
        </button>
        <button class="choice" :class="{ selected: online }" @click="online = true">
          <Cloud /><span>在线模型<small>逐次征得同意，仅摘录本次输入。跨事件联系仍在本机查找。</small></span
          ><Check v-if="online" />
        </button>
        <button class="choice" role="switch" :aria-checked="memory" @click="toggleMemory">
          <ShieldCheck /><span
            >本机记忆<small>{{
              memory ? '仅保存你确认的记录和联系，以及否认偏好。' : '新内容仅本次可见，原有记录保留。'
            }}</small></span
          ><b>{{ memory ? '开启' : '关闭' }}</b>
        </button>
        <div class="actions">
          <button class="red" @click="modal = 'clear'"><Trash2 />清空本机数据</button
          ><button class="primary" @click="dismiss">完成</button>
        </div>
      </template>
      <template v-else-if="modal === 'clear'"
        ><h2>清空本机数据？</h2>
        <p>本机所有记录、联系、草稿和提纲将被移除，无法恢复。已复制到系统剪贴板的文字需单独清除。</p>
        <div class="actions">
          <button @click="dismiss">取消</button><button class="red" @click="clear">确认清空</button>
        </div></template
      >
      <template v-else-if="modal === 'consent'"
        ><h2>仅这一次，发送给模型？</h2>
        <p>
          将通过本机服务发送以下原文给
          {{
            host
          }}，用于摘录这件事。不会附带之前的记录、联系或提纲。服务商可能保留内容，请先移除姓名等信息。
        </p>
        <blockquote>{{ text }}</blockquote>
        <div class="actions">
          <button @click="analyze('local')">留在本地</button
          ><button class="primary" @click="analyze('model')">同意本次发送</button>
        </div></template
      >
      <template v-else-if="modal === 'manual'"
        ><h2>自己添加联系</h2>
        <p>从「{{ active?.title }}」连到另一条记录</p>
        <select aria-label="选择另一条记录" v-model="other">
          <option v-for="e in others" :key="e.id" :value="e.id">{{ e.title }}</option>
        </select>
        <blockquote>{{ events.find((e) => e.id === other)?.text }}</blockquote>
        <textarea v-model="correction" maxlength="120" placeholder="用自己的话写下联系……" />
        <div class="actions">
          <button @click="dismiss">取消</button
          ><button class="primary" :disabled="!correction.trim()" @click="manual">确认联系</button>
        </div>
      </template>
      <template v-else-if="modal === 'correct'"
        ><h2>用你的话说说这份联系</h2>
        <textarea autofocus v-model="correction" maxlength="120" placeholder="我更在意的是……" />
        <div class="actions">
          <button @click="dismiss">取消</button
          ><button class="primary" :disabled="!correction.trim()" @click="decide('correct')">
            确认修正
          </button>
        </div></template
      >
      <template v-else-if="modal === 'source' && source"
        ><span class="eyebrow">{{ when(source) }} · {{ source.private ? '私密' : '已确认' }}</span>
        <h2>{{ source.title }}</h2>
        <p class="muted">记录原话{{ source.title !== source.fields.event ? ' · 标题为我的转述' : '' }}</p>
        <blockquote v-if="highlight && source.text.includes(highlight)">
          {{ source.text.slice(0, source.text.indexOf(highlight)) }}<mark>{{ highlight }}</mark
          >{{ source.text.slice(source.text.indexOf(highlight) + highlight.length) }}
        </blockquote>
        <blockquote v-else>{{ source.text }}</blockquote>
        <div class="actions">
          <button v-if="!demo" @click="revise"><Pencil />修改原文</button
          ><button v-if="!demo" @click="modal = 'retract'"><Undo2 />撤回</button
          ><button class="red" @click="modal = 'delete'"><Trash2 />删除</button>
        </div></template
      >
      <template v-else-if="modal === 'delete' || modal === 'retract'"
        ><h2>{{ modal === 'delete' ? '删除' : '撤回' }}这条记录？</h2>
        <p>
          原记录和相关联系会从本机移除，提纲将重置。{{
            modal === 'retract' ? '原话会回到临时输入框。' : '此操作无法撤销。'
          }}
        </p>
        <div class="actions">
          <button @click="dismiss">取消</button
          ><button class="red" @click="discard(modal === 'retract')">
            {{ modal === 'delete' ? '确认删除' : '确认撤回' }}
          </button>
        </div></template
      >
      <template v-else-if="modal === 'safety'"
        ><h2>先停下来，确保眼前的安全</h2>
        <p>
          你不必独自面对这一刻。如果你或他人正处在危险中，请立即联系当地紧急服务。请尽快联系一位你信赖的人，请对方到你身边陪你。
        </p>
        <p class="muted">梳理已暂停。心屿不能提供紧急救援，也没有代你联系任何人。</p>
        <button class="primary" @click="endSafety">结束本次梳理</button></template
      >
    </div>
  </dialog>
  <div class="toast" v-if="toast" role="status">{{ toast }}</div>
</template>
