# Voidlight Prospector — Make the best space exploration game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ryan7hou/space-exploration-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ryan7hou/space-exploration-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Entry for the make.fun bounty [“Make the best space exploration game”](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
($175, 50 places; deadline 2026-12-07 20:00 CST).

You fly the survey ship **Kestrel** through the unmapped Veridia system.
Scan all five worlds, harvest what they hold, and reach the Beacon before
the 12-minute mission window closes.

## How it plays

- **W / ↑** thrust · **A D / ← →** steer · **S** brake
- **E** scan a planet (hold) or salvage a derelict · **SPACE** mine a surveyed world
- **P** pause · **M** mute
- Fuel is life: thrust burns it, ice refines into it, Kepler Station refills it.
  Asteroids hurt. The sun's flare ring burns. The far worlds pay best.
- Win by surveying all five planets and reaching the Beacon.
  Lose by running out of hull, fuel, or time.

## Layout

- `game/` — the playable game as static files (open `game/index.html` in
  desktop Chrome; no network, no build step). Source is split by job:
  `config.js` tuning, `random.js` seeded RNG, `world.js` the system,
  `ship.js` flight physics, `input.js` controls, `audio.js` synth sound,
  `render.js` all drawing, `game.js` rules and state, `main.js` bootstrap.
- `screenshots/` — 4 real renders of the game's own code.
- `main.ts` — Node 22 program that hands the entry in (copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json`).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Verify

```sh
# play it
python3 -m http.server 8080 --directory game   # then open http://localhost:8080
# hand it in (writes out/)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots were taken from the running game with the `?shot=` stage
parameter (same code path, preset state): `start`, `play`, `discover`, `end`.
