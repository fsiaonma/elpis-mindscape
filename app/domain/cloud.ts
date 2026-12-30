import { excerpts, section, freshTopic } from './continuity'
import { privateText, type Turn } from './dialogue'
import type { Conversation } from './generation'

export const cloudHost = 'open.bigmodel.cn'
export const cloudModel = 'glm-4.7-flash'
export const cloudScope = 'mindscape-current-chat-v2'
export type CloudGrant = { host: string; model: string; scope: string; consent: boolean }

export function cloudMask(s: string) {
  return privateText(
    s
      .normalize('NFKC')
      .replace(
        /(?:我的名字是|我的姓名是|真名叫|我叫|姓名|学校名字|学校是|家庭住址|住址|地址|微信号?|QQ号?|手机号|学号|身份证号?|班级)[:为是叫\s]*[^,。!?;\n]{1,48}/gi,
        '…',
      )
      .replace(/(?:我家住在?|我住在|住在)[^,。!?;\n]{1,32}/g, '…')
      .replace(
        /[\w.+-]+@[\w.-]+|https?:\/\/\S+|(?:\d[\s-]*){5,}|[零〇一二三四五六七八九幺]{7,}|[A-Za-z0-9_-]{18,}/gi,
        '…',
      )
      .replace(/[^,。!?;\s]{2,15}(?:高中|中学|小学|大学|学校)\d{0,2}年级\d{0,2}班/g, '…')
      .replace(
        /(?:杭州|天津|济南|大连|合肥|南昌|福州|沈阳|昆明|哈尔滨|宁波|珠海|青岛|长春|太原|南宁|兰州|贵阳|石家庄|海口|拉萨|乌鲁木齐)市?/g,
        '当地',
      ),
  ).replaceAll('...', '…')
}
export function cloudPacket(opening: string, turns: Turn[], current: string, start: number): Conversation {
  const from = section(turns, current, start)
  const allowed = turns.slice(from).filter((t) => t.remote && t.ai && !t.care && !t.privateTurn)
  const past = allowed.slice(-3)
  const lines = [...past.map((t) => t.text), current].map(cloudMask)
  const earlier = excerpts(
    allowed.slice(0, -3).map((t) => cloudMask(t.text)),
    lines,
  )
  return {
    opening: from === 0 && !freshTopic.test(current) ? cloudMask(opening) : '从你现在想说的地方开始。',
    lines,
    ...(earlier.length ? { earlier } : {}),
    replies: past.map((t) => cloudMask(t.reply.phrase)),
  }
}
