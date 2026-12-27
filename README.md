# Family Kart

Private prototype for a Mac or Linux computer with a modern WebGL 2 browser, one TV over HDMI and a keyboard or one to four iPhones. A single laptop browser simulates the race at 60 ticks per second. The Node service hosts the compiled pages and relays messages on the same private Wi-Fi. No runtime packages, fonts, textures or sounds need an internet connection.

For the Apple silicon release see [First race](MAC-QUICKSTART.md). The source tree never needs the family’s private map file. To edit a real route, use the [Track Studio guide](apps/studio/README.md).

## Start from source

Use Node 24 (development used 24.22.3), or a compatible Node release supported by Vite. Install once while online.

```sh
npm ci
npm run check
npm run build
npm start
```

Open [the host](http://127.0.0.1:3000/) on the server computer. Use a different PORT if necessary. For iteration, npm run dev builds and starts the same integrated server. Restart it after rebuilding server code. The host and studio pages require loopback by default. A phone joins at the local IP on /pad/. The QR adds its four-letter room code. The room code is suitable for discovery on a trusted network. Keep this service off the public internet.

### Play

Six Grand Prix courses, each built around a place where the family lives: Snoqualmie Falls, Lindsay's orange groves, San Francisco's Japantown, Long Beach, El Segundo and Murrieta. Read the [play guide](docs/PLAY.md) for the courses, single player, the Grand Prix Cup, time trials with ghosts, items, the garage and balloon battles. **Snow Circuit** is a short warm-up. [How the courses are made](docs/plans/COURSES.md) is a separate guide. Press **V** for the rotating TV broadcast and individual phone views, or use the course button in the lobby for the full setup. The optional [Linux relay](docs/REMOTE-PLAY.md) serves authenticated remote sessions while the host browser runs the simulation.

Family tracks adapt [2025 US Census TIGER/Line](https://www2.census.gov/geo/tiger/TIGER2025/EDGES/) for Riverside, Tulare, San Francisco, Los Angeles and King counties. The Lindsay design also referenced [Census park geometry](https://www2.census.gov/geo/tiger/TIGER2025/AREALM/) and [California DWR 2023 crop mapping](https://data.cnra.ca.gov/dataset/statewide-crop-mapping). Citrus and subtropical land use inspired the orange trees. The game has no dependency on these sources at runtime.

### Code

| Path                            | Responsibility                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------- |
| apps/lan                        | HTTP allowlist, interface detection and Joinstick 0.2.0                         |
| apps/host                       | Lobby, identity, start barrier, simulation clock, metrics, TV overlay and audio |
| apps/pad                        | Touch capture, reconnect, controls, optional interpolated camera                |
| apps/studio and packages/routes | Placement tools, smoothed road sampling, geometry validation, sanitized export  |
| packages/contracts              | Wire message schemas, neutral input and bounded course transfers                |
| packages/gp                     | The Grand Prix engine: roads, karts, items, hazards, rivals and the six courses |
| packages/battle                 | Balloon battles: three arenas, rules and computer drivers                       |
| packages/sim                    | The first circuits: movement, gate order, time limits, gifts and results        |
| packages/view                   | Original Three.js geometry, cameras and batched course scenery                  |

### Tests

Run browser tests individually after a build. They start temporary local servers. Choose your Chrome executable with CHROMIUM_PATH if system Chrome is unavailable. Playwright can install local browsers with npx playwright install chromium webkit. On Linux they need the corresponding system libraries. Linux without a GPU uses software rendering. E2E_NATIVE=1 disables the custom software backend selection.

| Command                                  | Checks                                                                                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| npm run check                            | Formatting, strict TypeScript and Vitest                                                                                                         |
| npm run e2e                              | Four Chromium pads, a fifth attempt, lost input, same-seat recovery, half-lap separation, three races and log export                             |
| npm run e2e:webkit                       | Four mobile WebKit contexts, simultaneous inputs, reloading while braking, one race                                                              |
| npm run e2e:extras                       | Director and phone cameras, gift input, offline editor round trip and playable handoff                                                           |
| node tests/recovery.mjs                  | Double disconnect, reversed rejoin order, retirement after 20 seconds, DNF                                                                       |
| node tests/four-views.mjs                | Four live chase cameras plus a TV director through the finish. Set CAPTURE_PHONES=1 to save additional in-race screenshots at extra render cost. |
| node tests/setup-live.mjs                | Change courses, cameras and modes on a single pairing                                                                                            |
| node tests/solo-live.mjs                 | Pair one phone, race three rivals and change difficulty                                                                                          |
| FULL_TOUR=1 node tests/roadtrip-live.mjs | Two full keyboard races, stamps, PNG souvenirs and difficulty after reload                                                                       |
| node tests/pad-steering.mjs              | Touch steering, brakes and hand preference                                                                                                       |
| node tests/trial-live.mjs                | Solo ghost, replay and persistent best                                                                                                           |
| node tests/replay-live.mjs               | Whole-race replay from the results and from a cup table, ended by a phone                                                                        |
| node tests/cup-live.mjs                  | Three heats, standings, export and host recovery                                                                                                 |
| node tests/battle-live.mjs               | Balloon battles in all three arenas, two phones                                                                                                  |
| node tests/direct.mjs                    | How long a press takes over a distant server and over the direct line, and what happens when that line breaks                                    |
| node tests/late.mjs falls                | No new shader after the countdown, on any course or arena. What fades or shows in another picture must be drawn that way in GpWorld.rehearse     |
| node tests/library.mjs                   | Preset editor, map search and export                                                                                                             |
| npm run e2e:remote -- --browser          | Private invitations through a local TLS proxy and browser                                                                                        |
| node tools/evidence.mjs                  | See [K05 verification](docs/EVIDENCE.md) for physical logs and video sample data                                                                 |

The browser tests use loopback by default. E2E_LAN=1 requests the advertised network address in the main rehearsal. Test artifacts go to test-results/. Simulated sessions cannot establish K05. Record the actual devices, HDMI, Wi-Fi, camera and timing evidence using the blank sheets under tests/physical.

### Review collisions and race balance

Run `node tools/battle-shoot.mjs park|fort|mantel map play:4,9` for pictures of a balloon battle from above and as the drivers see it at those seconds.

Run `./node_modules/.bin/esbuild tests/racecraft.ts --bundle --platform=node | node` to simulate 100 seeds per difficulty per track. The reported overlap percentage measures close passes and includes legal contact. The focused tests in tests/battle.test.ts and tests/bumpers.test.ts check separation and hits.

### Package the Mac build

Set KART_MAC_RUNTIME to the extracted [official Node 24.14.0 darwin-arm64 distribution](https://nodejs.org/dist/v24.14.0/). Check the archive against the published signed checksums before extraction. The packager checks the executable hash, copies specific production files and licenses, creates a SHA-256 manifest and verifies the archive. It needs zip and unzip. Run npm run package. KART_OUTPUT overrides the default sibling output directory. The launcher and archive are unsigned.

### Deployment

The [Linux remote-play notes](docs/REMOTE-PLAY.md) explain how to configure an authenticated relay and [CouchKit evaluation](docs/COUCHKIT.md) documents the host choice. KART_PREVIEW=1 is solely for a private access-controlled development preview. It allows remote host and editor access and uses the loaded origin in the QR. Never enable it on a publicly reachable installation.
