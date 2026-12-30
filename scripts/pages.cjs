// Only allowlisted site files and the compiled youth frontend may enter Pages.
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
  'icon.svg',
  'favicon.png',
  'favicon.ico',
  'apple-touch-icon.png',
])
  publish('site/' + file, file)
for (const art of ['morning', 'morning-tall']) publish('app/pages/art/' + art + '.webp', art + '.webp')
for (const screen of ['care', 'invitation', 'notes-timeline', 'places'])
  publish('sdd/youth/screenshots/mobile-' + screen + '.png', screen + '.png')

async function buildDemo() {
  const { build } = await import('vite')
  const { default: vue } = await import('@vitejs/plugin-vue')
  await build({
    root: join(root, 'site/demo'),
    base: './',
    configFile: false,
    publicDir: false,
    envDir: false,
    plugins: [
      vue(),
      {
        name: 'verify-public-demo',
        generateBundle() {
          const files = [...this.getModuleIds()]
          for (const source of ['app/pages/Youth.vue', 'site/demo/api.ts']) {
            if (!files.includes(join(root, source))) this.error('Missing public entry: ' + source)
          }
          if (files.includes(join(root, 'app/pages/api.ts'))) this.error('Real model transport in demo')
        },
      },
    ],
    resolve: { alias: [{ find: /^\.\/api\.ts$/, replacement: join(root, 'site/demo/api.ts') }] },
    build: { outDir: join(out, 'demo'), emptyOutDir: true, modulePreload: false },
  })
}
buildDemo().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
