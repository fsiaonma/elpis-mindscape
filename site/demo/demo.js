// Public, authored walkthrough. No input data, analytics, model calls or persistent state.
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
    reply: '刚才你说，回到家才觉得委屈。最近那些很难放松的时刻，有没有哪一次是你想聊聊的？',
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
const path = ['start']
const total = Object.keys(steps).length - 1
function render(focus = false) {
  const step = steps[path.at(-1)]
  const stage = get('stage')
  get('counter').textContent = String(path.length).padStart(2, '0') + ' / 0' + total
  get('track').style.setProperty('--progress', (path.length / total) * 100 + '%')
  get('back').disabled = path.length === 1
  get('reset').disabled = path.length === 1
  stage.innerHTML =
    '<h2 tabindex="-1">' +
    step.title +
    '</h2>' +
    (step.note ? '<p class="note">' + step.note + '</p>' : '') +
    (step.me ? '<p class="me">' + step.me + '</p>' : '') +
    (step.reply
      ? '<div class="who"><img src="../icon.svg" width="20" height="20" alt="">心屿 · 示例回复</div><p class="answer">' +
        step.reply +
        '</p>'
      : '') +
    (step.more || '')
  const row = get('actions')
  row.replaceChildren()
  if (step.fields) {
    const fields = document.createElement('fieldset')
    fields.innerHTML =
      '<legend>选择分享内容</legend>' +
      ['想聊的话题', '生活影响', '沟通偏好']
        .map(
          (title, i) =>
            '<label><input type="checkbox" ' + (i < 2 ? 'checked' : '') + '>' + title + '</label>',
        )
        .join('')
    const preview = document.createElement('p')
    preview.className = 'clinic'
    const update = () => {
      preview.textContent =
        step.fields.filter((_, i) => fields.elements[i].checked).join('') || '还没有选中任何内容。'
    }
    fields.addEventListener('change', update)
    stage.append(fields, preview)
    update()
    row.innerHTML =
      '<a href="../#start" class="primary">了解本地运行 →</a><a class="plain" href="../">回到官网</a>'
  }
  for (const [label, next] of step.options || []) {
    const button = document.createElement('button')
    button.className = row.childElementCount ? 'plain' : 'primary'
    button.textContent = label + ' →'
    button.addEventListener('click', () => {
      path.push(next)
      render(true)
    })
    row.append(button)
  }
  if (focus) {
    stage.querySelector('h2').focus({ preventScroll: true })
    if (matchMedia('(max-width: 800px)').matches)
      document.querySelector('main section').scrollIntoView({ block: 'start' })
  }
}
get('back').onclick = () => {
  if (path.length > 1) path.pop()
  render(true)
}
get('reset').onclick = () => {
  path.length = 1
  render(true)
}
render()
