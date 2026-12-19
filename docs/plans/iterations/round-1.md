# Round 1 — Mario Kart race feel

Lens: fidelity to the Mario Kart race experience and moment-to-moment game feel.
Plan: `docs/plans/GRAND-PRIX.md` rewritten from v1 to v2.

## (a) Top 15 problems in v1

1. **Drift had no snap.** Hop `vy = 2.6` at `g = 24` peaks at ~0.14 m. The kart never kicks sideways, so the signature MK hop-drift cannot read on a TV.
2. **No neutral hop.** Players could not tap Drift to hop a banana or shell, which is a constant MK verb.
3. **Inside vs outside drift was missing.** All karts shared one slide model, so the roster could not feel different even though the owner asked for more distinct karts.
4. **Counter-steer was a single yaw formula.** Charge multipliers existed, but drift angle, tighten vs open, and inside-drift carve were unspecified.
5. **Mini-turbo tiers were close but incomplete.** Purple at 190 ticks (3.17 s) was long for Falls hairpins; spark colours, tier-up audio, landing-buffered release, and boosts exceeding vmax then settling were absent.
6. **Rocket start window was wrong.** v1 required gas "exactly at 2 (±10 ticks)". MK cares that you were not holding on 3 and that you are holding at GO, with a sweeter boost for a crisp press on 2. Auto-gas burnout was unspecified. Host countdown is a 3 s wall clock (`apps/host/main.ts`).
7. **Glider pitch was inverted.** v1: brake = dive, gas = level. MK: up floats and slows, down dives and speeds up. Holding gas is the default cruise.
8. **No player speed classes.** Family/Standard/Expert only described CPU help. 50/100/150/200cc grammar, including 200cc brake-drift, was absent.
9. **Item tables were a sentence.** No 4-seat weights, no opening-lap mercy, no trailing-item shield, no Super Horn vs blue shell, no Bullet Bill analogue, no fake box.
10. **Lightning shrink punished last place.** Leader 4 s / last 8 s is backwards for a family race. MK shrinks opponents for one shared duration. Shrink speed/handling numbers were missing.
11. **Coins were too strong.** +1% vmax each made 10 coins a permanent +10%, louder than a mini-turbo. MK coins mainly help acceleration.
12. **Shell speeds were timid.** Bouncer at 38 m/s vs ~24 m/s karts is ~1.6×; MK greens feel closer to 2×. Seeker home-in at 35 m was late.
13. **Race ceremony was almost absent.** No flyover, character sting, Lakitu-equivalent countdown, lap banners, final-lap jingle, wrong-way sign, podium. Current music lifts at 72% of a **one-lap** `LENGTH` (`apps/host/music.ts`); a 3-lap GP would lift at the wrong time if the bridge only wrote unwrapped `s`.
14. **Feeling of speed was one clause.** Current FOV is 61 with a small kick and engine pitch scaled to 17 m/s (`packages/view/index.ts`, `apps/host/audio.ts`). GP vmax 22–25 m/s needs a camera/FOV/speed-line/audio spec.
15. **No tuning panel and no feel checklist.** v1 numbers could not be iterated on the couch, and nothing told a playtester what "feels like Mario Kart" means.

Also noted, folded into the rewrite: trick window was ramp-only and thin; rescue at 1.6 s was short of the MK time-loss beat; boost stacking was unspecified; 3-lap progress vs legacy `crossing()` / HUD / replay world poses needed an explicit bridge; today's gold-meter corner boost (`packages/sim/skill.ts`) must stay on legacy courses.

## (b) What changed

- Added §0 design north star and feel pillars; named MK 8 Deluxe / World as grammar references only.
- Kept architecture, determinism, arena-style `race.gp` branch, Evergreen untouched, hard compatibility rule.
- Expanded compatibility: 3-lap `LENGTH_GP`, music final-lap vs 72% lift, replay GP poses, cup/trial lap counts, legacy courses never set `race.gp`.
- Controls: dedicated Drift, gas default, auto-gas switch, trail hold, look-back, hop tap, Smart Steer defaults by class, `needsNeutral` includes gas/drift.
- Added speed classes Picnic/Rally/Grand Prix/Dash with 200cc brake-drift; per-kart stats and inside drift on Skye; three-layer rubber band.
- Physics rewrite with concrete defaults and ranges: hop 4.05 m/s / 26 g, snap 7 ticks, charge multipliers, tiers 54/108/168, spark colours, trick 14-tick window, MK glide pitch, water muls, Ranger rescue ~2.43 s, slipstream 66 ticks, rocket perfect/good/burnout, boost refresh-not-stack.
- Full 4-player item weight table, trailing defence, Super Horn, Cascade Bill, Fake Crate, equal 7.5 s lightning, coin +0.35% vmax, faster shells.
- Camera table, HUD, audio cue list, engine pitch rescaled to class vmax.
- Race-flow timeline: flyover, sting, ranger countdown, lap banners, final lap, wrong-way, podium, GP awards.
- Live tuning panel spec, `GpTune` table, human feel checklist.
- Phases now put flow/feel in Phase 6; tests cover rocket, trailing, distribution, 3-lap flow.
- Extrapolation table for the other courses; Evergreen stays legacy; Falls is the Snoqualmie GP.

## (c) Open risks for later rounds

- Hop height vs banana hitbox vs kid reaction time needs a real TV playtest; 0.32 m may still be tight on a phone.
- Inside drift on only one kart may confuse siblings; Garage copy must teach "Carve in" vs "Slide out".
- Countdown is wall-clock today; recording gas for rocket start must not desync pause/resume or `needsNeutral`.
- 3-lap `k.s` bridge vs any host code that still assumes one lap (`LENGTH`, trial ghosts, passport stamps) can break the hard rule if a branch is missed.
- Item cruelty: Jay + lightning + Bill on Picnic must stay optional/halved or young kids will stall in last.
- Glide pitch on a phone (gas held, brake dive, climb gesture) can collide with the new GAS/DRIFT layout.
- Tuning panel live-apply vs determinism/replay hashes: default path must ignore the panel.
- CPU drift and rocket skill may look robotic or sandbag; rubber band caps need couch tuning.
- Phase 6 ceremony length vs "complete three races in 30 s" evidence (F6) if flyover cannot skip.
- Later lenses (netcode, course art, accessibility, performance on 4-way split) still need their own passes; this round did not retune those.
