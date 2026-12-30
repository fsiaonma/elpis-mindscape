import type { Conversation } from '../../domain/generation'
import { fork, type ChildProcess } from 'node:child_process'
import { join } from 'node:path'

// Only model weights stay warm. Each turn uses a new, disposable inference context.
// Allow up to four active or pending turns (including fast retries) and serialize native GPU work on a single Mac.
let warm: ChildProcess | undefined
let idle: NodeJS.Timeout | undefined
let tail = Promise.resolve()
const pending = new Set<symbol>()
function release(child: ChildProcess) {
  if (warm === child) {
    warm = undefined
    clearTimeout(idle)
  }
  if (child.exitCode == null && !child.killed) child.kill('SIGKILL')
}
function start(id: string, signal: AbortSignal, packet?: Conversation) {
  if (signal.aborted) throw Error('cancelled')
  const chat = id === '@dialogue'
  if (chat !== !!packet) throw Error('invalid')
  if (chat) clearTimeout(idle)
  const child =
    (chat && warm?.connected ? warm : undefined) ??
    fork(join(process.cwd(), 'scripts/local-rag.mjs'), [id], {
      silent: true,
      execArgv: [],
      env: { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR },
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    })
  if (chat) warm = child
  return new Promise<unknown>((resolve, reject) => {
    function cleanup() {
      signal.removeEventListener('abort', fail)
      child.off('error', fail)
      child.off('close', fail)
      child.off('message', receive)
    }
    function fail() {
      cleanup()
      release(child)
      reject(Error('inference'))
    }
    function receive(result: unknown) {
      cleanup()
      if (chat) idle = setTimeout(() => release(child), 90000)
      resolve(result)
    }
    signal.addEventListener('abort', fail, { once: true })
    child.once('message', receive)
    child.once('close', fail)
    child.once('error', fail)
    if (packet)
      child.send(packet, (err) => {
        if (err) fail()
      })
  })
}
export function localInference(id: string, signal: AbortSignal, packet?: Conversation) {
  if (pending.size >= 4 || signal.aborted) return Promise.reject(Error('busy'))
  const slot = Symbol()
  pending.add(slot)
  const remove = () => {
    pending.delete(slot)
  }
  // A cancelled turn waiting behind another tab must free its slot immediately.
  signal.addEventListener('abort', remove, { once: true })
  const job = tail
    .then(async () => {
      try {
        return await start(id, signal, packet)
      } catch {
        if (!packet || signal.aborted) throw Error('cancelled')
        // A worker can disconnect as an idle timeout or a cancellation closes its pipe.
        return start(id, signal, packet)
      }
    })
    .finally(() => {
      remove()
      signal.removeEventListener('abort', remove)
    })
  tail = job.then(
    () => {},
    () => {},
  )
  return job
}
