# Private play across households

Use this optional Linux setup when drivers need to see and steer their karts away from the TV. The host opens a Chromium browser, keeps the game visible, and sends the race invitation to family members. The Linux process serves the app and relays commands and camera snapshots. **The host browser runs the simulation.** Closing it ends play. Keep the host laptop plugged in and awake.

The Mac launcher and `npm start` without remote configuration serve a trusted LAN. Never expose that listener to the internet or proxy it to a public hostname. The signed-in workspace preview is separate from family access. Nothing in the source package provisions a server, buys a domain or opens a public port.

## Rehearse locally before deployment

Use Node 22.12 or newer, npm and OpenSSL 3. The tests use disposable credentials and a TLS certificate on the loopback interface. They do not use a public hostname.

```sh
npm ci
npm run build
npm run check
npm run e2e:remote
```

The last command tests HTTPS sign-in and authenticated WebSockets through a local reverse proxy. It creates a host, joins four clients, sends controls and snapshots, rejects a fifth client and checks controller and host reconnection. It also checks origin and role separation. Unit tests check 15-minute invitation expiry, four-hour sessions and reused room codes. Use `E2E_PORT=3244 npm run e2e:remote` if the default test port 3243 is busy.

For the additional browser rehearsal on Linux install Chromium and NSS `certutil` (Debian package `libnss3-tools`). Run `npm run e2e:remote -- --browser`. It uses a temporary browser home and certificate database and opens the app through the local HTTPS proxy. A test on one computer cannot establish latency, phone thermals or reliability between two homes.

## Linux setup

Choose an existing Linux host with a dedicated hostname, for example `kart.example.org`. The example assumes Caddy 2 and Node run on the same machine. Point the DNS record at that machine. Use a single Node process. Permit the proxy to receive HTTP and HTTPS on ports 80 and 443. Keep the game and any internal relay ports closed to inbound traffic. Preserve existing administrative access and firewall rules.

1. Build from the project source on Linux as an unprivileged user. Copy the runtime to a fresh directory `/opt/family-kart` readable by the service user. The runtime needs `dist/`, `node_modules/` installed on Linux, `package.json` and `tools/linux/start.mjs`. Keep the files read-only for the service. The source, test logs and Mac runtime can stay outside this directory. If using the whole source tree, run the build above first. Confirm `/usr/bin/node --version` is at least 22.12 or update the absolute path in [the service file](../tools/linux/family-kart.service).

2. Create a fresh secret **outside the project**. The following example refuses to overwrite an existing file. Change the hostname first. Keep the exact HTTPS origin with no path or trailing slash. Use the default HTTPS port unless you update the proxy and origin together.

```sh
sudo sh -eu -c '
  umask 077
  set -C
  key=$(openssl rand -hex 32)
  printf "%s\n" "KART_REMOTE_ORIGIN=https://kart.example.org" "KART_HOST_KEY=$key" "PORT=3456" > /etc/family-kart.env
'
```

Store the generated key in the host's password manager. A phrase of 6 to 128 characters also works, and capitals and spaces do not matter. Longer is safer: anyone who guesses it can host. The server accepts 60 wrong keys a minute from everyone together. Retrieve it privately from the file on the machine. Keep it out of share links, shell history, screenshots, messages and the game source. Leave `KART_PREVIEW` unset.

3. From the source tree install the [systemd unit](../tools/linux/family-kart.service). It uses a temporary unprivileged identity and restricts network access to loopback. The remote launcher refuses to run if either required setting is missing. With the same environment `npm run start:remote` also works in the foreground.

```sh
sudo install -m 0644 tools/linux/family-kart.service /etc/systemd/system/family-kart.service
sudo systemctl daemon-reload
sudo systemctl start family-kart
sudo systemctl status family-kart
```

Expect a message identifying the private relay on `127.0.0.1:3456`. A request straight to the Node port without the correct proxy headers receives HTTP 403.

4. Add the site block from [Caddyfile.example](../tools/linux/Caddyfile.example) to the existing Caddy configuration after replacing the hostname. Caddy obtains a trusted certificate, forwards the original host and WebSocket upgrades and sets the two headers the service expects. Use a dedicated origin to keep cookies and browser storage isolated. Disable request-body, cookie and response-body logging. Do not cache pages, service responses or session traffic.

```sh
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
curl --fail https://kart.example.org/health
```

Health returns the app name and version. From an unsigned browser verify that the root shows host sign-in and `/config` is forbidden. The first network test should use two households or one phone on cellular.

## Render setup

