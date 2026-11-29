# Timber & Torque — a physics sandbox

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun)
[![make.fun rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/mikonico20001215-commits/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun)
[![make.fun reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/mikonico20001215-commits/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun)

**Timber & Torque** is an original 2D physics sandbox: a little world of
wood, steel, crates, balls, wheels, balloons and TNT, with a chasm to
bridge, a tower line to beat, and a flag to reach. Everything is simulated
by a small Verlet physics engine written for this game — gravity,
collisions, stacking, snapping joints, and structures that genuinely
collapse when you overload them.

## How to play

- **Build** — pick a material in the bottom toolbar (keys 1–8) and click
  to place it. Planks and beams rotate with **R** or the mouse wheel, and
  placement snaps to a grid with a ghost preview.
- **Tools** — Grab (**G**) drags parts around (and lights TNT fuses),
  Weld (**W**) joins two parts or anchors one to a peg, Delete (**X**)
  removes a part. Right-click deletes too.
- **Drive** — spawn the Test Cart (**8**) and press **Space** (or the
  Drive Cart button) to roll it. Build it a road first.
- **Challenges** — three goals sit in the top bar; click one to follow it:
  1. **Bridge the Gap** — span the chasm and get the cart across.
  2. **Tallest Tower** — stack parts above the gold line and hold them
     there for 5 seconds.
  3. **Reach the Flag** — get the cart (or any ball) to the flag on the
     far right.
  Finishing a challenge scores points — fewer parts, more points.
- **Extras** — **P** pauses, **V** cycles gravity, **F** blows a wind
  gust, **C** clears the board. Balloons lift heavy loads; TNT clears
  whatever is in the way (and shakes the screen).

## Run it

Serve `game/` with any static server and open `index.html` in a desktop
browser — no build step, no network requests, no external files:

```sh
node serve.ts
# open http://localhost:8080
```

Or, from the repository root:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

which copies `game/` and `screenshots/` to `out/` and writes
`out/dossier.json`.

## Files

- `game/index.html` — the page; `game/src/*.js` — the game's own source,
  one job per file: `config.js` (tuning), `physics.js` (Verlet engine),
  `world.js` (parts and spawning), `materials.js` (material drawing),
  `input.js` (mouse and keyboard), `render.js` (all drawing),
  `audio.js` (WebAudio sounds), `challenges.js` (the three goals),
  `shots.js` (staged screenshot scenes), `main.js` (the loop).
- `screenshots/` — four real renders of the game's own code.
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged
  from the competition kit.
- `main.ts` — the entry program (Node 22, standard library only).

---

Built for the [make.fun](https://make.fun) best-physics-sandbox-game bounty. Original game, art, sounds and code — no borrowed assets.
