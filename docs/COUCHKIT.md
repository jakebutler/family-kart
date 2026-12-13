# Should Family Kart use CouchKit?

**Keep the browser game and Node/Joinstick relay for the four-iPhone test.** CouchKit would make sense for a future native Apple TV edition. Its controller design is worth trying independently if the physical test uncovers a problem.

## What fits the living room

- **Phones.** [CouchKit](https://couchkit.github.io/) serves a QR-linked browser controller locally. Safari needs no installation. Four seats are the default. [Layouts](https://couchkit.github.io/guide/controllers) support steering, pedals, custom HTML and per-player updates. On iPhones using plain HTTP, motion access can be restricted. The wheel falls back to touch. Keep large touch targets available throughout.
- **Display.** The [Swift host](https://couchkit.github.io/guide/quickstart) supports tvOS and a macOS preview. The [experimental 3D runtime](https://couchkit.github.io/guide/3d#limitations) creates no WebGL surface in the Mac preview. The [browser showcase](https://github.com/CouchKit/CouchKit/blob/15c76a1912bac8bf23aea6690d40c188cb031ceb/Examples/web-play.html#L1573) explicitly lacks a LAN pad server. Our Mac needs to render four Three.js views over HDMI to an Android TV. A native port would also require adapting the DOM lobby and audio to the [TV runtime](https://couchkit.github.io/reference/js-api).
- **Input.** The [phone SDK](https://github.com/CouchKit/CouchKit/blob/15c76a1912bac8bf23aea6690d40c188cb031ceb/Sources/CouchKit/Resources/couchkit-phone.js#L1906-L1968) groups axis changes roughly every 16 ms and sends button changes immediately. The [wire protocol](https://couchkit.github.io/reference/wire-protocol) carries state, actions and pings on one ordered TCP WebSocket per phone. Older queued data can delay fresh turns. The send interval gives no touch-to-TV latency guarantee. A held input can remain unchanged between 1.5 s pings. The 5 s seat timeout is too slow for our 500 ms loss limit.

## Remote play on Linux

I found no supported Linux host in the [package manifest](https://github.com/CouchKit/CouchKit/blob/15c76a1912bac8bf23aea6690d40c188cb031ceb/Package.swift). Its [LAN service](https://couchkit.github.io/guide/security-and-fit) uses plain HTTP and WebSockets without authentication. Seat tokens assist reconnection. Keep both LAN servers private. For internet play, run the shared simulation on Linux with authenticated rooms, expiring invitations and secure WebSockets. Have each browser render its own view from snapshots, predict local steering and reconcile against the server. Test delay and loss across two households before expanding.

## Smallest useful experiment

If K05 identifies controller friction, trial the [MIT-licensed](https://github.com/CouchKit/CouchKit/blob/15c76a1912bac8bf23aea6690d40c188cb031ceb/LICENSE) phone widgets on a separate branch. Retain copyright and license notices. Adapt widget state to [our pad](../apps/pad/main.ts), preserving the 100 ms input refresh, seat checks and immediate release on blur. Keep the host unchanged.

Compare on the same Mac, Wi-Fi, TV and four iPhones. Film 20 turns per phone at 120 fps or faster. Require p95 touch-to-turn ≤150 ms on each phone, four ready within 120 s, held controls neutral within 500 ms of loss, no fifth-player takeover and three runs without rescanning. Adopt only if the observed problem improves and every K05 check still passes.

**Evidence scope.** Reviewed official docs and source at [15c76a1](https://github.com/CouchKit/CouchKit/commit/15c76a1912bac8bf23aea6690d40c188cb031ceb). No CouchKit installation, device benchmark or migration was performed.
