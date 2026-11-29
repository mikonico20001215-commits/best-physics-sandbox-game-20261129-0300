// Materials: what each buildable part is, how heavy it is, how it looks.
// Drawing is all canvas paths and gradients — no image files anywhere.

import { COLORS } from './config.js';

/** Toolbar catalogue, in the order the toolbar shows them. */
export const MATERIALS = [
  { id: 'plank',   name: 'Wood Plank',  key: '1', desc: 'Light, bendy, snaps under load' },
  { id: 'beam',    name: 'Steel Beam',  key: '2', desc: 'Heavy and stiff, hard to break' },
  { id: 'crate',   name: 'Crate',       key: '3', desc: 'A sturdy box, stacks well' },
  { id: 'ball',    name: 'Bouncy Ball', key: '4', desc: 'Very bouncy, rolls anywhere' },
  { id: 'wheel',   name: 'Wheel',       key: '5', desc: 'Rolls freely, great for carts' },
  { id: 'balloon', name: 'Balloon',     key: '6', desc: 'Floats up — lift heavy loads' },
  { id: 'tnt',     name: 'TNT',         key: '7', desc: 'Click it with Grab to light the fuse' },
  { id: 'cart',    name: 'Test Cart',   key: '8', desc: 'A little cart with two wheels' },
];

export const TOOLS = [
  { id: 'grab',   name: 'Grab',   key: 'G', desc: 'Drag parts around; click TNT to light it' },
  { id: 'weld',   name: 'Weld',   key: 'W', desc: 'Click two parts to join them' },
  { id: 'delete', name: 'Delete', key: 'X', desc: 'Click a part to remove it' },
];

/** Draw a wood plank between two points: grain lines, end caps, nails. */
export function drawPlank(ctx, ax, ay, bx, by, width) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const hw = width / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ax + nx * hw, ay + ny * hw);
  ctx.lineTo(bx + nx * hw, by + ny * hw);
  ctx.lineTo(bx - nx * hw, by - ny * hw);
  ctx.lineTo(ax - nx * hw, ay - ny * hw);
  ctx.closePath();
  const grad = ctx.createLinearGradient(ax + nx * hw, ay + ny * hw, ax - nx * hw, ay - ny * hw);
  grad.addColorStop(0, COLORS.woodLight);
  grad.addColorStop(0.5, COLORS.wood);
  grad.addColorStop(1, COLORS.woodDark);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = COLORS.woodDark;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Grain: two wavy lines along the plank.
  ctx.strokeStyle = 'rgba(90,55,20,0.55)';
  ctx.lineWidth = 1;
  for (const off of [-hw * 0.45, hw * 0.4]) {
    ctx.beginPath();
    for (let t = 0; t <= 1.0001; t += 0.1) {
      const wob = Math.sin(t * Math.PI * 2.2 + off) * 1.6;
      const x = ax + dx * t + nx * (off + wob * 0.3);
      const y = ay + dy * t + ny * (off + wob * 0.3);
      if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Nails at both ends.
  ctx.fillStyle = '#5a3a18';
  for (const [px, py] of [[ax, ay], [bx, by]]) {
    ctx.beginPath();
    ctx.arc(px, py, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw a steel beam between two points: rivets and a brushed-metal sheen. */
export function drawBeam(ctx, ax, ay, bx, by, width) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const hw = width / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ax + nx * hw, ay + ny * hw);
  ctx.lineTo(bx + nx * hw, by + ny * hw);
  ctx.lineTo(bx - nx * hw, by - ny * hw);
  ctx.lineTo(ax - nx * hw, ay - ny * hw);
  ctx.closePath();
  const grad = ctx.createLinearGradient(ax + nx * hw, ay + ny * hw, ax - nx * hw, ay - ny * hw);
  grad.addColorStop(0, COLORS.steelLight);
  grad.addColorStop(0.5, COLORS.steel);
  grad.addColorStop(1, COLORS.steelDark);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = COLORS.steelDark;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Centre seam and rivets.
  ctx.strokeStyle = 'rgba(70,80,90,0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.fillStyle = '#4d565f';
  const steps = Math.max(2, Math.floor(len / 34));
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    for (const off of [-hw * 0.55, hw * 0.55]) {
      ctx.beginPath();
      ctx.arc(ax + dx * t + nx * off, ay + dy * t + ny * off, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Draw a crate: a box from its four corner particles, with planks and nails. */
export function drawCrate(ctx, corners) {
  const [a, b, c, d] = corners;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.closePath();
  ctx.fillStyle = COLORS.crate;
  ctx.fill();
  ctx.strokeStyle = '#7a5322';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Cross braces.
  ctx.strokeStyle = 'rgba(122,83,34,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(c.x, c.y);
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(d.x, d.y);
  ctx.stroke();
  // Corner nails.
  ctx.fillStyle = '#5a3a18';
  for (const p of corners) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw a circle body: ball, wheel, balloon or TNT fuse glow. */
export function drawCircleBody(ctx, x, y, r, kind, t) {
  ctx.save();
  if (kind === 'ball') {
    const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
    grad.addColorStop(0, '#ff8a5c');
    grad.addColorStop(1, COLORS.ball);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8f2a10';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Shine arc.
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, Math.PI * 1.15, Math.PI * 1.6);
    ctx.stroke();
  } else if (kind === 'wheel') {
    ctx.fillStyle = '#22252c';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.steelDark;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Spokes rotate with time so rolling reads.
    ctx.strokeStyle = '#8b939e';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      const a = t * 0.9 + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
      ctx.stroke();
    }
    ctx.fillStyle = '#c8d0d8';
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'balloon') {
    const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    grad.addColorStop(0, '#ff9ec7');
    grad.addColorStop(1, COLORS.balloon);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a32a63';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.6, Math.PI * 1.1, Math.PI * 1.55);
    ctx.stroke();
    // Knot.
    ctx.fillStyle = '#a32a63';
    ctx.beginPath();
    ctx.moveTo(x - 5, y + r - 2);
    ctx.lineTo(x + 5, y + r - 2);
    ctx.lineTo(x, y + r + 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
