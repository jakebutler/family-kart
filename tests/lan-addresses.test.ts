import { describe, it, expect } from 'vitest'
import type { NetworkInterfaceInfo } from 'node:os'
import { lanAddresses } from '../apps/lan/addresses'

const v4 = (address: string, internal = false) =>
  ({ address, family: 'IPv4', internal }) as NetworkInterfaceInfo

describe('LAN phone addresses', () => {
  it('prefers Wi-Fi over a VPN tunnel even when the tunnel uses 10.x', () => {
    expect(
      lanAddresses({
        lo0: [v4('127.0.0.1', true)],
        utun4: [v4('10.5.0.2')],
        en0: [v4('172.16.105.86')],
      }),
    ).toEqual(['172.16.105.86', '10.5.0.2'])
  })

  it('keeps home-router ranges first among physical adapters', () => {
    expect(
      lanAddresses({ en1: [v4('10.0.0.4')], en0: [v4('192.168.1.20')] }),
    ).toEqual(['192.168.1.20', '10.0.0.4'])
  })
})
