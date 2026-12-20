# Kestrel Courier — Archipelago Air Post

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/CherlyLucy/kestrel-courier-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/CherlyLucy/kestrel-courier-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

A chase-view flight game about flying the mail over a ten-island archipelago.
Take off from a grass strip, thread glowing sky-rings over peaks and harbours,
drop parcels onto amber beacons (lead the target — parcels drift with the wind),
dodge birds and storm cells, and put the Kestrel down gently on the destination
runway for a graded delivery. Three legs run dawn → squall-line midday → dusk
express, with the light, wind and weather changing as you fly.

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
| 1 / 2 / 3, Enter | pick a leg, take off / confirm |
| P / Esc | pause |
| H | help overlay |
| M | mute |
| R | restart leg |
| T | back to title |

## The three legs

1. **Leg 1 · Dawn Post** — Ternfield → Gullspire → Port Saffron. 6 rings, 1 parcel drop, first light over the lagoon.
2. **Leg 2 · Squall Line** — Port Saffron → Brine Cay → Lantern Rock. 8 rings, 2 drops, two storm cells and a gusting crosswind.
3. **Leg 3 · Dusk Express** — Lantern Rock → Ember Isle → Ternfield. 10 rings, 2 drops, three storm cells, longest route home at last light.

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
- Day progression (dawn → day → dusk palettes, sun position, fog) across legs
  and within a leg.
- Synthesized WebAudio only — engine hum tied to throttle, wind noise tied to
  airspeed and storm, ring chimes, drop whistle, delivery and crash stingers.
  Starts on the first key press or tap; `M` mutes.
- Deterministic seeded simulation (`?seed=N`, default 7): the sim in
  `game/src/world.js` is DOM-free, so the same code the browser plays is what
  the headless tests drive. Screenshot states are staged with
  `?shot=cover|title|storm|grade` (see `shots.json`).

## Verified test numbers

Headless sim tests (Node, driving `game/src/world.js` directly) — 18/18 pass:

- Autopilot flies and lands all three legs on seed 7: leg 1 in 100 s (6/6
  rings, 1/1 drops, score 3462, grade B), leg 2 in 107 s (8/8 rings, 2/2
  drops, 4626, grade A), leg 3 in 139 s (10/10 rings, 2/2 drops, 5102,
  grade A).
- The autopilot now crabs into the wind, flies a sink-rate glide slope with a
  flare, and goes around on a bad approach instead of forcing it: it lands
  18/18 across the test suite's 6 seeds × 3 legs, 30/30 across 10 seeds, and
  60/60 across seeds 1–20 × 3 legs (measured headlessly, same sim).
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
game/src/records.js    best-leg localStorage record (storage injected, testable)
game/src/main.js       screens, fixed-step loop, wiring
main.ts                hand-in: copies game/ + screenshots/, writes dossier.json
serve.ts               local static server for game/
shots.json             screenshot staging queries
screenshots/           1-cover, 2-title, 3-storm, 4-grade (first is the cover)
vendor/makefun-game.ts make.fun dossier library (kit copy, unchanged)
```

## License

MIT — see [LICENSE](LICENSE).
