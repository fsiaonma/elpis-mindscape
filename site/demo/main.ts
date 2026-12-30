import { createApp, h, ref } from 'vue'
import Youth from '../../app/pages/Youth.vue'
import '../../app/pages/youth.css'
import { configurePresentation } from '../../app/pages/presentation'
import { translate, cue } from './language'
import './demo.css'

const english = ref(false)
function sync() {
  english.value = new URL(location.href).searchParams.get('lang') === 'en'
  document.documentElement.lang = english.value ? 'en' : 'zh-CN'
  document.title = english.value ? 'Mindscape · Interactive demo' : '心屿 Mindscape · 在线体验'
}
function toggle() {
  const url = new URL(location.href)
  if (english.value) url.searchParams.delete('lang')
  else url.searchParams.set('lang', 'en')
  history.replaceState(history.state, '', url)
  sync()
}
sync()
window.addEventListener('popstate', sync)
const notes = new Map<string, string>()
window.addEventListener('pagehide', () => notes.clear())
configurePresentation({
  translate: (label) => translate(label, english.value),
  cue,
  storage: {
    getItem: (key) => notes.get(key) ?? null,
    setItem: (key, value) => {
      notes.set(key, value)
    },
    removeItem: (key) => {
      notes.delete(key)
    },
  },
})
createApp({
  render() {
    return h(Youth, null, {
      toolbar: () =>
        h('div', { class: 'demoTools' }, [
          h(
            'a',
            {
              href: english.value ? '../?lang=en' : '../',
              'aria-label': english.value ? 'Back to website' : '返回官网',
              title: english.value ? 'Back to website' : '返回官网',
            },
            english.value ? '← Site' : '← 官网',
          ),
          h(
            'button',
            {
              onClick: toggle,
              lang: english.value ? 'zh-CN' : 'en',
              'aria-label': english.value ? '切换到中文' : 'Switch to English',
            },
            english.value ? '中文' : 'EN',
          ),
        ]),
    })
  },
}).mount('#root')
