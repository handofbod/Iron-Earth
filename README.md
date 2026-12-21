# Iron Earth • Normandy 1944

A browser FPS set in a fictionalised Normandy village. Offline deployment still starts an 8 vs 8 match with one player, seven friendly bots and eight opposing bots. The v0.3 simulation also supports multiple independent human slots in a local process. The second slot is currently exercised by tests. There is no network server or online lobby yet.

## Capture the flag

Take the enemy flag by approaching it and carry it to your flag post. Your own flag must be home to score. A dead carrier drops the flag. An owner can touch it to return it, an opponent can pick it up again, and an unattended flag returns automatically after 25 seconds. The first team to three captures wins. The team in the lead after 12 minutes also wins. A tie goes to sudden death. Kills do not score.

The 96 × 152 metre map has a central village, roads, flanking lanes, farms, hedges, stone walls, trenches and two rear camps. Every soldier spawns at a random clear spot inside their team's 34 × 10 metre camp. Spawn protection for the player lasts 3.2 seconds and ends early on firing, throwing a grenade or taking a flag. Blue markers indicate your side. Red markers indicate opponents. The large map shows the current position of both flags.

## Controls

| Control | Action |
| --- | --- |
| WASD, Shift, C, Space | Move, sprint, crouch, jump or climb |
| Mouse, arrow keys | Look around |
| Left click, right click | Fire and aim, or dig and build with the shovel |
| 1, 2, 3 | Primary, entrenching tool, pistol |
| Q, mouse wheel | Toggle tool, cycle equipment |
| R | Reload the current weapon |
| Hold G, release G | Preview the throw, throw a grenade |
| Hold Tab | Scoreboard and tactical map on wider screens |
| Esc or P, M, V | Pause, mute, show renderer and frame rate |

Choose a faction and role and select Deploy. If pointer lock is unavailable, click in the game, use the mouse to look and use the arrow keys to keep turning at the edge of the screen. On touch screens drag the left stick to move, drag the view to aim and hold Frag to line up a throw.

The Allies carry the M1911A1 and two Mk II grenades. The Axis carry the Walther P38 and two M24 grenades. Both firearms keep their own ammunition when switching. Weapons have timed actions including bolt cycles, slide travel, magazine changes, belt replacement, clip loading and single-round loading on scoped rifles. Return to your camp for reserve ammunition when low. Your grenades can hurt you and enemies. Allies are protected from friendly fire.

The soil surface is mutable from three metres below the field to three above it. Buildings, camps and flag posts are protected. Engineers start with eight blocks and can dig about twice as fast. The other roles begin with two. A new round restores terrain.

## Source

Serve the static files in `dist/` over HTTP or HTTPS. There are no external runtime dependencies. Use `npm test` to check offline and multi-human match logic, geometry and software rendering. Only changes to `src/raster.ts` require compilation. Run `npm ci` and then `npm run raster` to regenerate `dist/raster.wasm`.

- `match.js` owns the roster, shared world, damage, spawning and simulation clock. `player.js` owns each human's controls, equipment, soil and combat feedback.
- `field.js`, `flags.js`, `squad.js` and `ordnance.js` contain collision and navigation, objective rules, bot behaviour and grenade physics.
- `scenery.js`, `mesh.js`, `models.js` and `scene.js` build the world and animate the models. `lighting.js` shades static meshes and generates the ground shadow map when terrain changes.
- `graphics.js` handles WebGL 2 and dynamic light sources. `raster.js` also supports the WebAssembly fallback. Both use the same meshes, camera, scene lighting and shadow atlas.
- `battle.js` handles input, audio events and the game loop. `hud.js` draws markers, maps, effects and scores.
- `arsenal.js` contains weapon values and menu silhouettes. `art.js` renders the title and faction emblems. The faction artwork and sky are original generated assets. Licences for bundled fonts are in `dist/vendor/`.

The simulation runs locally in the browser without a multiplayer server. Audio and sensitivity settings persist in local storage.

## Local development (VS Code)

Install Node.js 22 or later and Git, then open this repository folder in VS Code. The checked-in browser assets and WebAssembly are ready to run; no dependency installation is necessary for the existing game.

```sh
npm run dev
```

Open http://127.0.0.1:5173 in your browser. Stop the server with Ctrl+C.

Run the regression suite from the same folder:

```sh
npm test
```

### Local simulation API

`singlePlayer(team, role, emit, seed)` returns the offline player controller. Its `p` is the soldier in the world and its `match` is the shared simulation. To run two controllers in Node, use the same simulation directly.

```js
import {Match} from './dist/match.js'

const match = new Match({
  seed: 452,
  humans: [{team: 0, slot: 0, role: 4}, {team: 1, slot: 0, role: 0}]
})
match.tick(1 / 60, {
  0: {forward: 1, sprint: true},
  8: {rightward: -1, crouch: true, equip: 1}
})
```

- Each team has slots 0–7. The stable soldier ID is `team * 8 + slot`. Unassigned slots run bot AI. Use `match.players.get(id)` for the human controller and `match.pawns[id]` for its soldier.
- Pass one frame of inputs keyed by ID to each tick. Missing input means neutral controls. Send held movement, stance, fire and aim (`right`) each tick. Send look deltas (`turnX`, `turnY`), `tap`, `altTap`, `equip`, `reload`, `prime` and `release` only on the relevant tick. Equipment indices 0, 1 and 2 select primary, pistol and shovel.
- The simulation resolves actions in soldier ID order. Each action sees earlier edits and damage from the same tick. The optional `emit(event)` callback receives shared events such as shots and flag changes. Events with a `recipientId` belong only to that player.
- Run `node src/players.mjs` for the local two-controller checks, including a complete seeded 60 Hz round with 14 bots. Both human slots receive scripted inputs.

### Regression reference and performance

The offline v0.2 reference is Git commit `206d1a7`. Commit `4be77b9` adds tests and the benchmark to that version. To compare performance on the same machine, run `node scripts/benchmark.mjs` at each revision with other heavy workloads closed. The current branch also provides `npm run benchmark`.

The benchmark reports median, 95th and 99th percentile milliseconds for seeded 60 Hz simulation ticks with 15 bots, terrain shadow calculation and an uncached 800 × 480 static WASM frame. The engineer alternates digging and filling in the second scenario. These measurements exclude browser compositing and WebGL. To check interactive performance, deploy with `npm run dev`, press V and compare the same renderer, resolution, location and terrain activity.

For rasterizer changes only, run `npm ci` followed by `npm run raster` (requires access to the npm registry).

The existing `.openai/hosting.json` is retained for provenance from the original private prototype. Local development does not depend on OpenAI hosting, and pushing to a newly configured Git remote does not automatically deploy the original Site.

For commercial development, agree ownership and third-party asset licensing before public release.
