<script setup lang="ts">
import { tr, cue, notesStore } from './presentation'
import { assess } from '../domain/safeguard'
import { computed, ref, shallowRef, onMounted, onUnmounted, watch } from 'vue'
import {
  X,
  LockKeyhole,
  Feather,
  Trash2,
  ChevronLeft,
  Check,
  Plus,
  ArrowRight,
  Cloud,
  ShieldCheck,
  PenLine,
  LoaderCircle,
  BookHeart,
} from 'lucide-vue-next'
import { guard, plan } from '../domain/dialogue'
import {
  vaultName,
  lockbox,
  unseal,
  entry,
  selectHistory,
  fromDays,
  compareDays,
  describe,
  when,
  moods,
  type Note,
  type HistoryGrant,
} from '../domain/keepsake'
const props = defineProps<{ remote: boolean; linked: boolean }>()
const emit = defineEmits<{ attach: [grant: HistoryGrant]; disconnect: []; safety: [] }>()
const dialog = ref<HTMLDialogElement>()
const box = shallowRef<Awaited<ReturnType<typeof lockbox>>>()
const mode = ref<'access' | 'timeline' | 'edit' | 'preview' | 'delete' | 'wipe'>('access')
const notes = ref<Note[]>([])
const picked = ref<string[]>([])
const selected = computed(() => notes.value.filter((n) => picked.value.includes(n.id)))
const preview = computed(() => fromDays(selected.value))
const ordered = computed(() => [...notes.value].sort((a, b) => b.created - a.created))
const observations = computed(() => fromDays(ordered.value.slice(0, 12)))
const insights = computed(() => (picked.value.length ? preview.value : observations.value))
const password = ref(''),
  repeat = ref(''),
  agreed = ref(false),
  busy = ref(false),
  error = ref('')
const text = ref(''),
  feelings = ref<string[]>([]),
  saved = ref(''),
  editing = ref<Note>(),
  adding = ref(false)
const exists = ref(false)
let current: string | null = null
let epoch = 0
let timer = 0
const risks = computed(() => (assess(cue(text.value)) ? 'protect' : guard(text.value)))
function getHelp() {
  lock()
  emit('safety')
}
const date = (time: number) =>
  new Date(time).toLocaleDateString(tr('zh-CN'), { month: 'long', day: 'numeric', year: 'numeric' })
