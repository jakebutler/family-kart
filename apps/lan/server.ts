import { attach } from 'joinstick'
import { remoteMode } from './remote'
import { attachRemote } from './bridge'
import { lanAddresses } from './addresses'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { networkInterfaces } from 'node:os'
import { fileURLToPath } from 'node:url'

const remote = remoteMode()
const cloud = process.env.KART_PREVIEW === '1'
const port = Number(process.env.PORT || 3000)
// Remote mode stays on loopback behind Caddy. A hosting platform whose own
// proxy is the only way in (Render) sets KART_LISTEN_HOST=0.0.0.0.
const listenHost = remote
  ? process.env.KART_LISTEN_HOST || '127.0.0.1'
  : '0.0.0.0'
const addresses = () => lanAddresses(networkInterfaces())
const server = createServer((req, res) => {
  let path: string
  try {
    path = new URL(req.url || '/', 'http://localhost').pathname
  } catch {
    res.writeHead(400).end()
    return
  }
  if (path === '/studio') path = '/studio/'
  const local =
    !!remote ||
    cloud ||
    ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(
      req.socket.remoteAddress || '',
    )
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (remote && !remote.allow(req, res, path)) return
  if (path === '/health') {
    res
      .writeHead(200, { 'Content-Type': 'application/json' })
      .end('{"app":"Family Kart","version":"0.3.0"}')
    return
  }
  if (path === '/config' && local) {
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(
      JSON.stringify({
        cloud,
        remote: false,
        invitation: '',
        expiresAt: 0,
        addresses: cloud ? [] : addresses(),
        port,
      }),
    )
    return
  }
  if (
    path === '/' ||
    path === '/host' ||
    path === '/pad' ||
    (!local && (path.startsWith('/host/') || path.startsWith('/studio/')))
  ) {
    res
      .writeHead(302, {
        Location: local && path !== '/pad' ? '/host/' : '/pad/',
      })
      .end()
    return
  }
  if (
    !['/pad/', '/host/', '/studio/'].includes(path) &&
    !/^\/assets\/[\w.-]+\.(js|css|svg|woff2?)$/.test(path)
  ) {
    res.writeHead(404).end('Not found')
    return
  }
  const ext = path.split('.').pop()!
  const types: Record<string, string> = {
    js: 'text/javascript',
    css: 'text/css',
    svg: 'image/svg+xml',
    woff: 'font/woff',
    woff2: 'font/woff2',
  }
  const file = new URL(
    './public' + path + (path.endsWith('/') ? 'index.html' : ''),
    import.meta.url,
  )
  readFile(fileURLToPath(file))
    .then((data) =>
      res
        .writeHead(200, { 'Content-Type': types[ext] || 'text/html' })
        .end(data),
    )
    .catch(() => res.writeHead(404).end())
})
if (remote) await attachRemote(server, remote)
else attach(server)
server.on('error', (error) => {
  console.error(
    'Could not start the game.',
    error.message,
    'Close other running copies or change PORT.',
  )
  process.exit(1)
})
server.listen(port, listenHost, () => {
  if (remote) {
    console.log(
      'Family Kart private relay on ' +
        listenHost +
        ':' +
        port +
        ' for ' +
        remote.url.origin,
    )
    return
  }
  console.log(
    '\n  FAMILY KART  /  Local game\n\n  Open on this laptop: http://127.0.0.1:' +
      port +
      '\n',
  )
  for (const ip of addresses())
    console.log('  Phone: http://' + ip + ':' + port + '/pad/')
  console.log('\n  Leave this window open. Press Ctrl+C to stop.\n')
})
