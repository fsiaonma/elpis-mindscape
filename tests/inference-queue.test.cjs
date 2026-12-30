const { test } = require('node:test')
const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const processes = require('node:child_process')

test('a stopped queued request releases capacity before a busy worker finishes', async (t) => {
  const children = []
  t.mock.method(processes, 'fork', () => {
    const child = new EventEmitter()
    child.kill = () => {
      child.killed = true
    }
    children.push(child)
    return child
  })
  const { localInference } = require('../dist/modules/mind/local')
  const tasks = Array.from({ length: 5 }, () => new AbortController())
  const request = (i) => localInference('school', tasks[i].signal)
  const jobs = [0, 1, 2, 3].map(request)
  await assert.rejects(request(4), /busy/)
  assert.equal(children.length, 1)
  tasks[2].abort()
  const cancelled = assert.rejects(jobs[2], /cancelled/)
  jobs[4] = request(4)
  for (const [index, n] of [0, 1, 3, 4].entries()) {
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(children.length, index + 1)
    children[index].emit('message', n)
    assert.equal(await jobs[n], n)
  }
  await cancelled
})
