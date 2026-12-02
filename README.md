# SHADOW: THE OTHER SIDE — Definitive Edition
*"You can outrun anything… except what follows you."*

A monochrome 2D psychological-horror platformer. Custom Canvas engine, no libraries, no external assets
(all art, animation and sound are generated in code).

## Run it (VS Code on Windows)
1. Unzip the folder and open it in VS Code (**File → Open Folder…** → `SHADOW-THE-OTHER-SIDE`).
2. Install the extension **Live Server** (Ritwick Dey) from the Extensions panel (Ctrl+Shift+X).
3. Right-click `index.html` → **Open with Live Server**. The game opens at `http://127.0.0.1:5500`.
4. Alternative without VS Code: install Node.js, then in a terminal in this folder run `npm start` and open `http://localhost:8080`.

> The game uses JavaScript ES modules, so it **must** be served over http. Double-clicking `index.html` will not work.
> Sound only starts after your first click (browser rule). Best in Chrome / Edge / Firefox.

## Controls (remappable in Settings)
| Key | Action |
|---|---|
| A / ← , D / → | Move (hold to go from walk to run) |
| SPACE | Jump (hold = higher; coyote time + jump buffer) |
| SHIFT | Sprint |
| S / ↓ | Crouch / sneak (S + SPACE drops through thin platforms) |
| E | Interact (levers, mirrors, lamps, lockers, paintings). Hold E next to a crate and walk away to pull it |
| W / ↑ | Climb ladders |
| F | Flashlight (from Level 6) |
| ESC | Pause |

A gamepad also works (stick, A jump, X interact, B crouch, Y light, RB/RT sprint, Start pause).

## What is in the game
* **12 levels / 4 chapters**, each with its own layout and mechanic: waking & pushing crates (1), crouch passages + collapsing floor (2),
  **delayed shadow-copy plate puzzles** (3), stairs/levers/hidden passage (4), swings/seesaw/slide (5), dark zones + beam sensor + the Crawler (6),
  light-repelled hunter + blinking lamp pools (7), mirror beams + lit/fake platforms + mirrored Echo (8), full chase (9),
  lockers + patrol + sweeping light (10), low/inverted gravity + Hands + hostile echoes (11), three-weight door + 3-mirror beam + the truth (12).
* **The Shadow**: 9-state AI (WATCHING, COPYING, PATROLLING, FOLLOWING, SEARCHING, HUNTING, AMBUSHING, HIDING, RETREATING) that reacts to sound,
  light and line of sight. **The Other You**: it replays your recorded movement after a delay; the imitation becomes inaccurate and it eventually breaks away.
* **Secondary threats**: Crawler (flees light), Watcher (don't move upright in its sight), Hands (keep moving), Echo (delayed / mirrored copy), falling Debris.
* **Dynamic lighting** (occluded lamps, cones, flashlight, mirror-reflected beams, light-gated platforms), parallax, fog, grain, bloom, vignette, camera
  look-ahead / framing / shake / sway.
* **Procedural sound** (Web Audio): materials, ambience, chase heartbeat, muffling, separate Master / Music / SFX volumes.
* **Collectibles & journal** (Menu → DISCOVERIES): 12 White Fragments, 8 Memory Notes, 6 Hidden Symbols, 5 Memory Objects.
* **3 endings** chosen at the end of Level 12: **A Escape** (always available), **B The Truth** (needs 8 memories = fragments + notes + objects),
  **C The Other Side** (needs 4 hidden symbols).
* Progress, unlocked levels, collectibles, endings and settings are saved in LocalStorage.

## Project layout
```
index.html  game.html  levels.html  credits.html
css/        main, menu, game, effects, animations, responsive
js/main.js            entry point for every page
js/game.js            orchestrator (loop, deaths, checkpoints, endings)
js/engine/            gameLoop, renderer, environment (art), input, camera, physics, collision, lighting, particles
js/entities/          player, playerAnimation (IK rig), shadow, shadowAI, hazards
js/systems/           levelManager, puzzleManager, collectibles, audioManager, saveSystem, settings, gameState
js/levels/            level01.js … level12.js (+ kit.js helpers)
js/ui/                menu, hud, pauseMenu, transitions (endings)
tools/                headless tests (see below)
assets/               empty on purpose — everything is generated; drop your own files here if you extend the game
```

## Tests (no browser needed — requires Node 18+)
`npm test` runs three headless suites against the real game code with a stubbed browser:
* `tools/smoke-test.mjs` – loads all 12 levels, checks geometry/data, runs a bot for 60 s per level and forces every Shadow state.
* `tools/playthrough.mjs` – scripted bot plays Levels 1, 2 and 3 through their real puzzles.
* `tools/puzzle-test.mjs` – deterministic checks of beams/mirrors/sensors, stairs, gravity zones, light pools and a full L9 chase run.

## Known limitations (please read)
* Built and tested headlessly. **It has not been played in a real browser by a human**, so look, feel, difficulty and performance (target 60 FPS)
  are unverified. Graphics quality in Settings (High / Medium / Low) lowers resolution and effects if it runs slowly.
* Levels 4, 5, 6, 7, 8 (partly), 10, 11 and 12 were checked through puzzle logic and physics probes, not full end-to-end bot runs;
  expect to tune some jump distances and timings after you play.
* Shadow pathfinding is simple (walk / jump on walls and gaps / smash doors); wall-crawling is not implemented — it crawls along the floor and can shrink to fit low passages.
* Climbing is ladders only; ledge handling is a step-up + mantle assist rather than a full hang/climb animation.
* The animation is a procedural IK skeleton (no sprite sheets), as the spec allowed.
