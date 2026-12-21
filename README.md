# Kestrel Courier — Archipelago Air Post: 6 mail legs, cockpit + chase cameras, storm/fog/night landings, 12 badges, 4 refits

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/CherlyLucy/kestrel-courier-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/CherlyLucy/kestrel-courier-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

A flight game about flying the mail over a ten-island archipelago, in chase view or from the pilot's seat: press `C` for the cockpit camera — lit six-pack gauges (airspeed, attitude, altimeter, heading, VSI, fuel), throttle quadrant and a yoke that banks with the aircraft.
Take off from a grass strip, thread glowing sky-rings over peaks and harbours,
drop parcels onto amber beacons (lead the target — parcels drift with the wind),
dodge birds and storm cells, and put the Kestrel down gently on the destination
runway for a graded delivery. Six legs run dawn → squall line → dusk express →
night lantern run → fogbound rescue → thermal ridge circuit, with the light,
wind and weather changing as you fly. Earn 12 mail-run badges and pick one of
4 airframe refits (long-range tanks, storm plating, swift prop) on the title
screen with `Q`.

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
| 1–6, Enter | pick a leg, take off / confirm |
| Q | cycle airframe refit (title screen) |
| C | cockpit / chase camera |
| P / Esc | pause |
| H | help overlay |
| M | mute |
| R | restart leg |
| T | back to title |

## The six legs (50 rings, 11 drops)

1. **Leg 1 · Dawn Post** — Ternfield → Gullspire → Port Saffron. 6 rings, 1 parcel drop, first light over the lagoon.
2. **Leg 2 · Squall Line** — Port Saffron → Brine Cay → Lantern Rock. 8 rings, 2 drops, two storm cells and a gusting crosswind.
3. **Leg 3 · Dusk Express** — Lantern Rock → Ember Isle → Ternfield. 10 rings, 2 drops, three storm cells, longest route home at last light.
4. **Leg 4 · Night Lantern Run** — Ternfield → Moth Island → Lantern Rock. 8 rings by moonlight under stars, lantern-lit drops, one storm cell offshore; lit windows, lighthouse beam and runway edge lights carry the navigation.
5. **Leg 5 · Fogbound Rescue** — Lantern Rock → Brine Cay → Port Saffron. 8 rings in sea fog, rescue supplies for Brine Cay, harbour mail for Port Saffron; fly the compass tape and chart.
6. **Leg 6 · Thermal Ridge Circuit** — Port Saffron → Widow Peak → Ternfield. 10 rings over the high ridge, drops at the lookout and Gullspire, three rising thermal columns that give free climb and save fuel.

**12 badges** (persisted in `localStorage`, shown on title and grade screens):
First Post, Ring Master, Dead Centre ×3, Bullseye, Smooth Operator, Untouched,
Fuel Sipper, Storm Rider, Night Owl, Fog Runner, Thermal Surfer, Grand Circuit.
**4 refits** (`Q` on the title screen, real sim trade-offs): Standard Kestrel,
Long-Range Tanks (+14 fuel, −4 top speed), Storm Plating (half storm/bird
damage, −3 top speed), Swift Prop (+8 top speed, +25% fuel burn).

Scoring: 250 per ring (+150 dead centre), 600 per delivered parcel (+400
bullseye), 800 for a smooth landing (350 firm), plus time, hull-remaining and
fuel-remaining bonuses. Each leg is graded S/A/B/C/D and the campaign score
carries across legs.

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
  deterministic stars, sea-fog overlay on Leg 5) across legs and within a leg.
- Ridge thermals on Leg 6: visible rising-air columns with drifting motes and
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

Headless sim tests (Node, driving `game/src/world.js` directly) — 43/43 pass:

- Autopilot flies and lands all six legs on seed 7: leg 1 in 100 s (6/6
  rings, 1/1 drops, score 3462, grade B), leg 2 in 107 s (8/8, 2/2, 4626, A),
  leg 3 in 139 s (10/10, 2/2, 5102, A), leg 4 night in 121 s (8/8, 2/2, 4684,
  A), leg 5 fog in 133 s (8/8, 2/2, 4629, A), leg 6 thermals in 175 s (10/10,
  2/2, 5138, A; 37.2 s spent riding thermal lift).
- The autopilot crabs into the wind, flies a sink-rate glide slope with a
  flare, and goes around on a bad approach instead of forcing it: it lands
  36/36 across the test suite's 6 seeds × 6 legs and 120/120 across seeds
  1–20 × 6 legs (measured headlessly, same sim). Every one of the 4 refits
  also lands 60/60 across seeds 1–10 × 6 legs.
- Badge evaluation is checked against real autopilot legs (Night Owl on
  leg 4, Fog Runner on leg 5, Thermal Surfer + Grand Circuit on leg 6) and
  badge persistence merges without re-awarding.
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
game/src/world.js      deterministic simulation (DOM-free, testable)
game/src/render.js     pseudo-3D renderer, HUD, overlays
game/src/input.js      keyboard / mouse / touch
game/src/audio.js      synthesized WebAudio
game/src/shots.js      deterministic screenshot staging
game/src/records.js    best-leg + badge localStorage records (storage injected, testable)
game/src/badges.js     12 badge definitions + evaluation (pure, testable)
game/src/main.js       screens, fixed-step loop, wiring
main.ts                hand-in: copies game/ + screenshots/, writes dossier.json
serve.ts               local static server for game/
shots.json             screenshot staging queries
screenshots/           1-cover, 2-title, 3-storm, 4-cockpit view (first is the cover)
vendor/makefun-game.ts make.fun dossier library (kit copy, unchanged)
```

## License

MIT — see [LICENSE](LICENSE).
