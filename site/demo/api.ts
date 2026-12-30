// Vite replaces only the transport imported by Youth.vue. Keep the normal response
// checks, grounding, questionnaire consent and cancellation in the shared app.
import { chatModel, ground, type Conversation } from '../../app/domain/generation'
import { cloudHost, cloudModel } from '../../app/domain/cloud'
import { evidenceFor } from '../../app/domain/evidence'
import { visitRequest } from '../../app/domain/keepsake'
import { type Clue } from '../../app/domain/follow'
import { cue } from './language'

const invitations: Record<Clue, string> = {
  interest: '最近提不起兴趣的时候，你最想把时间留给什么？',
  mood: '最近心情低落时，哪一刻最想有人听听？',
  sleep: '说到睡眠，最近哪一晚让你印象最深？',
  energy: '觉得累的时候，你最想暂时放下哪件事？',
  appetite: '说到胃口，最近吃饭时你留意到了什么变化？',
  worth: '对自己失望的时候，你最希望听到什么？',
  focus: '最近在哪种时候，集中注意力最费劲？',
  pace: '说到动作或说话的节奏，你注意到了什么变化？',
  tense: '最近紧张起来的时候，你最先察觉到什么？',
  worries: '担心停不下来时，最常想到的是什么？',
  many: '在挂心的事情里，哪一件最想先说说？',
  relax: '说到很难放松，最近哪一刻你最想歇一歇？',
  restless: '坐不住的时候，怎样会让你舒服一点？',
  irritable: '最近容易烦躁的时候，你希望周围的人怎么做？',
  fear: '害怕有事发生的时候，什么能让你安心一点？',
}
const prompts: Record<string, string> = {
  exam: '考试的压力有时会挤进休息的时间。哪件事最让你挂心？',
  sleep: '想休息却很难睡好，会挺累的。最近哪一晚最让你在意？',
  worry: '有件事一直悬在心里，很难放松下来。你愿意从哪个瞬间说起？',
  school: '去学校这件事可能挺费力的。从出门到进教室，哪一刻最难？',
  family: '家里的事有时很难说清楚。你最希望他们听懂哪一句话？',
  mood: '心里不好受的时候，想从哪里说都可以。今天哪一刻最难熬？',
  lonely: '和身边的人相处，有时挺让人费心的。哪一次相处最让你在意？',
}
function example(packet: Conversation) {
  const { evidence, advice, seek, spoken, listen } = ground(packet)
  const line = cue(packet.lines.at(-1) || '')
  const previous = packet.replies
  const follow = packet.follow
  const say = (reply: string, citation = 0) => ({ reply, citation })
  if (follow?.stage === 0) {
    const clue = follow.topics[0].key
    const before = packet.lines.map((line) => cue(line)).join(' ')
    const opening = /考试|成绩/.test(before)
      ? '刚才聊到了考试。'
      : /睡不着|失眠/.test(before)
        ? '刚才说到了睡眠。'
        : ''
    return say(opening + invitations[clue])
  }
  if (packet.past && line === visitRequest)
    return say('上次你选了一些想留下的话。今天再看，哪一点最想接着聊？')
  const answer = (options: string[], citation = 0) =>
    say(options.find((o) => !previous.some((r) => r.includes(o))) ?? options[0], citation)
  if (listen || /just listen/i.test(line))
    return answer([
      '好，我先听。想说多少都可以。',
      '不用急着找答案，我在听。',
      '可以停一停，等你想说的时候再说。',
      '慢慢写就好。',
    ])
  if (seek) return say('我想了解青少年服务，第一次去需要谁陪同、提前准备些什么？', 1)
  if (spoken) return say('可以试着写下来：“有件事我想单独和你说，你能先听我讲完吗？”', 1)
  if (advice || /建议|怎么办|帮帮我|what can i do|advice|help me/i.test(line)) {
    const first = evidence.findIndex(
      (item) => !previous.includes(item.text) && !/诊断|自杀|自残|药|医院/.test(item.text),
    )
    if (first >= 0) return say(evidence[first].text, first + 1)
  }
  if (packet.support)
    return answer([
      '谢谢你愿意继续说。不用一次讲完，我会听。',
      '这件事里，你最想让人明白哪一点？',
      '你可以慢慢来。现在最希望得到怎样的支持？',
      '想停一会儿也可以。',
    ])
  if (/开心|happy/i.test(line) && !/不开心|不太开心|unhappy/i.test(line))
    return say('听起来有个值得留住的瞬间。想从哪里讲起？')
  if (/累|tired/i.test(line) && !/睡/.test(line)) return say('累的时候可以先歇一会儿，不用急着整理好再说。')
  if (/很乱|有点乱|overwhelmed/i.test(line)) return say('不用理清先后顺序。最先冒出来的那件事是什么？')
  if (follow?.stage === 3) return say('谢谢你讲了这些。要不要一起想个今天能试的小办法？')
  const topic = prompts[evidence[0]?.id]
  return answer([
    ...(topic && !previous.some((r) => r.startsWith(topic.split('。')[0])) ? [topic] : []),
    '我在听，慢慢说就好。你最希望别人听懂的是哪一部分？',
    '谢谢你愿意说出来。那一刻，你最需要的是什么？',
    '这件事对你最近的生活有什么影响？',
    '我们可以先停一停，也可以从最在意的地方接着说。',
    '你想先聊感受，还是一起想个小办法？',
  ])
}
export async function call(
  path: string,
  body: { mode?: string; id?: string; packet?: Conversation },
  signal: AbortSignal,
) {
  signal.throwIfAborted()
  if (path === 'session')
    return {
      token: 'demo',
      guide: { model: 'Demo', host: 'local:qwen3-0.6b-q8', remote: false },
      cloud: { model: cloudModel, host: cloudHost },
    }
  if (path !== 'reflect') throw Error('Unknown demo operation')
  await new Promise<void>((resolve, reject) => {
    const cancel = () => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', cancel)
      resolve()
    }, 480)
    signal.addEventListener('abort', cancel, { once: true })
  })
  signal.throwIfAborted()
  if (body.mode === 'guide' && body.id)
    return {
      model: 'Demo',
      facts: evidenceFor(body.id)
        .slice(0, 2)
        .map((e) => e.text),
    }
  if (!body.packet) throw Error('No conversation')
  return { model: body.mode === 'cloud' ? cloudModel : chatModel, generation: example(body.packet) }
}
