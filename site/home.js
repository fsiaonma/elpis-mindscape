const buttons = document.querySelectorAll('[data-art]')
const screenArt = document.querySelector('#screen')
for (const button of buttons) {
  button.addEventListener('click', () => {
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button))
    screenArt.src = button.dataset.art + '.png'
    screenArt.alt = '心屿应用截图，' + button.lastChild.textContent.trim()
  })
}
const copy = document.querySelector('#copy')
let reset
copy.addEventListener('click', async () => {
  const code = document.querySelector('pre code')
  try {
    await navigator.clipboard.writeText(code.textContent)
    copy.textContent = '已复制 ✓'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(code)
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    copy.textContent = '已选中，请手动复制'
  }
  clearTimeout(reset)
  reset = setTimeout(() => {
    copy.textContent = '复制命令'
  }, 3000)
})
