# Round 4 — family playability, controls ergonomics, onboarding, accessibility, fairness

Lens: UX lead plus a parent playtesting with a 6-year-old and a 10-year-old.
Plan: `docs/plans/GRAND-PRIX.md` rewritten from v4 to v5.

Grounded in the live pad and host: `apps/pad/index.html` (arrows + rail + brake, Swap sides,
no gas/drift buttons), `apps/pad/main.ts` (auto-gas copy, gift blocked while braking,
`kart:mirrored`, wake lock only on secure origins), `apps/pad/steering.ts` (tap = full lock,
slide = analog, 0.14 deadzone, 24 steps), `apps/pad/hud.ts` (legacy gold-meter drift),
`apps/pad/style.css` / `console.css` (portrait CSS-rotate to landscape, 42/32/26 columns,
56 pt keys, 44 pt chrome), `apps/pad/camera.ts` (phone chase optional), `tests/pad-steering.mjs`
(SE-class 568×252 and 844×390, keys ≥ 56), `apps/host/setup.ts` (Family/Standard/Expert,
hazards, fill CPUs), `apps/host/garage.ts` ("Every kart handles the same."), `apps/host/main.ts`
(`listen` stores steer/brake/use; keyboard Space = brake; disconnect pauses; 20 s retire
window; `needsNeutral`), `docs/PLAY.md` (auto gas, gold-meter boost), `apps/lan/server.ts`
(plain `http://LAN:port/pad/`), `packages/contracts` (●▲■★, four colours), `packages/gp/types.ts`
(round-2 freeze: `GpInit.assists` / `autoGas` only; round-3 additives still pending in types).

Owner control requirements, kept verbatim in §2: dedicated drift button; auto-acceleration
switch, default gas button like the real game; tilt steering as an option. Earlier feedback:
too much auto-steer; wants user agency and Mario Kart-like physics.

## (a) Top 15 problems in v4 for this lens

1. **Two thumbs cannot copy Switch A+R.** v4 §2.2 put GAS and DRIFT on the right thumb
   "so a thumb can roll between them." MK holds gas and drift at once with two digits.
   Rolling off GAS onto DRIFT would drop gas unless Drift implies gas. v4 never said that.
2. **Phone layout had no sizes, no SE vs large, no ASCII, no simultaneous-chord table.**
   Live keys are ≥ 56 pt (`pad-steering.mjs`); GP needs GAS/DRIFT/BRAKE/ITEM numbers a
   6-year-old can hit in landscape.
3. **Haptics were a roulette sentence.** `navigator.vibrate` is absent on iOS Safari.
   v4 never said what a phone can actually do.
4. **Tilt was four lines.** No gamma vs beta, no CSS-rotated portrait pad, no both
   landscape signs, no calibration/recenter, no iOS `requestPermission` gesture, no
   plain-HTTP LAN failure path. `apps/lan/server.ts` still prints `http://` URLs.
   HTTPS LAN was "Phase 7 optional" with no cert-trust steps a parent can follow.
5. **Glide pitch fought the new cluster.** v4 §4.6: "swipe up on the right half" while
   the right thumb is holding GAS. Climb needed a dedicated chip that exists only in glide.
6. **Assists were Smart Steer + Auto gas.** No drift-assist, item auto-use, wall softness,
   or rescue speed. No per-seat preset a parent can tap without slowing start. Risk of
   the old centering (`packages/sim/index.ts:219-229`) returning under a new name.
7. **Onboarding still taught gold-meter.** PLAY.md and `hud.ts` say "Release on gold."
   v4 had no 60-second Drift School, no phone coach marks, no Picnic disclosure rules,
   no learnability metrics.
8. **One class for the whole lobby.** A 6-year-old and a parent cannot share Picnic vmax
   and Grand Prix vmax. `GpInit.klass` is a single field. Mixed-age heats had no numbers.
9. **Catch-up vs patronising vs leader griefing was unspecified.** Rubber band never
   touches humans (§3.3). Picnic item cruelty was halved weights only. Spin 1.05 s for
   everyone. No "nobody finishes a minute behind" guarantee with a clock.
10. **TV readability at 3 m in 4-way split was a HUD bullet list.** No point sizes, no
    minimap mandate, no colour-blind check beyond existing ●▲■★, no lightning/star
    photosensitivity caps, no audio-mix numbers.
11. **Session flow ignored mixed keyboard+phones.** Keyboard today is solo/test-drive
    (`main.ts:1441-1452`). A family with three phones and one laptop kid cannot race.
    Phone chase camera is a thermal/battery cost v4 kept as the default path.
