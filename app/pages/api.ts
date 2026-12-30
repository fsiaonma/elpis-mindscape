import md5 from 'md5'
export async function call(path: string, body: unknown, signal: AbortSignal, token = '') {
  const t = String(Date.now())
  const res = await fetch('/api/mind/' + path, {
    method: 'POST',
    signal,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      s_t: t,
      s_sign: md5('klx05hb3n1c9ujp8uhxbs2ikkiowp212_' + t),
      'x-mind-token': token,
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw Error('retry')
  return res.json()
}
