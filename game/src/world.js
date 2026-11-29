// The world: every part the player builds, the test cart, TNT, dust and
// debris effects, and the fixed anchor pegs the player can weld to.
// Physics lives in physics.js; this file owns what the parts *are*.

import { CHASM, FIELD } from './config.js';
import { Link, Particle, Physics } from './physics.js';

let nextPartId = 1;

/** A built thing: one or more particles joined by links, drawn as one shape. */
export class Part {
  constructor(kind, particles, links, meta = {}) {
    this.id = nextPartId;
    nextPartId += 1;
    this.kind = kind;
    this.particles = particles;
    this.links = links;
    this.meta = meta;
    this.fuse = -1;      // TNT only: seconds left once lit, -1 = unlit
    this.born = 0;
    for (const p of particles) p.partId = this.id;
    for (const l of links) l.partId = this.id;
  }

  centre() {
    let x = 0;
    let y = 0;
    for (const p of this.particles) { x += p.x; y += p.y; }
    const n = this.particles.length || 1;
    return { x: x / n, y: y / n };
  }

  topY() {
    let top = Infinity;
    for (const p of this.particles) top = Math.min(top, p.y - p.radius);
    return top;
  }
}

export class World {
  constructor() {
    this.physics = new Physics();
    this.parts = [];
    this.dust = [];      // {x, y, vx, vy, life, size, color}
    this.floaters = [];  // floating text {x, y, text, life, color}
    this.shake = 0;      // screen shake magnitude, decays
    this.cartOn = false; // the test cart's motor
    this.cart = null;
    this.time = 0;
    this.partsUsed = 0;  // how many parts the player has placed
    this.anchors = this.makeAnchors();
  }

  /** Fixed pegs at the chasm lips and the flag base: weld targets. */
  makeAnchors() {
    const pegs = [];
    const mk = (x, y) => {
      const p = new Particle(x, y, { fixed: true, radius: 6 });
      p.partId = -2;
      this.physics.addParticle(p);
      pegs.push(p);
      return p;
    };
    mk(CHASM.left - 26, FIELD.groundY - 4);
    mk(CHASM.left + 4, FIELD.groundY - 4);
    mk(CHASM.right - 4, FIELD.groundY - 4);
    mk(CHASM.right + 26, FIELD.groundY - 4);
    return pegs;
  }

  addPart(part) {
    for (const p of part.particles) this.physics.addParticle(p);
    for (const l of part.links) this.physics.addLink(l);
    part.born = this.time;
    this.parts.push(part);
    if (!part.meta.staged) this.partsUsed += 1;
    return part;
  }

  removePart(part) {
    this.physics.removeParticlesOf(part.id);
    this.physics.removeLinksOf(part.id);
    this.parts = this.parts.filter((p) => p !== part);
    if (this.cart === part) { this.cart = null; this.cartOn = false; }
    this.burst(part.centre().x, part.centre().y, 8, '#cbb98f', 90);
  }

  clearPlayerParts() {
    for (const part of [...this.parts]) this.removePart(part);
    this.partsUsed = 0;
    this.cartOn = false;
  }

  partAt(x, y, maxDist = 34) {
    let best = null;
    let bestD = maxDist;
    for (const part of this.parts) {
      for (const p of part.particles) {
        const d = Math.hypot(p.x - x, p.y - y) - p.radius;
        if (d < bestD) { bestD = d; best = part; }
      }
    }
    return best;
  }

