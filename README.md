# Glencraft 2

Clean modular copy of Glencraft: Survival 4K, built from Grook's live **v1.2.394** (`Whatever4567/glencraft`). The original live repo is separate and is not changed by this project.

The playable game is the same ordered classic scripts as v1.2.394, split into feature folders so one feature can be edited without opening a 43 MB single-file `game.html`. Embedded textures were moved out into cached static files **byte-for-byte**. Texture pixels were not resized, recompressed, or replaced.

## Play

- Site: https://whatever4567.github.io/glencraft-2/
- Game: https://whatever4567.github.io/glencraft-2/game.html

`index.html` is the lobby and sends you into `game.html`.

## Folder structure

```
src/main.ts                 Small entry loaded by game.html. Marks this build. Does not start a second renderer.
src/modules/core/           Shared engine, textures, fixes, TARDIS helpers
src/modules/world/          Terrain, biomes, sky, weather, caves, spawn land
src/modules/mobs/           Mobs, wildlife, beasts, NPCs
src/modules/castles/        Castles, villages, landmarks, compass UI
src/modules/player/         Player, hands, first-person view, animations
src/modules/ui/             Menus, HUD, map, settings
src/modules/audio/          Music, ambience, sound effects
src/modules/perf/           Phone speed, governors, load and lag guards
src/engine/                 Scaffold helpers (not a replacement renderer)
src/workers/                Scaffold chunk-worker pool (placeholder mesher)
src/world/ src/ui/ src/audio/ src/perf/ src/entities/   Scaffold stubs kept beside the real modules
public/                     Static files copied into the build: textures, models, music, sky, world data
tools/extract.py            One-time splitter from the v1.2.394 game.html (do not rerun unless rebuilding from source)
tools/qa.mjs                Phone-viewport load and FPS check
tools/perf-gate.mjs         Build presence check used by the phone speed gate workflow
audit/                      Extraction report: kept scripts, dropped dead scripts, skipped unused files, texture hashes
.github/workflows/pages.yml Builds and publishes dist/ to GitHub Pages
.github/workflows/perf-gate.yml  Runs the build and the speed gate
```

`game.html` loads the module scripts in the original boot order. The number prefix on each file (`015-...`, `129-...`) is that order. Keep the order when adding a file.

## Build

```bash
npm ci
npm run build
```

The build writes `dist/`. `dist/` is generated and is not committed. GitHub Pages builds it on push to `main`.

```bash
npm run preview
```

## What was cleaned out

From the v1.2.394 source, unused files were left behind rather than copied:

- album pack and older unused music masters
- old tools and test leftovers
- unused sculpt4k sidecar textures (the GLB models that the game loads are kept)

Dead script blocks that were superseded in v1.2.394 were not copied into `src/modules`. See `audit/build-report.json`.

## Rules for updates

- Do not downgrade or retouch textures. Change display and performance code around them only.
- Do not rewrite castles, Animations' moving pivots, or the TARDIS.
- Keep `#folSeg`, `#mobSeg`, and `#saveQuit`.
- `glx-compass-ui-336` stays default OFF (opt-in with `?compass336=1`).
- Edit the feature folder, then `npm run build`, then check `dist/game.html` on a phone-sized screen.
