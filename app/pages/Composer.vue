<script setup lang="ts">
import { tr, cue } from './presentation'
import { assess } from '../domain/safeguard'
import { ref, nextTick } from 'vue'
import { ArrowUp, Plus, Square, LockKeyhole, Cloud, ChevronDown } from 'lucide-vue-next'
const text = defineModel<string>({ required: true })
const props = defineProps<{
  care?: boolean
  tools?: boolean
  busy?: boolean
  brief?: boolean
  remote?: boolean
  landing?: boolean
}>()
const emit = defineEmits<{ urgent: []; tools: []; send: []; cancel: []; settings: [] }>()
const box = ref<HTMLTextAreaElement>()
function submit() {
  if (!props.busy && text.value.trim()) emit('send')
}
function key(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && !e.shiftKey && !e.altKey) {
    e.preventDefault()
    submit()
  }
}
defineExpose({ focus: () => nextTick(() => box.value?.focus({ preventScroll: true })) })
</script>
<template>
  <div class="writeSpace" :class="{ away: remote }">
    <button v-if="assess(cue(text)) === 'urgent'" class="currentWarning" @click="emit('urgent')">
      {{ tr('如果眼前有危险，立即查看紧急帮助') }}
    </button>
    <div class="writingLine">
      <button
        v-if="tools"
        class="addThing"
        type="button"
        :aria-label="tr('工具')"
        :title="tr('专业心理问卷、咨询与求助')"
        aria-haspopup="dialog"
        :disabled="busy"
        @click="emit('tools')"
      >
        <Plus />
      </button>
      <textarea
        ref="box"
        :aria-label="tr('给心屿写消息')"
        :placeholder="tr(landing ? '写几个字也可以…' : brief ? '想从这里接着聊吗？' : '慢慢说，我在听…')"
        v-model="text"
        rows="1"
        maxlength="360"
        autocomplete="off"
        spellcheck="false"
        @keydown="key"
      />
      <button v-if="busy" class="post" :aria-label="tr('停止生成')" @click="emit('cancel')">
        <Square />
      </button>
      <button v-else class="post" :aria-label="tr('发送消息')" :disabled="!text.trim()" @click="submit">
        <ArrowUp />
      </button>
    </div>
    <div class="modeLine" v-if="!landing">
      <button :aria-label="tr('对话设置')" aria-haspopup="dialog" :disabled="busy" @click="emit('settings')">
        <Cloud v-if="remote" /><LockKeyhole v-else />{{ tr(remote ? '智谱云端' : '本机对话') }}<ChevronDown />
      </button>
      <span>{{
        tr(
          care
            ? remote
              ? '保护话题仅用本机指引'
              : '仅在本机 · 按你的节奏说'
            : remote
              ? '本次发送会包含近期对话'
              : 'AI 回复仅供参考',
        )
      }}</span>
      <span v-if="text.length > 280">{{ text.length }}/360</span>
    </div>
  </div>
</template>