  nearestParticle(x, y, maxDist = 40) {
    let best = null;
    let bestD = maxDist;
    for (const p of this.physics.particles) {
      if (p.invMass === 0) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  // ---- Spawning -------------------------------------------------------

  spawnPlank(x, y, angle, length = 150, staged = false) {
    // Three particles (ends + middle) so wheels and crates can rest on it
    // instead of falling through the middle of the span.
    const dx = (Math.cos(angle) * length) / 2;
    const dy = (Math.sin(angle) * length) / 2;
    const a = new Particle(x - dx, y - dy, { radius: 5, invMass: 0.8 });
    const m = new Particle(x, y, { radius: 5, invMass: 0.8 });
    const b = new Particle(x + dx, y + dy, { radius: 5, invMass: 0.8 });
    const links = [
      new Link(a, m, { stiffness: 1, breakAt: 1.32, kind: 'wood' }),
      new Link(m, b, { stiffness: 1, breakAt: 1.32, kind: 'wood' }),
    ];
    return this.addPart(new Part('plank', [a, m, b], links, { angle, length, staged }));
  }

  spawnBeam(x, y, angle, length = 150, staged = false) {
    const dx = (Math.cos(angle) * length) / 2;
    const dy = (Math.sin(angle) * length) / 2;
    const a = new Particle(x - dx, y - dy, { radius: 5, invMass: 0.45 });
    const m = new Particle(x, y, { radius: 5, invMass: 0.45 });
    const b = new Particle(x + dx, y + dy, { radius: 5, invMass: 0.45 });
    const links = [
      new Link(a, m, { stiffness: 1, breakAt: 2.4, kind: 'steel' }),
      new Link(m, b, { stiffness: 1, breakAt: 2.4, kind: 'steel' }),
    ];
    return this.addPart(new Part('beam', [a, m, b], links, { angle, length, staged }));
  }

  /**
   * A long steel span: many particles in a line, so wheels and crates can
   * roll across it without falling through. Used for staged bridges.
   */
  spawnSpanBeam(x, y, length, segments = 4, staged = false) {
    const particles = [];
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments - 0.5;
      particles.push(new Particle(x + t * length, y, { radius: 5, invMass: 0.45 }));
    }
    const links = [];
    for (let i = 0; i < segments; i += 1) {
      links.push(new Link(particles[i], particles[i + 1], { stiffness: 1, breakAt: 2.4, kind: 'steel' }));
    }
    return this.addPart(new Part('beam', particles, links, { angle: 0, length, staged }));
  }

  spawnCrate(x, y, size = 46, staged = false) {
    const h = size / 2;
    const pts = [
      new Particle(x - h, y - h, { radius: 5, invMass: 0.7 }),
      new Particle(x + h, y - h, { radius: 5, invMass: 0.7 }),
      new Particle(x + h, y + h, { radius: 5, invMass: 0.7 }),
      new Particle(x - h, y + h, { radius: 5, invMass: 0.7 }),
    ];
    const [a, b, c, d] = pts;
    const links = [
      new Link(a, b, { stiffness: 1, breakAt: 1.6, kind: 'wood' }),
      new Link(b, c, { stiffness: 1, breakAt: 1.6, kind: 'wood' }),
      new Link(c, d, { stiffness: 1, breakAt: 1.6, kind: 'wood' }),
      new Link(d, a, { stiffness: 1, breakAt: 1.6, kind: 'wood' }),
      new Link(a, c, { stiffness: 0.9, breakAt: 1.6, kind: 'wood' }),
      new Link(b, d, { stiffness: 0.9, breakAt: 1.6, kind: 'wood' }),
    ];
    return this.addPart(new Part('crate', pts, links, { size, staged }));
  }

  spawnBall(x, y, r = 16, staged = false) {
    const p = new Particle(x, y, { radius: r, restitution: 0.82, invMass: 0.9 });
    return this.addPart(new Part('ball', [p], [], { radius: r, staged }));
  }

  spawnWheel(x, y, r = 18, staged = false) {
    const p = new Particle(x, y, { radius: r, restitution: 0.2, friction: 0.15, invMass: 0.7 });
    return this.addPart(new Part('wheel', [p], [], { radius: r, staged }));
  }

  spawnBalloon(x, y, r = 20, staged = false) {
    const p = new Particle(x, y, { radius: r, gravityScale: -0.55, invMass: 0.9, restitution: 0.4 });
    return this.addPart(new Part('balloon', [p], [], { radius: r, staged }));
  }

  spawnTnt(x, y, size = 38, staged = false) {
    const h = size / 2;
    const pts = [
      new Particle(x - h, y - h, { radius: 5, invMass: 0.7 }),
      new Particle(x + h, y - h, { radius: 5, invMass: 0.7 }),
      new Particle(x + h, y + h, { radius: 5, invMass: 0.7 }),
      new Particle(x - h, y + h, { radius: 5, invMass: 0.7 }),
    ];
    const [a, b, c, d] = pts;
    const links = [
      new Link(a, b, { stiffness: 1, breakAt: 1.6, kind: 'tnt' }),
      new Link(b, c, { stiffness: 1, breakAt: 1.6, kind: 'tnt' }),
      new Link(c, d, { stiffness: 1, breakAt: 1.6, kind: 'tnt' }),
      new Link(d, a, { stiffness: 1, breakAt: 1.6, kind: 'tnt' }),
      new Link(a, c, { stiffness: 0.9, breakAt: 1.6, kind: 'tnt' }),
      new Link(b, d, { stiffness: 0.9, breakAt: 1.6, kind: 'tnt' }),
    ];
    return this.addPart(new Part('tnt', pts, links, { size, staged }));
  }

  /** The test cart: a chassis plank on two motor wheels. */
  spawnCart(x, y, staged = false) {
    if (this.cart) this.removePart(this.cart);
    const chassisA = new Particle(x - 34, y - 26, { radius: 5, invMass: 0.6 });
    const chassisB = new Particle(x + 34, y - 26, { radius: 5, invMass: 0.6 });
    const wheelL = new Particle(x - 26, y, { radius: 18, restitution: 0.15, friction: 0.1, invMass: 0.7 });
    const wheelR = new Particle(x + 26, y, { radius: 18, restitution: 0.15, friction: 0.1, invMass: 0.7 });
    wheelL.motor = true;
    wheelR.motor = true;
    const links = [
      new Link(chassisA, chassisB, { stiffness: 1, breakAt: 3.5, kind: 'steel' }),
      new Link(chassisA, wheelL, { stiffness: 0.9, breakAt: 4, kind: 'steel' }),
      new Link(chassisB, wheelR, { stiffness: 0.9, breakAt: 4, kind: 'steel' }),
      new Link(chassisA, wheelR, { stiffness: 0.6, breakAt: 4, kind: 'steel' }),
      new Link(chassisB, wheelL, { stiffness: 0.6, breakAt: 4, kind: 'steel' }),
    ];
    const cart = new Part('cart', [chassisA, chassisB, wheelL, wheelR], links, { staged });
    this.addPart(cart);
    this.cart = cart;
    return cart;
  }

  // ---- Effects ----------------------------------------------------------

  burst(x, y, count, color, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.dust.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 60,
        life: 0.5 + Math.random() * 0.5,
        maxLife: 1,
        size: 2 + Math.random() * 4,
        color,
      });
    }
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, life: 1.6, color });
  }

  explode(part) {
    const c = part.centre();
    this.removePart(part);
    this.shake = 16;
    this.burst(c.x, c.y, 46, '#ff9a3d', 420);
    this.burst(c.x, c.y, 30, '#5a5a5a', 260);
    this.burst(c.x, c.y, 20, '#ffd76a', 520);
    const R = 280;
    for (const p of this.physics.particles) {
      if (p.invMass === 0) continue;
      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > R) continue;
      const power = (1 - d / R) * 26000;
      const kick = power * p.invMass;
      p.px -= (dx / d) * kick * (1 / 60);
      p.py -= (dy / d) * kick * (1 / 60) - 40 * (1 / 60);
    }
    // Blast snaps nearby links outright.
    for (const l of this.physics.links) {
      const mx = (l.a.x + l.b.x) / 2;
      const my = (l.a.y + l.b.y) / 2;
      if (Math.hypot(mx - c.x, my - c.y) < 150) l.broken = true;
    }
    this.physics.links = this.physics.links.filter((l) => !l.broken);
  }

  // ---- Simulation -------------------------------------------------------

  step(dt, paused) {
    if (!paused) {
      this.time += dt;
      // TNT fuses tick down, then blow.
      for (const part of [...this.parts]) {
        if (part.kind === 'tnt' && part.fuse >= 0) {
          part.fuse -= dt;
          if (part.fuse <= 0) this.explode(part);
        }
      }
      const drive = this.cartOn ? 1100 : 0;
      this.physics.step(drive);
      // Dust from impacts and snapped links.
      for (const hit of this.physics.impacts) {
        if (hit.strength > 0.25) this.burst(hit.x, hit.y, Math.floor(hit.strength * 10), '#cbb98f', 120);
      }
      for (const br of this.physics.breaks) {
        this.burst(br.x, br.y, 10, br.kind === 'steel' ? '#9aa4ae' : '#b07a3f', 150);
      }
      // Parts that fell into the chasm are gone for good.
      for (const part of [...this.parts]) {
        const c = part.centre();
        if (c.y > FIELD.height + 80) this.removePart(part);
      }
      this.shake = Math.max(0, this.shake - dt * 26);
    }
    // Dust and floaters always animate, even while paused.
    for (const d of this.dust) {
      d.life -= dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 500 * dt;
      d.vx *= 0.98;
    }
    this.dust = this.dust.filter((d) => d.life > 0);
    for (const f of this.floaters) {
      f.life -= dt;
      f.y -= 26 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }
}
