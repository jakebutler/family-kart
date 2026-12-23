// Offline Apple silicon package. Only named build products, production modules,
// runtime, notices and blank worksheets are staged. Never copy the project root.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import {
  chmod,
  copyFile,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const out = path.resolve(
  process.env.KART_OUTPUT || path.join(root, '../output'),
)
const sheets = path.resolve(
  process.env.KART_TEST_DIR || path.join(root, 'tests/physical'),
)
const runtime = path.resolve(
  process.env.KART_MAC_RUNTIME ||
    path.join(root, '../tmp/mac/node-v24.14.0-darwin-arm64'),
)
const expected =
  '20a18709f0154d668f1bd6f6ea8c2a7ae001447b4b2c339732f22e57a8767a55'
const name = 'Family Kart'
const delivery = path.join(out, 'Family-Kart-Mac.zip')

async function sha256(file) {
  const h = createHash('sha256')
  for await (const chunk of createReadStream(file)) h.update(chunk)
  return h.digest('hex')
}

if ((await sha256(path.join(runtime, 'bin/node'))) !== expected) {
  throw new Error(
    'The supplied runtime does not match official Node.js 24.14.0 for darwin-arm64.',
  )
}

await mkdir(out, { recursive: true })
const staging = await mkdtemp(path.join(out, '.kart-build-'))
const dir = path.join(staging, name)
const archive = path.join(staging, 'game.zip')
const files = []

async function put(src, dest, mode = 0o644) {
  if (!(await lstat(src)).isFile())
    throw new Error('Unexpected package input ' + src)
  const file = path.join(dir, dest)
  await mkdir(path.dirname(file), { recursive: true })
  await copyFile(src, file)
  await chmod(file, mode)
  files.push(dest)
}

async function stage() {
  await put(
    path.join(root, 'tools/Start Family Kart.command'),
    'Start Family Kart.command',
    0o755,
  )
  await put(path.join(root, 'tools/launch.mjs'), 'launch.mjs')
  await put(path.join(root, 'MAC-QUICKSTART.md'), 'READ ME FIRST.txt')
  await put(path.join(root, 'docs/PLAY.md'), 'Play guide.txt')
  await put(path.join(root, 'apps/studio/README.md'), 'Track Studio.txt')
  await put(path.join(runtime, 'bin/node'), 'runtime/node', 0o755)
  await put(path.join(runtime, 'LICENSE'), 'Licenses/Node-24.14.0.txt')
  for (const file of ['Latency-samples.csv', 'Physical-tests.csv']) {
    await put(path.join(sheets, file), 'Test sheets/' + file)
  }
  for (const file of [
    'tools/evidence.mjs',
    'docs/EVIDENCE.md',
    'dist/server.mjs',
    'dist/public/studio/index.html',
    'dist/public/host/index.html',
    'dist/public/pad/index.html',
  ]) {
    await put(path.join(root, file), file)
  }
  const assets = 'dist/public/assets'
  // The packed copies are for the hosted game. A phone on the home network
  // connects without HTTPS and never asks for them.
  const assetNames = (await readdir(path.join(root, assets))).filter(
    (file) => !file.endsWith('.br'),
  )
  if (!assetNames.length)
    throw new Error('The browser build is empty. Run npm run build first.')
  for (const file of assetNames) {
    if (!/^[\w.-]+\.(js|css|svg|woff2?)$/.test(file)) {
      throw new Error(
        'Check unexpected browser asset before distribution: ' + file,
      )
    }
    await put(path.join(root, assets, file), assets + '/' + file)
  }

  const runtimeModules = {
    joinstick: [
      'src/server.js',
      'src/lan.js',
      'llms.txt',
      'THIRD_PARTY_NOTICES.md',
    ],
    ws: ['index.js', 'wrapper.mjs'],
    uqr: ['dist/index.mjs', 'dist/index.cjs'],
  }
  for (const folder of ['joinstick/public', 'ws/lib']) {
    const [mod, sub] = folder.split('/')
    const entries = await readdir(path.join(root, 'node_modules', folder))
    for (const file of entries) {
      if (/\.(js|css|html|d\.ts)$/.test(file))
        runtimeModules[mod].push(sub + '/' + file)
    }
  }
  for (const [mod, entries] of Object.entries(runtimeModules)) {
    for (const file of ['LICENSE', 'package.json', ...entries]) {
      const relative = 'node_modules/' + mod + '/' + file
      await put(path.join(root, relative), relative)
    }
  }

  const app = JSON.parse(await readFile(path.join(root, 'package.json')))
  const modules = new Set([
    ...Object.keys(app.dependencies),
    'ws',
    'vite',
    'esbuild',
  ])
  for (const mod of modules) {
    const modulePath = path.join(root, 'node_modules', mod)
    const { version } = JSON.parse(
      await readFile(path.join(modulePath, 'package.json')),
    )
    const license = (await readdir(modulePath)).find((file) =>
      /^LICENSE(\.md|\.txt)?$/i.test(file),
    )
    if (!license) throw new Error('No license found for ' + mod)
    await put(
      path.join(modulePath, license),
      'Licenses/' + mod.replace('/', '-') + '-' + version + '.txt',
    )
  }
  const hashes = []
  for (const file of files.sort()) {
    hashes.push((await sha256(path.join(dir, file))) + '  ' + file)
  }
  await writeFile(path.join(dir, 'SHA256SUMS.txt'), hashes.join('\n') + '\n')
}

try {
  await stage()
  execFileSync('zip', ['-q', '-X', '-6', '-r', archive, name], {
    cwd: staging,
  })
  execFileSync('unzip', ['-tq', archive])
  await rename(archive, delivery)
  console.log(
    'Verified ZIP of ' + files.length + ' files plus manifest at ' + delivery,
  )
  console.log('SHA-256 ' + (await sha256(delivery)))
} finally {
  // Only this invocation's temporary staging directory is owned by the packager.
  await rm(staging, { recursive: true, force: true })
}
