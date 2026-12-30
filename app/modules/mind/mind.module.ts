import { supportTopics } from '../../domain/care'
import { assess } from '../../domain/safeguard'
import { clues, type Clue } from '../../domain/follow'
import { localScope, remoteScope, moods } from '../../domain/keepsake'
import { cloudHost, cloudModel, cloudScope } from '../../domain/cloud'
import { configured, type CloudResult } from './cloud'
import { chatHost, chatModel, type Generation } from '../../domain/generation'
import { guard } from '../../domain/dialogue'
import { Module, Controller, Post, Req, Res, ForbiddenException, Header } from '@nestjs/common'
import { ModuleRef } from '@nestjs/core'
import type { Request, Response } from 'express'
import { LangGraphOrchestratorService } from '@fsiaonma/elpis/nest'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { library as guides } from '../../domain/evidence'
import { examples, danger, type Fields } from '../../domain/journal'
import { provider, guideProvider, type Grant } from './model'

const dialogPacket = (scope: typeof localScope | typeof remoteScope) =>
  z.strictObject({
    ...(scope === localScope ? { support: z.enum(supportTopics).optional() } : {}),
    follow: z
      .strictObject({
        scope: z.literal(scope === localScope ? 'local' : 'cloud'),
        stage: z.number().int().min(0).max(3),
        state: z.enum(['marked', 'partial', 'clear']),
        impact: z.enum(['unknown', 'some', 'significant']),
        topics: z
          .array(
            z.strictObject({
              key: z.enum(Object.keys(clues) as [Clue, ...Clue[]]),
              often: z.boolean(),
            }),
          )
          .max(2),
      })
      .optional(),
    past: z
      .strictObject({
        scope: z.literal(scope),
        items: z
          .array(
            z.strictObject({
              text: z.string().trim().min(1).max(180),
              age: z.number().int().min(0).max(36525),
              feelings: z.array(z.string().refine((s) => moods.includes(s))).max(2),
            }),
          )
          .min(1)
          .max(3),
      })
      .optional(),
    lines: z.array(z.string().trim().min(1).max(360)).max(4),
    replies: z.array(z.string().trim().min(1).max(360)).max(3),
    opening: z.string().min(1).max(150),
    earlier: z.array(z.string().trim().min(1).max(112)).max(4).optional(),
  })
