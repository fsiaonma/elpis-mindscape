import { createApp } from 'vue'
if (location.pathname === '/view/journal') {
  Promise.all([import('./App.vue'), import('./style.css')]).then(([{ default: Journal }]) =>
    createApp(Journal).mount('#root'),
  )
} else {
  Promise.all([import('./Youth.vue'), import('./youth.css')]).then(([{ default: Youth }]) =>
    createApp(Youth).mount('#root'),
  )
}
