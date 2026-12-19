# Round 3 — wow factor, content, and delight

Lens: make Snoqualmie Falls Grand Prix 100× richer than Evergreen Rally, and make the
whole plan more imaginative, while staying procedural, kid-playable, and inside the
round-2 budgets. Plan: `docs/plans/GRAND-PRIX.md` rewritten from v3 to v4.

Calibrated against live art: `packages/view/evergreen.ts` (firs, stacked-box waterfall,
trestle, dust instances), `kart.ts` / `drivers.ts` (four bodies that already look
different), `geometry.ts` (`box` + `batch`), `coast-sky.ts` (canvas sky), `festival2.ts`
(batched fans), `contracts/drivers.ts`, `apps/host/garage.ts` ("Every kart handles the
same."). Real-place research: 268 ft falls, Salish Lodge on the lip, 1898 underground
hydro plant, 1890 depot and Train Shed on Railroad Avenue, Centennial Log, Mount Si,
Mill Pond oxbow, elk herd, salmon below the falls, ~63 in rain, bald eagles.

## (a) Top 15 problems in v3 for this lens

1. **Section 8 was a 10-row postcard, not a course.** No L/R widths, no elevation per
   section, no bank, no camera moments, no coin/box/pad stations, no shortcuts. An agent
   could not author `falls.ts` from it.
2. **The visual bible was one paragraph.** Evergreen already has richer recipes than GP
   §9.1 specified. Falls would have shipped as a wider Evergreen with a taller box stack.
3. **The 268 ft falls had no readable toy scale.** Chase cam, fog far 160, and a 90k tri
   budget cannot show 82 m of mesh. v3 never said how the landmark reads.
4. **Glider Leap had no authored updrafts, rings, or rainbow.** §4.6 named the mechanics;
   the course never placed them.
5. **Underwater was four multipliers.** No riverbed, salmon staging, sunken truck, light
   shafts, caustics, or fog swap. Kids would see a blue tint, not a plunge pool.
6. **Karts still shared a soul.** Stats differed, but sound, glider, underwater toy, trick,
   horn, emote and flourish were unspecified. Garage still taught that every kart handles
   the same.
7. **Items were MK analogues plus Bubble.** The owner asked for super-fun original
   power-ups. Fake Crate was listed in §5.3 and missing from the weight table.
8. **Hazards were six bullets.** No periods, tells, Picnic scaling, or lap-3 escalation.
   Bigfoot was a vague cameo. Train length never changed.
9. **No living world.** No crowd recipe, train passengers, eagles, ranger drone, or
   family cameos. Festival2 already knows how to batch a waving fan; GP ignored it.
10. **Laps were identical.** No rain on lap 2, no sunset / rainbow / longer train / final-lap
    Bigfoot. The last lap only lifted the music.
11. **No delights past MK ceremony.** Postcards, lore, ranger barks, Twin Peaks-safe eggs
    and cameos were absent. Twin Peaks content was also unscoped for young kids.
12. **Section 17 was a thin table.** Other family places had no signature set piece, local
    item, or living-world beat.
13. **No alternate lines or item-gated risk.** Hairpin grass was one clause. No flume, no
    overlook ledge, no underwater culvert.
14. **Performance §1F did not say how a denser Falls stays inside 180k tris / 280 draws.**
    Rain, crowd, waterfall foam and underwater FX had no drop order.
15. **The feel checklist never asked whether Falls is recognisably Snoqualmie, whether
    karts read with the sound off, or whether original items have a kid-visible way out.**

Also folded in: lap length 1150 and checkpoints 0 / 280 / 560 / 860 / 1150 kept; round-1
physics, camera, rocket, hop and MK item numbers kept; engine contract changed only by
additive unions, optional fields, and one new `hazardPoseLap` function.

## (b) What changed

- Status set to v4. Intro now names the wow/content pass.
- **§8 rewritten as a meter-by-meter bible.** Ten sections still sum to 1150. Each has
  width L/R, y profile, bank, surface, walls, set pieces, camera, boxes, coins, pads,
  ramps, alternate lines. Glider Leap places three mist updrafts, four rings, lap-3
  rainbow. Plunge Pool places riverbed, salmon, sunken logging truck, shafts. Four
  shortcuts: hairpin grass (mushroom), overlook ledge (fall risk), sunken culvert,
  Mill Pond flume (item-gated). 28 boxes, 56 coins, under the compact caps.
- **Lap show:** lap 1 morning, lap 2 rain (visual/audio only, grip unchanged), lap 3
  sunset, rainbow, longer train, Bigfoot on the road.
- **§9 visual bible:** sky/lighting/palettes by lap, landmark primitive recipes, waterfall
  as scrolling canvas sheet + foam + 80 mist sprites, toy falls 34 m (lore quotes 268 ft),
  underwater fog/caustics/bubbles, LOD drop order, crowd/eagles/drone.
- **§3.2.1–3.2.2 kart identity:** Blaze / Skye / Bruno / Moss each get look, sound, drift,
  glider, underwater toy, trick, horn, victory/defeat, signature flourish. Stats bars
  unchanged. Four seats stay. Garage parts optional and off until stock Drive checklist.
  Family avatars later; cameo fans in the showcase.
- **§5 items:** kept MK analogues and round-1 speeds/durations. Added Salmon Leap, Cherry
  Pie, Bigfoot Stomp, Mist Cloak, Log Roll. Cut Rain Cloud as an item (rain is weather).
  Rebalanced 4-seat tables to 100. Put Fake Crate on the table (v3 omission). Picnic
  halves Pie as well as Bolt/Bill.
- **§6 hazards:** timing, tells, Picnic scaling, eagle snatch off on Picnic, Bigfoot lap 3
  only, living-world crowd. Additive `hazardPoseLap`; frozen `hazardPose` remains lap 1.
- **§11.2 delights** ranked by hours: weather, barks, lore, eggs, postcard, cameos in
  showcase; photo mode, missions, day-night cup, avatars later.
- **§17** rewritten as rich paragraphs per course, including local set pieces and one
  local item each. Evergreen stays legacy.
- Additive contract: new item/hazard/event/zone/mode/projectile members; optional
  `cloakTicks` / `pieTicks` / `leapTicks`; optional `GpInit.parts`; optional Status
  `leaderLap` / `weather`. Hash appends the three timers after the v3 prefix.
- §1F additive FX caps; §1G allows narrow garage / kart / driver edits; feel checklist
  gains a Wow/place block; tests cover new items and lap hazards.

Numbers kept on purpose: hop 4.05 / 26 g, tiers 54/108/168, rescue 146 ticks, coin
0.35% vmax, shell 46/42 m/s, star/lightning 450 ticks, camera table, lap 1150,
checkpoints, train period 40 s, log period 11 s, glide lift 3.5, ring radius 1.4.

## (c) Open risks

- Toy falls at 34 m may still read small on a TV; couch-check the switchback camera
  before adding mesh height.
- Cherry Pie splat on a split-screen pane can annoy a young kid even at 0.35 s Picnic;
  keep the centre 30% clear and be ready to shorten further.
- Eagle snatch on Rally+ glide may feel cheap; Picnic is already off. If couch tests
  hate it, demote snatch to Dash only without touching the frozen `hazardPose` signature.
- Lap-2 rain that does not change grip may disappoint adults; changing grip would retune
  round-1 numbers and needs a later explicit decision.
- `hazardPoseLap` must stay bit-identical to `hazardPose` on lap 1 or the planned
  equality test lies.
- Hash append of optional timers must treat missing as 0 or replays diverge.
- 4-way split + rain + waterfall + underwater in one lap is the frame-budget stress
  case; use the §9.1 drop order before cutting landmarks.
- Shortcut D (flume) and shortcut C (culvert) must not skip checkpoints 860 / lap;
  compile tests should walk both laterals.
- Garage parts, if enabled early, will muddy the first Drive checklist. Keep them off.
- Twin Peaks eggs must stay pie / log / owl / lodge. No character names, no plot.
- Rounds 4–5 still owe accessibility, netcode jitter, and a performance pass on the
  denser mesh. This round did not retune hop height or phone Drift layout.
