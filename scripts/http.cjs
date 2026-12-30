const assert = require('node:assert/strict')
const md5 = require('md5')
const origin = 'http://127.0.0.1:' + (process.env.PORT || 8043)
async function post(path, body, extra = {}) {
  const t = Date.now().toString()
  const r = await fetch(origin + '/api/' + path, {
    method: 'POST',
    headers: {
      origin,
      s_sign: md5('klx05hb3n1c9ujp8uhxbs2ikkiowp212_' + t),
      s_t: t,
      'Content-Type': 'application/json',
      ...extra,
    },
    body: JSON.stringify(body),
  })
  return { cookie: r.headers.get('set-cookie')?.split(';')[0], status: r.status, data: await r.json() }
}
async function session() {
  const result = await post('mind/session', {})
  assert.ok(result.data.token)
  return { cookie: result.cookie, 'x-mind-token': result.data.token }
}
async function check() {
  const body = { mode: 'sample' }
  const a = await session(),
    b = await session()
  for (const headers of [{}, { ...a, cookie: b.cookie }, { ...a, origin: 'https://example.invalid' }]) {
    assert.equal((await post('mind/reflect', body, headers)).status, 403)
  }
  assert.equal((await post('mind/reflect', { mode: 'model', text: '合成', consent: false }, b)).status, 403)
  assert.equal(
    (
      await post(
        'mind/reflect',
        { mode: 'model', text: '我现在准备跳楼', consent: true, host: 'example.invalid' },
        await session(),
      )
    ).data.error,
    'stop',
  )
  const answer = await post('mind/reflect', body, a)
  assert.equal(answer.data.fields?.event, '同事临时让我改方案', JSON.stringify(answer.data))
  assert.equal((await post('mind/reflect', body, a)).status, 403)
  assert.equal((await post('ai/agent/run', { agent: 'mind', input: 'extract' })).data.code, 40301)
  console.log(
    'PASS session isolation, origin, consent, signed Elpis agent + skill, replay and built-in API denial',
  )
}
module.exports = { check, session, post }
if (require.main === module) check()
