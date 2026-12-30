<script setup lang="ts">
import { ChevronRight, ClipboardList, MapPin, RotateCcw } from 'lucide-vue-next'
import type { Score } from '../domain/bridge'
defineProps<{
  score: Score
  label: string
  note: string
  first: string
  intro: string
  attention: boolean
  remote: boolean
}>()
const emit = defineEmits<{ report: []; directory: []; invite: [] }>()
</script>
<template>
  <section class="surveyReturn" aria-label="问卷反馈">
    <button class="reportFold" aria-label="查看问卷结果" @click="emit('report')">
      <ClipboardList />{{ label.split(' · ')[0] }} · {{ score ? '已完成' : '未计算总分' }}
      <span>查看结果</span><ChevronRight />
    </button>
    <div v-if="intro === 'waiting'" class="typing" role="status">
      <i /><i /><i />{{ remote ? '智谱云端' : '本机千问' }}正在读你分享的近况…
    </div>
    <template v-else-if="first">
      <div class="sentBy">心屿 · 从问卷聊起</div>
      <p class="surveyVoice">{{ first }}</p>
    </template>
    <div v-else-if="intro === 'failed' || intro === 'paused'" class="retryIntro">
      <small v-if="intro === 'failed'">这次没能生成回应。可以重试，也可以直接写下想说的话。</small>
      <button @click="emit('invite')">
        <RotateCcw />{{ intro === 'paused' ? '继续生成问卷回应' : '重新生成问卷回应' }}
      </button>
    </div>
    <small v-else-if="intro === 'quiet'">先不提问。想继续说的时候，我会听。</small>
    <small v-else-if="!score || !score.total">{{ note }}</small>
    <small v-if="attention && score?.total" class="humanNote"
      >如果这些困扰已经影响日常生活，可以请信任的大人陪你找专业人员聊聊。</small
    >
    <button v-if="attention" class="text supportLink" @click="emit('directory')">
      <MapPin />查找专业支持<ChevronRight />
    </button>
  </section>
</template>
