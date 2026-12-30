// Build the public site without installing the app, model or any server dependencies.
const fs = require('node:fs')
const { join } = require('node:path')
const root = join(__dirname, '..')
const out = join(root, 'dist/pages')
fs.rmSync(out, { recursive: true, force: true })
function publish(from, to) {
  const file = join(root, from)
  if (!fs.lstatSync(file).isFile()) throw Error('Not a static file: ' + from)
  fs.mkdirSync(join(out, to, '..'), { recursive: true })
  fs.copyFileSync(file, join(out, to))
}
for (const file of [
  'index.html',
  'style.css',
  'home.js',
  'locale.js',
  'demo/index.html',
  'demo/demo.js',
  'demo/demo.css',
  'icon.svg',
  'favicon.png',
  'favicon.ico',
  'apple-touch-icon.png',
])
  publish('site/' + file, file)
for (const art of ['morning', 'morning-tall']) publish('app/pages/art/' + art + '.webp', art + '.webp')
for (const screen of ['care', 'invitation', 'notes-timeline', 'places'])
  publish('sdd/youth/screenshots/mobile-' + screen + '.png', screen + '.png')

// Use the same standalone safety rules as the local app. Node 22.12 can fall
// back to the project's installed TypeScript compiler.
const rules = fs.readFileSync(join(root, 'app/domain/safeguard.ts'), 'utf8')
const { stripTypeScriptTypes } = require('node:module')
const js = stripTypeScriptTypes
  ? stripTypeScriptTypes(rules)
  : require('typescript').transpileModule(rules, { compilerOptions: { module: 'ESNext', target: 'ES2022' } })
      .outputText
fs.writeFileSync(join(out, 'demo/safeguard.js'), js)