function setMode(next: typeof mode.value) {
  error.value = ''
  agreed.value = false
  mode.value = next
  password.value = ''
  repeat.value = ''
  if (dialog.value) dialog.value.scrollTop = 0
}
function clearDraft() {
  text.value = ''
  feelings.value = []
  editing.value = undefined
  adding.value = false
}
function refresh() {
  try {
    current = notesStore().getItem(vaultName)
    exists.value = current !== null
  } catch {
    error.value = '浏览器不允许存储，仍可不留记录地聊天。'
  }
}
function open(seed?: string) {
  if (busy.value) return
  if (!box.value) refresh()
  clearDraft()
  picked.value = []
  saved.value = ''
  if (seed !== undefined) {
    text.value = seed.slice(0, 180)
    adding.value = true
  }
  setMode(!box.value ? 'access' : adding.value ? 'edit' : 'timeline')
  dialog.value?.showModal()
  touch()
}
function close() {
  epoch++
  busy.value = false
  dialog.value?.close()
  clearDraft()
  picked.value = []
  setMode(box.value ? 'timeline' : 'access')
}
function lock(silent: unknown = false) {
  const revoke = props.linked && silent !== true
  close()
  window.clearTimeout(timer)
  notes.value = []
  box.value = undefined
  current = null
  saved.value = ''
  setMode('access')
  if (revoke) emit('disconnect')
}
function touch() {
  if (!box.value) return
  window.clearTimeout(timer)
  timer = window.setTimeout(lock, 10 * 60 * 1000)
}
function changed(event: StorageEvent) {
  if (event.key === vaultName || event.key === null) {
    lock()
    refresh()
  }
}
onMounted(() => {
  refresh()
  window.addEventListener('storage', changed)
  for (const event of ['pointerdown', 'keydown']) window.addEventListener(event, touch)
})
onUnmounted(() => {
  window.clearTimeout(timer)
  window.removeEventListener('storage', changed)
  for (const event of ['pointerdown', 'keydown']) window.removeEventListener(event, touch)
})
async function persist(
  next: Note[],
  key: Awaited<ReturnType<typeof lockbox>> | null | undefined = box.value,
  token = epoch,
) {
  const raw = key ? await key.seal(next) : null
  const commit = () => {
    if (epoch !== token) throw Error('cancelled')
    if (notesStore().getItem(vaultName) !== current) throw Error('changed')
    if (raw === null) notesStore().removeItem(vaultName)
    else notesStore().setItem(vaultName, raw)
    current = raw
    exists.value = raw !== null
    notes.value = next
  }
  if (navigator.locks) await navigator.locks.request(vaultName, commit)
  else commit()
}
async function act(work: (token: number) => Promise<void>) {
  if (busy.value) return
  error.value = ''
  busy.value = true
  const token = epoch
  try {
    await work(token)
  } catch (e) {
    if (token !== epoch) return
    error.value =
      (e as Error).message === 'changed'
        ? '其他页面修改过记录，请重新打开。'
        : mode.value === 'access' && exists.value
          ? '口令不正确或数据损坏，请再试一次。'
          : '操作未完成，请检查浏览器的存储设置。'
  } finally {
    if (token === epoch) busy.value = false
  }
}
async function unlock() {
  if (
    !exists.value &&
    (!agreed.value || password.value !== repeat.value || password.value.trim().length < 8)
  ) {
    error.value = '请确认保存范围，并输入两次相同的口令，至少 8 个字符。'
    return
  }
  await act(async (token) => {
    if (current !== null) {
      const unlocked = await unseal(password.value, current)
      if (token !== epoch) return
      box.value = unlocked.box
      notes.value = unlocked.entries
    } else {
      const key = await lockbox(password.value)
      await persist([], key, token)
      if (token !== epoch) return
      box.value = key
    }
    touch()
    setMode(adding.value ? 'edit' : 'timeline')
  })
}
function edit(note?: Note) {
  clearDraft()
  editing.value = note
  if (note) {
    text.value = note.text
    feelings.value = [...note.feelings]
  }
  setMode('edit')
}
function back() {
  clearDraft()
  setMode('timeline')
}
function choose(list: string[], key: string, limit: number) {
  const i = list.indexOf(key)
  if (i >= 0) list.splice(i, 1)
  else if (list.length < limit) list.push(key)
}
function save() {
  if (!agreed.value || !text.value.trim() || risks.value !== 'ok') return
  if (!editing.value && notes.value.length >= 120) {
    error.value = '已存 120 张，请先删去不再需要的记录。'
    return
  }
  if (plan([text.value]).boundary) {
    error.value = '诊断和用药内容不加入时光笺，可以先记下自己的感受。'
    return
  }
  act(async (token) => {
    const n = entry(text.value, feelings.value, editing.value?.created, editing.value?.id)
    await persist([...notes.value.filter((x) => x.id !== n.id), n].sort((a, b) => a.created - b.created))
    if (token !== epoch) return
    saved.value = '已加密保存'
    picked.value = []
    back()
  })
}
function erase() {
  const all = mode.value === 'wipe'
  act(async (token) => {
    if (all) await persist([], null, token)
    else await persist(notes.value.filter((x) => x.id !== editing.value?.id))
    if (token !== epoch) return
    if (all) {
      lock()
      return
    }
    picked.value = []
    back()
    saved.value = '已删除'
  })
}
function activate() {
  if (!agreed.value || !selected.value.length) return
  const h = selectHistory(selected.value, props.remote)
  close()
  emit('attach', h)
}
defineExpose({ open, release: () => lock(true), exists, unlocked: computed(() => !!box.value) })
</script>
<template>
  <dialog
    ref="dialog"
    :aria-label="tr('时光笺')"
    class="timeSheet"
    @cancel.prevent="close"
    @click.self="close"
  >
    <div class="keepsake">
      <div class="ksHead">
        <div class="line">
          <button
            v-if="!['access', 'timeline'].includes(mode)"
            :disabled="busy"
            :aria-label="tr('返回时光笺')"
            @click="box ? back() : setMode('access')"
          >
            <ChevronLeft />
          </button>
          <span v-else><BookHeart />{{ tr('心屿 · 时光笺') }}</span>
          <div class="ksTools">
            <button v-if="box" :aria-label="tr('锁定时光笺')" :title="tr('锁定时光笺')" @click="lock">
              <LockKeyhole />
            </button>
            <button :aria-label="tr('关闭时光笺')" @click="close"><X /></button>
          </div>
        </div>
        <h2>
          {{
            tr(
              mode === 'access'
                ? exists
                  ? '欢迎回来'
                  : '把今天，留给以后的你'
                : mode === 'edit'
                  ? editing
                    ? '修改这张笺'
                    : '记住这一刻'
                  : mode === 'preview'
                    ? '这次想接着聊的事'
                    : mode === 'wipe'
                      ? '关闭记忆并清除？'
                      : mode === 'delete'
                        ? '删除这张笺？'
                        : '我的时光笺',
            )
          }}
        </h2>
        <svg class="ksWater" viewBox="0 0 540 158" preserveAspectRatio="none" aria-hidden="true">
          <path fill="#a9addf" d="M0 130Q90 103 177 123T314 119Q398 64 471 94T540 74V160H0Z" />
          <path fill="#878ccd" d="M0 106Q99 98 164 135Q232 153 360 112T540 105V160H0Z" />
          <path fill="#6268ab" d="M0 144Q84 107 191 140T412 124T540 106V160H0Z" />
          <path fill="#fff8ec" d="m387 77 53-13-15 24-14-6-7 8-1-9z" />
          <path fill="#bb83ac" d="m403 81 37-17-29 18-7 8z" />
          <path fill="none" stroke="#fff9" stroke-dasharray="4 5" d="M318 64Q371 114 388 88" />
        </svg>
      </div>
      <div class="ksContent">
        <form v-if="mode === 'access'" @submit.prevent="unlock" autocomplete="off">
          <p v-if="exists">{{ tr('输入口令，看看那时的自己。解锁只在当前页面生效，不会把记录交给 AI。') }}</p>
          <p v-else>
            {{
              tr(
                '你决定记住什么。只在这个浏览器里加密保存你确认的文字与感受。不会自动保存聊天、问卷或 AI 的判断。',
              )
            }}
          </p>
          <label class="ksField"
            >{{ tr(exists ? '时光笺口令' : '设置口令')
            }}<input
              v-model="password"
              type="password"
              autocomplete="new-password"
              maxlength="128"
              required
              :placeholder="tr(exists ? '输入口令' : '至少 8 个字符，请勿使用姓名或生日')"
          /></label>
          <label v-if="!exists" class="ksField"
            >{{ tr('再次输入口令')
            }}<input v-model="repeat" type="password" autocomplete="new-password" maxlength="128" required
          /></label>
          <label v-if="!exists" class="ksCheck"
            ><input type="checkbox" v-model="agreed" />{{ tr('我同意在本机保存我逐条确认的时光笺') }}</label
          >
          <small v-if="!exists">{{
            tr('忘记口令无法恢复。清除网站数据也会删除记录。建议只在个人设备上开启。')
          }}</small>
          <button class="primary" :disabled="busy || !password || (!exists && !agreed)">
            <LoaderCircle v-if="busy" />{{ tr(exists ? '解锁时光笺' : '开启本机记忆') }}<ArrowRight />
          </button>
          <button type="button" v-if="exists" class="ksMinor" :disabled="busy" @click="setMode('wipe')">
            {{ tr('忘记口令，清除本机记录') }}
          </button>
        </form>
        <template v-else-if="mode === 'timeline'">
          <div class="line">
            <strong>{{ tr(notes.length ? '沿着时间看一看' : '从一句想留下的话开始') }}</strong><button
              class="text"
              @click="edit()"
            >
              <Plus />{{ tr('写一张') }}
            </button>
          </div>
          <p v-if="!notes.length">
            {{ tr('可以记下今天的感受，也可以在对话里，点自己说过的话旁边的书签。') }}
          </p>
          <template v-else>
            <div class="ksInsight">
              <small
                >{{ tr(picked.length ? '已选' : '最近') }} {{ insights.length }}
                {{ tr('张 · 只看你自己选的感受') }}</small
              >
              <p>{{ tr(compareDays(insights)) }}</p>
              <p>{{ tr(describe(insights)) }}</p>
            </div>
            <p v-if="linked" class="ksNotice">
              {{ tr('对话正在使用时光笺。锁定会结束这次对话并清空页面，之后可重新解锁并修改。') }}
            </p>
            <small v-else>{{ tr('最多选 3 张带入下一段对话。点铅笔可修改或删除。') }}</small>
            <div class="ksList">
              <article v-for="n in ordered" :key="n.id" :class="{ picked: picked.includes(n.id) }">
                <button
                  class="ksSelect"
                  :disabled="
                    linked || !!assess(cue(n.text)) || (!picked.includes(n.id) && picked.length >= 3)
                  "
                  :aria-pressed="picked.includes(n.id)"
                  @click="choose(picked, n.id, 3)"
                >
                  <i><Check v-if="picked.includes(n.id)" /></i>
                  <div>
                    <small
                      >{{ date(n.created) }} ·
                      {{
                        new Date(n.created).toLocaleTimeString(tr('zh-CN'), {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      }}</small
                    >
                    <span>{{ n.text }}</span><small v-if="assess(cue(n.text))">{{
                      tr('仅可在本机查看和编辑')
                    }}</small>
                    <div class="ksMoods">
                      <b v-for="f in n.feelings" :key="f" :data-feel="f">{{ tr(f) }}</b>
                    </div>
                  </div>
                </button>
                <button class="ksEdit" v-if="!linked" :aria-label="tr('编辑时光笺')" @click="edit(n)">
                  <PenLine />
                </button>
              </article>
            </div>
          </template>
          <p v-if="saved" role="status" class="ksSaved"><Check />{{ tr(saved) }}</p>
          <button v-if="linked" class="primary" @click="lock">{{ tr('锁定并结束本次对话') }}</button>
          <button
            v-else-if="notes.length"
            class="primary"
            :disabled="!picked.length"
            @click="setMode('preview')"
          >
            {{ tr('预览选中的') }} {{ picked.length }} {{ tr('张') }}<ArrowRight />
          </button>
          <button v-if="!linked" class="ksMinor" @click="setMode('wipe')">{{ tr('关闭记忆并清除') }}</button>
          <small class="ksFoot">{{ tr('10 分钟无操作、刷新或结束会话后自动锁定。') }}</small>
        </template>
        <template v-else-if="mode === 'edit'">
          <label class="ksField"
            >{{ tr('想让以后的自己记得什么？')
            }}<textarea
              v-model="text"
              maxlength="180"
              rows="4"
              autocomplete="off"
              spellcheck="false"
              :placeholder="tr('只留下你愿意保留的部分，避开姓名、学校和联系方式。')"
            />
          </label>
          <small>{{ text.length }} / 180 {{ tr(adding ? '· 已带入这句话的前 180 字，可以改写' : '') }}</small>
          <strong class="ksSub"
            >{{ tr('当时的感受') }} <small>{{ tr('选填，最多两种') }}</small></strong
          >
          <div class="ksMoods">
            <button
              v-for="f in moods"
              :key="f"
              :data-feel="f"
              :aria-pressed="feelings.includes(f)"
              :disabled="feelings.length === 2 && !feelings.includes(f)"
              @click="choose(feelings, f, 2)"
            >
              {{ tr(f) }}
            </button>
          </div>
          <label class="ksCheck"
            ><input v-model="agreed" type="checkbox" />{{ tr('只保存上面的文字、感受和记录时间') }}</label
          >
          <small>{{ tr('这是你确认的独立记录。修改聊天原话不会同步修改它。') }}</small>
          <button class="currentWarning" v-if="assess(cue(text)) === 'urgent'" @click="getHelp">
            {{ tr('立即查看紧急帮助') }}
          </button>
          <small v-if="risks !== 'ok'">{{
            tr('为保护隐私，这段内容不保存到时光笺。你可以继续编辑，或回到对话里说。')
          }}</small>
          <button class="primary" :disabled="busy || !agreed || !text.trim() || risks !== 'ok'" @click="save">
            <Feather />{{ tr('确认保存到本机') }}
          </button>
          <button class="ksMinor" v-if="editing" :disabled="busy" @click="setMode('delete')">
            <Trash2 />{{ tr('删除这张笺') }}
          </button>
        </template>
        <template v-else-if="mode === 'preview'">
          <p>
            {{ tr('核对一下将要使用的内容。下次发送时，')
            }}{{ tr(remote ? '智谱 GLM-4.7-Flash 云端' : '本机千问')
            }}{{ tr('会收到以下片段并在这段对话里参考它们。') }}
          </p>
          <div class="ksExtract" v-for="(d, i) in preview" :key="i">
            <small>{{ tr(when(d.age)) }}　{{ tr(d.feelings.join(' · ')) }}</small>
            <p>{{ d.text }}</p>
          </div>
          <p>
            {{ tr('本机也会参考这些话推荐资料和机构。不会自动写入转介单。切换模型或重新开始即停止沿用。') }}
          </p>
          <small v-if="remote">{{
            tr('基础遮盖不保证匿名，智谱可能按其政策留存已发送内容。已发出的内容无法撤回。')
          }}</small>
          <label class="ksCheck"
            ><input v-model="agreed" type="checkbox" />{{ tr('我同意本次')
            }}{{ tr(remote ? '发送选中片段给智谱云端' : '仅在本机使用选中片段') }}</label
          >
          <button class="primary" :disabled="!agreed" @click="activate">
            <Cloud v-if="remote" /><ShieldCheck v-else />{{
              tr(remote ? '授权并接着聊 · 云端' : '授权并接着聊 · 本机')
            }}
          </button>
        </template>
        <template v-else>
          <p>
            {{
              tr(
                mode === 'wipe'
                  ? '此浏览器中的时光笺和加密数据将全部删除，无法恢复。'
                  : '删除后无法恢复这段记录，相关回顾会同时更新。',
              )
            }}
          </p>
          <label class="ksCheck"
            ><input type="checkbox" v-model="agreed" />{{ tr('我知道此操作无法撤销') }}</label
          >
          <button class="primary ksDanger" :disabled="!agreed || busy" @click="erase">
            {{ tr('确认删除') }}{{ tr(mode === 'wipe' ? '全部记录' : '这张笺') }}
          </button>
        </template>
        <p class="ksError" role="alert" v-if="error">{{ tr(error) }}</p>
      </div>
    </div>
  </dialog>
</template>
