import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(process.cwd(), 'packages/gp')
const BANNED = [
  'Math.random',
  'Date.now',
  'new Date',
  'performance.now',
  'crypto.',
  'setTimeout',
  'setInterval',
  'requestAnimationFrame',
  'document.',
  'window.',
]

function walk(dir: string, out: string[] = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (name.endsWith('.ts')) out.push(p)
  }
  return out
}

describe('GP package lint', () => {
  it('keeps packages/gp free of nondeterministic APIs and view imports', () => {
    const files = walk(ROOT)
    expect(files.length).toBeGreaterThan(0)
    const hits: string[] = []
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      for (const token of BANNED)
        if (text.includes(token)) hits.push(file + ' ' + token)
      if (
        /from\s+['"]three['"]/.test(text) ||
        /from\s+['"]\.\.\/view/.test(text) ||
        /from\s+['"].*apps\//.test(text) ||
        /import\s+['"]three['"]/.test(text)
      )
        hits.push(file + ' forbidden import')
    }
    expect(hits).toEqual([])
  })
})
