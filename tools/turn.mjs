import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { setTimeout } from 'node:timers/promises'

const gone = (pid) => {
  try {
    process.kill(pid, 0)
    return false
  } catch (e) {
    return e.code === 'ESRCH'
  }
}

/**
 * Waits for one of a few places, so that several people can take pictures on
 * one machine without slowing each other to a crawl. Who came first goes
 * first. Frees the place at the end.
 */
export async function takeTurn(places = 2) {
  // Started by a job that has its turn already.
  if (process.env.FAMILY_KART_TURN) return
  const line = `${tmpdir()}/family-kart-line`
  mkdirSync(line, { recursive: true })
  const mine = `${Date.now()}-${process.pid}`
  writeFileSync(`${line}/${mine}`, '')
  const held = []
  process.on('exit', () => {
    rmSync(`${line}/${mine}`, { force: true })
    for (const dir of held) rmSync(dir, { recursive: true, force: true })
  })
  for (const sign of ['SIGINT', 'SIGTERM'])
    process.once(sign, () => process.exit(1))
  const said = Date.now()
  let told = false
  for (;;) {
    let ahead = 0
    for (const name of readdirSync(line).sort()) {
      if (name === mine) break
      if (gone(Number(name.split('-')[1])))
        rmSync(`${line}/${name}`, { force: true })
      else ahead++
    }
    for (let i = 0; i < places && ahead < places; i++) {
      const dir = `${tmpdir()}/family-kart-turn-${i}`
      try {
        mkdirSync(dir)
        writeFileSync(`${dir}/pid`, String(process.pid))
        held.push(dir)
        rmSync(`${line}/${mine}`, { force: true })
        return
      } catch {
        try {
          // Somebody has it. Are they still there?
          if (gone(Number(readFileSync(`${dir}/pid`, 'utf8'))))
            rmSync(dir, { recursive: true, force: true })
        } catch {
          // They are only just moving in.
        }
      }
    }
    if (!told && Date.now() - said > 3000) {
      told = true
      console.log(`Waiting for a turn to take pictures: ${ahead} before me.`)
    }
    await setTimeout(400)
  }
}
