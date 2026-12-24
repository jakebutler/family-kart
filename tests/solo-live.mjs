import { rehearse } from './phone.mjs'
import assert from 'node:assert/strict'

// A slow machine may take several times as long.
const PATIENCE = Number(process.env.E2E_PATIENCE ?? 1)
await rehearse('solo-live', '', async ({ tv, phone, out }) => {
  await phone.locator('#ready').waitFor()
  await tv.click('#single')
  assert.equal(await tv.locator('#solo').getAttribute('aria-pressed'), 'true')
  await tv.click('#normal')
  assert.match(await tv.locator('#brief').innerText(), /One phone/)
  await tv.click('#apply')
  await phone.locator('#controller[data-mode=solo]').waitFor()
  await phone.locator('#ready').tap({ force: true })
  await tv.locator('#start:enabled').click()
  await tv.locator('body[data-phase=race] #game').waitFor()
  assert.equal(await tv.locator('#views .pane').count(), 1)
  await tv.screenshot({ path: out + '/race.png' })
  await tv
    .locator('body[data-phase=results] #title')
    .waitFor({ timeout: 80000 * PATIENCE })
  assert.equal(await tv.locator('.line', { hasText: 'CPU' }).count(), 3)
  assert.equal(await tv.locator('.line', { hasText: 'Player' }).count(), 1)
  assert.equal(await tv.locator('.solo-award').count(), 1)
  await tv.screenshot({ path: out + '/podium.png' })
  await tv.getByRole('button', { name: 'Difficulty', exact: true }).click()
  assert.equal(await tv.locator('#normal').getAttribute('aria-pressed'), 'true')
  await tv.click('#hard')
  await tv.click('#longbeach')
  await tv.click('#apply')
  await tv.locator('#course', { hasText: 'Retro Row' }).waitFor()
  assert.equal(new URL(tv.url()).searchParams.get('difficulty'), 'hard')
  await phone.locator('#ready').tap({ force: true })
  await tv.locator('#start:enabled').click()
  await tv.locator('body[data-phase=race] #game').waitFor()
  console.log(
    'One iPhone controller, 3 CPUs, 4 results, difficulty change and paired start on Retro Row passed',
  )
})
