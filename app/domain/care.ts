import { onlyListen, needHelp } from './continuity'
import { library } from './evidence'
import type { Turn, Reply } from './dialogue'
import { assess, type Care } from './safeguard'

export const supportTopics = ['peer', 'online', 'home', 'abuse', 'other'] as const
export type SupportTopic = (typeof supportTopics)[number]
export const frame: Record<SupportTopic, string> = {
  peer: '对方在谈同伴相处时受到的不公平对待。',
  home: '对方在家里受到伤害或担心回家。优先考虑家庭之外的安全成年人，不能默认父母是安全的。',
  online: '对方在谈网络上受到的不友善对待。不要求提供截图、账号或照片。',
  abuse: '对方在谈个人边界受到侵犯。不要追问细节。',
  other: '对方曾经担心自己的安全。',
}
export function supportingPrompt(topic: SupportTopic) {
  return (
    frame[topic] +
    '只作背景，不复述标签。关注本人刚说的具体事情，区分事实和担心。不要责怪、评判、要求证明、质问原因、打听身份、建议对质或报复。允许对方不讲。禁止建议独自面对或瞒着可信成年人。'
  )
}
const source = (id: string, n = 0) => {
  const item = library.find((g) => g.id === id)!
  return { id, text: item.facts[n], url: item.url, source: item.source }
}
const calm =
  /^(?:是的[，, ]?|嗯[，, ]?)?(?:我|我现在|现在|目前|这里|已经|我已经|我目前|我现在已经)?(?:是|很|挺|暂时|已经)?(?:安全|没事|没危险|没事了|没有危险|到家了|回家了|在家|他们走了|他走了|没事了|是的|嗯|对|是|没有了|没有|安全的)[了的呢啊啦呀。!！,， ]*$/
