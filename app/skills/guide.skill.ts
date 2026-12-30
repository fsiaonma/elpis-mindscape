import { validateHistory } from '../domain/keepsake'
import type { CloudGrant } from '../domain/cloud'
import { cloudConversation, type CloudResult } from '../modules/mind/cloud'
import type { SkillDefinition } from '@fsiaonma/elpis'
import { localInference } from '../modules/mind/local'
import { guideProvider } from '../modules/mind/model'
import { library as guides, evidenceFor, checkedEvidence } from '../domain/evidence'

import { ground, checked, type Conversation, type Generation } from '../domain/generation'
type Request =
  | { id: string; send: (result: string[]) => void }
  | { packet: Conversation; send: (result: Generation) => void }
  | {
      packet: Conversation
      grant: CloudGrant
      send: (result: CloudResult) => void
    }
export async function converse(packet: Conversation, signal?: AbortSignal) {
  if (process.env.MINDSCAPE_GUIDE_PROVIDER === 'off') throw Error('disabled')
  if (packet.follow && packet.follow.scope !== 'local') throw Error('denied')
  if (packet.past) validateHistory(packet.past, false)
  ground(packet)
  const timeout = AbortSignal.timeout(55000)
  const stop = signal ? AbortSignal.any([timeout, signal]) : timeout
  const start = Date.now()
  let result = await localInference('@dialogue', stop, packet)
  // The isolated worker returns null if no continuation passes its checks.
  // One fresh local context is permitted within the same request deadline.
  if (result === null && !stop.aborted && Date.now() - start < 30000) {
    result = await localInference('@dialogue', stop, packet)
  }
  return checked(packet, result)
}
// The browser supplies an allowlisted document id only. Retrieve the actual facts here.
export async function summarize(id: string, signal?: AbortSignal) {
  const g = guides.find((item) => item.id === id)
  const cfg = guideProvider()
  if (!g || !cfg) throw Error('unavailable')
  const list = evidenceFor(id)
  const timeout = AbortSignal.timeout(cfg.remote ? 12000 : 30000)
  const stop = signal ? AbortSignal.any([timeout, signal]) : timeout
  if (!cfg.remote) {
    const answer = await localInference(id, stop)
    return checkedEvidence(list, answer).map((e) => e.text)
  }
  const reply = await fetch(cfg.url, {
    method: 'POST',
    redirect: 'error',
    signal: stop,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + cfg.key,
    },
    body: JSON.stringify({
      model: cfg.model,
      messages: [
        {
          role: 'system',
          content:
            '为公开求助指南的标准问题挑选一到三段最直接、可行动的资料。仅返回 JSON 对象，ids 为从零开始的不重复段落序号数组。不生成文字。',
        },
        {
          role: 'user',
          content: JSON.stringify({
            title: g.title,
            paragraphs: list.map((e) => e.text),
          }),
        },
      ],
      response_format: { type: 'json_object' },
      max_tokens: 90,
    }),
  })
  if (!reply.ok) throw Error('provider')
  const data = (await reply.json()) as {
    choices: { message: { content: string } }[]
  }
  return checkedEvidence(list, JSON.parse(data.choices[0].message.content)).map((e) => e.text)
}
export default {
  name: 'find-guide',
  description: '检索公开指南，为授权的本机或云端对话生成回应或返回核对过的段落',
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  capability: {
    definition: require('../../elpis.capabilities.json').find((c: { id: string }) => c.id === 'youth.guide'),
    revision: 'guide-v7',
  },
  async execute(input, ctx) {
    const take = ctx.context?.takeGuide as (() => Request | undefined) | undefined
    if (
      ctx.agentName !== 'guide' ||
      typeof take !== 'function' ||
      !input ||
      typeof input !== 'object' ||
      Object.keys(input).length
    )
      throw Error('denied')
    const req = take()
    if (!req) throw Error('denied')
    try {
      if ('grant' in req) req.send(await cloudConversation(req.packet, req.grant, ctx.signal))
      else if ('packet' in req) req.send(await converse(req.packet, ctx.signal))
      else req.send(await summarize(req.id, ctx.signal))
      return { ok: true }
    } catch {
      return { ok: false }
    }
  },
} satisfies SkillDefinition
