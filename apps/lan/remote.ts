// Optional internet mode. A separate entry point keeps Joinstick's open HTTP
// routes and its unguarded upgrade handler off the public-facing listener.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { gate } from './signin'

const HOST = '__Host-FamilyKartHost'
const RACER = '__Host-FamilyKartRacer'
const sessionSeconds = 4 * 3600
const inviteSeconds = 15 * 60
const roomPattern = /^[BCDFGHJKLMNPQRSTVWXZ]{4}$/
const headerPattern = /^[a-z0-9-]{1,64}$/

// A host key may be a short phrase. Phones capitalize and add spaces, so
// neither matters.
const shortestKey = 6
function plainKey(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/\s+/g, '')
}
// Wrong keys a minute from everyone together. An address can be forged, so
// the limit for each visitor cannot protect a short key alone.
const wrongKeys = 60

type Role = 'host' | 'invite' | 'racer'
type Pass = { role: Role; room: string; id: string; until: number }
type ActiveRoom = { owner: string; id: string; timeout?: NodeJS.Timeout }

function equal(a: string, b: string) {
  const left = Buffer.from(a),
    right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

function cookie(req: IncomingMessage, name: string) {
  return req.headers.cookie
    ?.split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(name + '='))
    ?.slice(name.length + 1)
}

export function remoteMode() {
  const {
    KART_REMOTE_ORIGIN: origin,
    KART_HOST_KEY: key,
    KART_PREVIEW,
    KART_CLIENT_IP_HEADER: ipHeader = 'x-real-ip',
  } = process.env
  if (origin === undefined && key === undefined) return
  if (!origin || !key || KART_PREVIEW === '1')
    throw Error(
      'Remote mode requires KART_REMOTE_ORIGIN, KART_HOST_KEY, and no preview mode.',
    )
  const size = plainKey(key).length
  if (size < shortestKey || size > 128)
    throw Error(
      'KART_HOST_KEY needs ' +
        shortestKey +
        ' to 128 characters, not counting spaces.',
    )
  const url = new URL(origin)
  if (url.protocol !== 'https:' || url.origin !== origin)
    throw Error(
      'Set KART_REMOTE_ORIGIN to an exact HTTPS origin without a path or trailing slash.',
    )
  if (!headerPattern.test(ipHeader))
    throw Error('Set KART_CLIENT_IP_HEADER to a lowercase header name.')
  return new RemoteAccess(url, key, ipHeader)
}

export class RemoteAccess {
  private readonly rooms = new Map<string, ActiveRoom>()
  private readonly secret = randomBytes(32)
  private readonly failed = new Map<string, { count: number; until: number }>()
  private wrong = { count: 0, until: 0 }
  private readonly key: string
  constructor(
    readonly url: URL,
    key: string,
    // Caddy sets x-real-ip. Hosted proxies such as Render's put the visitor
    // first in x-forwarded-for.
    private readonly ipHeader = 'x-real-ip',
  ) {
    this.key = plainKey(key)
  }

  /** Counts wrong keys. Undefined means that nobody may try for now. */
  private keyMatches(text: string) {
    const now = Date.now()
    if (this.wrong.until <= now) this.wrong = { count: 0, until: now + 60000 }
    if (this.wrong.count >= wrongKeys) return
    const ok = equal(plainKey(text), this.key)
    if (!ok) this.wrong.count++
    return ok
  }

  // Used only for rate limits: the host key and signed passes guard access.
  clientIp(req: IncomingMessage) {
    const value = req.headers[this.ipHeader]
    const first = (Array.isArray(value) ? value[0] : value)?.split(',')[0]
    return first?.trim() || req.socket?.remoteAddress || 'local'
  }

