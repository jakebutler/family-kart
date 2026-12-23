import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { remoteMode, RemoteAccess } from '../apps/lan/remote'

const url = new URL('https://race.example.test')
const hostKey = 'a'.repeat(64)
const room = 'BCDF'
function request(
  access: RemoteAccess,
  path: string,
  cookie = '',
  body?: object,
) {
  return new Promise<{
    code: number
    cookie: string
    data?: { invitation: string }
  }>((resolve, reject) => {
    const post = JSON.stringify(body)
    const req = Object.assign(Readable.from(post ? [post] : []), {
      headers: {
        host: url.host,
        'x-forwarded-proto': 'https',
        origin: url.origin,
        'content-type': 'application/json',
        'content-length': String(post?.length),
        cookie,
      },
      url: path,
      method: post ? 'POST' : 'GET',
    }) as unknown as IncomingMessage
    let code = 0
    let nextCookie = ''
    const res = {
      setHeader(name: string, value: string) {
        if (name === 'Set-Cookie') nextCookie = value.split(';')[0]
      },
      writeHead(n: number) {
        code = n
        return this
      },
      end(value?: string) {
        resolve({
          code,
          cookie: nextCookie,
          data: value ? JSON.parse(value) : undefined,
        })
      },
      destroy() {
        reject(Error('Unexpected server failure'))
      },
    }
    if (access.allow(req, res as unknown as ServerResponse, path.split('?')[0]))
      reject(Error('Unexpected static request'))
  })
}
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})
describe('Private remote invitations', () => {
  it('cannot silently switch to LAN when configuration is incomplete', () => {
    vi.stubEnv('KART_HOST_KEY', hostKey)
    for (const origin of [
      undefined,
      'http://race.example.test',
      'https://race.example.test/test',
    ]) {
      vi.stubEnv('KART_REMOTE_ORIGIN', origin)
      expect(() => remoteMode()).toThrow()
    }
    vi.stubEnv('KART_REMOTE_ORIGIN', url.origin)
    vi.stubEnv('KART_PREVIEW', '1')
    expect(() => remoteMode()).toThrow()
  })
  it('reads the visitor address from the configured proxy header', () => {
    const req = (headers: Record<string, string>) =>
      ({
        headers,
        socket: { remoteAddress: '10.0.0.9' },
      }) as unknown as IncomingMessage
    const caddy = new RemoteAccess(url, hostKey)
    expect(caddy.clientIp(req({ 'x-real-ip': '198.51.100.4' }))).toBe(
      '198.51.100.4',
    )
    expect(caddy.clientIp(req({}))).toBe('10.0.0.9')
    const render = new RemoteAccess(url, hostKey, 'x-forwarded-for')
    expect(
      render.clientIp(
        req({ 'x-forwarded-for': '203.0.113.7, 10.1.2.3, 10.4.5.6' }),
      ),
    ).toBe('203.0.113.7')
    vi.stubEnv('KART_HOST_KEY', hostKey)
    vi.stubEnv('KART_REMOTE_ORIGIN', url.origin)
    vi.stubEnv('KART_CLIENT_IP_HEADER', 'X-Forwarded-For')
    expect(() => remoteMode()).toThrow()
  })
  it('accepts a simple key however a phone types it', async () => {
    vi.stubEnv('KART_REMOTE_ORIGIN', url.origin)
    for (const short of ['', 'fox', ' f o x e s ']) {
      vi.stubEnv('KART_HOST_KEY', short)
      expect(() => remoteMode()).toThrow()
    }
    vi.stubEnv('KART_HOST_KEY', 'River otter 7')
    const access = remoteMode()!
    for (const key of ['River otter 7', ' river Otter 7 ', 'riverotter7'])
      expect(
        (await request(access, '/session', '', { hostKey: key })).code,
      ).toBe(204)
    for (const key of ['river otter', '', 'river otter 77'])
      expect(
        (await request(access, '/session', '', { hostKey: key })).code,
      ).toBe(403)
  })
  it('limits wrong keys from many addresses, but not invitations', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const access = new RemoteAccess(url, 'river otter 7')
    const host = (
      await request(access, '/session', '', { hostKey: 'river otter 7' })
    ).cookie
    const owner = access.sessions({
      headers: { cookie: host },
    } as IncomingMessage).host!
    access.opened(room, 'first', owner.id)
    const { data } = await request(access, '/config?room=' + room, host)
    let from = 0
    vi.spyOn(access, 'clientIp').mockImplementation(() => 'visitor ' + from++)
    const attempt = async (key: string) =>
      (await request(access, '/session', '', { hostKey: key })).code
    for (let i = 0; i < 60; i++) expect(await attempt('guess' + i)).toBe(403)
    expect(await attempt('river otter 7')).toBe(429)
    const login = { room, invitation: data!.invitation }
    expect((await request(access, '/session', '', login)).code).toBe(204)
    vi.setSystemTime(Date.now() + 60001)
    expect(await attempt('river otter 7')).toBe(204)
  })
  it('limits invalid sign-ins for a minute', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const access = new RemoteAccess(url, hostKey)
    for (let i = 0; i < 20; i++) {
      expect(
        (await request(access, '/session', '', { hostKey: 'invalid' })).code,
      ).toBe(403)
    }
    expect((await request(access, '/session', '', { hostKey })).code).toBe(429)
    vi.setSystemTime(Date.now() + 60001)
    expect((await request(access, '/session', '', { hostKey })).code).toBe(204)
  })
  it('expires the invite at 15 minutes and active grants at 4 hours', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const clock = Date.now()
    const access = new RemoteAccess(url, hostKey)
    const host = (await request(access, '/session', '', { hostKey })).cookie
    const owner = access.sessions({
      headers: { cookie: host },
    } as IncomingMessage).host!
    access.opened(room, 'first incarnation', owner.id)
    const { data } = await request(access, '/config?room=' + room, host)
    const login = { room, invitation: data!.invitation }
    const session = await request(access, '/session', '', login)
    expect(session.code).toBe(204)
    vi.setSystemTime(clock + 900000)
    expect((await request(access, '/session', '', login)).code).toBe(403)
    const req = { headers: { cookie: session.cookie } } as IncomingMessage
    expect(access.sessions(req).racer?.room).toBe(room)
    vi.setSystemTime(clock + 14400000)
    expect(access.sessions(req).racer).toBeUndefined()
    expect((await request(access, '/config', host)).code).toBe(403)
  })
  it('asks a driver to wait while the TV is reconnecting', async () => {
    const access = new RemoteAccess(url, hostKey)
    const host = (await request(access, '/session', '', { hostKey })).cookie
    const owner = access.sessions({
      headers: { cookie: host },
    } as IncomingMessage).host!
    const away = access.opened(room, 'first incarnation', owner.id)
    const { data } = await request(access, '/config?room=' + room, host)
    const login = { room, invitation: data!.invitation }
    away()
    // Waiting never counts as a failed sign-in.
    for (let i = 0; i < 30; i++)
      expect((await request(access, '/session', '', login)).code).toBe(503)
    access.opened(room, 'first incarnation', owner.id)
    expect((await request(access, '/session', '', login)).code).toBe(204)
  })
  it('does not carry an invite to a reused code or another host session', async () => {
    const access = new RemoteAccess(url, hostKey)
    const host = (await request(access, '/session', '', { hostKey })).cookie
    const other = (await request(access, '/session', '', { hostKey })).cookie
    const owner = access.sessions({
      headers: { cookie: host },
    } as IncomingMessage).host!
    access.opened(room, 'first incarnation', owner.id)
    const path = '/config?room=' + room
    const { data } = await request(access, path, host)
    expect((await request(access, path, other)).code).toBe(403)
    access.opened(room, 'second incarnation', owner.id)
    expect(
      (
        await request(access, '/session', '', {
          room,
          invitation: data!.invitation,
        })
      ).code,
    ).toBe(403)
  })
})
