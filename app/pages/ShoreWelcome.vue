<script setup lang="ts">
import { tr } from './presentation'
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { ArrowRight, BookHeart, Cloud, ChevronDown, LockKeyhole, Waves } from 'lucide-vue-next'
import Composer from './Composer.vue'
import WaterRipples from './WaterRipples.vue'

defineProps<{ returning: boolean; remote: boolean }>()
const emit = defineEmits<{ urgent: []; tools: []; settings: []; send: []; guide: []; notes: [] }>()
const draft = defineModel<string>({ required: true })
const still = ref(false)
const pauseButton = ref<HTMLButtonElement>()
const resumeButton = ref<HTMLButtonElement>()
function togglePause() {
  still.value = !still.value
  nextTick(() => (still.value ? resumeButton : pauseButton).value?.focus({ preventScroll: true }))
}

const invitations = [
  { label: '有点累', line: '我今天有点累。', hint: '如果愿意，可以从最累的那一刻说起。' },
  { label: '心里很乱', line: '我心里有点乱。', hint: '不用理清顺序，想到哪儿就说到哪儿。' },
  { label: '挺开心的', line: '今天有件开心的事。', hint: '是哪一个瞬间，让你忍不住笑了？' },
]
const picked = shallowRef<(typeof invitations)[number]>()
// Once the visitor changes a suggestion, it belongs to them. Never replace their own draft.
watch(draft, (value) => {
  if (value !== tr(picked.value?.line)) picked.value = undefined
})
watch(
  () => tr(picked.value?.line),
  (next, before) => {
    if (picked.value && draft.value === before) draft.value = next
  },
)
const canChoose = computed(() => !draft.value || !!picked.value)
function pick(item: (typeof invitations)[number]) {
  if (!canChoose.value) return
  picked.value = picked.value === item ? undefined : item
  draft.value = tr(picked.value?.line)
}
</script>

<template>
  <section
    class="arrival cove"
    aria-labelledby="helloTitle"
    :class="{ still }"
    @keydown.esc="still && togglePause()"
  >
    <div class="morning" aria-live="polite">
      <h1 id="helloTitle">
        {{ tr(still ? '在这里，歇一会儿' : returning ? '欢迎回来，慢慢说' : '来，坐一会儿吧') }}
      </h1>
      <p>{{ tr(still ? '轻点湖面，看看水纹。' : picked?.hint || '想说就说，安静待着也可以。') }}</p>
    </div>
    <WaterRipples />
    <div class="jetty">
      <button v-if="still" ref="resumeButton" class="backToInk" @click="togglePause">
        {{ tr(draft ? '接着写' : '想聊聊了') }}<ArrowRight />
      </button>
      <template v-else>
        <div class="firstWords" v-if="canChoose" role="group" :aria-label="tr('选一句作为草稿')">
          <button
            v-for="(item, i) in invitations"
            :key="item.label"
            :aria-pressed="picked === item"
            @click="pick(item)"
          >
            <svg v-if="i === 0" viewBox="0 0 32 32" aria-hidden="true">
              <path fill="#99bad4" d="M8 23C0 23 0 12 8 12C10 1 23 4 24 12C32 11 34 22 25 23Z" />
              <path
                d="M7 18q2 2 4 0m5 0q2 2 4 0"
                stroke="#395571"
                fill="none"
                stroke-width="1.5"
                stroke-linecap="round"
              />
              <path d="M9 26l-1 2m7-2-1 2m7-2-1 2" stroke="#719bb9" stroke-width="2" stroke-linecap="round" />
            </svg>
            <svg v-else-if="i === 1" viewBox="0 0 32 32" aria-hidden="true">
              <circle fill="#e7def3" cx="16" cy="16" r="12" />
              <path
                d="M2 21C3 8 25 2 24 11C23 21 9 29 7 21S17 0 20 6S14 29 11 24S19 8 25 11S26 25 20 23Q15 21 29 17"
                stroke="#8d75a5"
                fill="none"
                stroke-width="1.7"
                stroke-linecap="round"
              />
            </svg>
            <svg v-else viewBox="0 0 32 32" aria-hidden="true">
              <circle cx="16" cy="16" r="10.5" fill="#f7bc59" />
              <path
                stroke="#e99a36"
                stroke-width="2.2"
                stroke-linecap="round"
                d="M16 2v1M16 29v1M2 16h1M29 16h1M6 6l1 1m18 18 1 1M6 26l1-1M25 7l1-1"
              />
              <path
                d="M11 14v1m10-1v1m-8 3q3 4 6 0"
                stroke="#86552a"
                fill="none"
                stroke-width="1.6"
                stroke-linecap="round"
              />
            </svg>
            {{ tr(item.label) }}
          </button>
        </div>
        <Composer
          landing
          brief
          tools
          v-model="draft"
          :remote="remote"
          @urgent="emit('urgent')"
          @tools="emit('tools')"
          @settings="emit('settings')"
          @send="emit('send')"
        />
      </template>
      <div v-show="!still" class="shoreActions">
        <button v-if="!draft && returning && !remote" @click="emit('notes')">
          <BookHeart />{{ tr('接着上次聊') }}
        </button>
        <button v-else-if="!draft" @click="emit('guide')">{{ tr('带我开始') }}<ArrowRight /></button>
        <button ref="pauseButton" @click="togglePause"><Waves />{{ tr('静一会儿') }}</button>
      </div>
    </div>
  </section>
  <footer class="shoreLine coastPrivacy">
    <button v-if="!still" :aria-label="tr('对话设置')" aria-haspopup="dialog" @click="emit('settings')">
      <Cloud v-if="remote" /><LockKeyhole v-else />{{ tr(remote ? '智谱云端' : '仅本机') }}<ChevronDown />
    </button>
    <span>{{ tr(remote && !still ? '本次发送会包含近期对话' : '心屿是 AI，不能替代专业诊疗') }}</span>
    <span v-if="draft.length > 280 && !still">{{ draft.length }}/360</span>
  </footer>
