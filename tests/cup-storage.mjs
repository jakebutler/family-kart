// Run with node tests/cup-storage.mjs and optionally --webkit. Build into
// memory and use an isolated browser origin, without opening the game server.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium, webkit } from 'playwright'

const js = (
  await build({
    entryPoints: ['apps/host/cup.ts'],
    write: false,
    bundle: true,
    platform: 'browser',
    format: 'iife',
    globalName: 'Tournament',
    target: 'safari15.4',
  })
).outputFiles[0].text

const useWebKit = process.argv.includes('--webkit')
const executablePath =
  process.env.CHROMIUM_PATH ||
  [
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find(existsSync)
const browser = await (useWebKit ? webkit : chromium).launch(
  useWebKit ? { executablePath: process.env.WEBKIT_PATH } : { executablePath },
)
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('http://127.0.0.1:33419/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><main></main>',
    }),
  )
  await page.goto('http://127.0.0.1:33419/')
  await page.addScriptTag({ content: js })
  const first = await page.evaluate(async () => {
    const { CupHost } = window.Tournament
    const cup = new CupHost()
    const seats = [0, 1, 2, 3]
    const course = {
      key: 'rosemary',
      hash: 'fixture',
      difficulty: 'Family',
      hazards: true,
      token: 'do-not-save',
    }
    const seed = await cup.begin(seats, course, true, [3])
    await cup.commit({
      seed,
      done: true,
      karts: seats.map((seat) => ({ seat, finish: 10 + seat })),
    })
    const secondSeed = await cup.begin(seats, course, true, [3])
    cup.onSwap(0, 2)
    const demo = new CupHost(true)
    await demo.begin(seats, course, true, seats)
    await demo.end()
    return { secondSeed, snapshot: cup.snapshot() }
  })
  assert.equal(first.snapshot.heats.length, 1)
  assert(!JSON.stringify(first).includes('do-not-save'))

  // A real navigation loses the in-progress transfer. The saved seed survives.
  await page.reload()
  await page.addScriptTag({ content: js })
  const retry = await page.evaluate(async () => {
    const { CupHost } = window.Tournament
    const cup = (window.cup = new CupHost())
    if (!(await cup.load())) throw Error('Saved cup missing')
    const stale = (window.stale = new CupHost())
    await stale.load()
    const seed = await cup.begin(cup.seats, cup.course(), cup.steal, cup.cpu)
    cup.onSwap(2, 0)
    cup.onSwap(2, 1)
    const race = (window.race = {
      seed,
      done: true,
      karts: cup.seats.map((seat) => ({ seat, finish: seat + 10 })),
    })
    // Force a transaction abort AFTER the result insert succeeds. IndexedDB
    // must roll back both stores and the UI must still show the old scores.
    const add = IDBObjectStore.prototype.add
    IDBObjectStore.prototype.add = function (...args) {
      const request = add.apply(this, args)
      if (this.name === 'heats')
        request.onsuccess = () => this.transaction.abort()
      return request
    }
    let error
    try {
      await cup.commit(race)
    } catch (e) {
      error = e.message
    } finally {
      IDBObjectStore.prototype.add = add
    }
    const check = new CupHost()
    await check.load()
    return {
      seed,
      error,
      failed: cup.snapshot(),
      saved: check.snapshot(),
      title: cup.title,
      html: cup.html(),
    }
  })
  assert.equal(retry.seed, first.secondSeed)
  assert.notEqual(
    retry.failed.tournament.attempt,
    first.snapshot.tournament.attempt,
  )
  assert.match(retry.error, /retry/)
  assert.match(retry.title, /interrupted/)
  assert.match(retry.html, /Saved totals only/)
  assert.equal(retry.saved.heats.length, 1)
  assert.equal(retry.saved.tournament.next, 1)
  assert.deepEqual(retry.failed.unsavedHeat.transfers, [{ from: 2, to: 0 }])
  assert.equal(retry.failed.standings[0].total, 3)
  const download = page.waitForEvent('download')
  await page.evaluate(() => window.cup.export())
  const stream = await (await download).createReadStream()
  let exported = ''
  for await (const chunk of stream) exported += chunk
  assert.deepEqual(JSON.parse(exported), retry.failed)

  const committed = await page.evaluate(async () => {
    const {
      cup,
      stale,
      race,
      Tournament: { CupHost },
    } = window
    const failures = []
    // The previously captured result stays frozen through the retry.
    race.karts[0].finish = 200
    await cup.commit(race)
    for (const op of [
      () => cup.commit(race),
      () => stale.end(),
      () => stale.begin(stale.seats, stale.course(), true, stale.cpu),
    ]) {
      try {
        await op()
      } catch (e) {
        failures.push(e.message)
      }
    }
    const check = new CupHost()
    await check.load()
    const snapshot = check.snapshot()
    const seed = await check.begin(check.seats, check.course(), true, check.cpu)
    await check.commit({
      seed,
      done: true,
      karts: check.seats.map((seat) => ({ seat, finish: 10 + seat })),
    })
    const final = new CupHost()
    await final.load()
    const complete = final.finished
    await final.end()
    return { failures, snapshot, complete, after: await new CupHost().load() }
  })
  assert.equal(committed.failures.length, 3)
  assert.deepEqual(
    committed.snapshot.standings.map((row) => row.total),
    [7, 4, 1, 0],
  )
  assert.equal(committed.snapshot.heats.length, 2)
  assert.deepEqual(committed.snapshot.heats[1], retry.failed.unsavedHeat)
  assert.equal(committed.complete, true)
  assert.equal(committed.after, false)
  assert.deepEqual(errors, [])
  console.log(
    (useWebKit ? 'WebKit' : 'Chromium') +
      ' IndexedDB cup rehearsal passed. Resume, isolation, rollback, export, retry, duplicate protection and cleanup verified.',
  )
} finally {
  await browser.close()
}
