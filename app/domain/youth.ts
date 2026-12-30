import { regional } from './directory'
import { danger } from './journal'

export const topics = ['学业压力', '同伴关系', '家庭相处', '情绪低落', '睡眠困扰', '自我认同']
export type Answers = { topic?: number; note?: string; safety?: string; duration?: string; impact?: string }
export function route(a: Answers) {
  const note = (a.note || '').normalize('NFKC').replace(/[\s\p{P}]/gu, '')
  if (
    ['unsafe', 'unsure'].includes(a.safety || '') ||
    danger(note) ||
    /现在.{0,4}(不安全|有危险)|正在.{0,6}(伤害我|被欺负|打我|跟踪我)|要打死我|想要?结束(我的)?一切|不想醒来|从楼上跳|被困住|威胁要杀/.test(
      note,
    )
  )
    return 'safety'
  if (/欺负|欺凌|霸凌|性侵|骚扰|家暴|虐待|猥亵|威胁|打我|被打|不敢回家/.test(note) || a.impact === 'hurt')
    return 'protect'
  if (
    a.duration === 'weeks' ||
    a.impact === 'daily' ||
    a.impact === 'ask' ||
    /好几周|几个月|没法上学|无法上学|想找咨询/.test(note)
  )
    return 'professional'
  if (!a.duration && !a.impact) return 'open'
  return 'talk'
}
export function opening(a: Answers) {
  if (route(a) === 'protect')
    return '有人让我感到不安全。我想单独和你说说，请你先陪着我，帮我找到能保护我的人。'
  const start =
    [
      '学习上的压力有点大',
      '和同学相处不太顺利',
      '和家人相处有些困难',
      '心情有些低落',
      '睡得不太好',
      '对自己有些困惑',
    ][a.topic ?? -1] || '遇到了一些困扰'
  const when = a.duration === 'weeks' ? '这几周' : '最近'
  const ask =
    route(a) === 'professional'
      ? '我想找专业的人聊一聊，你能陪我一起约一次咨询吗？'
      : '你能找个安静的地方，先听我说一会儿吗？'
  return when + '我' + start + '。' + (a.impact === 'daily' ? '这已经影响到我的日常生活。' : '') + ask
}

