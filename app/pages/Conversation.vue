<script setup lang="ts">
import { tr } from './presentation'
import { ref, computed, nextTick, watch, onMounted } from 'vue'
import {
  Ellipsis,
  Cloud,
  ArrowRight,
  BookOpen,
  ChevronRight,
  ChevronDown,
  Feather,
  Waves,
  X,
  MapPin,
  ExternalLink,
  PencilLine,
  History,
  BookmarkPlus,
  BookHeart,
  ClipboardList,
  ShieldCheck,
  Sparkles,
  Check,
  Copy,
  RotateCcw,
} from 'lucide-vue-next'
import { describeFollow } from '../domain/follow'
import WaterRipples from './WaterRipples.vue'

import SurveyFeedback from './SurveyFeedback.vue'
import type { Score } from '../domain/bridge'
import Composer from './Composer.vue'
import { match, explain, type Plan, type Turn } from '../domain/dialogue'
import { visitRequest, when } from '../domain/keepsake'
import { moments } from '../domain/continuity'
import type { Conversation } from '../domain/generation'

const props = defineProps<{
  turns: Turn[]
  welcome: string
  start: number
  context: Conversation
  pending: string
  remote: boolean
  intro: string
  invitation: string
  first: string
  plan: Plan
  hasResult: boolean

  saved: string
  label: string
  guided: boolean
  note: string
  attention: boolean
  score: Score
  surveyIndex?: number
}>()
const currentCare = computed(() => (props.turns.length > props.start ? props.turns.at(-1)?.care : undefined))
const needsSafeAdult = computed(
  () => currentCare.value?.phase === 'uncertain' || currentCare.value?.kind === 'distress',
)
const offerStep = computed(
  () =>
    !!props.context.follow &&
    props.context.follow.stage >= 2 &&
    !props.pending &&
    !props.plan.pause &&
    !props.plan.listening &&
    !props.plan.seek &&
    !props.plan.defer &&
    !props.plan.boundary &&
    !props.plan.direct &&
    props.turns.at(-1)?.ai &&
    !props.turns.at(-1)?.reply.cited,
)
function askForStep() {
  if (draft.value) return
  draft.value = tr('我想听听建议，有什么今天就能试的小办法？')
  composer.value?.focus()
}
const invited = computed(
  () => props.turns[props.start]?.text === visitRequest || props.pending === visitRequest,
)
const draft = defineModel<string>({ required: true })
const chosen = defineModel<string>('chosen', { required: true })
const emit = defineEmits<{
  remember: [text?: string]
  urgent: []
  invite: []
  forget: []
  askAfter: []
  tools: []
  disconnect: []
  fresh: []
  send: []
  settings: []
  report: []
  survey: []
  cancel: []
  back: []
  exit: []
  edit: []
  directory: []
  carry: [text: string]
  retry: []
}>()
const resting = ref(false)
const thread = ref<HTMLElement>(),
  composer = ref<InstanceType<typeof Composer>>()
