// Only build this journal entry. The published local dev plugin hardcodes 9002.
const { join, dirname } = require('node:path')
const fs = require('node:fs')
const pkg = dirname(require.resolve('@fsiaonma/elpis'))
const { allEntries } = require(join(pkg, 'app/vite/config/vite.base.js'))
for (const entry in allEntries) if (entry !== 'entry.mind') delete allEntries[entry]
process.on('beforeExit', () => {
  if (process.exitCode) return
  const tpl = fs.readFileSync('app/public/dist/entry.mind.tpl', 'utf8')
  const assets = tpl.match(
    /<link rel="stylesheet" href="\/dist\/[^>]+>|<script type="module" src="\/dist\/[^>]+><\/script>/g,
  )
  if (!assets?.some((s) => s.startsWith('<script'))) throw Error('Missing page')
  for (const name of ['icon.svg', 'apple-touch-icon.png', 'favicon.png', 'favicon.ico']) {
    fs.copyFileSync(join('site', name), join('app/public', name))
  }
  const html =
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>心屿 · 青少年心理支持</title><link rel="icon" type="image/png" sizes="32x32" href="/favicon.png"><link rel="icon" type="image/svg+xml" sizes="any" href="/icon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#fff9ef">' +
    assets.join('\n') +
    '</head><body><div id="root"></div></body></html>'
  fs.writeFileSync('app/public/dist/entry.journal.tpl', html.replace('青少年心理支持', '咨询前的自我梳理'))
  for (const f of ['index.html', 'dist/entry.mind.tpl']) fs.writeFileSync('app/public/' + f, html)
})
require('@fsiaonma/elpis').frontendBuild('production')
