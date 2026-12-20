import type { NetworkInterfaceInfo } from 'node:os'

type Interfaces = Record<string, NetworkInterfaceInfo[] | undefined>

export const lanAddresses = (interfaces: Interfaces) =>
  Object.entries(interfaces)
    .flatMap(([name, list]) =>
      (list || [])
        .filter((a) => !a.internal && a.family === 'IPv4')
        .map((a) => ({ name, ip: a.address })),
    )
    .sort((a, b) => priority(a.name, a.ip) - priority(b.name, b.ip))
    .map((a) => a.ip)

// VPN tunnels (utun, wg, tailscale…) are usually unreachable from phones on
// the same Wi-Fi, so the QR code must prefer a physical adapter.
function priority(name: string, ip: string) {
  const tunnel = /^(utun|tun|tap|ppp|ipsec|wg|tailscale|zt|gif|stf)/i.test(name)
  const range = ip.startsWith('192.168.')
    ? 0
    : ip.startsWith('10.') || /^172\.(1[6-9]|2\d|3[01])\./.test(ip)
      ? 1
      : 2
  return (tunnel ? 10 : 0) + range
}
