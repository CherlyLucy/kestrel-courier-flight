# Kestrel Courier — Archipelago Air Post: 12 mail legs, 114 rings, 27 drops, 36 seeded contracts, cockpit + chase cameras, 18 badges, 6 refits

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/CherlyLucy/kestrel-courier-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/CherlyLucy/kestrel-courier-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

A flight game about flying the mail over a ten-island archipelago, in chase view or from the pilot's seat: press `C` for the cockpit camera — lit six-pack gauges (airspeed, attitude, altimeter, heading, VSI, fuel), throttle quadrant and a yoke that banks with the aircraft.
Take off from a grass strip, thread glowing sky-rings over peaks and harbours,
drop parcels onto amber beacons (lead the target — parcels drift with the wind),
dodge birds and storm cells, and put the Kestrel down gently on the destination
runway for a graded delivery. Twelve legs run dawn → squall line → dusk express →
night lantern run → fogbound rescue → thermal ridge → kelp shallows → anvil
gale → volcano ash → midnight widow → foghorn return → archipelago finale,
with the light, wind and weather changing as you fly. On top of the campaign,
press `G` on the title screen to browse a board of **36 seeded contracts** —
generated routes with their own rings, drops, cargo and weather (see below).
Earn 18 mail-run badges and pick one of 6 airframe refits (long-range tanks,
storm plating, swift/racing props, bush kit) on the title screen with `Q`.

![Cover: threading a ring over Gullspire](screenshots/1-cover.png)

## Run it

No build step, no dependencies, no network. Node 22.18+ only for the local server:

```sh
node serve.ts            # serves game/ at http://localhost:8080
```

Then open <http://localhost:8080> in a desktop browser. (Any static file server
pointed at `game/` works too.)

