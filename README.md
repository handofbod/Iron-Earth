# Iron Earth • Normandy 1944

**[Play Iron Earth in your browser](https://handofbod.github.io/Iron-Earth/)**

A browser FPS set in fictionalised Normandy battlefields. Choose a map, faction and role, then select **Deploy solo** for a 12 vs 12 match with eleven friendly bots and twelve opponents. The game runs in your browser. **Multiplayer is coming soon** and is disabled for this playtest.

## Static hosting

Publish the contents of `dist/` as the site root on an HTTP or HTTPS static host. All game files, assets and the software renderer are checked in. No build command, Node.js process or multiplayer service is required.

For GitHub Pages, select **Deploy from a branch** and choose **main** and **/ (root)**. The repository's `index.html` sends visitors to `./dist/` relative to the project address. Share the published site URL with testers.

## Choosing a battlefield

Use **Select map** on the deployment screen to preview and choose a map. Each preview shows the starting terrain, cover and flag posts. All three maps are 96 × 152 metres and support digging, building and capture the flag.

| Map | Terrain |
| --- | --- |
| Sainte-Mère-Église | The original village, with a church, intersecting streets and long flanking routes |
| Les Vergers | Windmills, orchards, hedgerows and drainage ditches between farmsteads |
| La Redoute | Staggered firing trenches, shell craters and solid concrete bunkers |

**Play again** keeps the map and resets the terrain.

## Capture the flag

Take the enemy flag by approaching it and carry it to your flag post. Your own flag must be home to score. A dead carrier drops the flag. An owner can touch it to return it, an opponent can pick it up again, and an unattended flag returns automatically after 25 seconds. The first team to three captures wins. The team in the lead after 12 minutes also wins. A tie goes to sudden death. Kills do not score.

Each team deploys in its 34 × 10 metre camp. When enemies push into camp or cover it from a distance, reinforcements can arrive behind either flank. The game checks for clear ground, a route back to the flag, enemy sightlines, nearby grenades and recent deaths after spawning. The original camp still replenishes ammunition. Spawn protection for the player lasts 3.2 seconds and ends early on firing, throwing a grenade or taking a flag. Blue markers indicate your side. Red markers indicate opponents. The large map shows the current position of both flags.

Bots rotate patrol duty, reinforce threatened flags and assign escorts and recovery teams as flags move. They share recent sightings and casualty locations. Advancing bots favour cover and spread out to avoid crowded or recently contested approaches. Bots fire longer bursts at close range, and marksmen can engage from farther away. Breaking their line of sight resets their aim. A wounded bot can seek cover. The same map can play differently from round to round.

## Controls

| Control | Action |
| --- | --- |
| WASD, Shift, C, Space | Move, sprint, crouch, jump or climb |
| Mouse, arrow keys | Look around |
| Left click, right click | Fire and aim, or dig and build with the shovel |
| 1, 2, 3 | Primary, entrenching tool, pistol |
| Q, mouse wheel | Toggle tool, cycle equipment |
| R | Reload the current weapon |
| B | Deploy or fold a bipod on supported weapons |
| Hold G, release G | Preview the throw, throw a grenade |
| Hold Tab | Scoreboard and tactical map on wider screens |
| Esc or P, M, V | Pause, mute, show renderer and frame rate |

If pointer lock is unavailable, click in the game, use the mouse to look and use the arrow keys to keep turning at the edge of the screen.

### Phone controls

Use both thumbsticks together. The left **Move** stick walks forward or backward and strafes sideways. Push it fully forward to sprint. Hold the right **Look** stick away from centre to pan and tilt. Push farther to turn faster. You can also swipe the view or drag on **Fire** to adjust your aim while shooting. Hold **Frag** to line up a throw and release to throw it.

Choose **Controls → Swap thumbsticks** before deploying, or open **Pause → Controls & settings** during a match. The action buttons switch sides with their stick. The browser remembers the layout and look sensitivity.

The Allies carry the M1911A1 and two Mk II grenades. The Axis carry the Walther P38 and two M24 grenades. Both firearms keep their own ammunition when switching. Return to your camp for reserve ammunition when low. Your grenades can hurt you and enemies. Allies are protected from friendly fire.

### Reloads and bipods

Times run from the start of the reload until the weapon can fire again. A reload requested during a firing cycle waits for that cycle to finish. The table assumes an empty weapon and enough reserve ammunition.

| Role | Allies | Rounds | Reload | Axis | Rounds | Reload |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| Rifleman | M1 Garand | 8 | 2.1 s | Kar98k | 5 | 2.9 s |
| Assault | M1A1 Thompson | 30 | 2.1 s | MP 40 | 32 | 2.25 s |
| Support | M1918 BAR | 20 | 2.8 s | StG 44 | 30 | 2.6 s |
| Marksman | M1903 Springfield | 5 | 3.6 s | Scoped Kar98k | 5 | 3.7 s |
| Engineer | M1 Carbine | 15 | 1.8 s | Gewehr 43 | 10 | 2.25 s |
| Machine Gunner | Browning M1919 | 100 | 6.5 s | MG 42 | 50 | 5.5 s |
| Sidearm | M1911A1 | 7 | 1.6 s | Walther P38 | 8 | 1.5 s |

The M1 Garand ejects its clip with a ping when the final round fires. You can hear nearby riflemen's clips too.

The rifleman's Kar98k uses a stripper clip only when empty with at least five rounds in reserve. With one to four rounds to load, the soldier inserts each cartridge by hand. A top-up takes 0.9 seconds to open and close the bolt plus 0.6 seconds per round. Four loose rounds take 3.3 seconds, slightly longer than a full clip.

Scoped rifles always load individual rounds, with the same 0.9 seconds for the bolt plus 0.54 seconds per round for the Springfield or 0.56 for the scoped Kar98k. Switching equipment interrupts a reload. You keep any rounds already inserted.

Other weapons take the full time even when topping up. Machine gunners can stay on the bipod while changing the box or drum, feeding the belt and closing the cover. Wait for the charging stroke to finish before firing.

With a BAR, M1919 or MG 42, stand still facing nearby sandbags, a low wall or the lip of a trench. When **Deploy bipod** appears above the ammunition counter, press **B** or tap **Bipod**. The mount reduces recoil and spread. A gauge shows your position within the 45° horizontal arc (22.5° to either side). Press B again to fold. Moving, jumping, crouching, changing equipment, priming a grenade or losing the supporting block also releases it.

### Building and digging

Equip the shovel with **2**. Left click digs the gold block. Right click places one block in the green space against the targeted face. Red indicates a block you cannot dig. You can cut a firing slit through the middle of a wall, leave the roof intact, and add a block from the side or below. Unsupported blocks stay in place. Two clear layers provide room to walk underneath.

Each column has six one-metre layers from three metres below the field to three above it. Buildings, camps and flag posts are protected. Engineers start with eight blocks and can dig about twice as fast. The other roles begin with two. A new round restores terrain.

## Source

Serving the static files in `dist/` over HTTP or HTTPS supports solo play without external runtime dependencies. Multiplayer also needs the Node.js server and its `ws` package. Only changes to `src/raster.ts` require compilation.

- `match.js` owns the roster, shared world, damage, spawning and simulation clock. `player.js` owns each human's controls, equipment, soil and combat feedback.
- `maps.js` describes the battlefields. `soil.js` tracks solid layers and gaps. `field.js` builds the grid and handles collision and routing. `map-menu.js` draws previews from that grid.
- `flags.js` handles objective rules, `tactics.js` assigns duties and waypoints, `squad.js` runs bot movement and combat, and `ordnance.js` handles grenades.
- `scenery.js`, `mesh.js` and `models.js` build the world and weapon models. `arms.js` builds the first-person gloves, finger poses and sleeves. `scene.js` animates them and positions each sleeve from its wrist. `lighting.js` shades static meshes and generates the ground shadow map when terrain changes.
- `soldiers.js` builds the soldiers seen on the battlefield. Bots and other players share uniform and limb meshes by faction, with equipment and primary weapons per role. The renderer solves knee and boot positions from the stride and stance. It uses the same shoulder pivot for the weapon, grip and muzzle flash. The multiplayer client interpolates stride with position between snapshots.
- `graphics.js` handles WebGL 2, moving soldier shadows, low dust haze and dynamic light sources. `raster.js` also supports the WebAssembly fallback. Both use the same meshes, camera, scene lighting and shadow atlas.
- `battle.js` handles input, audio events and the game loop. `thumbstick.js` tracks the two touch controls independently. `hud.js` draws markers, maps, effects and scores.
- `gunfire.js` generates original samples for each primary and sidearm. `sound.js` handles stereo positioning, distance and the ambient mix of wind, distant bursts and artillery. The master volume and mute controls apply to all sounds.
- `network.js` connects to the same origin at `/match`, keeps the local view up to date and sends controls. `protocol.js` defines the shared frame schema.
- `server/multiplayer.mjs` manages WebSocket connections and the fixed clock. `server/room.mjs` owns room membership and input processing. `server/snapshot.mjs` selects the shared state and each recipient's private fields.
- `arsenal.js` contains weapon values. `weapon-profiles.js` draws the menu silhouettes from traced side views. The [weapon references and credits](dist/weapon-credits.html) list the source and licence for each profile. `reload.js` shares reload timings between the simulation, HUD and weapon animations. `art.js` renders the title and faction emblems. The faction artwork and sky are original generated assets. Licences for bundled fonts are in `dist/vendor/`.

The server runs one 60 Hz simulation per active room. Clients receive 20 updates per second, interpolate movement and apply mouse look immediately. The server decides movement, shots, damage, objectives, respawns and soil edits. Joining clients receive all altered cells, followed by ordered edits. Scoreboard totals follow soldier slots across changes of controller. Audio and sensitivity settings persist locally.

## Local development (VS Code)

Install Node.js 22 or later and Git. From a fresh checkout run `npm ci --omit=dev` once for the server dependency. Browser players only need the game link.

```sh
npm run dev
```

Open http://127.0.0.1:5173 in your browser. This default binds only to the current machine. Stop the server with Ctrl+C. Restart an older server and refresh both browsers after updating the multiplayer protocol.

For a trusted local network, use `npm run dev:lan` instead. This explicitly listens on all IPv4 interfaces. Open the LAN address printed in the terminal on each device.

### Private multiplayer prototype

For local development with the Node.js server, set `multiplayerEnabled` in `dist/main.js` to `true` and refresh both browsers. Keep it `false` for static hosting. This switch controls the menu and invitation links.

1. Choose **Host multiplayer**. Copy the invite link or share the six-character room code. The code stays on the battlefield HUD while the second seat is open. You can also find it in the Esc menu. On a local-only server, **Open a second tab** lets you try both seats on one computer.
2. The second player opens the invite or chooses **Join game** and enters the code on the same server. The guest starts with the opposite faction selected. Both players can choose either faction and any role.
3. The host can change maps until either player deploys. Guests automatically use the room's map. Choose **Deploy** independently. The first deployment starts the match with 23 bots. A second deployment replaces a bot at a safe spawn without restarting the match. A late join includes all terrain edits. A star identifies the other player on the scoreboard.
4. Esc opens the menu and stops your inputs. The match continues. You can copy the invite here too. If someone leaves, a bot takes over their soldier and the other player can keep playing. The last departure closes the room.

**Play again** after the final score starts or joins a fresh round in the same room. **Leave match** and **Change loadout** return to the main menu and release the seat. A disconnected player can use the invite again while the room still exists. Rejoining assigns a new deployment, with no reserved seat or account.

This is a development service for private tests. Room codes grant access to whoever has them. There is no public hosting, encrypted transport on the local HTTP server, persistent state or lag compensation. Do not port-forward the development server.

### Regression tests

Run the following from the repository root.

```sh
npm test
npm run test:network
```

`npm test` includes the offline baseline, seeded rounds on every map, reload timing and animation checks for all 14 firearms, soldier poses and foot contact, patrol and contact checks, and in-memory room tests. `npm run test:network` starts a temporary loopback listener and exercises real WebSocket clients, including map selection, room isolation and disconnects.

### Local simulation API

`singlePlayer(team, role, emit, seed, mapId)` returns the offline player controller. Its `p` is the soldier in the world and its `match` is the shared simulation. The optional `mapId` is `village` (default), `orchard` or `redoubt`. To run two controllers in Node, use the same simulation directly.

```js
import {Match} from './dist/match.js'

const match = new Match({
  seed: 452,
  mapId: 'orchard',
  humans: [{team: 0, slot: 0, role: 4}, {team: 1, slot: 0, role: 0}]
})
match.tick(1 / 60, {
  0: {forward: 1, sprint: true},
  12: {rightward: -1, crouch: true, equip: 1}
})
```

- Each team has slots 0–11. The stable soldier ID is `team * 12 + slot`. Unassigned slots run bot AI. Use `match.players.get(id)` for the human controller and `match.pawns[id]` for its soldier.
- Pass one frame of inputs keyed by ID to each tick. Missing input means neutral controls. Send held movement, stance, fire and aim (`right`) each tick. Send look deltas (`turnX`, `turnY`), `tap`, `altTap`, `equip`, `reload`, `prime` and `release` only on the relevant tick. Equipment indices 0, 1 and 2 select primary, pistol and shovel.
- The simulation resolves actions in soldier ID order. Each action sees earlier edits and damage from the same tick. The optional `emit(event)` callback receives shared events such as shots and flag changes. Events with a `recipientId` belong only to that player.
- Run `node src/players.mjs` for the local two-controller checks, including a complete seeded 60 Hz round with 22 bots. Both human slots receive scripted inputs.

### Regression reference and performance

The offline v0.2 reference is Git commit `206d1a7`. Commit `4be77b9` adds tests and the benchmark to that version. To compare performance on the same machine, run `node scripts/benchmark.mjs` at each revision with other heavy workloads closed. The current branch also provides `npm run benchmark`.

The benchmark reports median, 95th and 99th percentile milliseconds for seeded 60 Hz simulation ticks with 23 bots, terrain shadow calculation and an uncached 800 × 480 static WASM frame. The engineer alternates digging and filling in the second scenario. These measurements exclude browser compositing and WebGL. To check interactive performance, deploy with `npm run dev`, press V and compare the same renderer, resolution, location and terrain activity.

For rasterizer changes only, run `npm ci` followed by `npm run raster` (requires access to the npm registry).

The existing `.openai/hosting.json` is retained for provenance from the original private prototype. Local development does not depend on OpenAI hosting, and pushing to a newly configured Git remote does not automatically deploy the original Site.

For commercial development, agree ownership and third-party asset licensing before public release.
