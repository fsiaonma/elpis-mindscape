import { assess } from './safeguard.js'

// Only authored HTML fragments are rendered as markup. Typed messages stay in memory.
const steps = {
  start: {
    title: '从一句话开始',
    me: '被同学欺负。',
    reply: '谢谢你愿意说出来。被同学欺负不是你的错。你现在安全吗？',
    options: [['我已经安全了，接着说', 'safe']],
  },
  safe: {
    title: '想怎么聊，由自己决定',
    me: '我已经回家了，很安全。我也跟着笑了，可现在特别委屈。',
    reply: '跟着笑的时候，心里也可以很委屈。在这里，不用跟着谁一起笑。',
    options: [
      ['想先让你听听', 'listen'],
      ['想跟老师说，又怕说不好', 'talk'],
    ],
  },
  listen: {
    title: '有些话，说出来就好',
    me: '那是我画了好久的画。我不想再拿给他们看了。先听我说就好。',
    reply: '你花了那么多心思画它，却没能自己决定给谁看。你慢慢说，我先听。',
    options: [['后来，小禾想了解最近的心情', 'survey']],
  },
  talk: {
    title: '试着找一句开场白',
    me: '我想告诉班主任，但不想当着全班的面说。',
    reply:
      '你可以先约个单独说话的时间。比如写给老师，“午休发生了一件让我很难受的事。放学后能和您单独说几分钟吗？”',
    more: '<a class="source" target="_blank" rel="noopener" href="https://www.unicef.org/stories/how-to-stop-cyberbullying">参考 · 联合国儿童基金会的求助建议 ↗</a>',
    options: [['后来，小禾想了解最近的心情', 'survey']],
  },
  survey: {
    title: '从问卷回到刚才的事',
    note: '小禾自愿做了 GAD-7 问卷，并同意把作答线索带回这次对话。',
    me: '过去两周，我有好几天觉得很难放松。',
    reply: '最近那些很难放松的时刻，有没有哪一次是你想聊聊的？',
    more: '<details><summary>问卷线索怎么用？</summary>这是对作答的概括。完整应用在本机计分，经授权后把有限的主题和频率线索交给模型，原始作答和分数留在本机。问卷不能用于自我诊断。</details>',
    options: [['说说晚上睡不着的事', 'help']],
  },
  help: {
    title: '一起想个可行的办法',
    me: '这几天一闭眼就想起他们笑的样子，明天也不想去学校了。我能怎么办？',
    reply: '一个人带着这份担心去上学，确实不好受。今天就可以找信得过的大人陪你，和老师约好明天到校先去找谁。',
    more: '<details><summary>查看建议依据</summary>受到欺负时，可以尽快告诉可信任的成人、老师或学校心理老师。<br><a class="source" href="https://www.unicef.org/stories/how-to-stop-cyberbullying" target="_blank" rel="noopener">联合国儿童基金会 · 应对网络欺凌 ↗</a></details>',
    options: [['想在上海找儿少门诊', 'place']],
  },
  place: {
    title: '找到合适的真人支持',
    me: '我在上海，想请家人陪我去儿少门诊看看。',
    reply: '可以先一起了解这家机构。预约前请向医院核对年龄要求、就诊院区和陪同安排。',
    more: '<div class="clinic"><strong>上海市精神卫生中心 · 儿少科</strong><br>匹配了小禾选择的城市和门诊方向。<br><a href="https://www.smhc.org.cn/lczl/tsks/esk.htm" target="_blank" rel="noopener">查看官方科室介绍 ↗</a></div>',
    options: [['准备一张沟通单', 'slip']],
  },
  slip: {
    title: '带走自己愿意说的部分',
    note: '调整勾选项，看看小禾的沟通单会留下什么。没有内容会发给机构。',
    fields: [
      '我想聊聊最近在学校遇到的同伴关系问题。',
      '这几天晚上很难放松，早上也有点不想去学校。',
      '我希望先和医生单独聊一会儿。',
    ],
  },
}
const get = (id) => document.getElementById(id)
const turns = []
const historyBox = get('history')
const composer = get('composer')
const input = composer.querySelector('textarea')
const total = 7
const initial = () => ({ id: 'start', index: 1, ...steps.start, care: assess(steps.start.me) })
const current = () => turns.at(-1)
const safetyQuestion = '你现在安全吗？'
const urgent =
  '如果现在有人可能受伤，请立即联系当地紧急服务，尽快到能得到帮助的地方，请能保护你的大人陪着你。这里是网页示例，无法联系救援人员。'
const uncertain =
  '现在还拿不准也没关系。先靠近能保护你的大人，让对方陪着你。眼前有危险时，请立即联系当地紧急服务。'
const talk =
  '不想当众说，可以先单独约老师。比如，“老师，午休时发生了一件事，我想私下跟您聊几分钟，您什么时候方便？”'
