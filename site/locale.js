// Only the language travels between public pages. No cookies or stored chat data.

const toggle = document.querySelector('#language')
const translations = []
for (const [key, attribute] of Object.entries({
  'data-en': null,
  'data-en-label': 'aria-label',
  'data-en-placeholder': 'placeholder',
  'data-en-content': 'content',
  'data-en-href': 'href',
})) {
  for (const node of document.querySelectorAll('[' + key + ']')) {
    const zh = attribute ? node.getAttribute(attribute) : node.textContent
    const en = node.getAttribute(key)
    translations.push((english) => {
      const value = english ? en : zh
      if (attribute) node.setAttribute(attribute, value)
      else node.textContent = value
    })
  }
}
const english = () => document.documentElement.lang === 'en'
function update() {
  const en = new URL(location.href).searchParams.get('lang') === 'en'
  document.documentElement.lang = en ? 'en' : 'zh-CN'
  for (const translate of translations) translate(en)
  toggle.lang = en ? 'zh-CN' : 'en'
  toggle.hidden = false
  document.dispatchEvent(new Event('languagechange'))
}
toggle.addEventListener('click', () => {
  const url = new URL(location.href)
  if (english()) url.searchParams.delete('lang')
  else url.searchParams.set('lang', 'en')
  history.replaceState(history.state, '', url)
  update()
})
window.addEventListener('popstate', () => {
  if (english() !== (new URL(location.href).searchParams.get('lang') === 'en')) update()
})
update()
export const text = (zh, en) => (english() ? en : zh)
