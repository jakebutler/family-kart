// Packaged alongside dist/. Browser startup is optional. The server stays in the
// foreground so the owner can always stop it with Control+C in Terminal.
import { execFile } from 'node:child_process'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'

function available(port) {
  const probe = createServer()
  return new Promise((resolve, reject) => {
    probe.once('error', (err) => {
      if (err.code === 'EADDRINUSE') resolve(false)
      else reject(err)
    })
    probe.listen(port, '0.0.0.0', () => probe.close(() => resolve(true)))
  })
}

let port = 3000
while (port < 3010 && !(await available(port))) port++
if (port === 3010)
  throw new Error(
    'Ports 3000–3009 are busy. Quit other running copies and try again.',
  )
process.env.PORT = String(port)
process.env.KART_PREVIEW = '0'
await import('./dist/server.mjs')

const host = 'http://127.0.0.1:' + port
let online = false
for (let attempt = 0; attempt < 20; attempt++) {
  try {
    const response = await fetch(host + '/health', {
      signal: AbortSignal.timeout(1000),
    })
    if (response.ok && (await response.json()).app === 'Family Kart') {
      online = true
      break
    }
  } catch {
    // A listener may still be starting up.
  }
  await delay(100)
}
if (!online) {
  console.warn(
    'Check the address printed above. The health check did not finish.',
  )
} else if (process.platform === 'darwin') {
  execFile('/usr/bin/open', ['-a', 'Google Chrome', host], (error) => {
    if (!error) return
    execFile('/usr/bin/open', [host], (fallbackError) => {
      if (fallbackError) console.warn('Open ' + host + ' in your browser.')
    })
  })
}