12. **Disconnect copy is adult.** Pause already happens (`linkLost` → `pause`), 20 s
    retire window exists, but a dropped phone has no kid-facing TV line or auto-resume
    when the same token returns.
13. **Accessibility stopped at Swap sides.** No one-handed mode, hold-to-steer switch
    style, larger buttons, high contrast, captions for ranger voice.
14. **Feel checklist Family block was three lines.** No pass/fail, no playtest script,
    no "which tuning knob for which complaint."
15. **Live `packages/gp/types.ts` is still the round-2 freeze.** Round-3 additives
    (`parts`, original items, `leaderLap` on Status) are in the plan and in
    `packages/contracts` Input gas/drift, but types.ts `GpInit` is only
    `assists` + `autoGas`. v5 must list round-4 contract additions without renaming
    those frozen fields.

Also folded in: keep hop 4.05 / 26 g, tiers 54/108/168, rescue 146 ticks, camera table,
item weights, Falls bible, engine tick order. Dedicated Drift stays a hold, never
steer+brake. Gas button stays the default. Auto gas stays a switch.

## (b) What changed

- Status set to v5. Intro names the family/controls pass.
- **§2 rewritten.** One default layout: left analog rail, right thumb rocks GAS ↔ DRIFT,
  **DRIFT implies GAS while held**, BRAKE below, ITEM inboard. ASCII for SE 667×375 and
  large 932×430. Chord table. Alternates: Auto-gas, Tilt (left thumb takes DRIFT),
  one-handed. Mirror kept. Button sizes in pt. Haptics: visual + TV audio; iOS switch
  tick best-effort; no vibrate. Tilt math, permission, secure context, local HTTPS
  trust steps, HTTP fallback. Glide climb chip. Keyboard mixed-seat note.
- **§2A assists.** Per-seat Kid / Family / Racer presets. Smart Steer wall-nudge only.
  Assist-off means zero hidden yaw. Parent sets seats in lobby in one tap each.
  Auto gas stays off on every preset until a parent turns it on for that seat.
- **§2B onboarding.** 60 s Drift School on the Falls start straight. Phone coach marks.
  TV prompts. Ranger lines. Picnic disclosure. Learnability metrics.
- **§2C fairness.** Optional per-seat class. Picnic spin 0.70 s. Jay cooldown. Picnic
  cruelty caps. Catch-up is items + a visible ranger draft, never a hidden human vmax
  buff. Last human finishes within 45 s of the winner on Picnic, 55 s Rally.
- **§2D session.** Rematch in two taps. Dropped-phone pause. Reconnect. Controls-only
  phone default on GP. Keyboard + phones in one heat.
- **§2E accessibility.** One-handed, hold-to-steer, large buttons, high contrast,
  reduced motion, captions.
- **§9.9 / §9.8 / §10** gain 3 m split sizes, photosensitivity, motion, mix.
- **§13** Feel checklist kept and tightened; **Family checklist** + owner playtest
  script + knob map added.
- Contract: frozen fields unchanged. **Contract additions (round 4)** lists optional
  `GpInit` per-seat arrays, optional Status.gp coach/assist bits, optional `GpTune`
  family keys. Live `types.ts` still needs round-3 additives plus these.
- §1G: pad/setup/main GP branches may grow for layout, mixed keyboard, HTTPS is a
  reverse proxy (default `apps/lan/server.ts` stays HTTP). §4.6 phone climb no longer
  uses a right-half swipe. §3.1 class stays the heat default; seats may override.
- Round 1–3 physics, items, Falls bible, wow content kept.

## (c) Open risks

- Drift-implies-gas is the right two-thumb default; couch-test whether 10-year-olds
  notice they cannot coast-drift with gas released. Coasting is rare in MK anyway.
- iOS local CA trust is fiddly. If the owner will not install a profile, tilt stays
  off on LAN HTTP and buttons remain the product. Do not block shipping on HTTPS LAN.
- Per-seat class changes pack spacing. Item tables still key off rank, not class.
  A Picnic kid in 1st vs a Dash adult in 4th can invert MK item grammar; cap mixed
  class to Picnic/Rally vs Rally/GP, never Picnic vs Dash in the first family cup.
- Ranger draft catch-up can feel like a gift. Keep it visible, max twice, Picnic/Rally
  only, and never on a seat whose assists are all off.
- Drift School 60 s vs "start the race now" pressure. School is skippable after the
  first completion per seat per browser.
- Phone controls-only default may disappoint a kid who liked the chase cam. Keep the
  Race view toggle.
- Round 5 still owes netcode jitter and a 4-way performance pass. This round did not
  retune hop height.
- Implementers must add round-3 type additives and round-4 additives; `types.ts` today
  matches neither fully. Golden hashes and frozen signatures still rule.