export const places = [
  {
    city: '北京',
    name: '北京安定医院',
    unit: '儿童精神科',
    category: '儿少门诊',
    description: '设有儿童青少年心理咨询与治疗中心，提供儿童青少年情绪及行为问题相关服务。',
    how: '在“京通”小程序进入健康服务，选择预约挂号，向医院确认儿童青少年精神科初诊要求。',
    url: 'https://bjad.com.cn/Html/Departments/Main/Detail_3.html',
    booking: 'https://bjad.com.cn/Html/News/Articles/5068.html',
  },
  {
    city: '上海',
    name: '上海市精神卫生中心',
    unit: '儿少科',
    category: '儿少门诊',
    description: '可咨询学习压力、同伴关系、亲子沟通、睡眠与情绪方面的困扰。',
    how: '查看官方预约流程，选择儿少科并核对院区。',
    url: 'https://www.smhc.org.cn/lczl/tsks/esk.htm',
    booking: 'https://www.smhc.org.cn/jzzn/yylc.htm',
  },
  {
    city: '上海',
    name: '上海市心理咨询与治疗中心',
    unit: '心理咨询门诊',
    category: '心理咨询',
    description: '上海市精神卫生中心的心理咨询与治疗门诊，涉及学习、人际与家庭问题。',
    how: '通过医院预约流程查找心理咨询门诊，先确认所选门诊接待你的年龄段。',
    url: 'https://www.smhc.org.cn/lczl/tsks/xlzxmz.htm',
    booking: 'https://www.smhc.org.cn/jzzn/yylc.htm',
  },
  {
    city: '广州',
    name: '广州市中小学生阳光成长中心',
    unit: '中小学生心理辅导',
    category: '心理咨询',
    description: '为广州中小学生及家长提供心理咨询和面谈支持。',
    how: '查看市政府发布的面询说明，可请学校心理老师帮忙确认预约方式及开放时间。',
    url: 'https://www.gz.gov.cn/zwfw/zxfw/ggfw/content/post_11063323.html',
  },
  {
    city: '广州',
    name: '广州医科大学附属脑科医院',
    unit: '儿少专科',
    category: '儿少门诊',
    description: '设有儿童青少年心理评估和治疗中心。',
    how: '关注“广州医科大学附属脑科医院服务号”，在诊疗服务里查看预约挂号，向医院确认儿少专科初诊安排。',
    booking: 'https://www.gzbrain.cn/yydt/info_itemid_33133.html',
    url: 'https://jyj.gz.gov.cn/gk/zfxxgkml/qt/rddbjyhzxta/content/post_10966205.html',
  },
  {
    city: '深圳',
    name: '深圳市康宁医院',
    unit: '儿少精神科',
    category: '儿少门诊',
    description: '面向未满 18 岁儿童青少年，提供心理评估、咨询及诊疗服务。',
    how: '根据医院官网指引，通过医院微信公众号或健康160核对儿少精神科门诊院区和预约要求。',
    booking: 'https://www.szknyy.com/jy/ylfw/jyzn/content/post_940483.html',
    url: 'https://www.szknyy.com/gz/ylfw/ksdh/lhfy/zdzk/esjsk/ksjj/content/post_976652.html',
  },
  {
    city: '深圳',
    name: '南山区青少年心理健康服务',
    unit: '南山共青团',
    category: '心理咨询',
    description: '南山区面向青少年的服务，提供线下咨询师预约渠道。',
    how: '查看区政府发布的线下咨询预约说明，若想和真人谈，请明确提出预约线下咨询师。',
    url: 'https://www.sz.gov.cn/cn/xxgk/zfxxgj/gqdt/content/post_11955620.html',
  },
  ...regional,
]
export const cities = [...new Set(places.map((p) => p.city))]
export function findPlaces(city: string, query = '') {
  return places.filter(
    (p) =>
      (city === '全部' || city === p.city) &&
      [p.name, p.unit, p.category, p.city, p.description].join('').includes(query.trim()),
  )
}
const nimh = 'https://www.nimh.nih.gov/health/publications/children-and-mental-health'
const unicef = 'https://www.unicef.org/stories/how-to-stop-cyberbullying'
export const guides = [
  {
    id: 'help',
    title: '什么时候可以找心理咨询？',
    terms: '咨询 心理 难过 睡不着 情绪 学习 上学 失眠 焦虑 压力',
    facts: [
      '只要想找人谈谈，就可以开口，不用等到撑不住。',
      '如果难受持续了几周、让你很苦恼，或影响上学、家庭生活和交友，可以请可信赖的成年人陪你找专业人员。',
      '你可以从学校心理老师或医生开始，告诉对方最近有哪些变化。',
    ],
    source: '美国国家心理健康研究所 · 儿童心理健康',
    url: nimh,
  },
  {
    id: 'talk',
    title: '不方便和家里说，还能找谁？',
    terms: '父母 爸妈 家人 开口 老师 家长 不敢 家庭 害怕',
    facts: [
      '可以找你信任的老师、亲戚或其他能保护你的成年人。',
      '如果让你不安的人就在家里，优先找家庭之外的安全成年人。',
      '可以把想说的写下来给对方看。如果第一个人没有认真听，再找另一个人。',
    ],
    source: '联合国儿童基金会 · 寻求可信成人的帮助',
    url: unicef,
  },
  {
    id: 'bully',
    title: '被同学欺负了，怎么求助？',
    terms: '霸凌 欺凌 欺负 同学 同伴 排挤 嘲笑 网络 骚扰',
    facts: [
      '被欺负不是你的错。请尽快告诉能保护你的老师、学校心理老师或其他可信成年人。',
      '如果发生在网上，安全的情况下可以保留消息或截图，请可信成年人帮你举报和屏蔽。',
      '如果正受到威胁，先去能获得帮助的安全地点，联系当地紧急服务。',
    ],
    source: '联合国儿童基金会 · 应对网络欺凌',
    url: unicef,
  },
  {
    id: 'first',
    title: '第一次去咨询，要提前准备什么？',
    terms: '医院 预约 挂号 怎么说 第一次 准备 咨询师 陪同 隐私 保密',
    facts: [
      '可以先记下最近遇到的事、持续了多久、对日常生活有什么影响。',
      '预约前可以问机构是否接待你的年龄段、是否需要监护人陪同、费用和所需证件。',
      '开始时可以问对方哪些内容会保密、什么情况需要通知其他人。不确定的事可以直接说还没想好。',
    ],
    source: '美国国家心理健康研究所 · 就诊沟通与评估',
    url: nimh,
  },
]
export type Guide = (typeof guides)[number]
export function searchGuide(input: string) {
  if (route({ note: input }) === 'safety') return []
  const q = input.trim()
  if (!q) return guides
  return guides
    .map((g) => ({
      g,
      score:
        (g.title.includes(q) ? 10 : 0) +
        g.terms.split(' ').filter((t) => q.includes(t) || t.includes(q)).length,
    }))
    .filter((x) => x.score)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.g)
}
export function chooseBlocks(g: Guide, raw: unknown) {
  const r = raw as { ids: number[] }
  if (
    !r ||
    Object.keys(r).length !== 1 ||
    !Array.isArray(r.ids) ||
    !r.ids.length ||
    r.ids.length > 2 ||
    new Set(r.ids).size !== r.ids.length ||
    r.ids.some((i) => !Number.isInteger(i) || i < 0 || i >= g.facts.length)
  )
    throw Error('invalid evidence')
  return r.ids.map((i) => g.facts[i])
}
