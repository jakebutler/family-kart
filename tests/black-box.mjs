// What became of a browser that went away in the middle of a rehearsal? Notes
// every crash and every page that closes, and how much memory each one held.
import { execFile } from 'node:child_process'
import { writeFileSync, appendFileSync } from 'node:fs'
import { promisify } from 'node:util'

const run = promisify(execFile)
const megabytes = (bytes) => Math.round(bytes / 1048576)

/**
 * Give it every page by `watch(page, name)`. Lines go to `file`. Trouble is
 * also printed. Call `done()` before the browser is closed on purpose.
 */
export async function blackBox(browser, file, every = 10000) {
  const began = performance.now()
  const pages = new Map()
  let over = false
  writeFileSync(file, '')
  const note = (text, loud = false) => {
    const line = `[${((performance.now() - began) / 1000).toFixed(0)}s] ${text}`
    appendFileSync(file, line + '\n')
    if (loud && !over) console.log(line)
  }
  browser.on('disconnected', () => note('browser is gone', true))
  const session = await browser.newBrowserCDPSession()
  async function weigh() {
    const parts = []
    for (const [name, page] of pages) {
      if (page.isClosed()) continue
      const heap = await Promise.race([
        page.evaluate(() => performance.memory?.usedJSHeapSize ?? 0),
        new Promise((done) => setTimeout(done, 4000)),
      ]).catch(() => undefined)
      parts.push(
        name + ' heap ' + (heap === undefined ? 'busy' : megabytes(heap)),
      )
    }
    const { processInfo } = await session.send('SystemInfo.getProcessInfo')
    const pids = processInfo.map((p) => p.id).join(',')
    const { stdout } = await run('ps', ['-o', 'pid=,rss=', '-p', pids])
    const held = new Map(
      stdout
        .trim()
        .split('\n')
        .map((l) => l.trim().split(/\s+/).map(Number)),
    )
    for (const p of processInfo)
      if (held.has(p.id))
        parts.push(p.type + ' ' + megabytes(held.get(p.id) * 1024))
    note(parts.join(', ') + ' MB')
  }
  const clock = setInterval(() => void weigh().catch(() => {}), every)
  clock.unref()
  return {
    watch(page, name) {
      pages.set(name, page)
      page.on('crash', () => note(name + ' crashed', true))
      page.on('close', () => note(name + ' closed'))
    },
    note,
    done() {
      over = true
      clearInterval(clock)
    },
  }
}