  // The reverse proxy in front of this service overwrites these headers.
  // Only that proxy may reach the listener: loopback behind Caddy, or a
  // hosting platform that accepts no direct connections to the instance.
  secure(req: IncomingMessage) {
    return (
      req.headers.host === this.url.host &&
      req.headers['x-forwarded-proto'] === 'https'
    )
  }
  private signature(text: string) {
    return createHmac('sha256', this.secret).update(text).digest('base64url')
  }
  private issue(pass: Pass) {
    const body = [pass.role, pass.room, pass.id, pass.until].join('.')
    return body + '.' + this.signature(body)
  }
  private read(value: unknown, role: Role): Pass | undefined {
    if (typeof value !== 'string' || value.length > 180) return
    const parts = value.split('.')
    const [type, room, id, exp, sig] = parts
    if (
      parts.length !== 5 ||
      type !== role ||
      !equal(sig, this.signature(parts.slice(0, 4).join('.')))
    )
      return
    const until = Number(exp)
    if (
      until <= Date.now() ||
      (role !== 'host' && this.rooms.get(room)?.id !== id)
    )
      return
    return { role, room, id, until }
  }
  sessions(req: IncomingMessage) {
    return {
      host: this.read(cookie(req, HOST), 'host'),
      racer: this.read(cookie(req, RACER), 'racer'),
    }
  }
  // A room code alone cannot grant access. Its incarnation is tied to the
  // Joinstick resume token; reusing a four-letter code cannot revive old tickets.
  opened(room: string, token: string, owner: string) {
    const id = this.signature('room.' + token).slice(0, 22)
    const current: ActiveRoom = { owner, id }
    this.rooms.set(room, current)
    return () => {
      if (this.rooms.get(room) !== current) return
      // Keep returning players authenticated for Joinstick's host resume grace.
      current.timeout = setTimeout(() => {
        if (this.rooms.get(room) === current) this.rooms.delete(room)
      }, 60000)
      current.timeout.unref()
    }
  }
  private async login(req: IncomingMessage, res: ServerResponse) {
    if (
      req.headers.origin !== this.url.origin ||
      req.headers['content-type'] !== 'application/json'
    )
      return res.writeHead(403).end()
    const ip = this.clientIp(req)
    const previous = this.failed.get(ip)
    const limit =
      previous && previous.until > Date.now()
        ? previous
        : { count: 0, until: Date.now() + 60000 }
    if (limit.count >= 20)
      return res
        .writeHead(429, {
          'Retry-After': String(Math.ceil((limit.until - Date.now()) / 1000)),
        })
        .end()
    const length = Number(req.headers['content-length'])
    if (!Number.isInteger(length) || length < 1 || length > 1024)
      return res.writeHead(413).end()
    let data
    try {
      let body = ''
      for await (const chunk of req) body += chunk
      data = JSON.parse(body)
    } catch {
      return res.writeHead(400).end()
    }
    const until = Date.now() + sessionSeconds * 1000
    let pass: Pass
    const known =
      typeof data?.hostKey === 'string' && this.keyMatches(data.hostKey)
    if (known === undefined)
      return res.writeHead(429, { 'Retry-After': '60' }).end()
    if (known) {
      pass = {
        role: 'host',
        room: '',
        id: randomBytes(16).toString('base64url'),
        until,
      }
    } else {
      const invite = this.read(data?.invitation, 'invite')
      // The invitation is good, but the TV has dropped out for a moment. Its
      // room waits for it, and so can the driver.
      if (
        invite &&
        invite.room === data?.room &&
        this.rooms.get(invite.room)?.timeout
      )
        return res.writeHead(503, { 'Retry-After': '2' }).end()
      if (!invite || invite.room !== data?.room) {
        limit.count++
        if (this.failed.size >= 1024)
          this.failed.delete(this.failed.keys().next().value!)
        this.failed.set(ip, limit)
        return res.writeHead(403).end()
      }
      pass = { ...invite, role: 'racer', until }
    }
    const name = pass.role === 'host' ? HOST : RACER
    res.setHeader(
      'Set-Cookie',
      name +
        '=' +
        this.issue(pass) +
        '; Path=/; Max-Age=' +
        sessionSeconds +
        '; HttpOnly; Secure; SameSite=Strict',
    )
    res.writeHead(204).end()
  }
  // Return true only for a request allowed through to the game's static files.
  allow(req: IncomingMessage, res: ServerResponse, path: string) {
    const stop = (status: number) => {
      res.writeHead(status).end()
      return false
    }
    if (!this.secure(req)) return stop(403)
    const nonce = randomBytes(16).toString('base64')
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' wss://${this.url.host}; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`,
    )
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Robots-Tag', 'noindex, nofollow')
    if (path === '/session' && req.method === 'POST') {
      void this.login(req, res).catch(() => res.destroy())
      return false
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return stop(405)
    if (path === '/health') return true
    const { host, racer } = this.sessions(req)
    const code = new URL(req.url!, this.url).searchParams.get('room')
    if (path === '/config') {
      if (!host) return stop(403)
      let invitation = '',
        expiresAt = 0
      if (code) {
        const room = this.rooms.get(code)
        if (
          !roomPattern.test(code) ||
          !room ||
          room.timeout ||
          room.owner !== host.id
        )
          return stop(403)
        expiresAt = Date.now() + inviteSeconds * 1000
        invitation = this.issue({
          role: 'invite',
          room: code,
          id: room.id,
          until: expiresAt,
        })
      }
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(
        JSON.stringify({
          cloud: false,
          remote: true,
          addresses: [],
          port: Number(this.url.port || 443),
          invitation,
          expiresAt,
        }),
      )
      return false
    }
    if (path === '/pad/' || path === '/pad') {
      if (!racer || (code && racer.room !== code)) {
        gate(res, nonce, 'racer')
        return false
      }
      if (path === '/pad' || !code) {
        res.writeHead(302, { Location: '/pad/?room=' + racer.room }).end()
        return false
      }
      return true
    }
    if (path === '/' && !host) {
      gate(res, nonce, 'host')
      return false
    }
    if (path.startsWith('/assets/')) return !!(racer || host) || stop(403)
    if (
      path === '/' ||
      path === '/host' ||
      path === '/host/' ||
      path === '/studio/'
    )
      return !!host || stop(403)
    return stop(404)
  }
}
