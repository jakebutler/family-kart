import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createServer, type Server } from 'node:http'
import { attach } from 'joinstick'
import { WebSocket, WebSocketServer } from 'ws'
import type { RemoteAccess } from './remote'

// Joinstick handles its own HTTP routes before existing listeners and accepts
// both create and join on a single upgrade path. Keep it on an unbound server.
// A loopback hop lets the gateway check full JSON messages without touching
// private SDK internals or implementing WebSocket framing.
export async function attachRemote(server: Server, access: RemoteAccess) {
  const relay = createServer()
  attach(relay, { publicUrl: access.url.origin, clientIpHeader: 'x-real-ip' })
  const key = randomBytes(32).toString('hex')
  const local = createServer((_, res) => res.writeHead(404).end())
  local.on('upgrade', (req, socket, head) => {
    if (req.headers['x-private-relay'] !== key) return socket.destroy()
    relay.emit('upgrade', req, socket, head)
  })
  local.listen(0, '127.0.0.1')
  await once(local, 'listening')
  const addr = local.address()
  if (!addr || typeof addr === 'string') throw Error('Relay failed to bind')
  const upstream = 'ws://127.0.0.1:' + addr.port + '/joinstick/ws'
  const gateway = new WebSocketServer({
    noServer: true,
    maxPayload: 8 * 1024,
    perMessageDeflate: false,
  })
  server.on('close', () => {
    gateway.close()
    local.close()
  })
  server.on('upgrade', (req, socket, head) => {
    const { host, racer } = access.sessions(req)
    socket.on('error', () => socket.destroy())
    if (
      req.url !== '/joinstick/ws' ||
      !access.secure(req) ||
      req.headers.origin !== access.url.origin ||
      (!host && !racer) ||
      gateway.clients.size >= 64
    ) {
      socket.end(
        'HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n',
      )
      return
    }
    gateway.handleUpgrade(req, socket, head, (client) => {
      const peer = new WebSocket(upstream, {
        headers: {
          'x-private-relay': key,
          'x-real-ip': req.headers['x-real-ip'] || '127.0.0.1',
        },
        handshakeTimeout: 3000,
        perMessageDeflate: false,
      })
      let role: 'host' | 'racer' | undefined
      let offline: (() => void) | undefined
      let deadline = setTimeout(() => client.close(1008, 'Sign in again'), 8000)
      const pending: string[] = []
      peer.on('open', () => {
        for (const msg of pending) peer.send(msg)
        pending.length = 0
      })
      peer.on('error', () => client.close(1011))
      client.on('error', () => peer.terminate())
      client.on('close', () => {
        clearTimeout(deadline)
        peer.close()
      })
      peer.on('close', () => {
        offline?.()
        client.close()
      })
      const reject = () => {
        client.close(1008, 'Room access denied')
        peer.terminate()
      }
      client.on('message', (data, binary) => {
        if (client.readyState !== WebSocket.OPEN) return
        if (binary) return reject()
        const msg = data.toString()
        let m
        try {
          m = JSON.parse(msg)
        } catch {
          return reject()
        }
        if (!role) {
          const grant =
            m?.t === 'create' ? host : m?.t === 'join' ? racer : undefined
          if (!grant || grant.until <= Date.now()) return reject()
          role = grant.role === 'host' ? 'host' : 'racer'
          clearTimeout(deadline)
          deadline = setTimeout(
            () => client.close(1008, 'Session expired'),
            grant.until - Date.now(),
          )
        }
        // Enforce every frame, including retries after an unsuccessful join.
        if (role === 'host') {
          if (!['create', 'send', 'pad', 'kick', 'pong'].includes(m?.t))
            return reject()
        } else if (
          !['join', 'msg', 'input', 'pong'].includes(m?.t) ||
          (m.t === 'join' && m.room !== racer?.room)
        )
          return reject()
        if (peer.readyState === WebSocket.CONNECTING) {
          if (pending.length >= 8) return reject()
          pending.push(msg)
        } else if (
          peer.readyState === WebSocket.OPEN &&
          peer.bufferedAmount < 256 * 1024
        )
          peer.send(msg)
        else reject()
      })
      peer.on('message', (data) => {
        if (client.readyState !== WebSocket.OPEN) return
        if (client.bufferedAmount > 512 * 1024) return reject()
        const msg = data.toString()
        if (role === 'host' && !offline && host) {
          const response = JSON.parse(msg)
          if (response.t === 'created')
            offline = access.opened(response.room, response.hostToken, host.id)
        }
        client.send(msg)
      })
    })
  })
}
