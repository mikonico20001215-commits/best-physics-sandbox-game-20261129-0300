// Timber & Torque physics: a small Verlet engine written for this game.
// Everything is particles (points with a radius and a mass) joined by
// distance links. No library, no engine vendored — just this file.

import { CHASM, CONSTRAINT_ITERATIONS, FIELD, GRAVITY, STEP } from './config.js';

/** One point of matter. `invMass` 0 means pinned in place. */
export class Particle {
  constructor(x, y, options = {}) {
    this.x = x;
    this.y = y;
    this.px = x;
    this.py = y;
    this.invMass = options.fixed ? 0 : (options.invMass ?? 1);
    this.radius = options.radius ?? 4;
    this.restitution = options.restitution ?? 0.25;
    this.friction = options.friction ?? 0.35;
    this.gravityScale = options.gravityScale ?? 1;
    this.partId = options.partId ?? -1;
    this.grabbed = false;
    this.grounded = false;
    this.sleep = 0;
  }

  velocityX() { return (this.x - this.px) / STEP; }
  velocityY() { return (this.y - this.py) / STEP; }
}

/** A distance link between two particles. It can stretch and snap. */
export class Link {
  constructor(a, b, options = {}) {
    this.a = a;
    this.b = b;
    this.rest = options.rest ?? Math.hypot(a.x - b.x, a.y - b.y);
    this.stiffness = options.stiffness ?? 1;
    /** Strain ratio at which the link breaks (Infinity = unbreakable). */
    this.breakAt = options.breakAt ?? Infinity;
    this.kind = options.kind ?? 'wood';
    this.partId = options.partId ?? -1;
    this.broken = false;
  }

  strain() {
    const dx = this.b.x - this.a.x;
    const dy = this.b.y - this.a.y;
    return Math.hypot(dx, dy) / this.rest;
  }
}

/** The simulation: particles, links, ground, walls, wind and impacts. */
export class Physics {
  constructor() {
    this.particles = [];
    this.links = [];
    this.gravityScale = 1;   // global gravity multiplier (player control)
    this.wind = 0;           // horizontal wind acceleration, px/s^2
    this.time = 0;
    /** Impacts recorded this step: {x, y, strength} for dust and sound. */
    this.impacts = [];
    /** Links that snapped this step, for effects and sound. */
    this.breaks = [];
  }

  addParticle(p) {
    this.particles.push(p);
    return p;
  }

  addLink(l) {
    this.links.push(l);
    return l;
  }

  removeParticlesOf(partId) {
    this.particles = this.particles.filter((p) => p.partId !== partId);
    this.links = this.links.filter((l) => l.partId !== partId);
  }

  removeLinksOf(partId) {
    this.links = this.links.filter((l) => l.partId !== partId);
  }

  /** One fixed step of the world. `drive` pushes cart wheels (+x accel). */
  step(drive) {
    const dt = STEP;
    const dt2 = dt * dt;
    this.impacts.length = 0;
    this.breaks.length = 0;
    this.time += dt;

    // 1. Integrate: gravity, wind, motor, Verlet motion.
    for (const p of this.particles) {
      if (p.invMass === 0 || p.grabbed) continue;
      const vx = (p.x - p.px) * 0.999;
      const vy = (p.y - p.py) * 0.999;
      p.px = p.x;
      p.py = p.y;
      const ax = this.wind + (drive && p.motor ? drive : 0);
      const ay = GRAVITY * this.gravityScale * p.gravityScale;
      p.x += vx + ax * dt2;
      p.y += vy + ay * dt2;
    }

    // 2. Solve links, several passes. Break overstretched ones.
    for (let iter = 0; iter < CONSTRAINT_ITERATIONS; iter += 1) {
      for (const l of this.links) {
        if (l.broken) continue;
        const dx = l.b.x - l.a.x;
        const dy = l.b.y - l.a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const strain = dist / l.rest;
        if (strain > l.breakAt) {
          l.broken = true;
          this.breaks.push({ x: (l.a.x + l.b.x) / 2, y: (l.a.y + l.b.y) / 2, kind: l.kind });
          continue;
        }
        const diff = (dist - l.rest) / dist;
        const w1 = l.a.invMass;
        const w2 = l.b.invMass;
        const sum = w1 + w2;
        if (sum === 0) continue;
        // Correction split by inverse mass: a light particle moves more.
        const cx = dx * diff * l.stiffness * (w1 / sum);
        const cy = dy * diff * l.stiffness * (w1 / sum);
        l.a.x += cx;
        l.a.y += cy;
        l.b.x -= dx * diff * l.stiffness * (w2 / sum);
        l.b.y -= dy * diff * l.stiffness * (w2 / sum);
      }
    }
    // Drop broken links so they stop holding anything.
    if (this.breaks.length > 0) {
      this.links = this.links.filter((l) => !l.broken);
    }

    // 3. Collisions: ground (two banks with a chasm between), walls, ceiling.
    for (const p of this.particles) {
      if (p.invMass === 0) continue;
      p.grounded = false;
      // Ground banks.
      const overGround = p.x < CHASM.left || p.x > CHASM.right;
      if (overGround && p.y + p.radius > FIELD.groundY) {
        const impact = p.velocityY();
        if (impact > 260) {
          this.impacts.push({ x: p.x, y: FIELD.groundY, strength: Math.min(1, impact / 1400) });
        }
        p.y = FIELD.groundY - p.radius;
        // Bounce a little, lose energy, drag sideways.
        const vy = p.py - p.y;
        p.py = p.y + vy * p.restitution;
        p.px = p.x - (p.x - p.px) * (1 - p.friction * 0.6);
        p.grounded = true;
      }
      // Walls and ceiling.
      if (p.x - p.radius < 0) { p.x = p.radius; p.px = p.x + (p.x - p.px) * p.restitution; }
      if (p.x + p.radius > FIELD.width) { p.x = FIELD.width - p.radius; p.px = p.x + (p.x - p.px) * p.restitution; }
      if (p.y - p.radius < 52) { p.y = 52 + p.radius; p.py = p.y + (p.y - p.py) * p.restitution; }
    }

    // 4. Particle-particle (circle) collisions.
    const ps = this.particles;
    for (let i = 0; i < ps.length; i += 1) {
      const a = ps[i];
      for (let j = i + 1; j < ps.length; j += 1) {
        const b = ps[j];
        if (a.partId === b.partId && a.partId >= 0) continue; // same part: links hold it
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.radius + b.radius;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const overlap = (min - d) / d;
        const w1 = a.invMass;
        const w2 = b.invMass;
        const sum = w1 + w2;
        if (sum === 0) continue;
        const push = overlap * 0.8;
        a.x -= dx * push * (w1 / sum);
        a.y -= dy * push * (w1 / sum);
        b.x += dx * push * (w2 / sum);
        b.y += dy * push * (w2 / sum);
        const rel = Math.abs((b.x - b.px) - (a.x - a.px)) + Math.abs((b.y - b.py) - (a.y - a.py));
        if (rel > 320) {
          this.impacts.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: Math.min(1, rel / 1600) });
        }
      }
    }
  }
}
