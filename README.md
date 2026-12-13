[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/vu4292361-hub/tide-and-tally/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/vu4292361-hub/tide-and-tally/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# 🎣 TIDE & TALLY — a day on the water, counted

A complete original fishing game for the make.fun "best fishing
game" bounty. Twelve casts from dawn to dusk: charge the cast,
watch the bobber through the nibbles, strike on the **!**, then
fight the fish on a tension meter — hold to reel, ease off when
it surges, keep the line in the green band to tire it. Every
catch is **counted** in the creel tally beside the lake, entered
in the 12-species log, and sold at the dock shop, where the day's
worth buys better gear. The legendary **Moon Koi** is out there.

## How to play

- **Hold SPACE / mouse** — charge the cast (power meter sweeps);
  **release** to throw. Farther casts meet rarer fish.
- **Nibbles** dip the bobber; on the **!** press **SPACE / click**
  instantly to hook. Too early spooks it, too late loses the bait.
- **Hold** to reel, **release** to ease off. Tension in the green
  band drains the fish's stamina fastest; max tension snaps the
  line, slack lets it shake free. Surges are telegraphed.
- **1 / 2 / 3** (or ←/→) — Reed Shallows / Old Dock / Deep Channel.
  **B** — bait (Garden Worm, Honey Bread, Glow Lure).
  **L** — log & shop. **M** — mute. **R** — new season.
- A day is 12 casts, dawn to dusk (the sky and sun track it).
  Sell the creel, buy Braided Line / Lucky Charm / Big Creel /
  Smooth Reel, and chase the 500-coin season goal across days.
  Species log, best weights and the day's tally persist per season.
- `?seed=N` replays a day exactly; `?shot=cover|bite|catch|dusk`
  stages the screenshot scenes by playing the real rules forward.

## Run it

Static files only, no build step, no network requests, no external
assets/fonts/libraries — pure canvas/DOM, all art drawn in code,
all sound synthesised with WebAudio on the spot.

```sh
node main.ts serve        # http://localhost:8080
node main.ts --self-test  # headless verification (bot plays a day)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in + dossier.json
```

## Structure

- `game/index.html`, `game/style.css`, `game/main.js` — page shell,
  tally sidebar, catch card, log & shop panel, input wiring
- `game/src/config.js` — species, spots, baits, upgrades, fight tuning
- `game/src/random.js` — deterministic seeded RNG
- `game/src/state.js` — the rules: cast, bite window, tension fight,
  counted creel, species log, shop, day rollover
- `game/src/render.js` — dawn-to-dusk lake, angler, line, bobber,
  leaping fish, meters; all art in code
- `game/src/audio.js` — WebAudio synth (cast, plop, bite, reel, coins)
- `game/src/shots.js` — screenshot staging by real play
- `game/src/selftest.js` — headless checks behind `--self-test`
- `main.ts` — make.fun hand-in (copies `game/` + `screenshots/`,
  writes `dossier.json`) · `serve.ts` — tiny local static server
- `vendor/makefun-game.ts` — kit library, unchanged
- `screenshots/` — 4 real renders; `1-cover.jpg` is the cover

MIT licensed (see `LICENSE`).
