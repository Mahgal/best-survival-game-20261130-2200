# Ashen Vale: Last Hearth

[![make.fun competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Mahgal/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Mahgal/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A top-down survival game about one hearth in a darkening vale. Gather
wood, stone, berries, fiber and ember crystals by day; before dusk,
build a campfire, raise log walls and a lean-to, and craft a spear.
At night thornwolves circle the firelight and gloom wraiths drift in
with the storm — keep the hearth lit through three nights and reach
the dawn of Day 4.

The whole game is static files under `game/` with a hand-rolled canvas
engine: no libraries, no build step, no network requests. All art and
sound are generated in code.

## How to play

Open `game/index.html` in any desktop browser, or serve the folder
with a static file server of your choice.

- **Move**: `WASD` or arrow keys; hold `Shift` to sprint (drains
  stamina and hunger faster).
- **Gather / fight**: mouse aims; click or `Space` swings. `E`
  gathers the nearest tree, boulder, berry bush, fiber grass or ember
  crystal.
- **Eat / heal**: `Q` eats a berry meal first, then raw berries;
  `F` applies a bandage.
- **Craft & build**: `C` opens the recipe list. Campfires, log walls,
  lean-tos and ember wards are placed with the mouse; spears, torches,
  berry meals (cooked at a fire) and bandages are made on the spot.
  `T` toggles a crafted torch.
- **Survive**: health, hunger, warmth and stamina all matter. Hunger
  and cold drain health; a fed survivor by a fire recovers. Wolves
  fear firelight and chew through walls given time; wraiths will not
  cross an ember ward. Red arrows at the screen edge warn of threats
  still off camera, and the minimap tracks them.
- **Win / lose**: reach the dawn of Day 4 to win; if health reaches
  zero the hearth goes cold. `P` pauses, `R` restarts after an ending.

## Repository layout

- `game/index.html` — the page shell; it loads `game/src/main.js`.
- `game/src/config.js` — view, world, items, recipes, creatures.
- `game/src/random.js` — the seeded generator behind the vale.
- `game/src/world.js` — resource placement and respawn.
- `game/src/survival.js` — vitals, inventory, crafting, structures.
- `game/src/creatures.js` — thornwolf, wraith and boar behaviour.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files).
- `game/src/render.js` — world, light, weather and danger arrows.
- `game/src/hud.js` — vitals, clock, inventory, minimap, menus.
- `game/src/shots.js` — staged screenshot scenes.
- `game/src/main.js` — day-night flow and the fixed-step loop.
- `screenshots/` — four renders of the game in action.
- `main.ts` — build entry: copies `game/` and `screenshots/` into the
  output directory (`MAKEFUN_OUTPUT_DIR`, default `/output`) and
  writes `dossier.json` using the vendored helper.
- `vendor/makefun-game.ts` — the make.fun dossier library, used as-is.

## Building the entry

Requires Node 22. No dependencies to install:

```sh
node main.ts
```

This writes `game/`, `screenshots/` and `dossier.json` into the output
directory. The build is deterministic: running it twice produces
identical output.
