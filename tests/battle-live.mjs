// Real LAN host, real touch input and a full unaccelerated battle. Run after
// npm run build. Reserve a few minutes for the two-minute clock on software GL.
import assert from 'node:assert/strict'
import { rehearse } from './phone.mjs'

await rehearse(
  'battle-live',
  'mode=battle&cpu=1&difficulty=hard&tv=director',
  async ({ phone, tv, out, controls }) => {
    // A separate room deliberately has no paired controllers.
    const solo = await tv.context().browser().newPage()
    await solo.goto(new URL('/host/', tv.url()).href)
    await solo.locator('body[data-phase=lobby] #chooser').click()
    await solo.locator('#battle').click()
    await solo.locator('#apply:enabled', { hasText: 'Start battle' }).click()
    await solo
      .locator('body[data-phase=race] #game')
      .waitFor({ timeout: 20000 })
    assert.deepEqual(
      await solo.evaluate(() => window.familyKart.race().cpu),
      [1, 2, 3],
    )
    const position = () =>
      solo.evaluate(() => {
        const d = window.familyKart.race().arena.drivers[0]
        return { x: d.x, z: d.z }
      })
    // Count race time. A busy machine runs slower than the clock.
    const drive = (seconds) =>
      solo.evaluate(async (ticks) => {
        const until = window.familyKart.race().tick + ticks
        while (window.familyKart.race().tick < until)
          await new Promise(requestAnimationFrame)
      }, seconds * 60)
    await solo.keyboard.down('ArrowDown')
    await drive(1)
    const before = await position()
    await drive(0.5)
    const stopped = await position()
    await solo.keyboard.up('ArrowDown')
    await solo.keyboard.down('ArrowUp')
    await drive(1)
    const moved = await position()
    await solo.keyboard.up('ArrowUp')
    const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
    assert(
      distance(stopped, moved) > distance(before, stopped) + 0.5,
      'Keyboard acceleration must move the balloon kart after braking',
    )
    await solo.close()
    const start = Date.now()
    const log = (message) =>
      console.log(
        '[' + ((Date.now() - start) / 1000).toFixed(1) + 's] ' + message,
      )
    const score = tv.locator('#broadcast.tv-arena')
    const rows = score.locator('.tv-driver')
    const chase = phone.locator('#controller.live #chase')
    const gift = phone.locator('#gift')
    const balloons = phone.locator('#balloons')
    async function phase(page, p, timeout = 16000) {
      await page
        .locator('body[data-phase="' + p + '"]')
        .waitFor({ state: 'attached', timeout })
    }
    async function startMatch() {
      await phone
        .locator('body[data-phase="lobby"][data-ready="false"] #ready')
        .waitFor()
      assert.equal(await balloons.getAttribute('data-count'), '3')
      await phone.locator('#ready').tap()
      await tv.locator('#start:enabled').click()
      await phase(tv, 'countdown')
      await score.waitFor()
      await chase.waitFor()
      assert.equal(await rows.count(), 4)
      assert.equal(await rows.locator('em:not([hidden])').count(), 3)
      assert.equal(await rows.locator('small i:not(.tv-lost)').count(), 12)
      assert.equal(await score.locator('.tv-dot').count(), 4)
      assert.equal(await tv.locator('#views .pane').count(), 1)
      assert.equal(
        (await tv.locator('#pane0 .place').textContent()).replaceAll(' ', ''),
        '♥♥♥',
      )
      assert.equal(await tv.locator('#pane0 .prize').textContent(), '')
      assert(await gift.isHidden())
      await Promise.all([phase(tv, 'race'), phase(phone, 'race')])
      await chase.waitFor()
      await phone.locator('#gift[data-item="Empty"]').waitFor()
      assert.match(await tv.locator('#clock').innerText(), /\d+ s left/)
      assert.match(await phone.locator('#remaining').innerText(), /^\d:\d\d$/)
    }
    await phone.locator('#controller[data-mode=battle] #ready').waitFor()
    await phone.waitForFunction(
      () => document.querySelector('#chase').width > 300,
    )
    await tv
      .locator('#seat0.occupied #seatlabel0', { hasText: 'Getting ready' })
      .waitFor()
    assert.equal(
      await tv.locator('.seat strong', { hasText: 'Scan to join' }).count(),
      3,
    )
    assert.match(await tv.locator('#start').innerText(), /Start battle/i)
    assert(await tv.locator('#start').isDisabled())
    log('One phone paired, three seats still free')
    await tv.setViewportSize({ width: 608, height: 342 })
    await startMatch()
    // The first straight from spawn intersects a pad with no steering.
    await phone.locator('#gift[data-item=Bubble]').waitFor()
    assert.equal(await tv.locator('#pane0 .prize').textContent(), 'Bubble')
    assert.match(await score.locator('.tv-feed').innerText(), /chase/i)
    const prev = controls.at(-1)?.use ?? 0
    await gift.tap()
    const spent = phone.locator('body[data-phase=race] #gift[data-item=Empty]')
    const paused = tv.locator('body[data-phase=pause] #why')
    await Promise.race([spent.waitFor(), paused.waitFor()])
    if (await paused.isVisible()) {
      await phone.locator('body[data-phase=pause] #ready').tap()
      await tv
        .locator('#options button:enabled', { hasText: 'Resume' })
        .waitFor()
      assert.fail(
        'Unexpected pause while activating Bubble: ' +
          (await paused.innerText()),
      )
    }
    await spent.waitFor()
    assert(
      controls.some((m) => m.use === prev + 1),
      'No item action sent by touch',
    )
    assert.equal(await tv.locator('#pane0 .prize').textContent(), '')
    log('Bubble picked up and spent on the live chase screen')
    // Optional GPU screenshots can starve the LAN heartbeat on software GL.
    if (process.env.E2E_CAPTURE)
      await phone.screenshot({ path: out + '/phone.png' })
    for (const angle of [/skycam/i, /orbit/i]) {
      await score
        .locator('.tv-feed', { hasText: angle })
        .waitFor({ timeout: 32000 })
      if (process.env.E2E_CAPTURE)
        await tv.screenshot({ path: out + '/' + angle.source + '.png' })
    }
    await score
      .locator('.tv-lost')
      .first()
      .waitFor({ state: 'attached', timeout: 45000 })
    assert((await score.locator('.tv-lost').count()) > 0)
    log('Director switched cameras and the scoreboard recorded a pop')
    await tv.keyboard.press('v')
    await tv.locator('#views.players1 #pane0').waitFor()
    await chase.waitFor({ state: 'hidden' })
    assert(await score.isHidden())
    // Finish in TV-only mode. Switching back in the same room for the
    // rematch verifies that the phone can recover its personal camera.
    await phase(tv, 'race')
    log('Changed TV mode without restarting the match')
    await tv.waitForFunction(
      () => ['results', 'pause', 'lobby'].includes(document.body.dataset.phase),
      undefined,
      { timeout: 240000 },
    )
    assert.equal(
      await tv.locator('body').getAttribute('data-phase'),
      'results',
      'Battle interrupted before results',
    )
    await phase(phone, 'results')
    const title = await tv.locator('#title').innerText()
    assert.match(title, /wins!|shared victory/i)
    const results = await tv.locator('#body .line').allTextContents()
    assert.equal(results.length, 4)
    assert.equal(results.filter((t) => t.includes('CPU')).length, 3)
    for (const result of results) assert.match(result, /[0-3] left/)
    assert.match(
      await phone.locator('#resultTitle').innerText(),
      /battle results/i,
    )
    const lives = results
      .find((t) => t.includes('Player 1'))
      .match(/[0-3] left/)[0]
    await phone.locator('#result', { hasText: lives }).waitFor()
    await tv.screenshot({ path: out + '/results.png' })
    log('Full match complete · ' + title)
    await tv.getByRole('button', { name: 'Battle again' }).click()
    await phase(tv, 'lobby')
    await tv.keyboard.press('v')
    await tv.locator('#course', { hasText: /TV/ }).waitFor()
    assert(await tv.locator('#start').isDisabled())
    await startMatch()
    assert(await tv.locator('#shade').isHidden())
    log('Rematch started with all 12 balloons restored and no stale items')
  },
)
