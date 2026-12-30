<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ArrowLeft, ArrowUpRight, Copy, Download, Check, LockKeyhole, X, MapPin } from 'lucide-vue-next'
import { fields, buildSlip, type Place, type Field, type Slip } from '../domain/bridge'
import { assess } from '../domain/safeguard'
const props = defineProps<{ place: Place; options: Slip }>()
const emit = defineEmits<{ back: []; exit: []; urgent: [] }>()
const draft = ref<Slip>({ ...props.options })
const names = (Object.keys(fields) as Field[]).filter((k) => Object.hasOwn(props.options, k))
const enabled = ref<Field[]>([])
const status = ref('')
const message = ref('')
const steps = [
  ['已联系，等回复', '和信任的大人商量好何时再联系。如果等得很难受，也可以先联系学校心理老师。'],
  ['已确认预约', '和陪同的大人一起核对时间、院区、所需证件和费用。沟通单可以只留给自己看。'],
  ['暂时没联系上', '可以换一家机构，或请老师和安全的成年人帮忙联系。遇到紧急危险请立即寻求紧急帮助。'],
]
const safety = computed(() =>
  Object.values(draft.value).some((v) => assess(v || '') === 'urgent')
    ? 'safety'
    : Object.values(draft.value).some((v) => assess(v || ''))
      ? 'protect'
      : 'ok',
)
const text = computed(() =>
  safety.value === 'safety'
    ? ''
    : buildSlip(
        props.place,
        props.options,
        Object.fromEntries(enabled.value.map((k) => [k, draft.value[k]])),
      ),
)
watch(text, () => (message.value = ''))
const printable = computed(() => enabled.value.some((k) => draft.value[k]?.trim()) && !!text.value)
async function copy() {
  const v = text.value
  try {
    await navigator.clipboard.writeText(v)
    if (text.value === v) message.value = '已复制到剪贴板'
  } catch {
    message.value = '复制不可用，请选中预览文字手动复制。'
  }
}
function save() {
  const a = document.createElement('a')
  a.download = '沟通单.txt'
  const url = URL.createObjectURL(new Blob([text.value], { type: 'text/plain;charset=utf-8' }))
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
</script>
<template>
  <div class="wide referral">
    <div class="line">
      <button class="basic" @click="emit('back')"><ArrowLeft />换一家机构</button
      ><button class="basic" @click="emit('exit')">结束并清空<X /></button>
    </div>
    <div class="line destination">
      <div>
        <span class="caption"><MapPin />{{ place.city }} · {{ place.unit }}</span>
        <h1>{{ place.name }}</h1>
        <p>{{ place.how }}</p>
      </div>
    </div>
    <div class="transfer">
      <section class="box">
        <h3>01　想告诉咨询师什么？</h3>
        <p class="tiny">
          只勾选你愿意分享的部分。可以修改文字，也可以直接去官方渠道。请勿填写姓名或联系方式。
        </p>
        <div class="fieldRow" v-for="k in names" :key="k">
          <label
            ><input type="checkbox" :value="k" v-model="enabled" />{{ fields[k]
            }}<Check v-if="enabled.includes(k)"
          /></label>
          <template v-if="enabled.includes(k)">
            <p v-if="k === 'scale' || k === 'reading'">{{ draft[k] }}</p>
            <textarea
              v-else
              :aria-label="'编辑' + fields[k]"
              v-model="draft[k]"
              maxlength="240"
              spellcheck="false"
              autocomplete="off"
              placeholder="用自己的话说就好"
            />
          </template>
        </div>
        <button v-if="safety === 'safety'" class="currentWarning" @click="emit('urgent')">
          暂停导出，立即查看紧急帮助
        </button>
        <p v-if="safety === 'protect'" class="tiny" role="alert">
          如果这段话涉及你或别人的安全，可以找可信任的大人一起处理。眼前有危险请点紧急求助。
        </p>
        <div class="paper">
          <span class="caption">沟通单预览</span>
          <div class="preview">{{ text }}</div>
        </div>
        <div class="actions">
          <button class="text" :disabled="!printable" @click="copy"><Copy />复制沟通单</button
          ><button class="text" :disabled="!printable" @click="save"><Download />下载文本</button>
        </div>
        <span role="status">{{ message }}</span>
        <p class="tiny">复制和下载会在设备上留痕，请妥善保管。</p>
      </section>
      <div class="contact">
        <section class="box">
          <h3>02　联系机构</h3>
          <p>先确认接待年龄、监护人陪同要求、费用和保密范围。可以邀请信任的大人一起联系。</p>
          <a class="primary" :href="place.booking || place.url" target="_blank" rel="noopener noreferrer"
            >{{ place.booking ? '查看官方预约说明' : '查看官方服务介绍' }}<ArrowUpRight
          /></a>
          <div class="disclaimer"><LockKeyhole />不会附带沟通单或代为预约</div>
        </section>
        <section class="box">
          <h3>03　联系得怎么样？</h3>
          <p>按实际情况标记，仅本页可见。进度由你填写，未与机构同步。</p>
          <div class="choices">
            <button
              v-for="[label] in steps"
              :key="label"
              class="choice"
              :aria-pressed="status === label"
              :class="{ picked: status === label }"
              @click="status = status === label ? '' : label"
            >
              {{ label }}<Check v-if="status === label" />
            </button>
          </div>
          <p role="status" v-if="status">{{ steps.find((s) => s[0] === status)?.[1] }}</p>
          <button class="text" v-if="status === steps[2][0]" @click="emit('back')">
            换一家机构<ArrowUpRight />
          </button>
        </section>
      </div>
    </div>
  </div>
</template>
