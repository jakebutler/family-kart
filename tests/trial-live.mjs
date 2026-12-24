// Two physical-speed heats with the same phone. The first establishes the
// browser record. In the second, wait on the brakes to let the ghost pass.
import assert from 'node:assert/strict'
import { rehearse } from './phone.mjs'

// A slow machine may take several times as long.
const PATIENCE = Number(process.env.E2E_PATIENCE ?? 1)
await rehearse('trial-live', 'mode=trial', async ({ tv, phone, out }) => {
  async function start() {
    await phone.locator('body[data-phase=lobby] #ready').tap({ force: true })
    await tv.locator('#start:enabled').click()
    await tv.locator('body[data-phase=race] #pane0').waitFor()
    assert.equal(await tv.locator('.pane').count(), 1)
  }
  await start()
  await tv
    .locator('body[data-phase=results] #title', { hasText: /family record/i })
    .waitFor({ timeout: 65000 * PATIENCE })
  const best = await tv.locator('.line span').innerText()
  await tv.getByRole('button', { name: 'Watch replay' }).click()
  await tv.locator('#instant-replay').waitFor()
  await tv.waitForTimeout(1100)
  await tv.keyboard.press('Escape')
  await tv.locator('#instant-replay').waitFor({ state: 'hidden' })
  await tv.getByRole('button', { name: 'Race again' }).click()
  await start()
  assert((await tv.locator('#pane0 .place').textContent()).includes(best))
  const brake = await phone.locator('#brake').boundingBox()
  await phone.mouse.move(brake.x + 20, brake.y + 20)
  await phone.mouse.down()
  await tv.locator('#pane0 .indicator', { hasText: 'BRAKE' }).waitFor()
  await tv.waitForTimeout(710)
  await phone.mouse.up()
  await tv.waitForTimeout(1600)
  await tv.screenshot({ path: out + '/ghost.png' })
  await tv
    .locator('body[data-phase=results] #body', { hasText: /Family best/ })
    .waitFor({ timeout: 65000 * PATIENCE })
  console.log('Record, replay and slower rematch verified', best)
})
