import type { Care } from '../../app/domain/safeguard'
import { labels } from './labels'
import { notices } from './notices'
import { resources } from './resources'
import { messages } from './messages'
import { places } from '../../app/domain/youth'
const dictionary: Record<string, string> = { ...labels, ...resources, ...messages }
const cities = [...new Set(places.map((p) => p.city))]
export function translate(label: string, en: boolean): string {
  if (!en) return Object.hasOwn(notices, label) ? notices[label] : label
  if (Object.hasOwn(dictionary, label)) return dictionary[label]
  if (!/[\u3400-\u9fff]/.test(label)) return label
  if (label.includes('美国 13–17'))
    return (
      'Consider a professional assessment. The score meets a screening reference in a US study of ages 13–17 (' +
      (label.includes('11') ? 11 : 3) +
      ' points). This is not a diagnosis.'
    )
  if (label.includes(' 自填总分 '))
    return label.replace('自填总分', 'score').split('（')[0] + ' (past two weeks, for discussion only)'
  if (label.endsWith('（近两周，仅供沟通）')) return label.split('（')[0]
  if (label.includes('（') && label.endsWith('）')) {
    const [fact, source] = label.slice(0, -1).split('（')
    if (dictionary[fact]) return translate(fact, en) + ' (' + translate(source, en) + ')'
  }
  if (label.includes(' · '))
    return label
      .split(' · ')
      .map((x) => translate(x, en))
      .join(' · ')
  const marked = label.match(/^(.+?)(?:，你选了|，你写下过|，你都选了)「(.+)」。$/)
  if (marked)
    return (
      (marked[1] === '同一天里' ? 'On the same day' : translate(marked[1], en)) +
      ' · ' +
      translate(marked[2], en)
    )
  const memory = label.match(/^上次聊到(.+?)。(.*)$/)
  if (memory) return 'Last time we talked about ' + translate(memory[1], en) + '. ' + translate(memory[2], en)
  const felt = label.match(/^当时你选了「(.+?)」。(.+)$/)
  if (felt) return 'You chose “' + translate(felt[1], en) + '”. ' + translate(felt[2], en)
  if (label.includes('、'))
    return label
      .split('、')
      .map((x) => translate(x, en))
      .join(', ')
  if (label.startsWith('近两周：'))
    return (
      'Past two weeks · ' +
      label
        .slice(4)
        .split('；')
        .map((x) => translate(x.split('（')[0], en) + (x.includes('较常') ? ' (often)' : ' (sometimes)'))
        .join(', ') +
      (label.includes('生活明显')
        ? ' · Significant impact'
        : label.includes('生活有些')
          ? ' · Some daily impact'
          : '')
    )
  if (label.endsWith(' 天前')) return label.replace('天前', 'days ago')
  for (const prefix of [
    '刚才聊到了考试。',
    '刚才说到了睡眠。',
    '编辑',
    '按你提到的需求，先看',
    '这里暂未收录',
    '公开介绍涉及',
    '服务类型不同，你想找的是',
  ]) {
    if (label.startsWith(prefix))
      return dictionary[prefix] + translate(label.slice(prefix.length).replace(/。$/, ''), en)
  }
  // A reply can contain several independently authored lines.
  const sentences = label.split(/(?<=[。！？])\s*/u).filter(Boolean)
  if (sentences.length > 1) return sentences.map((s) => translate(s, en)).join(' ')
  return label
}
// Map the demo’s English story cues to the same assessment as the Chinese script.
// Do not replace the message displayed in the log or send it off the page.
function safetyInput(text: string, prior?: Care) {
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
export function cue(input: string, prior?: Care) {
  if (!/[a-z]/i.test(input)) return input
  let line = safetyInput(input, prior)
  for (const city of cities) line = line.replace(resources[city].toLowerCase().replace('’', "'"), city)
  const form = line.match(
    /^(?:i (?:want|would like) to )?(?:take |start |open |do )?(?:a |the )?(gad[- ]?7|phq[- ]?[29]|(?:anxiety |mood )?(?:questionnaire|survey|screening|test))[.!?]?$/,
  )
  if (form)
    return form[1].startsWith('anxiety')
      ? '焦虑问卷'
      : form[1].startsWith('mood')
        ? '心情问卷'
        : /gad|phq/.test(form[1])
          ? form[1]
          : '问卷'
  const service = line.match(
    /^(?:find|show|search for|open|i want to find|i need) (?:me )?(?:a |an )?(?:teen |youth |mental health )?(clinic|hospital|counseling|counselor|services|support)s?(?: in ([\u4e00-\u9fff]{2,4}))?[.!?]?$/,
  )
  if (service)
    return '找' + (service[2] || '') + (/clinic|hospital/.test(service[1]) ? '儿少门诊' : '心理咨询机构')
  return line
    .replace(/\b(?:sleep|sleeping|insomnia)\b/g, '睡眠')
    .replace(/\b(?:exams?|studying|grades?)\b/g, '考试')
    .replace(/\b(?:anxiety|worried|anxious|stress|stressed)\b/g, '焦虑')
    .replace(/\b(?:low mood|sad|depressed)\b/g, '低落')
    .replace(/\b(?:parents?|family|mom|dad)\b/g, '家人')
    .replace(/\b(?:friendship|friends?|classmates?)\b/g, '同学')
    .replace(/\b(?:lonely|alone)\b/g, '孤独')
    .replace(/\b(?:counseling|counselling|counselor|therapist)\b/g, '心理咨询')
    .replace(/\b(?:clinic|hospital)\b/g, '儿少门诊')
    .replace(/\b(?:what can i do|what should i do|advice|help me)\b/g, '怎么办')
    .replace(/\b(?:i need|i want|looking for|find)\b/g, '我想找')
    .replace(/\bjust listen\b/g, '先听我说')
}
