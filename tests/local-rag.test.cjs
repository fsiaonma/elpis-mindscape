const test = require('node:test')
const assert = require('node:assert/strict')
const { library, brief, evidenceFor } = require('../dist/domain/evidence')
const { cities, places } = require('../dist/domain/youth')
const { slipOptions, buildSlip, rankPlaces } = require('../dist/domain/bridge')
const { guideProvider, provider } = require('../dist/modules/mind/model')
test('local guide is independent from journal and never silently changes providers', () => {
  process.env.MINDSCAPE_GUIDE_PROVIDER = 'local'
  assert.equal(guideProvider()?.remote, false)
  assert.equal(provider(), undefined)
  process.env.MINDSCAPE_GUIDE_PROVIDER = 'off'
  assert.equal(guideProvider(), undefined)
})
test('every topic has related public passages and safe synthetic queries match', () => {
  assert.ok(library.length >= 23)
  assert.equal(new Set(library.map((g) => g.id)).size, library.length)
  for (const g of library) {
    const docs = evidenceFor(g.id)
    assert.ok(docs.every((e) => e.url.startsWith('https://') && e.source))
    assert.ok(new Set(docs.map((d) => d.id)).size >= 2, g.id)
  }
  assert.equal(brief('一想到上学就害怕，不敢去学校')[0].id, 'school')
  assert.equal(brief('朋友心情不好，我能怎样帮朋友')[0].id, 'friend')
  assert.equal(brief('手机刷个不停，停不下来')[0].id, 'phone')
})
test('more cities, services filtered before recommendations, optional citation cannot be forged', () => {
  assert.ok(cities.length >= 12 && places.length >= 16)
  assert.equal(new Set(places.map((p) => p.name + p.unit)).size, places.length)
  assert.equal(rankPlaces('南京', '', {}, null, '心理咨询')[0].category, '心理咨询')
  assert.equal(rankPlaces('南京', '', {}, null, '儿少门诊').length, 0)
  const e = evidenceFor('school')[0]
  const opts = slipOptions({}, null, e.text)
  assert.ok(opts.reading.includes(e.source))
  assert.doesNotMatch(buildSlip(places[0], opts, {}), /参考资料/)
  assert.ok(buildSlip(places[0], opts, { reading: opts.reading }).includes(e.text))
  assert.throws(() => buildSlip(places[0], opts, { reading: '伪造资料' }))
  assert.equal(slipOptions({}, null, '未审查文字').reading, undefined)
})
