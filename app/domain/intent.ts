import { cities } from './youth'
import { guard } from './dialogue'
import type { Instrument } from './bridge'
type Path =
  | { type: 'screen'; form?: Instrument }
  | { type: 'guide'; query: string }
  | { type: 'places'; city: string; kind: string }

// Navigation commands stay local. Ordinary sentences continue to the conversation.
export function intent(raw: string): Path | null {
  if (raw.length > 36 || guard(raw) !== 'ok') return null
  const t = raw
    .normalize('NFKC')
    .trim()
    .replace(/\s/g, '')
    .replace(/[吧呀啊。.!?]+$/, '')
    .replace(/^(?:请)?(?:我?想要?|我要|能不能|可以)?(?:帮我|给我)?/, '')
  const form =
    t.match(
      /^(?:做|打开|开始|填写|测|试试|来)?(?:一份|一下|一个|个|份)?(?:专业|心理)?(焦虑|担心|情绪|心情|抑郁|GAD-?7|PHQ-?[29])?(?:自测|测评|量表|问卷|测试)$/i,
    ) ?? t.match(/^(?:做|打开|开始)?(GAD-?7|PHQ-?[29])$/i)
  if (form)
    return form[1]
      ? {
          type: 'screen',
          form: /焦虑|担心|GAD/i.test(form[1]) ? 'gad' : /PHQ-?2/i.test(form[1]) ? 'phq' : 'phq9',
        }
      : { type: 'screen' }
  const guide = t.match(
    /^(?:打开|查找?|搜|搜索|看看|看)(?:一下)?(睡眠|失眠|考试|同伴关系|焦虑|求助|亲子沟通|心理咨询)?的?指南$/,
  )
  if (guide) return { type: 'guide', query: guide[1] === '求助' ? '' : guide[1] || '' }
  const service = t.match(
    /^(?:查找?|找|看看|打开|搜索)(?:一下|一找)?([\u4e00-\u9fff]{2,4}?)??市?的?(?:青少年)?(心理咨询机构|咨询机构|心理咨询中心|儿少门诊|心理门诊|心理医院|咨询服务)$/,
  )
  if (!service) return null
  const city = service[1]?.replace(/市$/, '')
  if (city && /不|别|没|怕|我|他|她|拒|问|想|担心|是否/.test(city)) return null
  return {
    type: 'places',
    city: !city || /^(附近|本地|周边)$/.test(city) ? '全部' : cities.includes(city) ? city : '其他地区',
    kind: /门诊|医院/.test(service[2]) ? '儿少门诊' : '心理咨询',
  }
}
