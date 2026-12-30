// Fixed routing keeps raw journal text out of agent inputs, tool calls and traces.
class PrivateRouter {
  async chat(messages) {
    if (messages.at(-1).role === 'tool') return { role: 'assistant', content: 'finished' }
    return {
      role: 'assistant',
      content: '',
      tool_calls: [
        {
          id: 'request',
          type: 'function',
          function: {
            name: messages.at(-1).content === 'guide' ? 'find-guide' : 'read-entry',
            arguments: '{}',
          },
        },
      ],
    }
  }
}
class DiscardStore {
  async load() {
    return null
  }
  async save() {}
}
module.exports = {
  ai: {
    store: { memory: { use: DiscardStore }, trace: { use: DiscardStore, maxRetained: 0 } },
    access: () => null,
    llm: { default: 'private', models: { private: { use: PrivateRouter } } },
  },
}
