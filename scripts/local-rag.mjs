// Isolated model worker. Conversation text only arrives via IPC.
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { getLlama, LlamaCompletion, LlamaText, SpecialTokensText } from 'node-llama-cpp'
import docs from '../dist/domain/evidence.js'
import { generate } from './generate.mjs'
import { once } from 'node:events'

async function run(id) {
  const g = docs.library.find((x) => x.id === id)
  let packet = id === '@dialogue' && process.send ? once(process, 'message') : null
  if (!g && !packet) throw Error('unknown')
  const list = docs.evidenceFor(id)
  const modelPath = fileURLToPath(
    new URL(packet ? '../data/models/qwen35-4b.gguf' : '../data/models/qwen3.gguf', import.meta.url),
  )
  const digest = createHash('sha256')
  for await (const part of createReadStream(modelPath)) digest.update(part)
  if (
    digest.digest('hex') !==
    (packet
      ? '00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4'
      : '9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031')
  )
    throw Error('integrity')
  const llama = await getLlama({ build: 'never', gpu: 'auto' })
  const model = await llama.loadModel({ modelPath })
  if (packet) {
    async function respond([input]) {
      const ctx = await model.createContext({ contextSize: 6144, threads: 4 })
      try {
        const session = new LlamaCompletion({ contextSequence: ctx.getSequence() })
        return await generate(llama, session, input)
      } finally {
        await ctx.dispose()
      }
    }
    let request = packet
    packet = null
    while (process.connected) {
      const result = await respond(await request).catch(() => null)
      request = once(process, 'message')
      process.send(result)
    }
    process.exit(0)
  }
  const context = await model.createContext({ contextSize: 2048, threads: 4 })
  const session = new LlamaCompletion({ contextSequence: context.getSequence() })
  // The decoding grammar permits only a primary passage and one different, supporting passage.
  const pairs = list.flatMap((p, i) =>
    p.id === id ? list.flatMap((q, j) => (j !== i ? ['"' + i + ',' + j + '"'] : [])) : [],
  )
  const grammar = await llama.createGrammar({ grammar: 'root ::= ' + pairs.join(' | ') })
  const prompt = LlamaText(
    new SpecialTokensText('<|im_start|>system\n'),
    '你是青少年求助资料的编辑。选出最直接回答问题的段落，再选一段能帮助采取下一步行动的资料。输出两个段落编号，用英文逗号分隔。',
    new SpecialTokensText('<|im_end|>\n<|im_start|>user\n'),
    '问题：' + g.title + '\n候选：\n' + list.map((e, i) => i + '：' + e.text).join('\n') + '\n/no_think',
    new SpecialTokensText('<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n'),
  )
  const text = await session.generateCompletion(prompt, { grammar, maxTokens: 8, temperature: 0 })
  if (!/^\d+,\d+$/.test(text)) throw Error('format')
  const answer = { ids: text.split(',').map(Number) }
  docs.checkedEvidence(list, answer)
  return answer
}
if (process.send) process.once('disconnect', () => process.exit(0))
try {
  const result = await run(process.argv[2])
  if (process.send) process.send(result, () => process.exit(0))
  else {
    console.log('Qwen3-0.6B Q8_0', result)
    process.exit(0)
  }
} catch (e) {
  if (!process.send) console.error(e.message)
  process.exit(1)
}
