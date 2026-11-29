// Rendering: everything the player sees, drawn on one canvas.
// Scenery (sky, sun, hills, ground with its chasm, flag, tower line),
// the parts themselves (via materials.js), dust, floating text, the HUD
// bar on top and the build toolbar at the bottom.

import { CHALLENGES, CHASM, COLORS, FIELD, FLAG, HUD_H, PLAY_BOTTOM, TOOLBAR_H, TOWER_LINE_Y } from './config.js';
import { ACTION_BUTTONS } from './input.js';
import { drawBeam, drawCircleBody, drawCrate, drawPlank, MATERIALS, TOOLS } from './materials.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.clouds = [
      { x: 120, y: 110, s: 1.0, v: 6 },
      { x: 480, y: 80, s: 0.7, v: 9 },
      { x: 900, y: 140, s: 1.2, v: 5 },
      { x: 1120, y: 90, s: 0.8, v: 7 },
    ];
  }

  draw(game, time) {
    const ctx = this.ctx;
    const { world, ui, challenges } = game;
    const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
    const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    this.drawScenery(ctx, time);
    this.drawTowerLine(ctx);
    this.drawFlag(ctx, time);
    this.drawAnchors(ctx, world);
    this.drawParts(ctx, world, time);
    this.drawDust(ctx, world);
    this.drawFloaters(ctx, world);
    this.drawGhost(ctx, game);
    ctx.restore();
    this.drawHud(ctx, game);
    this.drawToolbar(ctx, game);
    this.drawBanner(ctx, challenges);
    if (ui.screen === SCREEN_TITLE) this.drawTitle(ctx, game);
  }

  // ---- Scenery ----------------------------------------------------------

  drawScenery(ctx, time) {
    // Sky gradient.
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, COLORS.skyTop);
    sky.addColorStop(0.55, COLORS.skyMid);
    sky.addColorStop(1, COLORS.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
    // Sun.
    ctx.fillStyle = COLORS.sun;
    ctx.beginPath();
    ctx.arc(1080, 120, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,215,106,0.35)';
    ctx.beginPath();
    ctx.arc(1080, 120, 58, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = COLORS.cloud;
    for (const c of this.clouds) {
      const cx = ((c.x + time * c.v) % (FIELD.width + 240)) - 120;
      ctx.beginPath();
      ctx.ellipse(cx, c.y, 52 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34 * c.s, c.y + 6 * c.s, 36 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 36 * c.s, c.y + 7 * c.s, 30 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rolling hills.
    ctx.fillStyle = COLORS.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    ctx.quadraticCurveTo(300, 520, 640, FIELD.groundY);
    ctx.quadraticCurveTo(980, 540, 1280, FIELD.groundY);
    ctx.lineTo(1280, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Ground: two banks with the chasm between them.
    for (const [x0, x1] of [[0, CHASM.left], [CHASM.right, FIELD.width]]) {
      ctx.fillStyle = COLORS.groundFill;
      ctx.fillRect(x0, FIELD.groundY, x1 - x0, PLAY_BOTTOM - FIELD.groundY);
      ctx.fillStyle = COLORS.groundTop;
      ctx.fillRect(x0, FIELD.groundY, x1 - x0, 14);
      // Grass tufts.
      ctx.strokeStyle = COLORS.hillNear;
      ctx.lineWidth = 2;
      for (let x = x0 + 14; x < x1 - 8; x += 34) {
        ctx.beginPath();
        ctx.moveTo(x, FIELD.groundY);
        ctx.lineTo(x - 4, FIELD.groundY - 9);
        ctx.moveTo(x + 5, FIELD.groundY);
        ctx.lineTo(x + 8, FIELD.groundY - 10);
        ctx.stroke();
      }
      // Dirt speckles.
      ctx.fillStyle = COLORS.groundDark;
      for (let x = x0 + 22; x < x1 - 10; x += 52) {
        ctx.beginPath();
        ctx.arc(x, FIELD.groundY + 34, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Chasm: dark pit with jagged rock edges.
    ctx.fillStyle = COLORS.chasm;
    ctx.beginPath();
    ctx.moveTo(CHASM.left, FIELD.groundY);
    ctx.lineTo(CHASM.left + 18, FIELD.groundY + 60);
    ctx.lineTo(CHASM.left + 70, FIELD.groundY + 34);
    ctx.lineTo(CHASM.left + 120, FIELD.groundY + 66);
    ctx.lineTo(CHASM.left + 180, FIELD.groundY + 40);
    ctx.lineTo(CHASM.right - 14, FIELD.groundY + 58);
    ctx.lineTo(CHASM.right, FIELD.groundY);
    ctx.lineTo(CHASM.right, PLAY_BOTTOM);
    ctx.lineTo(CHASM.left, PLAY_BOTTOM);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE CHASM', (CHASM.left + CHASM.right) / 2, FIELD.groundY + 84);
  }

  drawTowerLine(ctx) {
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(255,197,61,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(60, TOWER_LINE_Y);
    ctx.lineTo(1220, TOWER_LINE_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#8a6a1d';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TOWER LINE — build above this', 66, TOWER_LINE_Y - 8);
    ctx.restore();
  }

  drawFlag(ctx, time) {
    const wave = Math.sin(time * 3) * 4;
    ctx.save();
    ctx.strokeStyle = '#5b4a68';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(FLAG.x, FIELD.groundY);
    ctx.lineTo(FLAG.x, FLAG.y);
    ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.moveTo(FLAG.x, FLAG.y);
    ctx.quadraticCurveTo(FLAG.x + 34, FLAG.y + 6 + wave, FLAG.x + 62, FLAG.y + 2);
    ctx.quadraticCurveTo(FLAG.x + 34, FLAG.y + 16 - wave, FLAG.x, FLAG.y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4f1e6';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FLAG', FLAG.x + 8, FIELD.groundY + 18);
    ctx.restore();
  }

  drawAnchors(ctx, world) {
    ctx.save();
    for (const peg of world.anchors) {
      ctx.fillStyle = COLORS.anchor;
      ctx.beginPath();
      ctx.arc(peg.x, peg.y - 6, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f4f1e6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(peg.x, peg.y - 6, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = COLORS.anchor;
      ctx.fillRect(peg.x - 2, peg.y - 6, 4, 10);
    }
    ctx.fillStyle = 'rgba(91,74,104,0.9)';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('weld here', CHASM.left - 10, FIELD.groundY - 22);
    ctx.fillText('weld here', CHASM.right + 10, FIELD.groundY - 22);
    ctx.restore();
  }

  // ---- Parts --------------------------------------------------------------

  drawParts(ctx, world, time) {
    for (const part of world.parts) {
      const ps = part.particles;
      if (part.kind === 'plank' && ps.length >= 2) {
        drawPlank(ctx, ps[0].x, ps[0].y, ps[ps.length - 1].x, ps[ps.length - 1].y, 12);
      } else if (part.kind === 'beam' && ps.length >= 2) {
        drawBeam(ctx, ps[0].x, ps[0].y, ps[ps.length - 1].x, ps[ps.length - 1].y, 12);
      } else if (part.kind === 'crate' && ps.length === 4) {
        drawCrate(ctx, ps);
      } else if (part.kind === 'tnt' && ps.length === 4) {
        drawCrate(ctx, ps);
        const c = part.centre();
        const flashing = part.fuse >= 0 && Math.floor(time * 8) % 2 === 0;
        ctx.fillStyle = flashing ? '#ff6b5e' : COLORS.tnt;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TNT', c.x, c.y + 4);
        if (part.fuse >= 0) {
          ctx.strokeStyle = '#ff6b5e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(c.x, c.y, 16 + Math.sin(time * 20) * 2, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if ((part.kind === 'ball' || part.kind === 'wheel' || part.kind === 'balloon') && ps.length === 1) {
        const p = ps[0];
        drawCircleBody(ctx, p.x, p.y, p.radius, part.kind, time);
        if (part.kind === 'balloon') {
          // A little string hanging below the balloon.
          ctx.strokeStyle = 'rgba(60,40,50,0.7)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y + p.radius + 4);
          ctx.quadraticCurveTo(p.x + 8, p.y + p.radius + 22, p.x - 2, p.y + p.radius + 38);
          ctx.stroke();
        }
      } else if (part.kind === 'cart' && ps.length === 4) {
        const [a, b, wl, wr] = ps;
        drawCircleBody(ctx, wl.x, wl.y, wl.radius, 'wheel', time);
        drawCircleBody(ctx, wr.x, wr.y, wr.radius, 'wheel', time);
        drawPlank(ctx, a.x, a.y, b.x, b.y, 10);
        // Little cab on the chassis.
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        ctx.fillStyle = COLORS.cart;
        ctx.beginPath();
        ctx.moveTo(mx - 16, my - 4);
        ctx.lineTo(mx - 10, my - 22);
        ctx.lineTo(mx + 10, my - 22);
        ctx.lineTo(mx + 16, my - 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1d5a9e';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    // Weld links drawn as steel rivet dots between non-part links.
    for (const l of world.physics.links) {
      if (l.partId >= 0) continue;
      ctx.fillStyle = '#c8d0d8';
      ctx.beginPath();
      ctx.arc((l.a.x + l.b.x) / 2, (l.a.y + l.b.y) / 2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6e7883';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(l.a.x, l.a.y);
      ctx.lineTo(l.b.x, l.b.y);
      ctx.stroke();
    }
  }

  drawDust(ctx, world) {
    for (const d of world.dust) {
      ctx.globalAlpha = Math.max(0, d.life / d.maxLife) * 0.8;
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(ctx, world) {
    ctx.save();
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    for (const f of world.floaters) {
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  drawGhost(ctx, game) {
    const ghost = game.input.ghost();
    if (!ghost) return;
    ctx.save();
    ctx.globalAlpha = 0.55;
    const { x, y, angle } = ghost;
    if (ghost.tool === 'plank' || ghost.tool === 'beam') {
      const dx = (Math.cos(angle) * 150) / 2;
      const dy = (Math.sin(angle) * 150) / 2;
      if (ghost.tool === 'plank') drawPlank(ctx, x - dx, y - dy, x + dx, y + dy, 12);
      else drawBeam(ctx, x - dx, y - dy, x + dx, y + dy, 12);
    } else if (ghost.tool === 'crate') {
      drawCrate(ctx, [
        { x: x - 23, y: y - 23 }, { x: x + 23, y: y - 23 },
        { x: x + 23, y: y + 23 }, { x: x - 23, y: y + 23 },
      ]);
    } else if (ghost.tool === 'tnt') {
      drawCrate(ctx, [
        { x: x - 19, y: y - 19 }, { x: x + 19, y: y - 19 },
        { x: x + 19, y: y + 19 }, { x: x - 19, y: y + 19 },
      ]);
    } else if (ghost.tool === 'ball' || ghost.tool === 'wheel' || ghost.tool === 'balloon') {
      drawCircleBody(ctx, x, y, ghost.tool === 'balloon' ? 20 : ghost.tool === 'wheel' ? 18 : 16, ghost.tool, 0);
    } else if (ghost.tool === 'cart') {
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#2e86de';
      roundRect(ctx, x - 40, y - 44, 80, 44, 8);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Snap crosshair.
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + 8, y);
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x, y + 8);
    ctx.stroke();
    ctx.restore();
  }

  // ---- HUD ----------------------------------------------------------------

  drawHud(ctx, game) {
    const { challenges, world, ui } = game;
    ctx.save();
    ctx.fillStyle = COLORS.hudBg;
    ctx.fillRect(0, 0, FIELD.width, HUD_H);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 19px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Timber & Torque', 14, 26);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = COLORS.hudMuted;
    ctx.fillText('a physics sandbox', 14, 43);

    // Challenge chips.
    const rects = [];
    let cx = 250;
    for (const ch of CHALLENGES) {
      const done = challenges.done[ch.id];
      const active = challenges.active === ch.id;
      const w = 190;
      ctx.fillStyle = done ? 'rgba(125,220,125,0.25)' : active ? 'rgba(255,197,61,0.28)' : 'rgba(255,255,255,0.08)';
      roundRect(ctx, cx, 8, w, 36, 8);
      ctx.fill();
      ctx.strokeStyle = done ? COLORS.good : active ? COLORS.accent : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = active || done ? 2 : 1;
      roundRect(ctx, cx, 8, w, 36, 8);
      ctx.stroke();
      ctx.fillStyle = done ? COLORS.good : COLORS.hudText;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${done ? '✓ ' : ''}${ch.name}`, cx + 10, 24);
      ctx.fillStyle = COLORS.hudMuted;
      ctx.font = '11px sans-serif';
      let sub = ch.hint;
      if (ch.id === 'tower' && !done) sub = `Best height: ${Math.round(challenges.towerBest)} px · hold ${Math.max(0, challenges.towerHold).toFixed(1)}s / 5s`;
      if (ch.id === 'bridge' && world.cart) sub = `Cart at x=${Math.round(world.cart.centre().x)}`;
      ctx.fillText(sub.length > 34 ? sub.slice(0, 34) + '…' : sub, cx + 10, 38);
      rects.push({ x: cx, y: 8, w, h: 36, id: ch.id });
      cx += w + 10;
    }
    game.challengeRects = rects;

    // Score and status, right side.
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`Score ${challenges.score}`, FIELD.width - 16, 24);
    ctx.fillStyle = COLORS.hudMuted;
    ctx.font = '12px sans-serif';
    const parts = `Parts ${world.partsUsed} · ${challenges.doneCount}/3 done${ui.paused ? ' · PAUSED' : ''}${world.cartOn ? ' · DRIVING' : ''}`;
    ctx.fillText(parts, FIELD.width - 16, 42);
    ctx.restore();
  }

  // ---- Toolbar --------------------------------------------------------------

  drawToolbar(ctx, game) {
    const { ui, world } = game;
    const y0 = FIELD.height - TOOLBAR_H;
    ctx.save();
    ctx.fillStyle = COLORS.hudBg;
    ctx.fillRect(0, y0, FIELD.width, TOOLBAR_H);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, y0, FIELD.width, 1);

    const rects = [];
    let x = 10;
    const bw = 66;
    const bh = 52;
    const by = y0 + 8;
    // Material buttons.
    for (const m of MATERIALS) {
      const selected = ui.tool === m.id;
      ctx.fillStyle = selected ? 'rgba(255,197,61,0.3)' : 'rgba(255,255,255,0.07)';
      roundRect(ctx, x, by, bw, bh, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? COLORS.accent : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = selected ? 2 : 1;
      roundRect(ctx, x, by, bw, bh, 8);
      ctx.stroke();
      this.drawToolIcon(ctx, m.id, x + bw / 2, by + 20);
      ctx.fillStyle = COLORS.hudText;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(m.name, x + bw / 2, by + 39);
      ctx.fillStyle = COLORS.hudMuted;
      ctx.font = '10px sans-serif';
      ctx.fillText(`[${m.key}]`, x + bw / 2, by + 50);
      rects.push({ x, y: by, w: bw, h: bh, kind: 'material', id: m.id });
      x += bw + 5;
    }
    // Tool buttons.
    x += 6;
    for (const t of TOOLS) {
      const selected = ui.tool === t.id;
      ctx.fillStyle = selected ? 'rgba(255,197,61,0.3)' : 'rgba(255,255,255,0.07)';
      roundRect(ctx, x, by, bw, bh, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? COLORS.accent : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = selected ? 2 : 1;
      roundRect(ctx, x, by, bw, bh, 8);
      ctx.stroke();
      this.drawToolIcon(ctx, t.id, x + bw / 2, by + 20);
      ctx.fillStyle = COLORS.hudText;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.name, x + bw / 2, by + 39);
      ctx.fillStyle = COLORS.hudMuted;
      ctx.font = '10px sans-serif';
      ctx.fillText(`[${t.key}]`, x + bw / 2, by + 50);
      rects.push({ x, y: by, w: bw, h: bh, kind: 'tool', id: t.id });
      x += bw + 5;
    }
    // Action buttons.
    x += 6;
    const aw = 78;
    for (const a of ACTION_BUTTONS) {
      const active = (a.id === 'drive' && world.cartOn) || (a.id === 'pause' && ui.paused);
      ctx.fillStyle = active ? 'rgba(125,220,125,0.3)' : 'rgba(255,255,255,0.07)';
      roundRect(ctx, x, by, aw, bh, 8);
      ctx.fill();
      ctx.strokeStyle = active ? COLORS.good : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = active ? 2 : 1;
      roundRect(ctx, x, by, aw, bh, 8);
      ctx.stroke();
      ctx.fillStyle = COLORS.hudText;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      const label = a.id === 'gravity' ? `Gravity ${world.physics.gravityScale}×` : a.label;
      ctx.fillText(label, x + aw / 2, by + 26);
      ctx.fillStyle = COLORS.hudMuted;
      ctx.font = '10px sans-serif';
      ctx.fillText(`[${a.key}]`, x + aw / 2, by + 42);
      rects.push({ x, y: by, w: aw, h: bh, kind: 'action', id: a.id });
      x += aw + 5;
    }
    game.toolbarRects = rects;

    // Hint line under the buttons.
    ctx.fillStyle = COLORS.hudMuted;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    const tool = MATERIALS.find((m) => m.id === ui.tool) || TOOLS.find((t) => t.id === ui.tool);
    ctx.fillText(
      tool ? `${tool.name}: ${tool.desc}` : 'Pick a material, click to place. R rotates, right-click deletes.',
      12, y0 + TOOLBAR_H - 8,
    );
    ctx.restore();
  }

  drawToolIcon(ctx, id, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    if (id === 'plank') drawPlank(ctx, -18, -4, 18, 4, 10);
    else if (id === 'beam') drawBeam(ctx, -18, -4, 18, 4, 10);
    else if (id === 'crate') drawCrate(ctx, [{ x: -12, y: -12 }, { x: 12, y: -12 }, { x: 12, y: 12 }, { x: -12, y: 12 }]);
    else if (id === 'ball') drawCircleBody(ctx, 0, 0, 11, 'ball', 0);
    else if (id === 'wheel') drawCircleBody(ctx, 0, 0, 12, 'wheel', 0);
    else if (id === 'balloon') drawCircleBody(ctx, 0, -2, 11, 'balloon', 0);
    else if (id === 'tnt') {
      drawCrate(ctx, [{ x: -11, y: -11 }, { x: 11, y: -11 }, { x: 11, y: 11 }, { x: -11, y: 11 }]);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TNT', 0, 3);
    } else if (id === 'cart') {
      drawCircleBody(ctx, -10, 6, 7, 'wheel', 0);
      drawCircleBody(ctx, 10, 6, 7, 'wheel', 0);
      drawPlank(ctx, -16, -2, 16, -2, 7);
    } else if (id === 'grab') {
      ctx.strokeStyle = '#f4f1e6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, -9);
      ctx.moveTo(0, 9);
      ctx.lineTo(0, 14);
      ctx.moveTo(-14, 0);
      ctx.lineTo(-9, 0);
      ctx.moveTo(9, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
    } else if (id === 'weld') {
      ctx.strokeStyle = '#ffc53d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-12, 8);
      ctx.lineTo(12, -8);
      ctx.stroke();
      ctx.fillStyle = '#c8d0d8';
      for (const [px, py] of [[-12, 8], [12, -8]]) {
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'delete') {
      ctx.strokeStyle = '#ff6b5e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-9, -9);
      ctx.lineTo(9, 9);
      ctx.moveTo(9, -9);
      ctx.lineTo(-9, 9);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- Banner and title ------------------------------------------------------

  drawBanner(ctx, challenges) {
    const b = challenges.banner;
    if (!b) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.life);
    const w = 560;
    const h = 84;
    const x = (FIELD.width - w) / 2;
    const y = 110;
    ctx.fillStyle = 'rgba(24,32,44,0.92)';
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = COLORS.good;
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 14);
    ctx.stroke();
    ctx.fillStyle = COLORS.good;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`★ ${b.text}`, FIELD.width / 2, y + 38);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '15px sans-serif';
    ctx.fillText(b.sub, FIELD.width / 2, y + 64);
    ctx.restore();
  }

  drawTitle(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,28,40,0.55)';
    ctx.fillRect(0, HUD_H, FIELD.width, PLAY_BOTTOM - HUD_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Timber & Torque', FIELD.width / 2, 240);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = COLORS.accent;
    ctx.fillText('Build it. Break it. Get the cart across.', FIELD.width / 2, 282);
    ctx.fillStyle = '#f4f1e6';
    ctx.font = '16px sans-serif';
    ctx.fillText('Pick a material below, click to place it. Span the chasm,', FIELD.width / 2, 330);
    ctx.fillText('stack a tower, or launch the cart to the flag — then press Drive Cart.', FIELD.width / 2, 356);
    ctx.fillStyle = '#7ddc7d';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Click anywhere to start  ·  R rotates  ·  Space drives the cart', FIELD.width / 2, 410);
    ctx.restore();
  }
}