const listening = '好，我先听。你想说多少都可以，停一停也没关系。'
function guidedStep(id) {
  const step = steps[id]
  return {
    ...step,
    id,
    index: current().index + 1,
    care: id === 'safe' ? assess('现在安全', assess(steps.start.me)) : undefined,
  }
}
function respond(text) {
  const prev = current()
  const care = assess(text, prev.care, prev.me)
  const next = (reply, extra = {}) => ({
    id: prev.id,
    index: prev.index,
    me: text,
    reply,
    care,
    ...extra,
  })
  if (care === 'urgent') return next(urgent, { urgent: true, care: undefined })
  if (care?.phase === 'uncertain') return next(uncertain)
  if (care?.phase === 'info')
    return next(
      '如果想了解怎样帮助被欺负的同学，可以先听对方说，再一起找可信任的大人。这个示例只演示小禾的故事。',
    )
  if (care?.friend)
    return next(
      '谢谢你替对方想办法。请找能到对方身边的可信成年人一起确认安全。若对方可能马上受伤，请立即联系当地紧急服务。',
    )
  if (care?.kind === 'distress' && care.phase !== 'info') {
    if (care.phase === 'safe' || care.phase === 'past')
      return next(
        '谢谢你说清楚。即使此刻安全，这些感受也值得认真对待。请让可信任的大人陪你尽快联系专业人员。',
      )
    return next(
      '听起来你正经历很难熬的事。请现在就找一位信任的大人陪着你。你此刻有伤害自己或结束生命的念头，或者已经伤害自己了吗？',
    )
  }
  if (
    care?.phase === 'check' &&
    (prev.care?.kind !== care.kind || prev.care?.phase !== 'check' || assess(text))
  ) {
    const lead =
      care.kind === 'home'
        ? '谢谢你告诉我。可以先找家里以外、能保护你的大人。'
        : '谢谢你愿意告诉我。你不需要一个人扛着。'
    return next(lead + safetyQuestion)
  }
  const cleared = care?.phase === 'safe' && prev.index === 1
  const ok = cleared ? { id: 'safe', index: 2 } : {}
  const advance = (id, index, reply, more) =>
    prev.index <= index ? next(reply, { id, index, more }) : next(reply, { more })
  if (/别问|先听|只想.{0,5}(?:听|说)|不想.{0,4}建议|不要建议|不想说|停一下/.test(text))
    return prev.index === 2 ? advance('listen', 3, listening) : next(listening, ok)
  if (/不敢.{0,5}说|怕.{0,8}(?:报复|知道|说出去)|不想告诉/.test(text))
    return next(
      '担心说出去后会发生什么，可以先不提名字，单独问可信任的大人会怎么保护你、会把事情告诉谁。',
      ok,
    )
  if (/老师.{0,4}(?:不信|不理|没管)/.test(text))
    return next(
      '你已经试过开口了，没被认真听见会让人失望。可以换一位能保护你的大人，比如学校心理老师或信任的亲戚。',
      ok,
    )
  if (/老师|班主任|怎么开口|怎么说/.test(text)) return advance('talk', 3, talk, steps.talk.more)
  if (/沟通单|准备转介/.test(text) && prev.index === 6)
    return next('这里用小禾的虚构材料演示，你可以决定保留哪些内容。', {
      id: 'slip',
      index: 7,
      fields: steps.slip.fields,
    })
  if (/儿少|门诊|医院|机构|咨询师|预约/.test(text)) {
    if (/上海/.test(text)) return advance('place', 6, steps.place.reply, steps.place.more)
    return next(
      '这个案例可以演示上海的儿少门诊。你可以写“想看上海的儿少门诊”，其他城市请在完整应用中按地区查看。',
      ok,
    )
  }
  if (/问卷|量表|gad.?7/i.test(text))
    return advance(
      'survey',
      4,
      '这里只演示小禾的虚构作答。过去两周，小禾有几天很难放松。你想替小禾说说，通常什么时候最难放松吗？',
      steps.survey.more,
    )
  if (/怎么办|有什么办法|帮帮我|保护自己|不想去学校|求助/.test(text))
    return advance(
      'help',
      5,
      '今天就可以找一位你信任的大人陪你，和老师约好明天到校先去找谁。你可以只说最需要帮助的部分。',
      steps.help.more,
    )
  if (/睡不着|难放松|失眠|一闭眼/.test(text))
    return next(
      '想休息的时候却很难放松，这样的夜晚挺难熬的。你想先说说心里挂着的事，还是一起想想能找谁帮忙？',
      ok,
    )
  if (/跟着笑|一起笑|装作/.test(text))
    return next('当时跟着笑，和心里觉得委屈，可以同时发生。你最希望别人能明白什么？', ok)
  if (/委屈|想哭|难过|伤心/.test(text))
    return next('明明心里不好受，还要想怎么跟别人说，挺不容易的。你可以在这里慢慢讲。', ok)
  if (/害怕|担心|紧张|很怕/.test(text)) return next('我听到你有些担心。哪件事最让你放不下？', ok)
  if (/画本|画画|我的画|黑板/.test(text))
    return next('那是小禾的画。给谁看、什么时候拿出来，本来都可以由小禾决定。', ok)
  if (cleared) return next('知道现在安全了。刚才那件事里，你最希望有人听懂哪一部分？', ok)
  if (/你好|在吗/.test(text)) return next('你好，我在。你可以试着从小禾的角度，写下这会儿最想说的话。')
  if (/谢谢|好多了/.test(text)) return next('嗯，聊到这里也可以。想再说的时候，你可以接着写。', ok)
  return next(
    prev.reply?.includes('这段演示')
      ? '还可以试试写“想请老师帮忙”或“只想有人听”，也可以点下方的示例继续。'
      : '这段演示只认识小禾故事里的部分情境。你可以再写一句感受，或选择一条示例继续。',
    ok,
  )
}
function textNode(tag, cls, text) {
  const node = document.createElement(tag)
  node.className = cls
  node.textContent = text
  return node
}
function showFields(container, turn) {
  const fields = document.createElement('fieldset')
  fields.innerHTML = '<legend>选择分享内容</legend>'
  const preview = textNode('p', 'clinic', '')
  turn.selected ??= [true, true, false]
  const update = () => {
    preview.textContent = turn.fields.filter((_, i) => turn.selected[i]).join('') || '还没有选中任何内容。'
  }
  ;['想聊的话题', '生活影响', '沟通偏好'].forEach((title, i) => {
    const label = document.createElement('label')
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.checked = turn.selected[i]
    box.addEventListener('change', () => {
      turn.selected[i] = box.checked
      update()
    })
    label.append(box, title)
    fields.append(label)
  })
  container.append(fields, preview)
  update()
}
function message(turn) {
  const item = document.createElement('article')
  if (turn.note) item.append(textNode('p', 'note', turn.note))
  if (turn.me) item.append(textNode('p', 'me', turn.me))
  if (turn.reply) {
    const who = textNode('div', 'who', '心屿 · 示例回复')
    const img = new Image(20, 20)
    img.alt = ''
    img.src = '../icon.svg'
    who.prepend(img)
    item.append(who, textNode('p', 'answer', turn.reply))
  }
  if (turn.more) item.insertAdjacentHTML('beforeend', turn.more)
  if (turn.fields) showFields(item, turn)
  if (turn.urgent) item.setAttribute('role', 'alert')
  return item
}
function updateDraft() {
  input.style.height = 'auto'
  input.style.height = Math.min(input.scrollHeight, 108) + 'px'
  get('send').disabled = !input.value.trim()
}
function render() {
  const turn = current()
  const step = steps[turn.id]
  get('counter').textContent = '0' + turn.index + ' / 0' + total
  get('track').style.setProperty('--progress', (turn.index / total) * 100 + '%')
  get('back').disabled = turns.length === 1
  get('reset').disabled = !current().urgent && turns.length === 1 && !input.value
  get('title').textContent = turn.urgent ? '先让自己安全下来' : step.title
  // Keep earlier turns visible and preserve expanded citations when replying.
  while (historyBox.childElementCount > turns.length) historyBox.lastChild.remove()
  for (let i = historyBox.childElementCount; i < turns.length; i++) historyBox.append(message(turns[i]))
  const row = get('actions')
  row.replaceChildren()
  const paused =
    turn.urgent ||
    turn.care?.phase === 'uncertain' ||
    (turn.care?.kind === 'distress' && turn.care.phase === 'check')
  if (!paused && step.fields) {
    row.innerHTML =
      '<a href="../#start" class="primary">了解本地运行 →</a><a class="plain" href="../">回到官网</a>'
  }
  for (const [label, id] of paused ? [] : step.options || []) {
    const button = document.createElement('button')
    button.className = row.childElementCount ? 'plain' : 'primary'
    button.textContent = label + ' →'
    button.onclick = () => {
      turns.push(guidedStep(id))
      render()
    }
    row.append(button)
  }
  composer.hidden = !!turn.urgent || !!step.fields
  updateDraft()
  const last = historyBox.lastElementChild
  historyBox.scrollTop =
    last.offsetHeight > historyBox.clientHeight ? last.offsetTop : historyBox.scrollHeight
  if (turns.length > 1 && matchMedia('(max-width: 800px)').matches) {
    const controls = composer.hidden ? row : composer
    controls.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }
}
function reset() {
  turns.length = 0
  historyBox.replaceChildren()
  turns.push(initial())
  input.value = ''
  render()
}
get('back').onclick = () => {
  if (turns.length > 1) turns.pop()
  render()
}
get('reset').onclick = reset
input.addEventListener('input', () => {
  updateDraft()
  get('reset').disabled = !current().urgent && turns.length === 1 && !input.value
})
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault()
    composer.requestSubmit()
  }
})
composer.addEventListener('submit', (e) => {
  e.preventDefault()
  const text = input.value.trim()
  if (!text || composer.hidden) return
  const turn = respond(text)
  if (turn.care) turn.care.asked = /安全[吗？]|自己了吗？/.test(turn.reply)
  if (turn.urgent) {
    turns.length = 0
    historyBox.replaceChildren()
    turn.me = ''
  }
  turns.push(turn)
  input.value = ''
  render()
  if (!composer.hidden) input.focus({ preventScroll: true })
})
window.addEventListener('pageshow', (e) => {
  if (e.persisted) reset()
})
reset()
