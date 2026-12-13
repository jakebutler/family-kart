import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { rehearse } from './phone.mjs'

await rehearse('studio', '', async ({ tv, out }) => {
  const external = []
  tv.on('request', (r) => {
    if (/^https?:/.test(r.url()) && new URL(r.url()).hostname !== '127.0.0.1')
      external.push(r.url())
  })
  await tv.setViewportSize({ width: 1366, height: 820 })
  await tv.goto(new URL('/studio/', tv.url()).href)
  await tv.locator('#preview').click()
  await tv.locator('#name').fill('River Trail')
  await tv.locator('#name').press('Tab')
  await tv.locator('#undo').click()
  assert.notEqual(await tv.locator('#name').inputValue(), 'River Trail')
  await tv.locator('#redo').click()
  assert.equal(await tv.locator('#name').inputValue(), 'River Trail')
  const got = tv.waitForEvent('download')
  await tv.locator('#export').click()
  const file = await (await got).path()
  const exported = JSON.parse(await readFile(file, 'utf8'))
  assert(!('center' in exported))
  assert.equal(exported.gates.length, 3)
  await tv.locator('#new').click()
  await tv.locator('#file').setInputFiles({
    name: 'River.race.json',
    mimeType: 'application/json',
    buffer: await readFile(file),
  })
  await tv.waitForFunction(
    () => document.querySelector('#name').value === 'River Trail',
  )
  await tv.screenshot({ path: out + '/editor.png' })
  await tv.locator('#play').click()
  await tv.waitForURL('**/host/?course=studio')
  await tv.locator('#demo:enabled').waitFor()
  assert.equal(await tv.locator('#course').textContent(), 'River Trail')
  await tv.setViewportSize({ width: 880, height: 495 })
  await tv.locator('#demo').click()
  await tv.locator('body[data-phase=race] #track').waitFor()
  await tv.waitForFunction(
    () => parseInt(document.querySelector('.distance').textContent) > 7,
  )
  assert.equal(await tv.locator('.pane').count(), 1)
  await tv.keyboard.press('s')
  assert.equal(await tv.locator('.pane').count(), 4)
  await tv.screenshot({ path: out + '/race.png' })
  assert.deepEqual(external, [])
})
