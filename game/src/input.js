// Input: mouse and keyboard. The toolbar lives at the bottom of the
// canvas; everything above it is the playfield. Placement snaps to a grid
// and shows a ghost preview; R or the wheel rotates planks and beams.

import { FIELD, GRID, PLAY_BOTTOM, PLAY_TOP, TOOLBAR_H } from './config.js';
import { MATERIALS, TOOLS } from './materials.js';
import { Link } from './physics.js';

export const ACTION_BUTTONS = [
  { id: 'drive',  label: 'Drive Cart', key: 'Space' },
  { id: 'pause',  label: 'Pause',      key: 'P' },
  { id: 'gravity', label: 'Gravity',   key: 'V' },
  { id: 'wind',   label: 'Wind Gust',  key: 'F' },
  { id: 'clear',  label: 'Clear',      key: 'C' },
];

export class Input {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game; // {world, ui, sounds, challenges}
    this.mouse = { x: 0, y: 0, down: false };
    this.grabbed = null;    // particle being dragged
    this.weldFirst = null;  // first particle picked for a weld
    this.angle = 0;         // placement angle for planks/beams
    this.attach(canvas);
  }

  toWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = FIELD.width / rect.width;
    const scaleY = FIELD.height / rect.height;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  }

  attach(canvas) {
    canvas.addEventListener('mousemove', (e) => {
      const p = this.toWorld(e.clientX, e.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      if (this.grabbed) {
        this.grabbed.x = p.x;
        this.grabbed.y = p.y;
        this.grabbed.px = p.x;
        this.grabbed.py = p.y;
      }
    });
    canvas.addEventListener('mousedown', (e) => {
      this.game.sounds.unlock();
      const p = this.toWorld(e.clientX, e.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.down = true;
      this.press(p.x, p.y, e.button);
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
      if (this.grabbed) { this.grabbed.grabbed = false; this.grabbed = null; }
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.angle += (e.deltaY > 0 ? 1 : -1) * Math.PI / 12;
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.key(e));
  }

  inToolbar(y) { return y >= FIELD.height - TOOLBAR_H; }
  inHud(y) { return y < PLAY_TOP; }

  press(x, y, button) {
    const { world, ui, sounds } = this.game;
    if (this.inToolbar(y)) { this.pressToolbar(x, y); return; }
    if (this.inHud(y)) { this.pressHud(x, y); return; }
    if (button === 2) { this.eraseAt(x, y); return; }

    const tool = ui.tool;
    if (tool === 'grab') {
      // TNT lights when grabbed; anything else gets dragged.
      const part = world.partAt(x, y);
      if (part && part.kind === 'tnt' && part.fuse < 0) {
        part.fuse = 0.8;
        sounds.fuse();
        world.addFloater(part.centre().x, part.centre().y - 30, 'Fuse lit!', '#ff6b5e');
        return;
      }
      const p = world.nearestParticle(x, y, 46);
      if (p) { this.grabbed = p; p.grabbed = true; }
      return;
    }
    if (tool === 'delete') { this.eraseAt(x, y); return; }
    if (tool === 'weld') { this.weldAt(x, y); return; }

    // A build material: snap to grid and place.
    const gx = Math.round(x / GRID) * GRID;
    const gy = Math.round(y / GRID) * GRID;
    this.place(tool, gx, gy);
  }

  place(tool, x, y) {
    const { world, sounds } = this.game;
    const staged = false;
    switch (tool) {
      case 'plank': world.spawnPlank(x, y, this.angle, 150, staged); break;
      case 'beam': world.spawnBeam(x, y, this.angle, 150, staged); break;
      case 'crate': world.spawnCrate(x, y, 46, staged); break;
      case 'ball': world.spawnBall(x, y, 16, staged); break;
      case 'wheel': world.spawnWheel(x, y, 18, staged); break;
      case 'balloon': world.spawnBalloon(x, y, 20, staged); break;
      case 'tnt': world.spawnTnt(x, y, 38, staged); break;
      case 'cart': world.spawnCart(Math.min(Math.max(x, 120), 420), FIELD.groundY - 40, staged); break;
      default: return;
    }
    sounds.place();
  }

  eraseAt(x, y) {
    const part = this.game.world.partAt(x, y);
    if (part) {
      this.game.world.removePart(part);
      this.game.sounds.snap();
    }
  }

  weldAt(x, y) {
    const { world, sounds } = this.game;
    // Weld to the nearest anchor peg when close to one.
    for (const peg of world.anchors) {
      if (Math.hypot(peg.x - x, peg.y - y) < 30) {
        const p = world.nearestParticle(x, y, 60);
        if (p && p.partId >= 0) {
          world.physics.addLink(new Link(peg, p, { stiffness: 1, breakAt: 3, kind: 'steel' }));
          sounds.place();
          world.addFloater((peg.x + p.x) / 2, (peg.y + p.y) / 2 - 14, 'Anchored!', '#7ddc7d');
          return;
        }
      }
    }
    const p = world.nearestParticle(x, y, 46);
    if (!p) return;
    if (!this.weldFirst) {
      this.weldFirst = p;
      world.addFloater(p.x, p.y - 18, 'Weld: pick a second point', '#ffc53d');
      return;
    }
    if (this.weldFirst !== p && this.weldFirst.partId !== p.partId) {
      world.physics.addLink(new Link(this.weldFirst, p, { stiffness: 1, breakAt: 1.8, kind: 'steel' }));
      sounds.place();
      world.addFloater((this.weldFirst.x + p.x) / 2, (this.weldFirst.y + p.y) / 2 - 14, 'Welded!', '#7ddc7d');
    }
    this.weldFirst = null;
  }

  pressToolbar(x, y) {
    const { ui, sounds } = this.game;
    const rects = this.game.toolbarRects;
    if (!rects) return;
    for (const r of rects) {
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
        sounds.click();
        if (r.kind === 'material') ui.tool = r.id;
        else if (r.kind === 'tool') ui.tool = r.id;
        else if (r.kind === 'action') this.game.doAction(r.id);
        return;
      }
    }
  }

  pressHud(x, y) {
    // Clicking a challenge chip selects it as the active challenge.
    const rects = this.game.challengeRects;
    if (!rects) return;
    for (const r of rects) {
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
        this.game.challenges.active = r.id;
        this.game.sounds.click();
        return;
      }
    }
  }

  key(e) {
    const { ui, sounds } = this.game;
    const k = e.key.toLowerCase();
    if (e.code === 'Space') { e.preventDefault(); this.game.doAction('drive'); return; }
    if (k === 'r') { this.angle += Math.PI / 12; return; }
    if (k === 'p') { this.game.doAction('pause'); return; }
    if (k === 'f') { this.game.doAction('wind'); return; }
    if (k === 'v') { this.game.doAction('gravity'); return; }
    if (k === 'c') { this.game.doAction('clear'); return; }
    if (k === 'escape') { ui.tool = 'grab'; this.weldFirst = null; return; }
    for (const m of MATERIALS) {
      if (k === m.key.toLowerCase()) { ui.tool = m.id; sounds.click(); return; }
    }
    for (const t of TOOLS) {
      if (k === t.key.toLowerCase()) { ui.tool = t.id; sounds.click(); return; }
    }
  }

  /** Ghost preview for the current build tool, or null for tools. */
  ghost() {
    const { ui } = this.game;
    if (ui.tool === 'grab' || ui.tool === 'weld' || ui.tool === 'delete') return null;
    if (this.inToolbar(this.mouse.y) || this.inHud(this.mouse.y)) return null;
    const gx = Math.round(this.mouse.x / GRID) * GRID;
    const gy = Math.round(this.mouse.y / GRID) * GRID;
    return { tool: ui.tool, x: gx, y: gy, angle: this.angle };
  }
}
