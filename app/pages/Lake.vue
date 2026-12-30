<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
const canvas = ref<HTMLCanvasElement>()
let observer: ResizeObserver
onMounted(() => {
  observer = new ResizeObserver(paint)
  observer.observe(canvas.value!)
})
onBeforeUnmount(() => observer?.disconnect())
function paint() {
  const el = canvas.value!,
    c = el.getContext('2d')!
  const w = el.clientWidth,
    h = el.clientHeight,
    d = Math.min(devicePixelRatio, 2)
  if (!w || !h) return
  el.width = w * d
  el.height = h * d
  c.scale(d, d)
  let seed = 1453
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const small = w < 740
  const y0 = h * (small ? 0.76 : 0.65)
  const size = Math.min(w / 1400, h / 800)
  const gradient = (a: number, b: number, colors: string[]) => {
    const g = c.createLinearGradient(0, a, 0, b)
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    return g
  }
  c.fillStyle = gradient(0, h, ['#fcfaf3', '#fbf8ed', '#f7f2e2', '#e4efe8', '#fbfaf6'])
  c.fillRect(0, 0, w, h)
  const sx = w * (small ? 0.86 : 0.796),
    sy = h * (small ? 0.105 : 0.232),
    r = small ? 25 : Math.min(h * 0.053, 52)
  const glow = c.createRadialGradient(sx, sy, r, sx, sy, r * 6)
  glow.addColorStop(0, '#ffe4bd85')
  glow.addColorStop(1, '#fff3d800')
  c.fillStyle = glow
  c.fillRect(0, 0, w, h)
  c.fillStyle = gradient(sy - r, sy + r, ['#e99262', '#fac18a'])
  c.beginPath()
  c.arc(sx, sy, r, 0, Math.PI * 2)
  c.fill()
  function bird(x: number, y: number, z: number) {
    c.save()
    c.translate(x, y)
    c.scale(z, z)
    c.rotate(-0.26 + rand() * 0.4)
    c.fillStyle = '#466963'
    c.beginPath()
    c.moveTo(-13, -5)
    c.quadraticCurveTo(-4, -5, 0, 0)
    c.quadraticCurveTo(4, -6, 12, -4)
    c.quadraticCurveTo(4, -3, 0, 2)
    c.quadraticCurveTo(-5, -3, -13, -5)
    c.fill()
    c.restore()
  }
  const bx = w * (small ? 0.12 : 0.19),
    by = h * (small ? 0.115 : 0.23)
  bird(bx, by, small ? 0.55 : 0.95)
  bird(bx + 29, by - 22, 0.65)
  bird(bx + 54, by + 6, 0.48)
  if (!small) {
    bird(bx - 49, by + 23, 0.55)
    bird(bx + 70, by - 32, 0.39)
  }
  function pine(x: number, y: number, s: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(x, y - s)
    const tilt = (rand() - 0.5) * s * 0.13
    for (const side of [1, -1]) {
      for (let j = 0; j < 30; j++) {
        const t = (side === 1 ? j : 29 - j) / 30
        c.lineTo(x + tilt * t + side * (0.02 + t * 0.142) * s * (rand() * 0.78 + 0.22), y - s + s * t * 0.9)
      }
      if (side === 1) c.lineTo(x + tilt, y - s * 0.12)
    }
    c.closePath()
    c.fill()
    c.fillRect(x + tilt, y - s * 0.3, s * 0.018, s * 0.32)
  }
  function mountain(
    side: number,
    end: number,
    base: number,
    amplitude: number,
    ink: string,
    light: string,
    trees: number,
    phase: number,
  ) {
    const length = w * end
    const noise = Array.from({ length: Math.ceil(length + 128) }, rand)
    const n = (v: number) => {
      const i = Math.floor(v)
      return noise[i] + (noise[i + 1] - noise[i]) * (v - i)
    }
    const points = []
    for (let i = 0; i <= length; i++) {
      const t = i / length,
        x = side === 1 ? i : w - i
      const m =
        0.75 +
        0.17 * Math.sin(t * 10 + phase) +
        0.09 * Math.cos(t * 26 + phase) +
        0.08 * n(i / 30) +
        0.05 * n(i / 10) +
        0.035 * n(i / 3) +
        0.019 * rand()
      const y = base - amplitude * (1 - t) ** 0.85 * m
      points.push([x, y])
    }
    c.beginPath()
    c.moveTo(points[0][0], base)
    for (const [x, y] of points) c.lineTo(x, y)
    c.lineTo(points.at(-1)![0], base)
    c.closePath()
    c.fillStyle = gradient(base - amplitude, base, [ink, ink, light])
    c.fill()
    c.save()
    c.clip()
    for (let i = 0; i < length * 0.3; i++) {
      const [x, y] = points[Math.floor(rand() * points.length)]
      c.fillStyle = rand() > 0.55 ? '#ffffff09' : '#114b4809'
      c.beginPath()
      c.ellipse(
        x,
        y + rand() * amplitude * 0.45,
        rand() * amplitude * 0.06,
        rand() * amplitude * 0.36,
        side * 0.7,
        0,
        Math.PI * 2,
      )
      c.fill()
    }
    c.restore()
    if (trees)
      for (let i = 0; i < length; i += rand() * 4 + 1) {
        const [x, y] = points[Math.floor(i)]
        const s = trees * (1 - i / length) * (0.25 + rand() ** 4 * 1.36)
        pine(x, y + s * 0.2, s, ink)
      }
  }
  for (const side of [1, -1]) {
    const a = side === 1 ? 1 : 0.84
    mountain(side, 0.57, y0 - 10, h * 0.46 * a, '#c5dcd3', '#f5f4e9', 0, side * 0.6)
    mountain(side, 0.41, y0 - 4, h * 0.37 * a, '#a5c7c1', '#edf2e7', 0, side * 2.2)
    mountain(side, 0.34, y0, h * 0.28, '#6ca7a2', '#dce9db', 9, side * 0.9)
  }
  c.fillStyle = gradient(y0, h, ['#d9e8dc', '#d0e4dd', '#f0f2e8', '#fbfaf6'])
  c.fillRect(0, y0, w, h - y0)
  for (let i = 0; i < 1350; i++) {
    const x = rand() * w,
      y = y0 + rand() ** 2 * (h - y0)
    c.fillStyle = rand() > 0.3 ? '#fffff95e' : '#7ba09630'
    c.fillRect(x, y, rand() * 64, 0.4 + rand() * 0.95)
  }
  for (const side of [1, -1]) {
    mountain(side, 0.25, y0 + h * 0.014, h * 0.185, '#528e87', '#a2c5b3', 14, side * 1.3)
    mountain(
      side,
      side === 1 ? 0.174 : 0.092,
      y0 + h * 0.043,
      h * 0.118,
      '#306963',
      '#608f7a',
      24,
      side * 2,
    )
    mountain(
      side,
      side === 1 ? 0.123 : 0.062,
      y0 + h * 0.064,
      h * 0.071,
      '#1c514e',
      '#386c5b',
      56,
      side * 1.5,
    )
    for (let i = 0; i < 330; i++) {
      const x = rand() ** 1.8 * w * (side === 1 ? 0.16 : 0.088)
      c.fillStyle = 'rgba(46,106,99,' + 0.35 * rand() + ')'
      c.fillRect(
        side > 0 ? x : w - x,
        y0 + h * (0.064 + 0.155 * rand() ** 2),
        rand() * 23 * side,
        rand() * 1.7,
      )
    }
  }
  // A single ochre sail, with broken reflections.
  c.save()
  c.translate(w * (small ? 0.81 : 0.865), y0 + h * 0.093)
  c.scale(Math.max(0.65, size), Math.max(0.65, size))
  c.fillStyle = '#345752'
  c.beginPath()
  c.moveTo(-30, -6)
  c.lineTo(29, -6)
  c.lineTo(18, 0)
  c.lineTo(-21, 0)
  c.fill()
  c.fillRect(-3, -58, 1.4, 55)
  c.fillStyle = '#c46e40'
  c.beginPath()
  c.moveTo(-5, -55)
  c.quadraticCurveTo(-20, -26, -23, -10)
  c.lineTo(-5, -10)
  c.fill()
  c.fillStyle = '#f5b174'
  c.beginPath()
  c.moveTo(0, -47)
  c.lineTo(18, -11)
  c.lineTo(0, -10)
  c.fill()
  for (let i = 0; i < 32; i++) {
    c.fillStyle = i % 2 ? '#e1955c68' : '#34645d58'
    c.fillRect(rand() * 36 - 25, rand() * 27 + 2, rand() * 21, 1)
  }
  c.restore()
  c.fillStyle = gradient(h * 0.79, h, ['#fbfaf600', '#fbfaf6'])
  c.fillRect(0, h * 0.79, w, h * 0.21)
  const px = c.getImageData(0, 0, el.width, el.height)
  for (let i = 0; i < px.data.length; i += 4) {
    const grain = (rand() + rand() - 1) * 11
    for (let j = i; j < i + 3; j++) px.data[j] += grain
  }
  c.putImageData(px, 0, 0)
}
</script>
<template><canvas class="lake" aria-hidden="true" ref="canvas" /></template>
