import assert from 'node:assert/strict'
import { rehearse } from './phone.mjs'
import { knowsDriver } from './known-driver.mjs'

const PATIENCE = Number(process.env.E2E_PATIENCE) || 1

await rehearse('recovery', '', async ({ tv, phone, out }) => {
  const second = await phone
    .context()
    .browser()
    .newPage({
      viewport: { width: 728, height: 355 },
      hasTouch: true,
      isMobile: true,
    })
  const room = phone.url()
  await knowsDriver(second)
  await second.goto(room)
  for (const p of [phone, second])
    await p.locator('#ready').tap({ force: true })
  await tv.locator('#start').click()
  await tv.locator('body[data-phase=race] #game').waitFor()
  await tv.waitForFunction(
    () => parseInt(document.querySelector('.distance').textContent) > 2,
  )
  // Unload both tabs without leaving the room. Each browser context retains
  // its own identity and explicitly requests its old seat on the next join.
  await Promise.all([second.goto('about:blank'), phone.goto('about:blank')])
  await tv.locator('body[data-phase=pause] #why').waitFor()
  await second.goto(room)
  await second.locator('#ready').tap({ force: true })
  assert.equal(await second.locator('#seat').textContent(), 'Player 2')
  await phone.goto(room)
  await phone.locator('#ready').tap({ force: true })
  assert.equal(await phone.locator('#seat').textContent(), 'Player 1')
  await tv.getByRole('button', { name: 'Resume' }).click()
  await tv.locator('body[data-phase=race] #game').waitFor()
  console.log('Two simultaneous drops recovered in reverse order')
  await tv.waitForTimeout(750)
  await second.close()
  await tv.locator('body[data-phase=pause] #why').waitFor()
  assert(await tv.locator('#retire').isHidden())
  const started = Date.now()
  await tv.locator('#retire').waitFor({ timeout: 24000 })
  assert(Date.now() - started > 19000)
  await tv.locator('#retire').click()
  await tv.getByRole('button', { name: 'Resume' }).click()
  await tv.locator('body[data-phase=race] #game').waitFor()
  assert.equal(await tv.locator('#pane1 .over').innerText(), 'Retired')
  await tv.screenshot({ path: out + '/retired.png' })
  await tv
    .locator('body[data-phase=results] #shade')
    .waitFor({ timeout: 42000 * PATIENCE })
  assert((await tv.locator('#body').innerText()).includes('DNF'))
  await phone.locator('#leave').tap()
  await phone.locator('#exit').tap()
  await phone.locator('#room').waitFor()
  await tv.getByRole('button', { name: 'Lobby', exact: true }).click()
  await tv.locator('#seat0:not(.occupied)').waitFor()
  assert(
    await tv
      .locator('#seat1')
      .evaluate((n) => n.classList.contains('occupied')),
  )
})
