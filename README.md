# Qingyun — Open World

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/morcy23/qingyun-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/morcy23/qingyun-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

A tiny original open-world quest that runs offline in a desktop browser.
The Cloud Bell of Qingyun shattered into five shards, one hidden in each
far region: Bamboo Grove, Mirror Lake, Ember Dunes, Snowcap Peak and the
Cloud Altar. Explore freely, talk to villagers, fight moss slimes, dune
wolves, lake sprites and snow wraiths, level up, and face the Cloud
Guardian when all five shards are yours. Built for the
[make.fun open world bounty](https://make.fun/bounty/best-open-world-game-20261224-0000).

## Play

Serve the `game/` folder with any static file server and open it, or open
`game/index.html` directly in Chrome. No network requests, no build step.

- Pick Easy, Normal or Hard on the title screen (click, or keys 1/2/3):
  Easy softens monster bites and starts with 4 potions; Hard bites
  harder, starts with 1 potion, and pays richer XP and coin rewards.
- WASD / arrow keys: walk · Shift: run · Space: dash
- Mouse: aim · click / hold: swing sword
- E: talk to villagers · Q: drink a potion · P: pause · R: restart
- Follow the golden light pillars and the minimap to each Cloud Shard.
- A full day passes every four minutes; nights are dark, so stay near
  your lantern glow.

## Layout

- `game/index.html` — the page and its frame
- `game/src/world.js` — the map: regions, lake, village, shards, pickups
- `game/src/entities.js` — hero, villagers, monsters, the Guardian
- `game/src/render.js` — painted scenery, creatures, shards and effects
- `game/src/main.js` — input, camera, combat, quest, HUD, minimap, screens
- `main.ts` — copies `game/` and `screenshots/` to the output directory
  and writes `dossier.json` with the kit library in `vendor/`

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That writes `out/game/`, `out/screenshots/` and `out/dossier.json`,
exactly what the grader reads.

## License

MIT — see `LICENSE`.
