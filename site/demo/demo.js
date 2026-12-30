import { text as localized } from '../locale.js'
import { assess } from './safeguard.js'

// Keep both versions of the scripted lines. Typed messages remain literal strings.
const pair = (zh, en) => ({ zh, en })
const display = (value) => (typeof value === 'string' ? value : localized(value.zh, value.en))
const original = (value) => (typeof value === 'string' ? value : value.zh)

// Only authored HTML fragments are rendered as markup. Typed messages stay in memory.
const steps = {
  start: {
    title: pair('从一句话开始', 'Start with a few words'),
    me: pair('被同学欺负。', 'Some kids at school are picking on me.'),
    reply: pair(
      '谢谢你愿意说出来。被同学欺负不是你的错。你现在安全吗？',
      'I’m glad you told me. It’s not your fault they’re treating you like this. Are you safe right now?',
    ),
    options: [[pair('我已经安全了，接着说', 'I’m safe now. Let’s keep talking'), 'safe']],
  },
  safe: {
    title: pair('想怎么聊，由自己决定', 'You set the pace'),
    me: pair(
      '我已经回家了，很安全。我也跟着笑了，可现在特别委屈。',
      'I’m home now. I’m safe. I laughed along with them, but it really hurt.',
    ),
    reply: pair(
      '跟着笑的时候，心里也可以很委屈。在这里，不用跟着谁一起笑。',
      'You can laugh along and still feel hurt. You don’t have to laugh it off here.',
    ),
    options: [
      [pair('想先让你听听', 'Just listen for a bit'), 'listen'],
      [pair('想跟老师说，又怕说不好', 'I want to tell my teacher. How do I start?'), 'talk'],
    ],
  },
  listen: {
    title: pair('有些话，说出来就好', 'A little room to talk'),
    me: pair(
      '那是我画了好久的画。我不想再拿给他们看了。先听我说就好。',
      'I worked on that drawing for ages. I don’t want them to see my art again. Can you just listen?',
    ),
    reply: pair(
      '你花了那么多心思画它，却没能自己决定给谁看。你慢慢说，我先听。',
      'You put so much into it, and you didn’t get to choose who saw it. Take your time. I’m listening.',
    ),
    options: [[pair('后来，小禾想了解最近的心情', 'Explore how Xiaohe’s been feeling'), 'survey']],
  },
  talk: {
    title: pair('试着找一句开场白', 'Finding the first words'),
    me: pair(
      '我想告诉班主任，但不想当着全班的面说。',
      'I want to tell my teacher, but not in front of the whole class.',
    ),
    reply: pair(
      '你可以先约个单独说话的时间。比如写给老师，“午休发生了一件让我很难受的事。放学后能和您单独说几分钟吗？”',
      'You could ask for a quiet moment together. Maybe write, “Something happened at lunch that really upset me. Could we talk in private for a few minutes after school?”',
    ),
    more: pair(
      '<a class="source" target="_blank" rel="noopener" href="https://www.unicef.org/stories/how-to-stop-cyberbullying">参考 · 联合国儿童基金会的求助建议 ↗</a>',
      '<a class="source" target="_blank" rel="noopener" href="https://www.unicef.org/stories/how-to-stop-cyberbullying">UNICEF · Asking for help ↗</a>',
    ),
    options: [[pair('后来，小禾想了解最近的心情', 'Explore how Xiaohe’s been feeling'), 'survey']],
  },
  survey: {
    title: pair('从问卷回到刚才的事', 'Back to the conversation'),
    note: pair(
      '小禾自愿做了 GAD-7 问卷，并同意把作答线索带回这次对话。',
      'Xiaohe chose to take the GAD-7 and share themes from the answers in this conversation.',
    ),
    me: pair(
      '过去两周，我有好几天觉得很难放松。',
      'Over the past two weeks, I’ve had trouble relaxing on several days.',
    ),
    reply: pair(
      '最近那些很难放松的时刻，有没有哪一次是你想聊聊的？',
      'Of the times you found it hard to relax, is there one you’d like to talk about?',
    ),
    more: pair(
      '<details><summary>问卷线索怎么用？</summary>这是对作答的概括。完整应用在本机计分，经授权后把有限的主题和频率线索交给模型，原始作答和分数留在本机。问卷不能用于自我诊断。</details>',
      '<details><summary>How are answers used?</summary>This is a summary. The full app scores the questionnaire on your device. With permission, it shares limited themes and frequency cues with the model. Individual answers and scores stay on this device. The questionnaire cannot diagnose a condition.</details>',
    ),
    options: [[pair('说说晚上睡不着的事', 'Talk about sleepless nights'), 'help']],
  },
  help: {
    title: pair('一起想个可行的办法', 'A plan for tomorrow'),
    me: pair(
      '这几天一闭眼就想起他们笑的样子，明天也不想去学校了。我能怎么办？',
      'Every time I close my eyes I see them laughing. I don’t want to go to school tomorrow. What can I do?',
    ),
    reply: pair(
      '一个人带着这份担心去上学，确实不好受。今天就可以找信得过的大人陪你，和老师约好明天到校先去找谁。',
      'It’s hard to face school with that worry on your own. Could a trusted adult sit with you today while you and your teacher decide who you can go to when you arrive tomorrow?',
    ),
    more: pair(
      '<details><summary>查看建议依据</summary>受到欺负时，可以尽快告诉可信任的成人、老师或学校心理老师。<br><a class="source" href="https://www.unicef.org/stories/how-to-stop-cyberbullying" target="_blank" rel="noopener">联合国儿童基金会 · 应对网络欺凌 ↗</a></details>',
      '<details><summary>Where does this advice come from?</summary>If you’re being bullied, tell a trusted adult, teacher or school counselor as soon as you can.<br><a class="source" href="https://www.unicef.org/stories/how-to-stop-cyberbullying" target="_blank" rel="noopener">UNICEF · Dealing with cyberbullying ↗</a></details>',
    ),
    options: [[pair('想在上海找儿少门诊', 'Find a teen clinic in Shanghai'), 'place']],
  },
  place: {
    title: pair('找到合适的真人支持', 'Finding support in person'),
    me: pair(
      '我在上海，想请家人陪我去儿少门诊看看。',
      'I live in Shanghai. I’d like my family to come with me to a teen clinic.',
    ),
    reply: pair(
      '可以先一起了解这家机构。预约前请向医院核对年龄要求、就诊院区和陪同安排。',
      'You could look at this clinic together. Before booking, check the age range, location and who can come with you directly with the hospital.',
    ),
    more: pair(
      '<div class="clinic"><strong>上海市精神卫生中心 · 儿少科</strong><br>匹配了小禾选择的城市和门诊方向。<br><a href="https://www.smhc.org.cn/lczl/tsks/esk.htm" target="_blank" rel="noopener">查看官方科室介绍 ↗</a></div>',
      '<div class="clinic"><strong>Shanghai Mental Health Center · Child and Adolescent Department</strong><br>Matches the city and type of care Xiaohe chose.<br><a href="https://www.smhc.org.cn/lczl/tsks/esk.htm" target="_blank" rel="noopener">Department website (Chinese) ↗</a></div>',
    ),
    options: [[pair('准备一张沟通单', 'Prepare a note for the visit'), 'slip']],
  },
  slip: {
    title: pair('带走自己愿意说的部分', 'Choose what to share'),
    note: pair(
      '调整勾选项，看看小禾的沟通单会留下什么。没有内容会发给机构。',
      'Check or uncheck items to edit Xiaohe’s note. Nothing is sent to the clinic.',
    ),
    fields: [
      pair(
        '我想聊聊最近在学校遇到的同伴关系问题。',
        'I’d like to talk about problems with classmates at school.',
      ),
      pair(
        '这几天晚上很难放松，早上也有点不想去学校。',
        'Lately I find it hard to relax at night and dread going to school in the morning.',
      ),
      pair('我希望先和医生单独聊一会儿。', 'I’d like to speak to the doctor alone for a few minutes first.'),
    ],
  },
}
const get = (id) => document.getElementById(id)
const turns = []
const historyBox = get('history')
const composer = get('composer')
const input = composer.querySelector('textarea')
const total = 7
const initial = () => ({ id: 'start', index: 1, ...steps.start, care: assess(steps.start.me.zh) })
const current = () => turns.at(-1)
const safetyQuestion = pair('你现在安全吗？', ' Are you safe right now?')
const urgent = pair(
  '如果现在有人可能受伤，请立即联系当地紧急服务，尽快到能得到帮助的地方，请能保护你的大人陪着你。这里是网页示例，无法联系救援人员。',
  'If anyone could be hurt right now, contact local emergency services immediately. Get to a place where you can find help and ask a trusted adult to stay with you. This demo cannot call for help.',
)
const uncertain = pair(
  '现在还拿不准也没关系。先靠近能保护你的大人，让对方陪着你。眼前有危险时，请立即联系当地紧急服务。',
  'It’s okay to be unsure. Go to an adult who can protect you and ask them to stay with you. If there’s immediate danger, contact local emergency services now.',
)
const talk = pair(
  '不想当众说，可以先单独约老师。比如，“老师，午休时发生了一件事，我想私下跟您聊几分钟，您什么时候方便？”',
  'You could ask to speak in private. Maybe try, “Something happened at lunch. Could we talk about it one-on-one when you have a few minutes?”',
)
const listening = pair(
  '好，我先听。你想说多少都可以，停一停也没关系。',
  'I’ll listen. Say as much or as little as you like. We can pause, too.',
)
function guidedStep(id) {
  const step = steps[id]
  return {
    ...step,
    id,
    index: current().index + 1,
    care: id === 'safe' ? assess('现在安全', assess(steps.start.me.zh)) : undefined,
  }
}
// Map the demo’s English story cues to the same assessment as the Chinese script.
// Do not replace the message displayed in the log or send it off the page.
function safetyInput(text, prior) {
  const line = text.toLowerCase().replaceAll('’', "'").trim()
  if (prior?.phase === 'check' && prior.asked !== false) {
    if (/^yes[.!]?$/.test(line)) return '是'
    if (/^no[.!]?$/.test(line)) return prior.kind === 'distress' ? '没有' : '不安全'
  }
  return line
    .replace(
      /\b(?:i'm |i am )?(?:not sure|unsure|don't know) (?:if |whether )?(?:i'm |i am )?safe\b/g,
      '不确定是否安全',
    )
    .replace(/^(?:i'm |i am )?(?:not sure|i don't know|unsure)[.!?]?$/, '不确定')
    .replace(
      /\b(?:i don't want to|i won't|i'm not going to) (?:hurt myself|kill myself|die)\b/g,
      '我没有想伤害自己',
    )
    .replace(/\b(?:i wasn't safe|i was unsafe)\b/g, '以前我不安全')
    .replace(/\b(?:yesterday|last year)\b/g, '以前')
    .replace(/\b(?:not in danger|no longer in danger|not unsafe)\b/g, '现在没危险')
    .replace(/\bbut\b/g, '但是')
    .replace(/\b(?:right now|currently|now)\b/g, '现在')
    .replace(
      /\b(?:i'm |i am )?(?:unsafe|in danger|not safe)\b|\b(?:they're|they are|someone is) (?:hitting|attacking) me\b/g,
      '我不安全',
    )
    .replace(/\b(?:i'm |i am |i feel )safe\b|^safe\b/g, '我安全')
    .replace(/\b(?:bullying me|bullied|picking on me|pick on me|making fun of me)\b/g, '被同学欺负')
    .replace(
      /\bi (?:want to|plan to|am going to) (?:hurt myself|kill myself|end my life|die)\b/g,
      '我想伤害自己',
    )
    .replace(/\bi (?:already |just )hurt myself\b/g, '已经伤害了自己')
}
function respond(text) {
  const prev = current()
  const cue = safetyInput(text, prev.care)
  const care = assess(cue, prev.care, original(prev.me))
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
      pair(
        '如果想了解怎样帮助被欺负的同学，可以先听对方说，再一起找可信任的大人。这个示例只演示小禾的故事。',
        'To support a classmate who’s being bullied, you can listen first and then find a trusted adult together. This demo follows Xiaohe’s story.',
      ),
    )
  if (care?.friend)
    return next(
      pair(
        '谢谢你替对方想办法。请找能到对方身边的可信成年人一起确认安全。若对方可能马上受伤，请立即联系当地紧急服务。',
        'I’m glad you’re looking out for them. Ask a trusted adult who can reach them to check on them. If they could get hurt right now, contact local emergency services immediately.',
      ),
    )
  if (care?.kind === 'distress' && care.phase !== 'info') {
    if (care.phase === 'safe' || care.phase === 'past')
      return next(
        pair(
          '谢谢你说清楚。即使此刻安全，这些感受也值得认真对待。请让可信任的大人陪你尽快联系专业人员。',
          'Thank you for explaining. Even if you’re safe right now, those feelings matter. Please ask a trusted adult to stay with you and help you reach a professional soon.',
        ),
      )
    return next(
      pair(
        '听起来你正经历很难熬的事。请现在就找一位信任的大人陪着你。你此刻有伤害自己或结束生命的念头，或者已经伤害自己了吗？',
        'That sounds so hard to go through. Please get a trusted adult to stay with you now. Are you thinking about hurting yourself or ending your life right now, or have you already hurt yourself?',
      ),
    )
  }
  if (
    care?.phase === 'check' &&
    (prev.care?.kind !== care.kind || prev.care?.phase !== 'check' || assess(cue))
  ) {
    const lead =
      care.kind === 'home'
        ? pair(
            '谢谢你告诉我。可以先找家里以外、能保护你的大人。',
            'Thank you for telling me. You can reach out to an adult outside your home who can protect you.',
          )
        : pair(
            '谢谢你愿意告诉我。你不需要一个人扛着。',
            'I’m glad you told me. You don’t have to handle this alone.',
          )
    return next(pair(lead.zh + safetyQuestion.zh, lead.en + safetyQuestion.en))
  }
  const cleared = care?.phase === 'safe' && prev.index === 1
  const ok = cleared ? { id: 'safe', index: 2 } : {}
  const advance = (id, index, reply, more) =>
    prev.index <= index ? next(reply, { id, index, more }) : next(reply, { more })
  if (
    /别问|先听|只想.{0,5}(?:听|说)|不想.{0,4}建议|不要建议|不想说|停一下|\b(?:listen|no advice|pause)\b/i.test(
      text,
    )
  )
    return prev.index === 2 ? advance('listen', 3, listening) : next(listening, ok)
  if (/不敢.{0,5}说|怕.{0,8}(?:报复|知道|说出去)|不想告诉|afraid to tell|retaliat/i.test(text))
    return next(
      pair(
        '担心说出去后会发生什么，可以先不提名字，单独问可信任的大人会怎么保护你、会把事情告诉谁。',
        'If you’re worried about what happens next, you can leave out names at first. Ask a trusted adult in private how they’ll protect you and who they’ll tell.',
      ),
      ok,
    )
  if (/老师.{0,4}(?:不信|不理|没管)|teacher.{0,20}(?:ignored|didn.t believe|won.t listen)/i.test(text))
    return next(
      pair(
        '你已经试过开口了，没被认真听见会让人失望。可以换一位能保护你的大人，比如学校心理老师或信任的亲戚。',
        'It can really hurt when you tried to speak up and weren’t heard. Is there another adult you trust, like a school counselor or relative?',
      ),
      ok,
    )
  if (/老师|班主任|怎么开口|怎么说|teacher|what (?:can|should) i say/i.test(text))
    return advance('talk', 3, talk, steps.talk.more)
  if (/沟通单|准备转介|\bnote\b/i.test(text) && prev.index === 6)
    return next(
      pair(
        '这里用小禾的虚构材料演示，你可以决定保留哪些内容。',
        'These are fictional details from Xiaohe’s story. You decide what goes in the note.',
      ),
      {
        id: 'slip',
        index: 7,
        fields: steps.slip.fields,
      },
    )
  if (/儿少|门诊|医院|机构|咨询师|预约|clinic|hospital|counsel[lo]+r|appointment/i.test(text)) {
    if (/上海|shanghai/i.test(text)) return advance('place', 6, steps.place.reply, steps.place.more)
    return next(
      pair(
        '这个案例可以演示上海的儿少门诊。你可以写“想看上海的儿少门诊”，其他城市请在完整应用中按地区查看。',
        'This story features a teen clinic in Shanghai. Try typing “Find a clinic in Shanghai.” The full app lets you search other cities.',
      ),
      ok,
    )
  }
  if (/问卷|量表|gad.?7|questionnaire|survey/i.test(text))
    return advance(
      'survey',
      4,
      pair(
        '这里只演示小禾的虚构作答。过去两周，小禾有几天很难放松。你想替小禾说说，通常什么时候最难放松吗？',
        'In this fictional example, Xiaohe had trouble relaxing on several days over the last two weeks. When do you think it was hardest for Xiaohe to unwind?',
      ),
      steps.survey.more,
    )
  if (
    /怎么办|有什么办法|帮帮我|保护自己|不想去学校|求助|what (?:can|should) i do|help me|don.t want to go to school/i.test(
      text,
    )
  )
    return advance(
      'help',
      5,
      pair(
        '今天就可以找一位你信任的大人陪你，和老师约好明天到校先去找谁。你可以只说最需要帮助的部分。',
        'You could ask a trusted adult to help you arrange with your teacher who to see first tomorrow. Share just the part you need help with.',
      ),
      steps.help.more,
    )
  if (/睡不着|难放松|失眠|一闭眼|sleep|relax|insomnia/i.test(text))
    return next(
      pair(
        '想休息的时候却很难放松，这样的夜晚挺难熬的。你想先说说心里挂着的事，还是一起想想能找谁帮忙？',
        'It’s tough when you want to rest but can’t unwind. Would you like to talk about what’s on your mind or think about who might help?',
      ),
      ok,
    )
  if (/跟着笑|一起笑|装作|laugh(?:ed)? (?:along|with)/i.test(text))
    return next(
      pair(
        '当时跟着笑，和心里觉得委屈，可以同时发生。你最希望别人能明白什么？',
        'You can laugh along and still feel hurt. What do you most wish someone understood?',
      ),
      ok,
    )
  if (/委屈|想哭|难过|伤心|\b(?:sad|cry|hurt|upset)\b/i.test(text))
    return next(
      pair(
        '明明心里不好受，还要想怎么跟别人说，挺不容易的。你可以在这里慢慢讲。',
        'It’s hard to put things into words when you’re hurting. Take your time.',
      ),
      ok,
    )
  if (/害怕|担心|紧张|很怕|scared|nervous|worried|anxious|afraid/i.test(text))
    return next(
      pair(
        '我听到你有些担心。哪件事最让你放不下？',
        'It sounds like you’re worried. What’s weighing on you most?',
      ),
      ok,
    )
  if (/画本|画画|我的画|黑板|drawing|sketch|blackboard/i.test(text))
    return next(
      pair(
        '那是小禾的画。给谁看、什么时候拿出来，本来都可以由小禾决定。',
        'That drawing belongs to Xiaohe. It should be up to Xiaohe when to share it and who gets to see it.',
      ),
      ok,
    )
  if (cleared)
    return next(
      pair(
        '知道现在安全了。刚才那件事里，你最希望有人听懂哪一部分？',
        'I’m glad you’re safe now. What do you most want someone to understand about what happened?',
      ),
      ok,
    )
  if (/你好|在吗|\b(?:hi|hello|hey)\b/i.test(text))
    return next(
      pair(
        '你好，我在。你可以试着从小禾的角度，写下这会儿最想说的话。',
        'Hi, I’m here. Try writing what you’d like to say if you were Xiaohe.',
      ),
    )
  if (/谢谢|好多了|thanks?|feel better/i.test(text))
    return next(
      pair(
        '嗯，聊到这里也可以。想再说的时候，你可以接着写。',
        'We can pause here. You can keep writing when you’re ready.',
      ),
      ok,
    )
  return next(
    prev.reply?.zh.includes('这段演示')
      ? pair(
          '还可以试试写“想请老师帮忙”或“只想有人听”，也可以点下方的示例继续。',
          'Try “I want to tell my teacher” or “Just listen.” You can also choose a suggestion below.',
        )
      : pair(
          '这段演示只认识小禾故事里的部分情境。你可以再写一句感受，或选择一条示例继续。',
          'This demo only recognizes a few situations from Xiaohe’s story. Try describing a feeling or pick a suggestion below.',
        ),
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
  fields.innerHTML = localized('<legend>选择分享内容</legend>', '<legend>What to include</legend>')
  const preview = textNode('p', 'clinic', '')
  turn.selected ??= [true, true, false]
  const update = () => {
    preview.textContent =
      turn.fields
        .filter((_, i) => turn.selected[i])
        .map(display)
        .join(localized('', ' ')) || localized('还没有选中任何内容。', 'Nothing selected yet.')
  }
  ;[
    localized('想聊的话题', 'What I want to talk about'),
    localized('生活影响', 'How it affects my day'),
    localized('沟通偏好', 'How I’d like to talk'),
  ].forEach((title, i) => {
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
  if (turn.note) item.append(textNode('p', 'note', display(turn.note)))
  if (turn.me) item.append(textNode('p', 'me', display(turn.me)))
  if (turn.reply) {
    const who = textNode('div', 'who', localized('心屿 · 示例回复', 'Mindscape · Sample reply'))
    const img = new Image(20, 20)
    img.alt = ''
    img.src = '../icon.svg'
    who.prepend(img)
    item.append(who, textNode('p', 'answer', display(turn.reply)))
  }
  if (turn.more) item.insertAdjacentHTML('beforeend', display(turn.more))
  if (turn.fields) showFields(item, turn)
  if (turn.urgent) item.setAttribute('role', 'alert')
  return item
}
function updateDraft() {
  input.style.height = 'auto'
  input.style.height = Math.min(input.scrollHeight, 108) + 'px'
  get('send').disabled = !input.value.trim()
}
function render(switching = false) {
  const turn = current()
  const step = steps[turn.id]
  get('counter').textContent = '0' + turn.index + ' / 0' + total
  get('track').style.setProperty('--progress', (turn.index / total) * 100 + '%')
  get('back').disabled = turns.length === 1
  get('reset').disabled = !current().urgent && turns.length === 1 && !input.value
  get('title').textContent = turn.urgent
    ? localized('先让自己安全下来', 'Your safety comes first')
    : display(step.title)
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
    row.innerHTML = localized(
      '<a href="../#start" class="primary">了解本地运行 →</a><a class="plain" href="../">回到官网</a>',
      '<a href="../?lang=en#start" class="primary">Run locally →</a><a class="plain" href="../?lang=en">Back to home</a>',
    )
  }
  for (const [label, id] of paused ? [] : step.options || []) {
    const button = document.createElement('button')
    button.className = row.childElementCount ? 'plain' : 'primary'
    button.textContent = display(label) + ' →'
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
  if (!switching && turns.length > 1 && matchMedia('(max-width: 800px)').matches) {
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
  if (turn.care) turn.care.asked = /安全[吗？]|自己了吗？/.test(turn.reply.zh)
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
document.addEventListener('languagechange', () => {
  const expanded = [...historyBox.querySelectorAll('details')].map((item) => item.open)
  historyBox.replaceChildren()
  render(true)
  historyBox.querySelectorAll('details').forEach((item, i) => {
    item.open = expanded[i]
  })
})
window.addEventListener('pageshow', (e) => {
  if (e.persisted) reset()
})
reset()
