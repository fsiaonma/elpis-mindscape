<script setup lang="ts">
import { tr } from './presentation'
import { ref, computed, nextTick } from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  LockKeyhole,
  X,
  MapPin,
  Clock3,
  ExternalLink,
  Check,
  LifeBuoy,
} from 'lucide-vue-next'
import { forms, mainForms, needsHumanSupport, type Instrument } from '../domain/bridge'
const props = defineProps<{
  remote: boolean
  reuse: boolean
  initial?: Instrument
  backLabel: string
  previous?: { key: Instrument; values: (number | null)[]; impact: string }
}>()
const emit = defineEmits<{
  support: []
  uncertain: []
  urgent: []
  places: []
  finish: [key: Instrument, values: (number | null)[], impact: string, enabled: boolean]
  dismiss: []
}>()
const personalize = ref(!props.remote && (!props.previous || props.reuse))
const key = ref<Instrument>(props.previous?.key ?? props.initial ?? 'phq9')
const form = computed(() => forms[key.value])
const stage = ref(props.previous ? (props.remote ? -1 : 0) : props.initial ? -1 : -2)
const values = ref<(number | null)[]>(
  props.previous?.values.slice() ??
    (props.initial ? Array(forms[props.initial].items.length).fill(null) : []),
)
const impact = ref(props.previous?.impact ?? '')
const effects = [
  ['none', '完全没有困难'],
  ['some', '有一些困难'],
  ['daily', '非常困难'],
  ['extreme', '极度困难'],
]
function go(n: number) {
  stage.value = n
  nextTick(() => {
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
  })
}
function pick(k: Instrument) {
  personalize.value = !props.remote
  key.value = k
  values.value = Array(forms[k].items.length).fill(null)
  impact.value = ''

  go(-1)
}
function back() {
  if (stage.value === -2) return emit('dismiss')
  if (stage.value === -1) {
    values.value = []
  }
  go(stage.value - 1)
}
function choose(n: number | null) {
  values.value[stage.value] = n
  if (needsHumanSupport(key.value, values.value)) return emit('support')
  if (stage.value + 1 === form.value.items.length) {
    if (key.value !== 'phq9' || !values.value.some((v) => v !== null && v > 0))
      return emit('finish', key.value, values.value, '', personalize.value)
  }
  go(stage.value + 1)
}
</script>
<template>
  <div :class="stage === -2 ? 'wide libraryPage' : 'content'">
    <div class="line">
      <button class="basic" @click="back">
        <ArrowLeft />{{ tr(stage === -2 ? backLabel : stage === -1 ? '重选问卷' : '上一步') }}</button
      ><button v-if="stage !== -2" class="basic" @click="emit('dismiss')">{{ tr('暂不填写') }}<X /></button
      ><span v-else class="caption"><LockKeyhole />{{ tr('仅本页可见') }}</span>
    </div>
    <template v-if="stage === -2">
      <h1>{{ tr('专业心理问卷') }}</h1>
      <p>{{ tr('面向 13–17 岁 · 回顾近两周的感受。完成后回到对话，一起看看哪些地方值得多聊聊。') }}</p>
      <div class="formShelf">
        <button v-for="k in mainForms" :key="k" class="formCover" :class="k" @click="pick(k)">
          <span class="line"
            ><b>{{ tr(forms[k].id) }}</b
            ><small><Clock3 />{{ tr('约') }} {{ tr(forms[k].minutes) }} {{ tr('分钟') }}</small></span
          >

          <strong>{{ tr(forms[k].title) }}</strong><span>{{ tr(forms[k].description) }}</span>
          <span class="line pickForm"
            >{{ tr(forms[k].items.length) }} {{ tr('道题') }}
            <span>{{ tr('了解并开始') }} <ArrowRight /></span
          ></span>
        </button>
      </div>
      <div class="line asideLink">
        <span>{{ tr('不想做问卷，或不在适用年龄范围？') }}</span><button class="text" @click="emit('places')">
          <MapPin />{{ tr('直接找机构') }}
        </button>
      </div>
    </template>
    <section v-else-if="stage === -1" class="box">
      <div class="question intro">
        <div>
          <span class="caption">{{ form.id }} · {{ tr(form.items.length) }} {{ tr('题') }}</span>
          <h2>{{ tr(form.name) }}</h2>
          <p>{{ tr(form.version) }}</p>
        </div>
      </div>
      <p>
        {{ tr(form.description) }}{{ tr('每题按频率计 0–3 分。可以跳题，漏答不计算总分。')
        }}<template v-if="key === 'phq9'">{{
          tr('第 9 题涉及人身安全。若出现过相关念头，将暂停计分并优先引导你找真人支持。')
        }}</template>
      </p>
      <p class="tiny">{{ tr('筛查不能确诊或排除疾病。逐题作答和分数仅在本页计算。') }}</p>
      <label class="formGrant">
        <input type="checkbox" v-model="personalize" :aria-label="tr('结合问卷主动回应')" />
        <span
          >{{ tr(remote ? '同意智谱云端结合问卷主动回应' : '让本机 AI 结合问卷主动回应') }}
          <small
            >{{ tr('完成后，')
            }}{{
              tr(
                remote
                  ? '会自动把最多两个困扰主题、频率概况和生活影响交给智谱，结合已授权的云端对话继续聊。'
                  : '会参考最多两个困扰主题、频率概况、生活影响和这次的聊天。',
              )
            }}
            {{ tr('只用于开场和随后三轮。取消勾选只看结果。') }}</small
          ></span
        >
      </label>

      <div class="choices">
        <button class="primary" @click="go(0)">{{ tr('我在 13–17 岁之间，现在安全') }}<ArrowRight /></button>
        <button class="secondary" @click="emit('urgent')"><LifeBuoy />{{ tr('现在不安全') }}</button>
        <button class="text" @click="emit('uncertain')">{{ tr('我不确定，想先聊聊') }}</button>
        <button class="text" @click="emit('places')">{{ tr('跳过问卷，直接找机构') }}</button>
      </div>
    </section>
    <section v-else class="box meter" :key="stage">
      <div class="line">
        <span class="caption"
          >{{ form.id }} ·
          {{
            tr(stage === form.items.length ? '补充题 · 不计分' : stage + 1 + ' / ' + form.items.length)
          }}</span
        >
        <div class="steps">
          <i v-for="n in form.items.length" :key="n" :class="{ done: n <= stage + 1 }" />
        </div>
      </div>
      <template v-if="stage < form.items.length">
        <div class="question">
          <div>
            <p>{{ tr(form.prompt) }}</p>
            <h2 aria-live="polite">{{ tr(form.items[stage]) }}</h2>
          </div>
        </div>
        <div class="choices">
          <button
            v-for="(label, n) in form.frequency"
            :key="n"
            class="choice"
            :class="{ picked: values[stage] === n }"
            @click="choose(n)"
          >
            <span class="dot" :class="'d' + n" />{{ tr(label)
            }}<Check v-if="values[stage] === n" /><ChevronRight v-else />
          </button>
        </div>
        <div class="line bottom">
          <button class="basic" @click="choose(null)">{{ tr('跳过这题') }}</button><button
            class="text"
            @click="emit('places')"
          >
            {{ tr('直接找机构') }}<ArrowRight />
          </button>
        </div>
      </template>
      <template v-else>
        <div class="question">
          <div>
            <h2>
              {{ tr('如果您有以上任何问题，这些问题对您的工作、处理家中事务或与人相处时造成多大困难？') }}
            </h2>
            <p>{{ tr('这道原表附加题不计入总分，可跳过。') }}</p>
          </div>
        </div>
        <div class="choices">
          <button
            class="choice"
            v-for="[id, label] in effects"
            :class="{ picked: id === impact }"
            :key="id"
            @click="emit('finish', key, values, id, personalize)"
          >
            {{ tr(label) }}<ChevronRight />
          </button>
        </div>
        <button class="basic bottom" @click="emit('finish', key, values, '', personalize)">
          {{ tr('跳过并回到对话') }}
        </button>
      </template>
    </section>
    <details v-if="stage < 0" class="credits">
      <summary>{{ tr('问卷来源与使用说明') }}</summary>
      <p>
        {{
          tr(
            'PHQ 与 GAD 系列由 Robert L. Spitzer、Janet B. W. Williams、Kurt Kroenke 等开发，获 Pfizer 教育资助。完整作答后逐项相加。本应用未做临床等效性验证。',
          )
        }}
      </p>
      <div class="sources" v-for="f in stage === -1 ? [form] : mainForms.map((k) => forms[k])" :key="f.id">
        <a :href="f.sheet" target="_blank" rel="noopener noreferrer"
          >{{ f.id }} {{ tr('中文原表') }}<ExternalLink /></a
        ><a :href="f.url" target="_blank" rel="noopener noreferrer">{{ tr('青少年研究') }}<ExternalLink /></a>
      </div>
    </details>
    <div v-else class="disclaimer"><LockKeyhole />{{ tr('逐题作答和分数只在当前页面保留。') }}</div>
  </div>
</template>