const requests = z.discriminatedUnion('mode', [
  z.strictObject({ mode: z.literal('sample') }),
  z.strictObject({
    mode: z.literal('dialogue'),
    consent: z.literal(true),
    host: z.literal(chatHost),
    packet: dialogPacket(localScope),
  }),
  z.strictObject({
    mode: z.literal('cloud'),
    host: z.literal(cloudHost),
    consent: z.literal(true),
    model: z.literal(cloudModel),
    scope: z.literal(cloudScope),
    packet: dialogPacket(remoteScope),
  }),
  z.strictObject({
    mode: z.literal('guide'),
    consent: z.literal(true),
    host: z.string(),
    id: z.string().refine((id) => guides.some((g) => g.id === id)),
  }),
  z.strictObject({
    mode: z.literal('model'),
    consent: z.literal(true),
    host: z.string(),
    text: z.string().trim().min(1).max(1600),
  }),
])
function local(req: Request) {
  const host = req.headers.host
  if (
    !['localhost:' + process.env.PORT, '127.0.0.1:' + process.env.PORT].includes(host || '') ||
    req.headers.origin !== 'http://' + host
  )
    throw new ForbiddenException()
}
@Controller('api/mind')
class MindController {
  constructor(private readonly ref: ModuleRef) {}
  private tickets = new Map<string, { token: string; expiry: number }>()
  @Post('session')
  @Header('Cache-Control', 'no-store')
  session(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    local(req)
    for (const [id, v] of this.tickets)
      if (v.expiry < Date.now() || this.tickets.size >= 256) this.tickets.delete(id)
    const id = randomUUID(),
      token = randomUUID()
    this.tickets.set(id, { token, expiry: Date.now() + 120000 })
    res.cookie('mind_session', id, {
      sameSite: 'strict',
      httpOnly: true,
      path: '/api/mind',
      maxAge: 120000,
    })
    const guide = guideProvider()
    return {
      token,
      cloud: configured() ? { host: cloudHost, model: cloudModel } : null,
      host: provider()?.host ?? null,
      guide: guide ? { host: guide.host, remote: guide.remote, model: guide.model } : null,
    }
  }
  @Post('reflect')
  @Header('Cache-Control', 'no-store')
  async reflect(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    local(req)
    const id = req.headers.cookie?.match(/(?:^|;\s*)mind_session=([^;]+)/)?.[1] ?? ''
    const ticket = this.tickets.get(id)
    if (!ticket || ticket.expiry < Date.now() || ticket.token !== req.headers['x-mind-token'])
      throw new ForbiddenException()
    this.tickets.delete(id)
    const parsed = requests.safeParse(req.body)
    if (!parsed.success) throw new ForbiddenException()
    const v = parsed.data
    if (v.mode === 'dialogue' || v.mode === 'cloud') {
      if (
        [
          ...(v.packet.past?.items || []).map((i) => i.text),
          ...(v.packet.earlier || []),
          ...v.packet.lines,
        ].some((line) => guard(line) === 'safety' || assess(line) === 'urgent')
      )
        return { error: 'stop' }
      if (
        [
          ...(v.packet.past?.items || []).map((i) => i.text),
          ...(v.packet.earlier || []),
          ...v.packet.lines,
        ].some((line) => guard(line) === 'protect')
      )
        return { error: 'protect' }
      if (v.mode === 'cloud' && !configured()) return { error: 'missing' }
    }
    if (v.mode !== 'sample' && v.mode !== 'dialogue' && v.mode !== 'cloud') {
      if (v.mode === 'model' && danger(v.text)) return { error: 'stop' }
      const cfg = v.mode === 'guide' ? guideProvider() : provider()
      if (!cfg) return { error: 'missing' }
      if (cfg.host !== v.host) throw new ForbiddenException()
    }
    if (v.mode === 'guide' || v.mode === 'dialogue' || v.mode === 'cloud') {
      let cloud: CloudResult | undefined
      let generation: Generation | undefined
      let facts: string[] | undefined
      let available = true
      const abort = new AbortController()
      res.once('close', () => abort.abort())
      try {
        const runtime = this.ref.get(LangGraphOrchestratorService, {
          strict: false,
        })
        await runtime.run('guide', 'guide', {
          context: {
            takeGuide: () => {
              if (!available) return
              available = false
              if (v.mode === 'cloud')
                return {
                  packet: v.packet,
                  grant: {
                    host: v.host,
                    model: v.model,
                    scope: v.scope,
                    consent: v.consent,
                  },
                  send: (value: CloudResult) => {
                    cloud = value
                  },
                }
              if (v.mode === 'dialogue')
                return {
                  packet: v.packet,
                  send: (value: Generation) => {
                    generation = value
                  },
                }
              return {
                id: v.id,
                send: (value: string[]) => {
                  facts = value
                },
              }
            },
          },
          signal: abort.signal,
          access: {
            scope: id,
            authorize: (a) =>
              'agent' in a &&
              a.agent === 'guide' &&
              (a.type === 'run' || (a.type === 'skill' && a.name === 'find-guide')),
          },
        })
      } catch {
        return { error: 'retry' }
      }
      if (v.mode === 'cloud') {
        if (!cloud) return { error: 'retry' }
        if ('stop' in cloud) return { error: cloud.stop === 'safety' ? 'stop' : 'protect' }
        return { ...cloud, model: cloudModel }
      }
      if (v.mode === 'dialogue') return generation ? { generation, model: chatModel } : { error: 'retry' }
      return facts ? { facts, model: guideProvider()?.model } : { error: 'retry' }
    }
    let fields: Fields | undefined
    let grant: Grant | undefined = {
      mode: v.mode,
      consent: v.mode === 'model',
      text: v.mode === 'model' ? v.text : examples[0],
      send: (f) => {
        fields = f
      },
    }
    const abort = new AbortController()
    res.once('close', () => abort.abort())
    try {
      const runtime = this.ref.get(LangGraphOrchestratorService, {
        strict: false,
      })
      await runtime.run('mind', 'extract', {
        context: {
          take: () => {
            const g = grant
            grant = undefined
            return g
          },
        },
        signal: abort.signal,
        access: {
          scope: id,
          authorize: (a) =>
            'agent' in a &&
            a.agent === 'mind' &&
            (a.type === 'run' || (a.type === 'skill' && a.name === 'read-entry')),
        },
      })
    } catch {
      return { error: 'retry' }
    }
    return fields ? { fields } : { error: 'retry' }
  }
}
@Module({ controllers: [MindController] })
export class MindModule {}
