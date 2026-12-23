import { build } from 'esbuild'
import { expect, it } from 'vitest'

// Each course is a download of its own, so any of its files may be the first of
// the view that runs. Files that import each other in a ring then find a value
// that is not there yet, and the page stays dark. Only the finished app shows
// it, not the tests and tools, so no rings.
it('has no files that import each other in a ring', async () => {
  const { metafile } = await build({
    entryPoints: ['packages/view/gp/all.ts', 'packages/view/index.ts'],
    bundle: true,
    write: false,
    metafile: true,
    outdir: 'unused',
  })
  const next = new Map(
    Object.entries(metafile.inputs)
      .filter(([file]) => /^packages\/view\/gp\/[^/]+$/.test(file))
      .map(([file, { imports }]) => [
        file,
        imports.filter((i) => i.kind !== 'dynamic-import').map((i) => i.path),
      ]),
  )
  const rings: string[] = []
  const done = new Set<string>()
  const walk = (file: string, way: string[]) => {
    if (way.includes(file)) {
      rings.push([...way.slice(way.indexOf(file)), file].join(' > '))
      return
    }
    if (done.has(file)) return
    for (const to of next.get(file) ?? []) walk(to, [...way, file])
    done.add(file)
  }
  for (const file of next.keys()) walk(file, [])
  expect(next.size).toBeGreaterThan(30)
  expect(rings).toEqual([])
})
