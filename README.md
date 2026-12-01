# Lantern Moth

An original arcade game built for a make.fun bounty. You are a lantern moth in a night garden. Gather ember spores, chain them into combos, and dodge bats, spiders, wasps, and the Night Heron.

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/dankurniaone/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/dankurniaone/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

Bounty: https://make.fun/competitions/best-arcade-game-20261201-2000

## How to play

Move with WASD or arrow keys, or steer with the mouse. Space fires a flare: it stuns nearby enemies and hurts the Heron, then needs a few seconds to recharge.

Spores are worth 10 points times your combo. Pick them up one after another to grow the combo. Spores that drift close to an enemy glow hot and pay triple. Clearing a wave pays 100 times the wave number. The Heron falls for 500.

Three lanterns, three lives. A hit costs one lantern and resets the combo. Survive as many waves as you can.

## Run it

Open `game/index.html` in a desktop browser, or serve the folder with any static server. No network needed, no build step.

## Files

- `game/index.html` — the page
- `game/src/config.js` — tuning
- `game/src/rng.js` — seeded random
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synth sound effects
- `game/src/entities.js` — moth, bats, spiders, wasps, heron, spores, particles
- `game/src/waves.js` — the wave director
- `game/src/render.js` — drawing and HUD
- `game/src/shots.js` — set scenes for screenshots
- `game/src/main.js` — loop and game state
- `main.ts` — hands the game in for the bounty
