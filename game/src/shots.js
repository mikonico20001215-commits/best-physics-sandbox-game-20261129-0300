// Staged screenshot scenes behind ?shot=cover|collapse|toolbar|result.
// Each one builds a scripted world from the game's own spawn functions,
// runs the real physics forward a fixed number of steps from a fixed
// seed, and returns the screen to draw — so every screenshot is a real
// render of the game's own code, and the same seed always gives the
// same frame.

import { CHASM, FIELD, STEP } from './config.js';
import { Link } from './physics.js';
import { makeRng } from './random.js';
import { SCREEN_PLAY } from './render.js';

const STEPS_PER_SECOND = Math.round(1 / STEP);

/** Weld a part's particle to the nearest anchor peg. */
function weldToAnchor(world, particle) {
  let best = null;
  let bestD = Infinity;
  for (const peg of world.anchors) {
    const d = Math.hypot(peg.x - particle.x, peg.y - particle.y);
    if (d < bestD) { bestD = d; best = peg; }
  }
  if (best && bestD < 90) {
    // Unbreakable: the scripted bridge is meant to hold for its scene.
    world.physics.addLink(new Link(particle, best, { stiffness: 1, breakAt: Infinity, kind: 'steel' }));
  }
}

/** A steel truss bridge across the chasm, welded to the pegs at both lips.
 * Two chords triangulated with diagonals: triangles do not sag, so the
 * cart can roll across without the deck drooping into the pit. */
function buildBridge(world) {
  const deckY = FIELD.groundY - 5;
  const cx = (CHASM.left + CHASM.right) / 2;
  const span = CHASM.right - CHASM.left + 40;
  const top = world.spawnSpanBeam(cx, deckY, span, 16, true);
  const bottom = world.spawnSpanBeam(cx, deckY + 64, span, 8, true);
  // The scripted bridge's own links never snap: it is a sturdy steel
  // truss, and the scene is about the cart crossing it, not about it
  // collapsing. (Player-built bridges still snap: their links keep the
  // normal break limits.)
  for (const l of top.links) l.breakAt = Infinity;
  for (const l of bottom.links) l.breakAt = Infinity;
  // Triangulate: every second top particle ties to the chord below, so the
  // deck is a dense rolling surface (17 points, ~17 px apart) that a wheel
  // cannot wedge between.
  for (let j = 0; j <= 8; j += 1) {
    world.physics.addLink(new Link(top.particles[2 * j], bottom.particles[j], { stiffness: 1, breakAt: Infinity, kind: 'steel' }));
    if (j < 8) {
      world.physics.addLink(new Link(top.particles[2 * j], bottom.particles[j + 1], { stiffness: 1, breakAt: Infinity, kind: 'steel' }));
      world.physics.addLink(new Link(bottom.particles[j], top.particles[2 * j + 2], { stiffness: 1, breakAt: Infinity, kind: 'steel' }));
    }
  }
  weldToAnchor(world, top.particles[0]);
  weldToAnchor(world, top.particles[top.particles.length - 1]);
  // The lower chord is NOT welded to the pegs: it hangs from the deck
  // through the diagonals. Welding it up there arches the deck upward
  // and leaves the cart facing a step it cannot climb.
}

/** A tall crate-and-plank tower on the left bank, ready to topple. */
function buildTower(world, rng) {
  let y = FIELD.groundY - 24;
  const x = 300;
  for (let level = 0; level < 6; level += 1) {
    world.spawnCrate(x, y, 46, true);
    y -= 48;
  }
  world.spawnPlank(x, y + 8, 0.06, 150, true);
  world.spawnCrate(x - 8, y - 34, 46, true);
  world.spawnPlank(x + 4, y - 78, -0.1, 140, true);
  world.spawnCrate(x + 6, y - 118, 40, true);
  void rng;
}

/** The wrecking ball, spawned once the tower has settled. */
function launchBall(world, speed, x = 180, y = 520) {
  const ball = world.spawnBall(x, y, 16, true);
  for (const p of ball.particles) {
    p.px = p.x - speed * STEP; // a running start to the right
  }
}

/**
 * Stage the named scene on a fresh world and return the screen to draw.
 * `shot` is one of cover, collapse, toolbar, result; anything else is cover.
 */
export function stageShot(shot, world, seed) {
  const rng = makeRng(seed);
  world.partsUsed = 0;
  const run = (seconds, drive = false) => {
    world.cartOn = drive;
    for (let i = 0; i < Math.round(seconds * STEPS_PER_SECOND); i += 1) {
      world.step(STEP, false);
    }
    world.cartOn = false;
  };

  if (shot === 'collapse') {
    buildTower(world, rng);
    run(0.15);         // tower still standing (the stack self-topples fast)
    launchBall(world, 480, 180, 500);
    run(0.3);          // ball about to strike the leaning tower: mid-collapse
    return { screen: SCREEN_PLAY };
  }

  if (shot === 'toolbar') {
    // A half-built bridge with the plank tool selected and a ghost preview.
    buildBridge(world);
    world.spawnBall(180, 200, 16, true);
    world.spawnBall(420, 140, 16, true);
    run(1.2);
    return { screen: SCREEN_PLAY, ghostAt: { x: 640, y: 420, angle: 0.5 } };
  }

  if (shot === 'result') {
    // Bridge built, cart driven across, challenge complete banner up.
    buildBridge(world);
    world.spawnCart(300, FIELD.groundY - 40, true);
    run(1.0, true);
    run(2.2, true);    // cart ends at the flag, not at the far wall
    return { screen: SCREEN_PLAY, forceBanner: true };
  }

  // cover: bridge + cart mid-crossing, balls rolling, everything in motion.
  buildBridge(world);
  world.spawnCart(420, FIELD.groundY - 40, true);
  world.spawnBall(150, 180, 16, true);
  world.spawnBall(430, 120, 16, true);
  world.spawnBall(1020, 160, 16, true);
  run(1.7, true);      // cart caught mid-bridge
  return { screen: SCREEN_PLAY };
}
