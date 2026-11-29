// Timber & Torque — entry point. Wires the world, renderer, input,
// challenges and sounds together, runs the fixed-step loop, and stages
// the ?shot= scenes for screenshots (deterministic, frozen after staging).

import { FIELD, STEP } from './config.js';
import { SoundBank } from './audio.js';
import { ChallengeTracker } from './challenges.js';
import { Input } from './input.js';
import { Renderer, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { World } from './world.js';

const canvas = document.getElementById('game');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

const world = new World();
const challenges = new ChallengeTracker();
const sounds = new SoundBank();
const renderer = new Renderer(canvas);

const game = {
  world,
  challenges,
  sounds,
  ui: { tool: 'plank', paused: false, screen: SCREEN_TITLE, gravityIndex: 0 },
  toolbarRects: null,
  challengeRects: null,
  input: null,
};

challenges.onComplete = () => sounds.chime();

const GRAVITY_LEVELS = [1, 0.5, 0.25, 1.5];

game.doAction = (id) => {
  const { ui } = game;
  if (id === 'drive') {
    if (!world.cart) {
      world.spawnCart(300, FIELD.groundY - 40);
      world.addFloater(300, FIELD.groundY - 90, 'Cart ready!', '#7ddc7d');
    }
    world.cartOn = !world.cartOn;
    sounds.click();
  } else if (id === 'pause') {
    ui.paused = !ui.paused;
    sounds.click();
  } else if (id === 'gravity') {
    ui.gravityIndex = (ui.gravityIndex + 1) % GRAVITY_LEVELS.length;
    world.physics.gravityScale = GRAVITY_LEVELS[ui.gravityIndex];
    sounds.click();
  } else if (id === 'wind') {
    world.physics.wind = (Math.random() - 0.5) * 2600;
    setTimeout(() => { world.physics.wind = 0; }, 900);
    sounds.noise(0.6, 0.12, 800);
  } else if (id === 'clear') {
    world.clearPlayerParts();
    challenges.reset();
    sounds.snap();
  }
};

game.input = new Input(canvas, game);

// First click anywhere dismisses the title screen.
canvas.addEventListener('mousedown', () => {
  if (game.ui.screen === SCREEN_TITLE) game.ui.screen = SCREEN_PLAY;
}, { once: false });

let last = performance.now();
let acc = 0;
let elapsed = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  elapsed += dt;
  acc += dt;
  while (acc >= STEP) {
    acc -= STEP;
    if (game.ui.screen === SCREEN_PLAY) {
      world.step(STEP, game.ui.paused);
      challenges.update(world, STEP);
      // Impact sounds, throttled inside the bank.
      for (const hit of world.physics.impacts) {
        if (hit.strength > 0.3) sounds.thud(hit.strength);
      }
      for (const br of world.physics.breaks) sounds.snap();
    }
  }
  renderer.draw(game, elapsed);
  requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: stage the scene, freeze it, draw once.
  const staged = stageShot(shotName, world, seed);
  game.ui.screen = staged.screen;
  if (staged.ghostAt) {
    game.input.mouse.x = staged.ghostAt.x;
    game.input.mouse.y = staged.ghostAt.y;
    game.input.angle = staged.ghostAt.angle;
    game.ui.tool = 'plank';
  }
  if (staged.forceBanner) {
    challenges.done.bridge = true;
    challenges.score += 988;
    challenges.banner = {
      text: 'Bridge holds! The cart rolled across.',
      sub: '+988 points · 1 part used',
      life: 999,
    };
  }
  // Keep the frame alive but frozen so the screenshot catches it settled.
  elapsed = 2.4;
  renderer.draw(game, elapsed);
  const cartX = world.cart ? `${Math.round(world.cart.centre().x)},${Math.round(world.cart.centre().y)}` : 'none';
  document.title = `Timber & Torque — shot ${shotName} cart=${cartX}`;
} else {
  requestAnimationFrame(frame);
}
