# Iron Earth — development handover

## Product direction

Iron Earth is an original, browser-first WWII-inspired infantry action game. Its distinguishing mechanic is a battlefield shaped by digging and building during a match. The target is fast access to enjoyable competitive play, including friend invitations and short sessions with minimal friction. The project owner is the user; Codex acts as development partner and implementation agent.

## Current baseline

- The existing playable prototype is a browser-local 8 vs 8 capture-the-flag match: one human, seven friendly bots, eight opposing bots.
- Five roles per faction, two teams, randomised camp spawns, different primary weapons, sidearms, grenades, and mutable terrain.
- The map, weapon handling, bots, objective rules, HUD and original graphics are implemented. WebGL 2 and a software/WASM fallback coexist.
- No multiplayer network service, persistent player account, matchmaking, payment system or monetisation exists yet.
- Source files under `dist/` are intentionally checked in, not disposable build output. Only the software rasteriser in `src/raster.ts` requires compilation. See README for module ownership and controls.

## Engineering workflow

- Launch using `npm run dev`; run `npm test` before and after changes. Use a real browser for gameplay and frame-rate verification where possible.
- Preserve the current playable offline game as a regression reference. Make incremental, reviewable changes on feature branches, and avoid a wholesale rewrite unless approved by the owner.
- Keep simulation independent from rendering, DOM input and networking. Keep gameplay constants and game rules shared between client and future server.
- Do not add dependencies, third-party analytics, paid services, or replace original assets without discussing significant trade-offs with the owner.
- Keep secrets and production credentials out of Git. Treat the existing OpenAI hosting manifest as legacy deployment metadata, not as permission to publish.
- Maintain a clear distinction between implemented features and roadmap ideas. Do not claim browser or multiplayer testing that has not actually occurred.

## Proposed next milestone: multiplayer vertical slice

1. Establish reproducible local development and regression coverage.
2. Assess the existing simulation for extraction into shared, deterministic or server-driven systems; identify the smallest changes needed for multiple humans.
3. Build an authoritative match server, initially supporting two human players in a private 8 vs 8 lobby with bots filling the remaining slots.
4. Synchronise player movement, combat outcomes, flag ownership, respawns, and terrain changes; handle disconnects and late joins.
5. Add prediction/interpolation, latency tests, and basic server-side validation before opening matches to strangers.
6. Implement one-click friend invitations, fast deployment, and rapid rematches; validate fun and replayability before larger maps, ranked modes, cosmetics, or payment integration.

The roadmap is a proposal; agree architecture and hosting with the owner before implementing multiplayer infrastructure or spending money. Prioritise gameplay feel and accessibility; do not introduce pay-to-win mechanics.
