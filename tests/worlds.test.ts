import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const read = (path: string) =>
  readFileSync(new URL(`../packages/view/${path}`, import.meta.url), 'utf8')

/** Only courses have them, and nobody else asks. */
const OWN = ['bounds']

// `raise` fills these fields. The types trust that it does, so a world with a
// `raise` of its own can forget one and only fall over once it is opened.
test.each(['show/world.ts', 'battle/world.ts'])(
  '%s fills every field that its parent leaves open',
  (path) => {
    const open = [
      ...read('gp/index.ts').matchAll(/^ {2}(?:\w+ )*(\w+)!:/gm),
    ].map((m) => m[1])
    expect(open).toContain('decals')
    const text = read(path)
    const missing = open.filter((f) => !text.includes(`this.${f} = `))
    expect(missing.filter((f) => !OWN.includes(f))).toEqual([])
  },
)
