<script setup lang="ts">
import { tr } from './presentation'
import { onUnmounted, ref } from 'vue'

const waves = ref<{ id: number; x: number; y: number }[]>([])
const timeouts = new Map<number, number>()
let seq = 0
function ripple(event: MouseEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const x = event.detail ? event.clientX - rect.left : rect.width / 2
  const y = Math.max(rect.height * 0.43, event.detail ? event.clientY - rect.top : rect.height * 0.6)
  const id = ++seq
  if (waves.value.length >= 5) remove(waves.value[0].id)
  waves.value.push({ id, x, y })
  timeouts.set(
    id,
    window.setTimeout(() => remove(id), 2600),
  )
}
function remove(id: number) {
  window.clearTimeout(timeouts.get(id))
  timeouts.delete(id)
  waves.value = waves.value.filter((wave) => wave.id !== id)
}
onUnmounted(() => timeouts.forEach((timer) => window.clearTimeout(timer)))
</script>

<template>
  <button class="water" type="button" :aria-label="tr('轻点湖面，泛起涟漪')" @click="ripple">
    <span
      v-for="wave in waves"
      :key="wave.id"
      :style="{ left: wave.x + 'px', top: wave.y + 'px' }"
      aria-hidden="true"
    >
      <i /><i /><i />
    </span>
  </button>
</template>

<style scoped>
.water {
  position: absolute;
  inset: 30% 0 0;
  width: 100%;
  overflow: hidden;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.water:focus-visible {
  outline-offset: -5px;
}
.water span {
  position: absolute;
  pointer-events: none;
}
.water i {
  position: absolute;
  width: 220px;
  height: 45px;
  left: -110px;
  top: -22px;
  border: 2px solid #fffce5;
  border-radius: 50%;
  box-shadow:
    0 2px 4px #16605344,
    inset 0 2px 6px #36797833,
    0 -3px 8px #fff4cb75;
}
@media (prefers-reduced-motion: no-preference) {
  .water i {
    animation: spread 2s ease-out both;
  }
  .water i:nth-child(2) {
    animation-delay: 0.24s;
  }
  .water i:nth-child(3) {
    animation-delay: 0.48s;
  }
}
@media (prefers-reduced-motion: reduce) {
  .water i:nth-child(2) {
    transform: scale(0.67);
  }
  .water i:nth-child(3) {
    transform: scale(0.34);
  }
}
@keyframes spread {
  0% {
    transform: scale(0.05);
    opacity: 0;
  }
  18% {
    opacity: 1;
  }
  100% {
    transform: scale(1.45);
    opacity: 0;
  }
}
</style>
