import type { SkillDefinition } from '@fsiaonma/elpis'
import { readEntry, type Grant } from '../modules/mind/model'
const skill: SkillDefinition = {
  name: 'read-entry',
  description: '从当次授权材料提取逐字片段',
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  capability: { definition: require('../../elpis.capabilities.json')[0], revision: 'mind-v1' },
  async execute(input, ctx) {
    const take = ctx.context?.take as (() => Grant | undefined) | undefined
    if (
      ctx.agentName !== 'mind' ||
      typeof take !== 'function' ||
      !input ||
      typeof input !== 'object' ||
      Object.keys(input).length
    )
      throw Error('denied')
    const grant = take()
    if (!grant) throw Error('denied')
    // Only a fixed status ever goes back through the orchestrator.
    try {
      grant.send(await readEntry(grant, ctx.signal))
      return { ok: true }
    } catch {
      return { ok: false }
    }
  },
}
export default skill
