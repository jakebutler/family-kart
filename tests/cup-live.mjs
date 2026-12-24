// Browser integration with production assets. No simulation hooks, synthetic
// timestamps, or storage writes. Run after npm run build.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { rehearse } from './phone.mjs'

// A slow machine may take several times as long.
const PATIENCE = Number(process.env.E2E_PATIENCE ?? 1)

process.env.E2E_PORT ??= '3251'
await rehearse(
  'cup-live',
  'mode=cup&course=snow&cpu=1',
  async ({ tv, phone, out }) => {
    const confirmations = []
    let pauses = 0
    async function restore() {
      await tv.reload()
      await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
      await tv.locator('#stats').click()
      await tv.locator('#scale').selectOption({ label: '70%' })
      await tv.locator('#close').click()
      const code = (await tv.locator('#code').innerText()).trim()
      assert.match(code, /^[A-Z]{4}$/)
      await phone.goto(new URL('/pad/?room=' + code, tv.url()).href)
      console.log('Host reloaded. Controller joined the new room.')
    }
    async function scores(id) {
      const wait = tv.waitForEvent('download')
      await tv
        .getByRole('button', { name: 'Export scores', exact: true })
        .click()
      const file = out + '/' + id + '.json'
      await (await wait).saveAs(file)
      return JSON.parse(await readFile(file, 'utf8'))
    }
    let prior = []
    const totals = [0, 0, 0, 0]
    let cupId
    for (let heat = 1; heat <= 3; heat++) {
      if (heat === 2) await restore()
      await phone.locator('body[data-phase=lobby] #ready').waitFor()
      assert.equal(
        await phone
          .locator('#seat')
          .innerText()
          .then((s) => s.toLowerCase()),
        'player 1',
      )
      const banner = 'Race ' + heat + ' of 3'
      assert((await phone.locator('#event').textContent()).includes(banner))
      assert(
        (await tv.locator('#start').textContent()).includes(
          'Heat ' + heat + ' of 3',
        ),
      )
      await phone.locator('#ready').tap({ force: true })
      await tv.locator('#start:enabled').click()
      if (heat > 1) {
        const dialog = tv.locator('dialog.confirmGame[open]')
        await dialog.waitFor()
        confirmations.push(await dialog.innerText())
        await tv.waitForTimeout(1350)
        await dialog.locator('#confirm-action').click()
      }
      await tv.locator('body[data-phase=race] #pane0').waitFor()
      await phone.locator('body[data-phase=race]').waitFor()
      assert.equal(await tv.locator('.pane').count(), 1)
      console.log('Heat', heat, 'started. Three CPUs, one human panel.')
      // Software rendering stalls may activate the real input watchdog.
      // Keep the human control path and report every interruption explicitly.
      for (;;) {
        await tv
          .locator(
            'body[data-phase=results] #body table, body[data-phase=pause] #why',
          )
          .waitFor({ timeout: 70000 * PATIENCE })
        if ((await tv.locator('#why').count()) === 0) break
        console.warn(
          'Pause in heat',
          heat,
          await tv.locator('#why').textContent(),
        )
        assert(++pauses <= 3, 'Repeated interruptions need investigation')
        const resume = tv.getByRole('button', { name: 'Resume', exact: true })
        // A display stall preserves the existing driver's ready state. A
        // reconnect requires a fresh press. Finished drivers can spectate.
        if (await resume.isDisabled())
          await phone
            .locator('body[data-phase=pause] #ready[aria-pressed=false]')
            .tap()
        await resume.click()
        await tv.locator('body[data-phase=race] #pane0').waitFor()
      }
      assert.equal(
        await tv.locator('body').getAttribute('data-phase'),
        'results',
      )
      await tv
        .getByRole('button', { name: 'Export scores', exact: true })
        .waitFor()
      await phone
        .locator('body[data-phase=results] #result', { hasText: /pts/ })
        .waitFor()
      await tv.screenshot({ path: out + '/heat-' + heat + '.png' })
      const data = await scores('heat-' + heat)
      assert.equal(data.demonstration, false)
      assert.equal(data.unsavedHeat, null)
      assert.equal(data.heats.length, heat)
      assert.deepEqual(data.heats.slice(0, -1), prior)
      assert.deepEqual(data.tournament.cpu, [1, 2, 3])
      assert.deepEqual(data.tournament.seats, [0, 1, 2, 3])
      cupId ??= data.tournament.id
      assert.equal(data.tournament.id, cupId)
      const row = data.heats.at(-1)
      assert.equal(row.index, heat - 1)
      assert.equal(row.seed, data.tournament.seeds[heat - 1])
      assert.deepEqual(row.transfers, [])
      assert(row.times.every(Number.isFinite))
      for (const [seat, t] of row.times.entries()) {
        const earned = 3 - row.times.filter((other) => other < t).length
        totals[seat] += earned
        assert.equal(data.standings[seat].earned, earned)
      }
      assert.deepEqual(
        data.standings.map((s) => s.total),
        totals,
      )
      assert.equal(await phone.locator('#resultTitle').textContent(), banner)
      assert(
        (await phone.locator('#result').textContent()).endsWith(
          totals[0] + ' pts',
        ),
      )
      assert.equal(await tv.locator('#body tbody tr').count(), 4)
      prior = data.heats
      console.log('Heat', heat, 'saved. Recomputed totals', totals)
      if (heat < 3)
        await tv.getByRole('button', { name: 'Next heat', exact: true }).click()
    }
    assert.equal(confirmations.length, 2)
    const winners = totals
      .map((total, i) => (total === Math.max(...totals) ? 'P' + (i + 1) : ''))
      .filter(Boolean)
    const text = await tv.locator('#body').textContent()
    assert(text.includes(winners.join(' & ')))
    await phone.screenshot({ path: out + '/phone-final.png' })
    await tv.getByRole('button', { name: 'Finish cup', exact: true }).click()
    await tv
      .locator('body[data-phase=lobby] #start', { hasText: 'Heat 1 of 3' })
      // Hidden until somebody on a phone is ready.
      .waitFor({ state: 'attached' })
    await tv.reload()
    await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
    assert(await tv.locator('#shade').isHidden())
    assert((await tv.locator('#start').textContent()).includes('Heat 1 of 3'))
    console.log(
      'Three heats verified, champion(s)',
      winners,
      'and a fresh cup after reload. Pauses',
      pauses,
    )
  },
)