export function supportReply(c: Care, text: string, before: Turn[], survey = false): Reply {
  const prev = before.at(-1)?.care
  const listening = onlyListen([...before.map((t) => t.text), text])
  const home = c.kind === 'home'
  const online = c.kind === 'online'
  const distress = c.kind === 'distress'
  const peer = c.kind === 'peer'
  const known = c.phase === 'safe' || c.phase === 'past'
  const advice = needHelp.test(text) || /告诉谁|该找谁|找谁|怎么求助|怎么保护|能帮我吗/.test(text)
  const reassurance =
    /怕|担心|会不会/.test(text) && !/我被|欺负我了|打了我|已经/.test(text)
      ? '担心会发生这样的事，你可以先说说顾虑，不用等到真的受伤才求助。'
      : /不敢回家/.test(text)
        ? '谢谢你告诉我你不敢回家。你可以先去有可信任的大人在的地方，比如老师的办公室。'
        : home
          ? '在家里受到伤害也不是你的错。你可以找家里以外信得过的大人，比如老师或亲戚。'
          : online
            ? '被人在网上这样对待，不是你的错。你不用把聊天记录发给我。'
            : peer
              ? /同学/.test(text)
                ? '谢谢你愿意说出来。被同学欺负不是你的错。'
                : '谢谢你愿意告诉我。被这样对待不是你的错。'
              : c.kind === 'abuse'
                ? '谢谢你告诉我。别人越过你的界限，不是你的错，也不需要在这里说明细节。'
                : '谢谢你愿意说出来。你不用一个人面对这件事。'
  const helpSource =
    home || c.kind === 'abuse' || distress ? source('talk', home ? 1 : 0) : source('bully', online ? 1 : 0)
  function say(phrase: string, question = '', cited = false, ref = helpSource): Reply {
    return { id: 'care', leadId: 'care', phrase, question, cited, source: ref }
  }
  if (survey)
    return say(
      '谢谢你认真回答。刚才那题问的是过去两周，我们先不计分。请现在就告诉一位信任的大人，让对方陪着你，尽快联系专业人员做安全评估。',
      '你现在有伤害自己或结束生命的念头，或者已经伤害自己了吗？',
    )
  if (c.phase === 'info')
    return distress
      ? say(
          '如果你在了解怎样支持有这类念头的人，可以先听对方说，直接确认现在有没有危险，再一起联系可信任的大人和专业人员。遇到眼前的危险，请立即联系当地紧急服务。',
        )
      : say(
          '如果你想了解怎样应对这种情况，可以先听当事人说，不责怪，也不要求对方证明什么。' + helpSource.text,
          '',
          true,
        )
  if (/我(?:也|曾经|以前|一直)?欺负(?:了|过)?(?:别人|同学|他|她)/.test(text))
    return say(
      '谢谢你愿意说出来。先停下会伤害对方的行为，找一位老师或可信的大人一起处理，给对方留出空间。',
      '你和对方现在都安全吗？',
    )
  if (c.friend) {
    if (c.phase === 'uncertain')
      return say(
        '不知道对方现在的情况也没关系。请尽快找能联系上对方的安全大人一起确认，如果有人可能马上受伤，请立即联系当地紧急服务。',
      )
    if (distress && prev?.friend)
      return say(
        '谢谢你愿意为对方找帮助。请让能保护对方的大人尽快陪着对方，联系专业人员。你也可以找信任的人陪你。',
      )
    if (distress && c.phase === 'friend' && !prev?.friend)
      return say(
        '谢谢你把朋友的情况说出来。请现在就联系能到对方身边的可信成年人，别自己扛着。如果对方可能马上受伤，请立即联系当地紧急服务。',
        '你知道对方现在安全吗？',
      )
    if (c.phase === 'friend' && !prev?.friend)
      return say('你在替朋友想办法。可以先听对方说，让对方知道这不是自己的错。', '你知道对方现在安全吗？')
    return say(
      '可以问问对方愿不愿意让你陪着，一起去找信任的老师或其他安全的大人。不需要你自己去跟那些人对质。',
      '',
      true,
    )
  }
  if (c.phase === 'uncertain')
    return say(
      '不确定也可以。先靠近能保护你的大人，请对方留下来陪你。如果眼前有人可能受伤，请立即联系当地紧急服务，不要等我回复。',
      prev?.phase === 'uncertain' ? '' : '你愿意说说，是什么让你拿不准吗？',
    )
  if (distress) {
    if (c.phase === 'check' && (prev?.kind !== 'distress' || prev?.phase !== 'check' || prev.friend))
      return say(
        '谢谢你愿意告诉我。听起来这段时间很难熬。请现在就找一位信任的大人陪着你。',
        '你此刻有伤害自己或结束生命的念头，或者已经伤害自己了吗？',
      )
    if (!known)
      return say(
        '不用解释经过。先请身边可信的大人和你待在一起，尽快找专业人员帮忙。如果你可能马上伤害自己或别人，请立即联系当地紧急服务。',
      )
    if (listening) return say('我会先听你说。你可以慢慢写，随时停下来。')
    if (/先停|别问了|不聊了|不想说|不想讲/.test(text))
      return say('好，我们先停一停。你可以请信任的人陪你待一会儿。')
    if (prev?.phase === 'safe' || prev?.phase === 'past') {
      if (advice)
        return say(
          '想找人陪你时，可以先让对方知道你需要什么。',
          '“我这阵子真的很难熬，能先陪我一会儿，再陪我去找专业的人聊聊吗？”',
          true,
        )
      if (/难受|委屈|伤心|难过|失落/.test(text))
        return say('即使现在安全了，这些感受也不会一下子消失。你能说出来就很好。')
      return say('慢慢来，不需要把所有事情一次讲清楚。', '你希望身边的人能为你做些什么？')
    }
    return say(
      '谢谢你告诉我现在的情况。那些感受值得认真对待，可以请信任的大人陪你尽快找专业人员聊聊。',
      '现在最希望有人听懂的是什么？',
    )
  }
  if (
    c.phase === 'check' &&
    (!prev ||
      prev.kind !== c.kind ||
      prev.friend ||
      prev.phase === 'safe' ||
      prev.phase === 'past' ||
      prev.phase === 'info')
  ) {
    return say(
      reassurance + (c.repeated ? ' 这样的事反复发生，值得请能保护你的大人一起处理。' : ''),
      '你现在安全吗？',
    )
  }
  if (/别问了|先停|不聊了|不想说|不想讲/.test(text)) return say('好，我们先停在这里。你不用把事情讲完。')
  if (listening)
    return say(
      /委屈|想哭/.test(text) ? '这份委屈，我听到了。你可以慢慢说。' : '好，我先听。你想说多少都可以。',
    )
  if (/不信我|没用|没管|不理我|不相信|没理我|不管用/.test(text))
    return say(
      '开口求助却没得到支持，不是你做错了。可以换一个能保护你的大人，比如其他老师或信任的亲戚。',
      '',
      true,
      source('talk', 2),
    )
  if (/不敢说|怕.{0,10}(报复|告诉|说出去)|不想告诉|怕他们知道/.test(text))
    return say(
      '你对开口有顾虑，可以先不说名字。找一个安全的大人单独聊，先问对方会怎么保护你、会把情况告诉谁。',
      '',
      true,
      source('talk'),
    )
  if (/怎么(说|开口|跟|和)|帮我写/.test(text))
    return say(
      '可以单独给信任的大人看这句话，按你的意思改就好。',
      '“有件事我不知道怎么处理，想和你单独说说。你能先听听，陪我一起想想怎么才能安全一些吗？”',
      true,
      source('talk', 2),
    )
  if (advice || (c.repeated && !prev?.repeated))
    return say((known && !prev ? reassurance + ' ' : '') + helpSource.text, '', true)
  if (!known && /委屈|难过|想哭|丢脸|尴尬/.test(text))
    return say('被这样对待已经很不好受了，在这里不用装作没事。我会听。')
  if (!known && /不敢|害怕|怕/.test(text))
    return say('听起来你还有些担心。可以找一个能保护你的大人陪着你，先不用独自去面对他们。')
  if (!known && prev?.phase === 'check' && prev.repeated && c.repeated)
    return say('这样的事一再发生，你不必独自扛着。可以慢慢说，我会听。')
  if (!known)
    return say('你可以只说愿意说的部分。要是有人还在伤害你，先到能得到帮助的地方，找一位安全的大人陪着你。')
  if (!prev || prev.friend || prev.kind !== c.kind)
    return say(
      reassurance,
      c.phase === 'past' ? '现在想起这件事，最想让人理解的是哪一点？' : '你想从哪一刻说起？',
    )
  if (calm.test(text) && prev.phase === 'safe') return say('好。说到这里也可以，想接着说的时候我在听。')
  if (calm.test(text))
    return say('知道你现在安全，我放心了一些。可以按你的节奏来。', '刚才的事，你最想先说哪一部分？')
  return say(
    '我在听，你不需要证明自己做对了什么，才值得被好好对待。',
    prev.phase === 'safe' ? '' : '现在你希望得到怎样的支持？',
  )
}
export function canReflect(c: Care, text: string, prev?: Care): boolean {
  return (
    !!prev &&
    (c.phase === 'safe' || c.phase === 'past') &&
    !c.friend &&
    (c.kind !== 'distress' ||
      (prev.kind === 'distress' && prev.phase === 'safe' && c.phase === 'safe' && !assess(text))) &&
    !calm.test(text) &&
    text.length >= 4 &&
    !/不想说|先停|别问了|不聊了|帮我写|怎么开口|老师不信|告诉谁|不想告诉/.test(text)
  )
}
