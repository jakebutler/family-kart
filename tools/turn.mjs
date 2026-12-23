import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { setTimeout } from 'node:timers/promises'

/**
 * Waits for one of a few places, so that several people can take pictures on
 * one machine without slowing each other to a crawl. Frees it at the end.
 */
export async function takeTurn(places = 2) {
  // Started by a job that has its turn already.
  if (process.env.FAMILY_KART_TURN) return
  const said = Date.now()
  let told = false
  for (;;) {
    for (let i = 0; i < places; i++) {
      const dir = `${tmpdir()}/family-kart-turn-${i}`
      try {
        mkdirSync(dir)
        writeFileSync(`${dir}/pid`, String(process.pid))
        process.on('exit', () => rmSync(dir, { recursive: true, force: true }))
        return
      } catch {
        try {
          // Somebody has it. Are they still there?
          process.kill(Number(readFileSync(`${dir}/pid`, 'utf8')), 0)
        } catch (e) {
          if (e.code === 'ESRCH') rmSync(dir, { recursive: true, force: true })
        }
      }
    }
    if (!told && Date.now() - said > 3000) {
      told = true
      console.log('Waiting for another picture job to finish.')
    }
    await setTimeout(400)
  }
}
