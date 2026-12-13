import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const folder = 'test-results/lab'
await mkdir(folder, { recursive: true })
const soft = process.platform === 'linux' && !existsSync('/dev/dri')
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  env: soft
    ? {
        ...process.env,
        EGL_PLATFORM: 'surfaceless',
        LIBGL_ALWAYS_SOFTWARE: '1',
        LP_NUM_THREADS: '2',
      }
    : process.env,
  args: soft
    ? [
        '--use-gl=angle',
        '--use-angle=gl-egl',
        '--ignore-gpu-blocklist',
        '--disable-gpu-compositing',
        '--disable-dev-shm-usage',
      ]
    : [],
})
try {
  const page = await browser.newPage({
    viewport: { width: 1100, height: 670 },
    offline: true,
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
  const html = await readFile(process.argv[2] || 'Impact-Lab.html', 'utf8')
  await page.setContent(html)
  assert.equal(await page.locator('#title').textContent(), 'Clean hit')
  await page.screenshot({ path: folder + '/opening.jpg' })
  await page.selectOption('#speed', '1')
  const options = page.locator('#clips button')
  assert.equal(await options.count(), 8)
  for (let i = 0; i < 8; i++) {
    const button = options.nth(i)
    await button.click()
    assert.equal(
      await page.locator('#title').textContent(),
      await button.textContent(),
    )
    await page.waitForFunction(
      () => document.getElementById('scrub').value === '76',
      null,
      { timeout: 12000 },
    )
    await page.click('#event')
    const expected = Number(
      (await page.locator('#event').textContent()).split(' ').pop(),
    )
    assert.equal(Number(await page.inputValue('#scrub')), expected)
    const loss = await page.locator('#status').textContent()
    assert.equal(loss, [0, 5].includes(i) ? '−1 balloon' : 'No loss')
    await page.click('#back')
    assert.equal(await page.locator('#status').textContent(), 'Approach')
    await page.click('#forward')
    assert.equal(await page.locator('#status').textContent(), loss)
    console.log(await button.textContent(), expected, loss)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await options.nth(1).click()
  await page.selectOption('#camera', '1')
  await page.click('#event')
  for (let i = 0; i < 6; i++) await page.click('#forward')
  await page.screenshot({ path: folder + '/phone.jpg' })
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  )
  assert.deepEqual(errors, [])
  console.log('All 8 offline playbacks and frame step checks passed')
} finally {
  await browser.close()
}
