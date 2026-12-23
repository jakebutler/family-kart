// Looks over a Grand Prix course and races it between CPU drivers.
//   node tools/gp-audit.mjs falls    One course, in a few seconds.
//   node tools/gp-audit.mjs          Every course.
// Fails if it finds an error. Warnings are for the author to judge.
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['tools/gp-audit.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
})
const code = Buffer.from(outputFiles[0].contents).toString('base64')
await import(`data:text/javascript;base64,${code}`)
