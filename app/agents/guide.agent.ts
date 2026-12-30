import type { AgentDefinition } from '@fsiaonma/elpis'
export default {
  name: 'guide',
  prompt: '仅对已授权的本机或云端对话或公开指南执行一次 find-guide。',
  skills: ['find-guide'],
  tools: [],
} satisfies AgentDefinition
