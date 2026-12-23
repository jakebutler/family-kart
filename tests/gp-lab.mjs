import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const folder = 'test-results/gp-lab'
await mkdir(folder, { recursive: true })
const html = resolve('test-results/gp-lab/GP-Lab.html')
const built = spawnSync('node', ['tools/gp-lab.mjs', html], {
  stdio: 'inherit',
})
assert.equal(built.status, 0)

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined),
})

const shots = [
  ['start', 'Start and depot'],
  ['hairpin', 'Depot hairpin'],
  ['timber', 'Timber run'],
  ['ramp', 'Log ramp'],
  ['bridge', 'Timber trestle'],
  ['switchback', 'Rock climb'],
  ['launch', 'Glider launch'],
  ['falls', 'Mid-glide falls'],
  ['water', 'Underwater'],
  ['mill', 'Sawmill'],
  ['home', 'Home stretch'],
  ['orbit', 'Orbit overview'],
  ['grid0', 'Grid countdown seat 0'],
  ['grid1', 'Grid countdown seat 1'],
  ['grid2', 'Grid countdown seat 2'],
  ['grid3', 'Grid countdown seat 3'],
  ['pass', 'Close pass'],
  ['crossing', 'Railroad crossing'],
  ['canyon', 'Gorge walls'],
  ['grandstand', 'Start grandstand'],
  ['curtain', 'Mill flume'],
  ['mist', 'Steam vents'],
  ['elk', 'Elk crossing'],
  ['boost', 'Boost pad'],
  ['downtown', 'Downtown hairpin'],
  ['overpass', 'Overpass'],
  ['cedars', 'Giant cedars'],
  ['logs', 'Rolling logs'],
  ['bigfoot', 'Bigfoot'],
  ['saw', 'Saw shed'],
  ['dock', 'Landing dock'],
  ['glide', 'Gliding past the falls'],
  ['dive', 'Swimming'],
]

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text())
    }
  })
  const url = pathToFileURL(html).href
  await page.goto(url + '?shot=chase&pause=1')
  await page.waitForFunction(() => window.gpLab?.ready, null, {
    timeout: 20000,
  })
  await page.waitForTimeout(400)

  async function blank() {
    return page.evaluate(() => {
      const c = document.getElementById('screen')
      const gl = c.getContext('webgl2') || c.getContext('webgl')
      if (!gl) return true
      const w = Math.min(256, c.width)
      const h = Math.min(144, c.height)
      const buf = new Uint8Array(w * h * 4)
      gl.readPixels(
        (c.width - w) >> 1,
        (c.height - h) >> 1,
        w,
        h,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        buf,
      )
      let lit = 0,
        varied = false
      for (let i = 0; i < buf.length; i += 4) {
        if (
          Math.abs(buf[i] - buf[0]) +
            Math.abs(buf[i + 1] - buf[1]) +
            Math.abs(buf[i + 2] - buf[2]) >
          12
        )
          varied = true
        if (buf[i] + buf[i + 1] + buf[i + 2] > 24) lit++
      }
      return lit < 20 || !varied
    })
  }

  for (const [id, label] of shots) {
    await page.evaluate((shot) => {
      window.gpLab.setShot(shot)
      window.gpLab.pause()
    }, id)
    await page.waitForTimeout(id === 'pass' ? 500 : 250)
    await page.screenshot({ path: `${folder}/${id}.png` })
    assert.equal(await blank(), false, label + ' canvas is blank')
    console.log('shot', id, label)
  }

  await page.evaluate(() => {
    window.gpLab.setShot('chase')
    window.gpLab.jump(900)
  })
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${folder}/chase-mid.png` })
  assert.equal(await blank(), false, 'chase canvas is blank')

  const frames = await page.evaluate(async () => {
    const samples = []
    let last = performance.now()
    await new Promise((resolve) => {
      const step = (now) => {
        samples.push(now - last)
        last = now
        if (samples.length >= 120) resolve()
        else requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })
    const avg = samples.reduce((a, b) => a + b, 0) / samples.length
    return { avg, stats: window.gpLab.stats() }
  })
  console.log(
    'chase avg frame ms',
    frames.avg.toFixed(2),
    'draws',
    frames.stats.calls,
    'tris',
    frames.stats.tris,
  )

  // If one of these fails, run node tools/gp-sight.mjs with the word given.
  const lists = await page.evaluate(() => {
    const world = window.gpLab.world()
    return {
      course: world.scenery.sighted,
      karts: world.karts.every((k) => k.rig.trimmed),
    }
  })
  assert.deepEqual(lists, { course: true, karts: true })

  await page.evaluate(() => {
    window.gpLab.setShot('split')
    window.gpLab.pause()
  })
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${folder}/split.png` })
  assert.equal(await blank(), false, 'split canvas is blank')

  await page.evaluate(() => {
    window.gpLab.setShot('falls')
    window.gpLab.setLap(3)
    window.gpLab.pause()
  })
  await page.waitForTimeout(250)
  await page.screenshot({ path: `${folder}/falls-lap3.png` })
  assert.equal(await blank(), false, 'falls lap 3 canvas is blank')

  // Sweep the road and both edges with all four rigs at an angle. Do this
  // last because the staged poses replace the scripted race in the lab.
  const contacts = await page.evaluate(() => {
    const lab = window.gpLab
    lab.pause()
    const world = lab.world(),
      race = lab.race(),
      samples = world.track.samples

    let unsupported = 0,
      count = 0,
      worst = 1,
      worstAt = {},
      floating = 0,
      astride = 0,
      lean = 0
    const center = world.karts[0].root.position.clone()
    for (const p of samples) {
      if (p.s >= 650 && p.s < 760) continue
      for (const lane of [0, -0.87, 0.87]) {
        const lat = lane * (lane < 0 ? p.leftW : p.rightW)
        for (const k of race.gp.karts) {
          Object.assign(k, {
            x: p.x - p.nx * lat,
            y: p.y - p.ny * lat,
            z: p.z - p.nz * lat,
            yaw: p.yaw + 0.22,
            wrapS: p.s,
            mode: 'ground',
            yawRate: 3,
            driftOn: false,
            driftAngle: 0,
            inWater: p.surface === 'water',
          })
        }
        world.update(race, 16)
        for (const k of race.gp.karts) {
          const { root, kart: v } = world.karts[k.seat]
          lean = Math.max(lean, Math.abs(v.body.rotation.z))
          root.updateMatrixWorld(true)
          const floors = [],
            gaps = []
          for (let i = 0; i < 4; i++) {
            const wheel = v.spins[i]
            center.setFromMatrixPosition(wheel.matrixWorld)
            const scale = wheel.getWorldScale(root.scale.clone()).x
            floors[i] = world.surface.height(center.x, center.z, k.y)
            gaps[i] = center.y - v.radii[i] * scale - floors[i]
          }
          // Across the ledge of a raised lane four wheels cannot all touch.
          // Allow for that step and for nothing else.
          const step = Math.abs(floors[0] + floors[3] - floors[1] - floors[2])
          for (let i = 0; i < 4; i++) {
            const gap = gaps[i]
            if (!Number.isFinite(gap)) {
              unsupported++
              continue
            }
            count++
            if (gap < worst) {
              worst = gap
              worstAt = { s: p.s, lane, seat: k.seat, i }
            }
            if (gap > 0.2) astride++
            if (gap > 0.2 + step) floating++
          }
        }
      }
    }
    return { unsupported, count, worst, worstAt, floating, astride, lean }
  })
  console.log('Wheel contacts', contacts)
  assert(contacts.count > 24000)
  assert.equal(contacts.unsupported, 0, JSON.stringify(contacts))
  assert(contacts.worst >= 0, JSON.stringify(contacts.worstAt))
  assert.equal(contacts.floating, 0)
  assert(contacts.astride < contacts.count / 400)
  assert(contacts.lean > 0 && contacts.lean <= 0.046)
  assert.equal(errors.length, 0, errors.join('\n'))
} finally {
  await browser.close()
}
