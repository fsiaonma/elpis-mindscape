import type { AgentDefinition } from '@fsiaonma/elpis'
export default {
  name: 'mind',
  prompt: '只调用一次 read-entry 处理已授权的当次材料。',
  skills: ['read-entry'],
  tools: [],
} satisfies AgentDefinition