Hand-in / dossier check, as the grader runs it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`
via the vendored `vendor/makefun-game.ts`.

## Controls

| Input | Action |
|---|---|
| ↑ / W | nose down (push) |
| ↓ / S | nose up (pull) — flight-stick style |
| ← → / A D | bank left / right |
| Shift / Ctrl | throttle up / down |
| Space | drop parcel (brake while rolling on the runway) |
| Mouse hold | steer toward the pointer |
| Touch buttons | bank, pitch, throttle, drop (shown on touch devices) |
| 1–9, 0, −, =, Enter | pick leg 1–12, take off / confirm |
| ← → | cycle leg (title) |
| G / L | browse seeded contracts / back to campaign legs (title) |
| Q | cycle airframe refit (title screen) |
| C | cockpit / chase camera |
| P / Esc | pause |
| H | help overlay |
| M | mute |
| R | restart leg |
| T | back to title |

## The twelve legs (114 rings, 27 drops)

1. **Leg 1 · Dawn Post** — Ternfield → Gullspire → Port Saffron. 6 rings, 1 parcel drop, first light over the lagoon.
2. **Leg 2 · Squall Line** — Port Saffron → Brine Cay → Lantern Rock. 8 rings, 2 drops, two storm cells and a gusting crosswind.
3. **Leg 3 · Dusk Express** — Lantern Rock → Ember Isle → Ternfield. 10 rings, 2 drops, three storm cells, longest route home at last light.
4. **Leg 4 · Night Lantern Run** — Ternfield → Moth Island → Lantern Rock. 8 rings by moonlight under stars, lantern-lit drops, one storm cell offshore; lit windows, lighthouse beam and runway edge lights carry the navigation.
5. **Leg 5 · Fogbound Rescue** — Lantern Rock → Brine Cay → Port Saffron. 8 rings in sea fog, rescue supplies for Brine Cay, harbour mail for Port Saffron; fly the compass tape and chart.
6. **Leg 6 · Thermal Ridge Circuit** — Port Saffron → Widow Peak → Ternfield. 10 rings over the high ridge, drops at the lookout and Gullspire, three rising thermal columns that give free climb and save fuel.
7. **Leg 7 · Kelp Shallows Run** — Ternfield → Kelp Shallows → Port Saffron. 10 rings, 2 drops, seabird traffic over the east-coast shallows.
8. **Leg 8 · Anvil Gale** — Ternfield → Little Anvil → Lantern Rock. 11 rings, 3 drops (Moth Island, the Anvil forge, Ember Isle), three storm cells in a hard crosswind.
9. **Leg 9 · Volcano Ash Circuit** — Lantern Rock → Ember Isle → Ternfield. 10 rings, 3 drops at dusk, two thermals over the volcano.
10. **Leg 10 · Midnight Widow** — Port Saffron → Widow Peak → Lantern Rock. 11 rings, 3 drops by starlight over the high peak.
11. **Leg 11 · Foghorn Return** — Ternfield → Brine Cay → Port Saffron. 10 rings, 3 drops, sea fog plus a storm cell — fly the chart.
12. **Leg 12 · Archipelago Finale** — Lantern Rock → Widow Peak → Ternfield. 12 rings, 2 drops, three storm cells and three thermals at last light, the longest leg.

## 36 seeded contracts

Press `G` on the title screen to browse the contract board (`L` returns to the
campaign legs, Enter flies the contract shown). Each of the 36 contracts is
generated deterministically from the seed (`?seed=N`, default 7): a departure
gate, a ring route detouring via two islands, 2–3 parcel drops with named
cargo (vaccine crates, lighthouse oil, rescue flares…), an approach gate on
the destination centreline, and one of six weather profiles — dawn, squall,
dusk, night, fog, thermal, six contracts each. On the default seed the board
totals 475 contract rings and 92 contract drops; a different seed reshuffles
routes, cargo and weather. Contracts score, grade and award badges exactly
like campaign legs, and Enter on the grade screen moves to the next contract.

**18 badges** (persisted in `localStorage`, shown on title and grade screens):
First Post, Ring Master, Dead Centre ×3, Bullseye, Smooth Operator, Untouched,
Fuel Sipper, Storm Rider, Night Owl, Fog Runner, Thermal Surfer, Grand Circuit,
Triple Drop, Gale Rider, All-Weather Post, Express Post, Contract Pilot,
Archipelago Ace.
**6 refits** (`Q` on the title screen, real sim trade-offs): Standard Kestrel,
Long-Range Tanks (+14 fuel, −4 top speed), Storm Plating (half storm/bird
damage, −3 top speed), Swift Prop (+8 top speed, +25% fuel burn), Bush Kit
(−6 speed, +6 fuel, −10% burn, tougher), Racing Prop (+10 top speed, +20%
fuel burn, fragile).

Scoring: 250 per ring (+150 dead centre), 600 per delivered parcel (+400
bullseye), 800 for a smooth landing (350 firm), plus time, hull-remaining and
fuel-remaining bonuses. Each flight is graded S/A/B/C/D against its own ring/drop count and the
campaign score carries across legs and contracts.

## Features

- Pseudo-3D chase view over recognisable terrain: ten named islands with peaks,
  a volcano with drifting smoke, a lighthouse with a rotating beam, harbours
  with moored sailboats, forests, villages with lit windows at dawn/dusk, and
  three marked runways with centreline dashes and edge lights.
- The aircraft in frame with banking, prop blur, nav-light blink, exhaust puffs
  and a ground shadow; lit instruments on the HUD — altitude, speed, heading,
  vertical speed, throttle/fuel/hull bars, compass tape, attitude indicator,
  wind readout and a live chart minimap with the route line.
- A real little flight model: throttle/drag/climb trade, stall, coordinated
  turns, veering wind with gusts, storm turbulence that damages the hull, bird
  strikes, fuel burn, touch-and-go rollouts and graded landings. A hard
  arrival (sink up to 8.5 m/s) bends the gear and costs hull instead of
  ending the flight outright.
- Final-approach guidance on the last objective: a centreline needle (metres
  left/right of the strip, with a bank hint) plus PAPI-style glide lights
  (white = high, red = low), driven by the same `landingGuidance()` the
  autopilot flies — including its go-around when an approach is overshot or
  badly misaligned.
- Best-leg record kept in `localStorage`: the title screen shows your best
  leg score/grade and the grade screen stamps a new best. Storage failures
  (private mode etc.) are ignored, never fatal.
- Day progression (dawn → day → dusk → true night palettes, sun and moon,
  deterministic stars, sea-fog overlay on Legs 5 and 11) across legs and within a leg.
- Ridge thermals on Legs 6, 9 and 12 (and thermal contracts): visible rising-air columns with drifting motes and
  a HUD lift indicator; the sim adds climb inside them, so riding one is a
  real fuel-saving line, not decoration.
- Synthesized WebAudio only — engine hum tied to throttle, wind noise tied to
  airspeed and storm, ring chimes, drop whistle, delivery and crash stingers.
  Starts on the first key press or tap; `M` mutes.
- Deterministic seeded simulation (`?seed=N`, default 7): the sim in
  `game/src/world.js` is DOM-free, so the same code the browser plays is what
  the headless tests drive. Screenshot states are staged with
  `?shot=cover|title|storm|grade` (see `shots.json`).

## Verified test numbers

Headless sim tests (Node, driving `game/src/world.js` directly) — 81/81 pass:

- Autopilot flies and lands all twelve legs on seed 7, every ring and drop:
  leg 1 in 100 s (6/6 rings, 1/1 drops, score 3462, grade A), leg 2 in 107 s
  (8/8, 2/2, 4626, A), leg 3 in 139 s (10/10, 2/2, 5102, A), leg 4 night in
  121 s (8/8, 2/2, 4684, A), leg 5 fog in 133 s (8/8, 2/2, 4629, A), leg 6
  thermals in 175 s (10/10, 2/2, 5138, A; 37.2 s riding thermal lift), leg 7
  in 111 s (10/10, 2/2, 5122, A), leg 8 gale in 151 s (11/11, 3/3, 6128, A),
  leg 9 in 130 s (10/10, 3/3, 5513, A), leg 10 midnight in 135 s (11/11, 3/3,
  5890, A), leg 11 fog+storm in 190 s (10/10, 3/3, 5967, A), leg 12 finale in
  192 s (12/12, 2/2, 5477, A).
- The autopilot crabs into the wind, flies a sink-rate glide slope with a
  flare, and goes around on a bad approach instead of forcing it: it lands
  72/72 across the test suite's 6 seeds × 12 legs and 240/240 across seeds
  1–20 × 12 legs (measured headlessly, same sim). Every one of the 6 refits
  also lands 12/12 legs on seed 7.
- Contracts: the seed-7 board is 36 distinct routes (475 rings, 92 drops,
  six weather profiles × 6), deterministic per seed, and the autopilot lands
  36/36 contracts on seed 7 in the suite — and 180/180 measured across seeds
  1, 3, 7, 42 and 99.
- Badge evaluation is checked against real autopilot flights (Night Owl on
  leg 4, Fog Runner on leg 5, Thermal Surfer + Grand Circuit on leg 6,
  Triple Drop + Gale Rider on leg 8, All-Weather Post on leg 11,
  Archipelago Ace on leg 12, Contract Pilot on contract 1) and badge
  persistence merges without re-awarding.
- Ring scoring, parcel-drop scoring, stall at idle throttle, nose-down crash
  path, fuel monotonicity, no NaN in state, and bit-identical determinism for
  repeated seed+input runs all verified.
- `node --check` passes on every JS module; `node serve.ts` serves the game
  (HTTP 200); `MAKEFUN_OUTPUT_DIR=out node main.ts` writes a dossier listing
  `game/` and all four screenshots.
- Screenshots are real headless-Chrome renders of the game at 1280×720,
  palette-compressed to stay under the 256 KiB per-image cap.

## Layout

```
game/index.html        page shell (canvas + status line)
game/src/config.js     legs, scoring, tuning constants
game/src/random.js     seeded RNG + math helpers
game/src/world.js      deterministic simulation + 36-contract generator (DOM-free, testable)
game/src/render.js     pseudo-3D renderer, HUD, overlays
game/src/input.js      keyboard / mouse / touch
game/src/audio.js      synthesized WebAudio
game/src/shots.js      deterministic screenshot staging
game/src/records.js    best-leg + badge localStorage records (storage injected, testable)
game/src/badges.js     18 badge definitions + evaluation (pure, testable)
game/src/main.js       screens, fixed-step loop, wiring
main.ts                hand-in: copies game/ + screenshots/, writes dossier.json
serve.ts               local static server for game/
shots.json             screenshot staging queries
screenshots/           1-cover, 2-title (12-leg board), 3-storm, 4-grade (cockpit view; first is the cover)
vendor/makefun-game.ts make.fun dossier library (kit copy, unchanged)
```

## License

MIT — see [LICENSE](LICENSE).