const review = ref<HTMLDialogElement>()
const actionsFor = ref(-1)
watch(
  () => props.pending,
  () => (actionsFor.value = -1),
)
function reviewNotes() {
  review.value?.close()
  emit('remember')
}
const confirmFresh = ref(false)
const highlights = computed(() =>
  moments(props.turns.slice(props.start)).map((m) => ({
    ...m,
    index: m.index + props.start,
  })),
)
function jump(index: number) {
  review.value?.close()
  const node = thread.value?.querySelector<HTMLElement>('[data-turn="' + index + '"]')
  if (!node || !thread.value) return
  const container = thread.value
  container.scrollTo({
    top: container.scrollTop + node.getBoundingClientRect().top - container.getBoundingClientRect().top - 24,
    behavior: 'instant',
  })
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    node.animate([{ boxShadow: '0 0 0 5px #e6c46e99' }, { boxShadow: '0 0 0 8px transparent' }], {
      duration: 1400,
    })
}
function fresh() {
  if (!confirmFresh.value) {
    confirmFresh.value = true
    return
  }
  review.value?.close()
  emit('fresh')
  bottom()
  composer.value?.focus()
}
const waiting = ref(false)
watch(
  () => props.pending,
  (message, _, onCleanup) => {
    waiting.value = false
    if (!message) return
    const timer = window.setTimeout(() => {
      waiting.value = true
      bottom()
    }, 8000)
    onCleanup(() => window.clearTimeout(timer))
  },
  { immediate: true },
)
const copiedTurn = ref<Turn>()
async function copyDraft(turn: Turn) {
  try {
    await navigator.clipboard.writeText(tr(turn.reply.phrase))
    copiedTurn.value = turn
    window.setTimeout(() => {
      if (copiedTurn.value === turn) copiedTurn.value = undefined
    }, 2000)
  } catch {
    const node = thread.value?.querySelector('p[data-message="' + props.turns.indexOf(turn) + '"]')
    if (node) window.getSelection()?.selectAllChildren(node)
  }
}
const offerSurvey = computed(
  () =>
    !props.hasResult &&
    !props.pending &&
    !currentCare.value &&
    !props.plan.pause &&
    !props.plan.listening &&
    !props.plan.defer &&
    !props.plan.direct &&
    !props.plan.seek &&
    props.turns.length - props.start >= 2 &&
    /问卷|自测|评估|量表|测一测|筛查/.test(props.turns.at(-1)?.text || ''),
)
function reveal(e: Event) {
  const el = e.currentTarget as HTMLDetailsElement
  if (el.open) el.scrollIntoView({ block: 'nearest', behavior: 'instant' })
}
const best = computed(() => chosen.value && match(props.plan, chosen.value)[0])
function bottom() {
  nextTick(() => {
    const el = thread.value
    if (el) el.scrollTop = el.scrollHeight
  })
}
watch(() => [props.pending, props.turns.length, props.start, props.intro], bottom)
onMounted(() => {
  bottom()
  if (!props.pending && !props.turns.length && props.surveyIndex === undefined) composer.value?.focus()
})
function edit() {
  emit('edit')
  composer.value?.focus()
}
</script>
<template>
  <div class="conversation" :class="{ remoteThread: remote }">
    <Teleport to="#conversationActions">
      <div class="chatTop">
        <button
          class="quietIcon"
          :title="tr('回顾与记录')"
          :aria-label="tr('本次回顾')"
          @click="review?.showModal()"
        >
          <History />
        </button>
      </div>
    </Teleport>
    <div class="singleThread" :class="{ resting }" @keydown.esc="resting = false">
      <div class="lakeRest">
        <WaterRipples v-if="resting" />
        <button class="restButton" :aria-pressed="resting" @click="resting = !resting">
          <Waves />
          <span>{{ tr(resting ? '回到对话' : '在湖边坐一会儿') }}</span>
        </button>
      </div>
      <section class="thread" v-show="!resting">
        <div class="usingNotes" v-if="context.past">
          <button :aria-label="tr('查看已授权的时光笺')" @click="review?.showModal()">
            <BookHeart />{{ tr(remote ? '智谱云端' : '本机') }}{{ tr('正在参考') }}
            {{ tr(context.past.items.length) }} {{ tr('张时光笺') }}</button
          ><button :disabled="!!pending" @click="emit('fresh')">{{ tr('停止使用') }}</button>
        </div>
        <div class="stream" ref="thread" role="log" :aria-label="tr('对话内容')" aria-live="polite">
          <div v-if="!start && (welcome || guided)" class="fromAi">
            <small class="sentBy"
              ><Feather />{{ tr(welcome && !start ? '时光笺 · 回访邀请' : '心屿') }}</small
            >
            <div v-if="context.past && !start" class="ksJourney">
              <div v-for="(d, i) in context.past.items" :key="i">
                <small>{{ tr(when(d.age)) }}</small>
                <strong>{{ tr(d.feelings.join(' · ') || '留下一句话') }}</strong>
              </div>
            </div>
            <div v-if="!invited || start" class="bubble">
              {{ tr(welcome && !start ? welcome : first) }}
            </div>
          </div>
          <template v-for="(t, i) in turns" :key="i">
            <SurveyFeedback
              v-if="surveyIndex === i"
              :score="score"
              :label="label"
              :first="invitation"
              :intro="intro"
              @invite="emit('invite')"
              :note="note"
              :attention="false"
              :remote="remote"
              @report="emit('report')"
              @directory="emit('directory')"
            />
            <div v-if="i === start && start > 0" class="changeNote">{{ tr('从这里重新聊') }}</div>
            <div v-else-if="i > 0 && t.ai && t.remote !== turns[i - 1].remote" class="changeNote">
              {{ tr(t.remote ? '从这里开始云端深聊' : '已回到本机') }}
            </div>
            <div v-if="i === start && start && welcome && !invited" class="ksWelcome">
              {{ tr(welcome) }}
            </div>
            <div
              v-if="!t.fromSurvey && t.text !== visitRequest"
              class="fromMe"
              :class="{ showActions: actionsFor === i }"
            >
              <button
                v-if="i >= start && !pending && !t.boundary && !t.paused"
                class="turnToggle"
                :aria-label="tr('消息操作')"
                :aria-expanded="actionsFor === i"
                @click="actionsFor = actionsFor === i ? -1 : i"
              >
                <Ellipsis />
              </button>
              <button
                class="ksMark"
                :aria-label="tr('保存这句话到时光笺')"
                :title="tr('保存这句话到时光笺')"
                v-if="i >= start && !pending && !t.boundary && !t.paused && !t.privateTurn && !t.care"
                @click="emit('remember', t.text)"
              >
                <BookmarkPlus />
              </button>
              <button
                class="editChat"
                :aria-label="tr('修改上一条消息')"
                :title="tr('修改上一条消息')"
                v-if="i >= start && i >= (surveyIndex ?? 0) && i === turns.length - 1 && !pending"
                @click="edit"
              >
                <PencilLine />
              </button>
              <div class="bubble" :data-turn="i">{{ t.text }}</div>
            </div>
            <div class="fromAi" :class="{ careVoice: !!t.care }">
              <small class="sentBy"
                ><Cloud v-if="t.remote" /><Sparkles v-else />{{
                  tr(
                    t.remote
                      ? '心屿 · 智谱云端'
                      : t.ai
                        ? '心屿 · 本机千问'
                        : t.fromSurvey
                          ? '心屿 · 先确认安全'
                          : t.care
                            ? '心屿 · 本机支持'
                            : '本地指引',
                  )
                }}
                <button
                  v-if="
                    i >= start &&
                    t.ai &&
                    !!t.remote === remote &&
                    i >= (surveyIndex ?? 0) &&
                    i === turns.length - 1 &&
                    !draft &&
                    !pending
                  "
                  class="renewChat"
                  :title="tr('重新生成回复')"
                  :aria-label="tr('重新生成回复')"
                  @click="emit('retry')"
                >
                  <RotateCcw />
                </button>
              </small>
              <div class="bubble">
                <small class="draftLabel" v-if="t.ai && t.reply.leadId === 'ask' && t.reply.cited">{{
                  tr('联系机构时，可以这样说')
                }}</small>
                <small class="draftLabel" v-else-if="t.remote && t.reply.leadId === 'wording'">{{
                  tr('可以改成你自己的语气')
                }}</small>
                <p :data-message="i">{{ tr(t.reply.phrase) }}</p>
                <button
                  class="copyDraft"
                  v-if="t.remote && t.reply.cited && ['ask', 'wording'].includes(t.reply.leadId)"
                  @click="copyDraft(t)"
                >
                  <Check v-if="copiedTurn === t" /><Copy v-else />{{
                    tr(copiedTurn === t ? '已复制' : '复制这段话')
                  }}
                </button>
                <small v-if="t.failedCloud" class="cloudError">{{
                  tr('这条是本地指引，未自动切换模型。')
                }}</small>
                <details
                  v-if="!t.paused && !t.listening && ((!t.ai && !t.privateTurn && !t.care) || t.reply.cited)"
                  class="sourceFold"
                  @toggle="reveal"
                >
                  <summary>
                    <BookOpen /><span>{{ tr('参考 ·') }} {{ tr(t.reply.source.source) }}</span
                    ><ChevronDown />
                  </summary>
                  <div class="quoteFact">
                    {{ tr(t.reply.source.text) }}
                    <div class="factLine">
                      <a :href="t.reply.source.url" target="_blank" rel="noopener noreferrer"
                        >{{ tr('查看原文') }}<ExternalLink
                      /></a>
                      <button
                        class="text"
                        @click="emit('carry', t.reply.source.text)"
                        :aria-pressed="saved === t.reply.source.text"
                      >
                        <Check v-if="saved === t.reply.source.text" />{{
                          tr(saved === t.reply.source.text ? '已选，可移除' : '带去咨询')
                        }}
                      </button>
                    </div>
                  </div>
                </details>
                <p v-if="t.reply.question" class="follow">
                  {{ tr(t.reply.question) }}
                </p>
                <button
                  v-if="
                    i >= start &&
                    !t.ai &&
                    !t.paused &&
                    !t.boundary &&
                    i >= (surveyIndex ?? 0) &&
                    i === turns.length - 1 &&
                    !pending &&
                    !t.care &&
                    !t.privateTurn
                  "
                  class="text retryChat"
                  @click="emit('retry')"
                >
                  <RotateCcw />{{
                    tr(
                      t.failedCloud
                        ? remote
                          ? '云端未能回复，重试云端'
                          : '改用本机重新生成'
                        : remote
                          ? '发送本条至云端重试'
                          : '模型暂不可用，重新生成',
                    )
                  }}
                </button>
              </div>
            </div>
          </template>
          <div v-if="turns.length && start === turns.length" class="changeNote">
            {{ tr('从这里重新聊 · 已放下前面的对话') }}
          </div>
          <div v-if="welcome && start === turns.length && !pending && surveyIndex === undefined">
            <p class="ksWelcome" v-if="start">{{ tr(welcome) }}</p>
            <button v-if="!draft" class="ksAsk" @click="emit('askAfter')">
              <Sparkles />{{ tr('请 AI 先问问我的近况') }}
            </button>
          </div>
          <SurveyFeedback
            v-if="surveyIndex === turns.length"
            :score="score"
            :label="label"
            :first="invitation"
            :intro="intro"
            @invite="emit('invite')"
            :note="note"
            :attention="
              attention &&
              !pending &&
              !plan.listening &&
              !plan.pause &&
              !plan.defer &&
              !plan.seek &&
              !(plan.direct && turns.length - start > 1)
            "
            :remote="remote"
            @report="emit('report')"
            @directory="emit('directory')"
          />
          <button v-if="offerStep && !draft" class="softSurvey gentleStep" @click="askForStep">
            <Feather />{{ tr('一起想个小办法') }}<ChevronRight />
          </button>
          <button v-if="offerSurvey" class="softSurvey" @click="emit('survey')">
            <ClipboardList />{{ tr('在这里做一份问卷') }}<ChevronRight />
          </button>
          <div v-if="pending && pending !== visitRequest" class="fromMe">
            <div class="bubble">{{ pending }}</div>
          </div>
          <div v-if="pending" class="typing" role="status">
            <i /><i /><i /><template v-if="waiting"
              >{{ tr('回复比平时慢一点')
              }}<button class="text" @click="emit('cancel')">{{ tr('停止等待') }}</button></template
            >
            <template v-else>{{ tr(remote ? '正在读你刚才说的话…' : '正在结合上下文回复…') }}</template>
          </div>
          <button
            v-if="!pending && currentCare?.phase === 'uncertain'"
            class="text currentWarning"
            @click="emit('urgent')"
          >
            {{ tr('我现在有危险，查看紧急帮助') }}<ChevronRight />
          </button>
          <div
            class="inChatHelp"
            v-if="
              !pending &&
              !plan.pause &&
              !plan.listening &&
              !plan.defer &&
              (plan.seek ||
                (currentCare?.kind === 'distress' && currentCare.phase !== 'info') ||
                (plan.direct &&
                  turns.length - start > 1 &&
                  currentCare?.phase !== 'check' &&
                  currentCare?.phase !== 'uncertain'))
            "
          >
            <button class="inlineMatch" @click="emit('directory')">
              <MapPin /><span
                >{{
                  tr(
                    best && plan.kind && best.category !== plan.kind
                      ? '这里暂未收录' + plan.kind
                      : best
                        ? best.name
                        : chosen === '其他地区'
                          ? '了解当地求助方式'
                          : needsSafeAdult
                            ? '和大人一起找专业支持'
                            : '看看可以找谁聊聊',
                  )
                }}<small>{{
                  tr(
                    best && plan.kind && best.category !== plan.kind
                      ? '查看本地其他类型的服务'
                      : best
                        ? best.unit + ' · ' + explain(best, plan)
                        : '按城市和服务方向查找',
                  )
                }}</small></span
              ><ChevronRight />
            </button>
          </div>
        </div>
        <Composer
          ref="composer"
          :care="!!currentCare"
          @urgent="emit('urgent')"
          tools
          @tools="emit('tools')"
          v-model="draft"
          :busy="!!pending"
          :remote="remote"
          @settings="emit('settings')"
          @send="emit('send')"
          @cancel="emit('cancel')"
        />
      </section>
      <dialog
        class="reviewSheet"
        ref="review"
        aria-labelledby="reviewTitle"
        @close="confirmFresh = false"
        @click.self="review?.close()"
      >
        <section>
          <button class="dialogClose" :aria-label="tr('关闭回顾')" @click="review?.close()">
            <X />
          </button>
          <span class="caption"><ShieldCheck />{{ tr('仅在本次会话中保留') }}</span>
          <h2 id="reviewTitle">{{ tr('本次回顾') }}</h2>
          <div class="reviewActions">
            <button v-if="hasResult" @click="emit('back')">
              <ClipboardList />{{ tr('返回问卷与建议') }}
            </button>
            <button :disabled="!!pending" @click="reviewNotes"><BookHeart />{{ tr('时光笺') }}</button>
            <button @click="emit('exit')"><X />{{ tr('结束并清空') }}</button>
          </div>
          <p>{{ tr('这里摘出你自己说过的话，点一句就能回到当时。结束并清空或刷新后会消失。') }}</p>
          <div v-if="highlights.length" class="memoryPath">
            <button v-for="m in highlights" :key="m.index" @click="jump(m.index)">
              <small>{{ tr(m.label) }}</small><span>{{ m.text }}</span>
            </button>
          </div>
          <p v-else>{{ tr('等你想说的时候再开始。') }}</p>
          <p v-if="currentCare" class="tiny">
            {{ tr('安全确认在本页完成。保护话题不会带入云端聊天或保存为时光笺。')
            }}{{
              tr(
                remote
                  ? '目前使用本机指引。需要本机 AI 时可在对话设置切换。'
                  : '确认安全后，本机千问可以结合话题和后续表达继续聊。',
              )
            }}
          </p>
          <details class="scopePreview" v-if="!pending && !currentCare" :open="!!context.past">
            <summary>{{ tr('下一条消息会带上什么') }}<ChevronDown /></summary>
            <p>
              {{ tr(remote ? '智谱云端，仅限本次开启后' : '本机千问') }}
              {{ tr('· 根据输入选择，下方不含本条草稿及公开资料。') }}
            </p>
            <template v-if="context.past"
              ><small>{{ tr('本次另行授权的时光笺') }}</small>
              <p v-for="(d, i) in context.past.items" :key="i">
                {{ tr(when(d.age)) }} · {{ tr(d.feelings.join('、')) }}　{{ d.text }}
              </p></template
            >
            <small>{{ tr('开场') }}</small>
            <p>{{ tr(context.opening) }}</p>
            <template v-if="context.follow"
              ><strong>{{ tr('问卷线索 ·') }} {{ tr(remote ? '云端' : '本机') }}</strong>
              <p>{{ tr(describeFollow(context.follow)) }}</p>
              <button class="text" @click="emit('forget')">{{ tr('停止附带问卷线索') }}</button>
            </template>
            <template v-if="context.earlier?.length"
              ><small>{{ tr('更早的原话摘录') }}</small>
              <p v-for="(quote, i) in context.earlier" :key="i">
                {{ quote }}
              </p></template
            >
            <template v-if="context.replies.length"
              ><small>{{ tr('最近的问答') }}</small>
              <p v-for="(reply, i) in context.replies" :key="i">
                {{
                  context.lines[i] === visitRequest
                    ? tr('已邀请心屿问候近况')
                    : tr('你 ·') + ' ' + context.lines[i]
                }}<br />{{ tr('心屿 ·') }} {{ tr(reply) }}
              </p></template
            >
          </details>
          <p v-if="confirmFresh">
            {{
              tr(
                '前面的聊天仍能在页面上回看，后续对话和匹配将不再使用它们。问卷结果仍保留。已发送的消息无法撤回。',
              )
            }}
          </p>
          <button class="basic newStart" v-if="start < turns.length && !pending" @click="fresh">
            <RotateCcw />{{ tr(confirmFresh ? '确认重新开始' : '从下一句重新聊') }}
          </button>
          <button class="primary" @click="review?.close()">{{ tr('继续聊聊') }}</button>
        </section>
      </dialog>
    </div>
  </div>
</template>