</template>

<style>
/* The illustration's horizon sits above the controls. Keep it in place as the draft grows. */
.youth[data-view='home'] {
  --scene: max(590px, 100svh);
  --mist: #1d4643;
  --dock: clamp(46px, 7.4svh, 86px);
  background: #b4dfd4;
}
.youth:is([data-view='home'], [data-view='chat']) > header {
  backdrop-filter: none;
}
.youth[data-view='home'] .landscape {
  position: absolute;
  inset: 0 0 auto;
  height: var(--scene);
  background: url('./art/morning.webp') center 52% / cover no-repeat;
}
.youth[data-view='home'] .landscape:after {
  position: absolute;
  background: linear-gradient(transparent 62%, #f5ffff33 82%, #e2f7eb57);
}
.youth[data-view='home'] main.shell {
  position: static;
  min-height: calc(var(--scene) - var(--bar));
  padding: 0;
}
.youth .arrival.cove {
  width: 100%;
  margin: 0;
  flex: 1;
  padding: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  animation: none;
  color: var(--mist);
}
.cove .morning {
  margin-top: max(14px, calc(var(--scene) * 0.15 - var(--bar)));
  padding: 0 10px;
}
.youth .arrival.cove h1 {
  font: 600 clamp(32px, min(4vw, 6svh), 56px)/1.38 var(--song);
  letter-spacing: 0.08em;
  margin: 0;
  padding: 0 0 0 0.08em;
  color: #243f3e;
}
.cove .morning p {
  margin: clamp(7px, 1.7svh, 18px) 0 0;
  font-size: clamp(15px, 1.4vw, 19px);
  letter-spacing: 0.06em;
  color: #455856;
}
.cove .jetty {
  position: relative;
  width: min(580px, 92%);
  display: grid;
  justify-items: center;
  padding-bottom: clamp(5px, 2svh, 28px);
  margin-top: max(90px, 21svh);
  pointer-events: none;
}
.cove .jetty > * {
  pointer-events: auto;
}
.cove .firstWords,
.cove .shoreActions {
  display: flex;
  justify-content: center;
  align-items: center;
}
.cove .firstWords {
  gap: clamp(6px, 1.25vw, 18px);
  margin-bottom: clamp(12px, 2.45svh, 26px);
}
.cove .firstWords button,
.cove .backToInk {
  font-weight: 500;
  letter-spacing: 0.025em;
  font-size: 15px;
  background: #fffff5d9;
  border: 1px solid #fffef5f5;
  padding: 9px 18px 9px 14px;
  border-radius: 30px;
  box-shadow: 0 2px 12px #1847470b;
  gap: 7px;
  min-height: 46px;
  backdrop-filter: blur(14px);
}
.cove .firstWords svg {
  width: 26px;
  height: 26px;
}
.cove .firstWords button[aria-pressed='true'] {
  background: #fffbed;
  border-color: #39635f;
  box-shadow: 0 0 0 2px #fffa;
}
.cove .backToInk {
  margin-bottom: 6svh;
  padding: 12px 24px;
}
.cove .shoreActions {
  gap: 8px;
  font-size: 14px;
  margin: clamp(5px, 1.4svh, 15px) 0 0;
}
.cove .shoreActions button {
  padding: 0 14px;
  min-height: 44px;
  border-radius: 24px;
  font-weight: 500;
  gap: 6px;
  text-shadow: 0 1px 6px #fbfff4;
}
.cove .shoreActions button + button:before {
  content: '';
  width: 1px;
  height: 13px;
  background: #274e4940;
  position: relative;
  left: -18px;
  margin-right: -7px;
}
.cove .shoreActions .lucide {
  width: 17px;
  height: 17px;
}
@media (hover: hover) {
  .cove .shoreActions button:hover {
    background: #ffffff63;
  }
  .cove .firstWords button:hover,
  .cove .backToInk:hover {
    background: #fff;
    transform: translateY(-2px);
  }
}
.cove .writingLine {
  padding: 9px 11px 9px 15px;
  min-height: 64px;
  background: #fffefaed;
  box-shadow: 0 8px 24px #204d4614;
}
.cove .writingLine .post:disabled {
  background: #dceae4;
  color: #4e706a;
  box-shadow: none;
}
.cove .writingLine textarea {
  max-height: min(17dvh, 140px);
}
.youth .coastPrivacy {
  position: relative;
  padding: 0 8px max(8px, env(safe-area-inset-bottom));
  min-height: var(--dock);
  color: #244747;
  font-weight: 500;
  text-shadow: 0 1px 6px #f3fff2;
  flex-wrap: wrap;
  row-gap: 0;
}
.coastPrivacy button {
  min-height: 44px;
}
@media (max-aspect-ratio: 4/5) {
  .youth[data-view='home'] .landscape {
    background-image: url('./art/morning-tall.webp');
    background-size: max(100%, calc(var(--scene) * 0.61)) auto;
    background-position: center 57%;
  }
  .youth[data-view='home'] .landscape:after {
    background:
      radial-gradient(ellipse 55% 22% at 50% 100%, #d5f5eaab, transparent),
      linear-gradient(transparent 66%, #e6fff340);
  }
  .cove .morning {
    margin-top: calc(var(--scene) * 0.18 - var(--bar));
  }
}
@media (max-width: 620px) {
  .youth .arrival.cove h1 {
    font-size: clamp(28px, 8.2vw, 38px);
    letter-spacing: 0.055em;
  }
  .cove .morning p {
    font-size: 14px;
    letter-spacing: 0.02em;
  }
  .cove .jetty {
    padding-bottom: 2.3svh;
  }
  .cove .firstWords {
    gap: clamp(5px, 2vw, 11px);
  }
  .cove .firstWords button {
    font-size: clamp(12px, 3.5vw, 15px);
    padding: 8px clamp(8px, 3vw, 14px) 8px clamp(6px, 2.3vw, 12px);
    gap: 4px;
    min-height: 44px;
    white-space: nowrap;
  }
  .cove .firstWords svg {
    width: clamp(19px, 5.7vw, 25px);
    height: auto;
  }
  .cove .writingLine {
    min-height: 58px;
    padding: 7px 8px;
    gap: 8px;
  }
  .cove .addThing {
    width: 36px;
    height: 36px;
    margin-left: 1px;
  }
  .cove .writingLine .post {
    width: 42px;
    height: 42px;
  }
  .cove .shoreActions {
    font-size: 13px;
    gap: 6px;
  }
  .youth .coastPrivacy {
    font-size: clamp(10px, 2.9vw, 12px);
  }
}
@media (max-height: 740px) {
  .cove .jetty {
    padding-bottom: 0;
  }
  .cove .firstWords {
    margin-bottom: 10px;
  }
  .cove .shoreActions {
    margin-top: 3px;
  }
  .cove .writingLine {
    padding-block: 6px;
    min-height: 56px;
  }
  .youth .coastPrivacy {
    padding-bottom: 4px;
  }
}
@media (min-aspect-ratio: 2/1) {
  .youth[data-view='home'] .landscape {
    background-size: 100% 109%;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .cove .morning,
  .cove .backToInk {
    animation: coveArrive 0.58s ease-out both;
  }
  @keyframes coveArrive {
    from {
      opacity: 0;
      transform: translateY(5px);
    }
  }
}

@media (max-height: 520px) and (min-width: 600px) {
  .youth[data-view='home'] {
    --scene: max(350px, 100svh);
    --bar: 52px;
  }
  .youth[data-view='home'] .landscape {
    background-position: calc(76vw - var(--scene) * 0.98) center;
    background-size: auto 110%;
    background-color: #fcf4e5;
  }
  .youth[data-view='home'] .landscape:after {
    background: linear-gradient(90deg, #fcf4e5 30%, #fcf4e5da 45%, transparent 60%);
  }
  .youth .arrival.cove {
    width: 51%;
    justify-content: center;
  }
  .cove .morning {
    margin-top: 0;
  }
  .youth .arrival.cove h1 {
    font-size: 26px;
  }
  .cove .morning p {
    font-size: 13px;
  }
  .cove .water {
    inset: 32% 0 0 auto;
    width: 48%;
  }
  .cove .firstWords {
    gap: 5px;
  }
  .cove .firstWords button {
    font-size: 12px;
    padding: 6px 9px;
    min-height: 42px;
    gap: 4px;
  }
  .cove .firstWords svg {
    width: 18px;
  }
  .cove .jetty {
    margin-top: 15px;
    width: 94%;
  }
  .cove .shoreActions button {
    font-size: 13px;
  }
  .youth .coastPrivacy {
    width: 51%;
    font-size: 11px;
    gap: 6px;
  }
  .cove .backToInk {
    margin: 0;
  }
}
</style>
