// Challenges: goals beyond free play. Each one watches the world and
// fires once when its condition is met, awarding a score from the parts
// the player used. A banner announces the win.

import { CHALLENGES, CHASM, FIELD, FLAG, SCORE, TOWER_LINE_Y } from './config.js';

export class ChallengeTracker {
  constructor() {
    this.done = { bridge: false, tower: false, launch: false };
    this.active = 'bridge';
    this.score = 0;
    this.banner = null;      // {text, sub, life}
    this.towerHold = 0;      // seconds the tower has stayed above the line
    this.towerBest = 0;      // best tower height reached, in px above ground
    this.onComplete = null;  // callback(id) — plays the success chime
  }

  reset() {
    this.done = { bridge: false, tower: false, launch: false };
    this.score = 0;
    this.banner = null;
    this.towerHold = 0;
    this.towerBest = 0;
  }

  complete(id, world, message) {
    if (this.done[id]) return;
    this.done[id] = true;
    const parts = Math.max(1, world.partsUsed);
    const gained = Math.max(SCORE.min, SCORE.base - SCORE.perPart * parts);
    this.score += gained;
    this.banner = { text: message, sub: `+${gained} points  ·  ${parts} parts used`, life: 4.5 };
    if (this.onComplete) this.onComplete(id);
  }

  update(world, dt) {
    if (this.banner) {
      this.banner.life -= dt;
      if (this.banner.life <= 0) this.banner = null;
    }

    // Bridge: the cart's centre crosses onto the right bank, chassis intact.
    if (!this.done.bridge && world.cart) {
      const c = world.cart.centre();
      const intact = world.cart.links.length >= 4;
      if (c.x > CHASM.right + 40 && c.y < FIELD.groundY && intact) {
        this.complete('bridge', world, CHALLENGES[0].done);
      }
    }

    // Tower: any player part's top stays above the gold line for 5 seconds.
    if (!this.done.tower) {
      let top = Infinity;
      for (const part of world.parts) {
        if (part.kind === 'cart') continue;
        top = Math.min(top, part.topY());
      }
      const height = FIELD.groundY - top;
      if (height > this.towerBest) this.towerBest = height;
      if (top < TOWER_LINE_Y) {
        this.towerHold += dt;
        if (this.towerHold >= 5) this.complete('tower', world, CHALLENGES[1].done);
      } else {
        this.towerHold = 0;
      }
    }

    // Launch: the cart (or any ball) touches the flag zone.
    if (!this.done.launch) {
      const flagZone = (x, y) => x > FLAG.x - 10 && x < FLAG.x + FLAG.w + 30 && y > FLAG.y - 20 && y < FIELD.groundY;
      if (world.cart) {
        const c = world.cart.centre();
        if (flagZone(c.x, c.y)) this.complete('launch', world, CHALLENGES[2].done);
      }
      if (!this.done.launch) {
        for (const part of world.parts) {
          if (part.kind !== 'ball') continue;
          const c = part.centre();
          if (flagZone(c.x, c.y)) { this.complete('launch', world, CHALLENGES[2].done); break; }
        }
      }
    }
  }

  get doneCount() {
    return Object.values(this.done).filter(Boolean).length;
  }
}