[render.yaml](../render.yaml) describes the same private relay as a Render web service. Render's proxy terminates HTTPS and sets `X-Forwarded-Proto`, so there is no Caddy step. `KART_LISTEN_HOST=0.0.0.0` lets the proxy reach the instance and `KART_CLIENT_IP_HEADER=x-forwarded-for` keys the sign-in limit to each visitor. Set `KART_REMOTE_ORIGIN` to the service's exact `https://<name>.onrender.com` origin and `KART_HOST_KEY` to a phrase only the hosts know as secret environment variables in the dashboard. Do not set a health check path: health probes skip the proxy headers and receive 403.

A push to the service's branch deploys by itself only if Render's GitHub app has access to this repository. Without it, a deploy started by hand still works because the repository is public, but pushes are silently ignored. Check the live commit on the Render dashboard after pushing.

On the free plan the service sleeps after 15 idle minutes and takes about a minute to wake. Render may also restart it at any time. A restart signs everyone out and ends the room, so open the root again and create a new one. Choose the region closest to the players. Every steer and phone camera frame makes a round trip through it.

What to expect from the six Grand Prix courses there:

- **The computer at the TV does the work.** It runs the race and draws the picture, just as at home. Render only serves the pages and passes messages on, so the free plan's tenth of a processor is enough. In a test with a host and four phones the service used 3% of one core, 74 MB of memory and about 165 MB of traffic per hour. The free plan includes 5 GB a month.
- **Pages load fast.** Everything together is about 2 MB of compressed downloads. A phone needs well under 1 MB for the first race and about 300 KB for each further course, and the browser keeps them for the next visit.
- **Phones draw their own view** when the race is sent to them. Older phones draw a simpler picture.
- **Wake it up first.** Open the page a few minutes before everybody arrives. A session lasts four hours.
- **At home, the Mac launcher is still the better choice**: no round trip over the internet, no sleeping server, no sign-in.

## Run a private race

1. Open the origin itself, sign in with the host key, choose a course and keep the host tab in front. Turn on phone views so each remote racer sees their kart on their phone.
2. Share the **complete driver invitation** in a trusted family channel, or scan the TV QR code. The four-letter room code alone cannot grant remote access. The link can admit multiple drivers for 15 minutes, up to four occupied seats. Someone receiving a forwarded invitation can join too. Use an ordinary Safari tab if a messaging app's built-in browser loses its session.
3. Have everyone tap Ready and verify that the host sees each seat. Start one short race. Check phone steering and braking independently, lock one phone, then unlock it and recover the same seat. Race again without rescanning. Keep the same browser and site storage to reclaim a controller.
4. A driver who cannot join should ask for the current link. The part starting with `#invite=` is essential. Browsers exchange it in a same-origin POST and remove it from the address bar. Anyone with a copy of the original message or QR image still has the invitation until it expires.
5. When finished, stop the service with `sudo systemctl stop family-kart`. If an invitation leaks, stop or restart the service. Restarting invalidates existing session cookies and invitations and interrupts current races. If the host key leaks, replace it with a new one before restarting. Remove the Caddy site when retiring this installation.

## Boundaries and troubleshooting

- **Authentication.** Only an authenticated host session can open a room or request its invitations. Drivers receive a room-scoped cookie. Both session types use HTTPS-only, HTTP-only cookies with a four-hour lifetime. Browser access and WebSocket upgrades require the configured origin. Role checks also apply to relay messages. There are no persistent accounts or spectator roles.
- **Direct line.** Each phone and the TV also try to reach each other over the home network with WebRTC (`apps/shared/direct.ts`), so that a press need not travel to the server and back. The signed-in relay carries the invitation, so only a bound phone can answer it, and both ends are encrypted. Only thumbs and pictures of the race go this way. No STUN server is used, so between two homes, or on Wi-Fi that keeps devices apart, everything takes the relay as before.
- **Connectivity.** A 403 through the proxy usually means the public hostname, HTTPS scheme, session or WebSocket Origin differs from the configured values. Re-enter through the root to refresh a host session. Keep all requests on one hostname. Private preview sign-in and the Mac LAN QR are unrelated to this setup.
- **Performance.** Director snapshots and controls make a round trip through the Linux host. Try a server close to both households. A healthy local rehearsal cannot predict hotel Wi-Fi, cellular jitter or iPhone battery use. Measure actual touch response, unintended pauses and reconnect behavior before relying on remote play at the gathering.
- **Privacy.** Invitees receive course assets and may recognize the family neighborhood. Share the game only with trusted people. Local storage retains a controller identity on the device. Clear site data on shared devices after play.

For a longer-running online service, move each room's simulation to a Linux worker, separate spectators from racers and support host handoff. Measure delay and packet loss before introducing prediction and reconciliation. This release keeps one browser in charge and uses the familiar family-room workflow.
