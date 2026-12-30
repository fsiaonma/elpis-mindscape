import { text } from './locale.js'
const buttons = document.querySelectorAll('[data-art]')
const screenArt = document.querySelector('#screen')
function updatePreview() {
  const button = document.querySelector('[data-art][aria-pressed="true"]')
  screenArt.alt = text('心屿应用截图，', 'Mindscape preview · ') + button.lastElementChild.textContent.trim()
}
for (const button of buttons) {
  button.addEventListener('click', () => {
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button))
    screenArt.src = button.dataset.art + '.png'
    updatePreview()
  })
}
document.addEventListener('languagechange', updatePreview)
updatePreview()
const copy = document.querySelector('#copy')
let reset
copy.addEventListener('click', async () => {
  const code = document.querySelector('pre code')
  try {
    await navigator.clipboard.writeText(code.textContent)
    copy.textContent = text('已复制 ✓', 'Copied ✓')
  } catch {
    const range = document.createRange()
    range.selectNodeContents(code)
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    copy.textContent = text('已选中，请手动复制', 'Selected, copy manually')
  }
  clearTimeout(reset)
  reset = setTimeout(() => {
    copy.textContent = text('复制命令', 'Copy')
  }, 3000)
})
