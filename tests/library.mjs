// The default test intercepts every external request. Only a button press
// should attempt geocoding, and private draft coordinates never leave Studio.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
const port = Number(process.env.E2E_PORT || 3246)
const origin = 'http://127.0.0.1:' + port
const out = 'test-results/library'
await mkdir(out, { recursive: true })
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Check npm run build and E2E_PORT')
    }),
  ])
  browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      [
        '/usr/bin/chromium',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      ].find(existsSync),
  })
  const page = await browser.newPage({
    viewport: { width: 1366, height: 820 },
    acceptDownloads: true,
  })
  const external = [],
    errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  let remote = false
  await page.route('**/*', async (r) => {
    const req = r.request()
    const url = new URL(req.url())
    if (url.origin === origin) {
      if (remote && url.pathname === '/config')
        return r.fulfill({ json: { remote: true } })
      return r.continue()
    }
    external.push(req)
    if (url.hostname !== 'photon.komoot.io') return r.abort()
    return r.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {
        features: [
          {
            properties: {
              countrycode: 'US',
              name: 'City Hall',
              city: 'San Francisco',
              state: 'CA',
            },
            geometry: { type: 'Point', coordinates: [-122.4198, 37.7793] },
          },
        ],
      },
    })
  })
  page.setDefaultTimeout(6000)
  const picker = page.locator('#circuits')
  const name = page.locator('#name')
  const lat = page.locator('#lat')
  const dl = async (id) => {
    const pending = page.waitForEvent('download')
    await page.locator(id).click()
    return JSON.parse(await readFile(await (await pending).path(), 'utf8'))
  }
  await page.goto(origin + '/studio/')
  for (const key of [
    'rosemary',
    'francisco',
    'lindsay',
    'segundo',
    'snoqualmie',
    'longbeach',
  ]) {
    await picker.selectOption(key)
    assert.equal(await lat.inputValue(), '')
    assert(await page.locator('#mapLayer').isHidden())
    const race = await dl('#export')
    assert(!('center' in race))
    assert(race.length > 500)
    assert.equal(race.gates.length, 3)
    assert.equal(race.name, await name.inputValue())
    assert(race.editor.pins.length > 4)
    console.log(key, race.name, Math.round(race.length) + ' m')
    if (key === 'francisco')
      await page.screenshot({ path: out + '/studio.png' })
  }
  await name.fill('My local draft')
  await name.press('Tab')
  page.once('dialog', (d) => d.dismiss())
  await picker.selectOption('rosemary')
  assert.equal(await name.inputValue(), 'My local draft')
  page.once('dialog', (d) => d.accept())
  await picker.selectOption('rosemary')
  assert.equal(await name.inputValue(), 'Rosemary Run')
  await page.locator('#geocoder summary').click()
  await page.locator('#query').fill('San Francisco City Hall')
  assert.equal(external.length, 0)
  await page.locator('#search').click()
  await page.locator('#places button').first().click()
  assert.equal(await lat.inputValue(), '37.7793')
  assert.equal(external.length, 1)
  assert(!external[0].headers().referer)
  assert.equal(
    new URL(external[0].url()).searchParams.get('q'),
    'San Francisco City Hall',
  )
  await page.locator('#move').click()
  assert(!(await page.locator('#online').isChecked()))
  const project = await dl('#save')
  assert.equal(project.center.lat, 37.7793)
  await picker.selectOption('francisco')
  await page.locator('#file').setInputFiles({
    name: 'sample.private.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(project)),
  })
  await page.waitForFunction(
    () => document.querySelector('#lat').value === '37.7793',
  )
  assert.equal(await name.inputValue(), 'Rosemary Run')
  assert(!(await page.locator('#online').isChecked()))
  assert.equal(external.length, 1)
  remote = true
  await page.reload()
  await page.waitForFunction(() =>
    document.querySelector('#gridNote').textContent.includes('Offline'),
  )
  assert(await page.locator('#geocoder').isHidden())
  assert(await page.locator('#mapLayer').isHidden())
  assert.deepEqual(errors, [])
  console.log(
    'Studio presets, confirmation, opt-in location search, map privacy and private import passed',
  )
} finally {
  await browser?.close()
  server.kill()
}
