// Optional stress test. Each controller draws a real scene. Run alone.
import assert from 'node:assert/strict'
import { rehearse } from './phone.mjs'
import { knowsDriver } from './known-driver.mjs'
const PATIENCE = Number(process.env.E2E_PATIENCE) || 1

await rehearse('four-views', 'tv=director', async ({ tv, phone, out }) => {
  const clients = [phone]
  const room = phone.url()
  for (let i = 0; i < 4; i++) {
    if (i) {
      const page = await phone
        .context()
        .browser()
        .newPage({
          viewport: { width: 640, height: 320 },
          isMobile: true,
          hasTouch: true,
        })
      clients.push(await knowsDriver(page))
      await page.goto(room)
    }
    const p = clients[i]
    await p.waitForFunction(() => document.querySelector('#chase')?.width > 300)
    assert.equal(await p.locator('#seat').textContent(), 'Player ' + (i + 1))
    console.log('P' + (i + 1) + ' warmed')
  }
  await Promise.all(
    clients.map((p) => p.locator('#ready').tap({ force: true })),
  )
  await tv.locator('#start:enabled').click()
  await tv.locator('body[data-phase=race] #broadcast').waitFor()
  await Promise.all(
    clients.map((p) =>
      p
        .locator('body[data-phase=race] #controller.live #chase')
        .waitFor({ timeout: 7500 * PATIENCE }),
    ),
  )
  await tv.waitForFunction(
    () =>
      document
        .querySelector('#broadcast')
        .textContent.toLowerCase()
        .includes('overhead'),
    null,
    { timeout: 16000 * PATIENCE },
  )
  const places = []
  for (const [i, p] of clients.entries()) {
    assert(await p.locator('#chase').isVisible())
    assert.equal(await p.locator('#seat').textContent(), 'Player ' + (i + 1))
    places.push(await p.locator('#position').innerText())
    if (process.env.CAPTURE_PHONES)
      await p.screenshot({ path: out + '/P' + (i + 1) + '.png' })
  }
  console.log('All chase views live', places)
  await tv.screenshot({ path: out + '/director.png' })
  await tv.waitForFunction(
    () =>
      document
        .querySelector('#broadcast')
        .textContent.toLowerCase()
        .includes('flyby'),
    null,
    { timeout: 16000 * PATIENCE },
  )
  await tv
    .locator('body[data-phase=results] #shade')
    .waitFor({ timeout: 50000 * PATIENCE })
  assert.equal(await tv.locator('.line').count(), 4)
  for (const p of clients)
    await p.locator('body[data-phase=results] #controller').waitFor()
})
