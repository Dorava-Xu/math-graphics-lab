// M:PY v3 Core Math & Exact Optical Primitives (Zero Perspective Distortion, Exact Bitcrush & Tangent-Arc Molecules)
const Core = {
  createRng(seed = 42) {
    let a = (seed >>> 0) || 42;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); },
  lerp(a, b, t) { return a + (b - a) * t; },
  easeOutCubic(t) { t = this.clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); },
  easeInOutSine(t) { t = this.clamp(t, 0, 1); return 0.5 - 0.5 * Math.cos(Math.PI * t); },

  smoothResample(rawPts, spacing = 10) {
    if (rawPts.length < 2) return rawPts.map(p => ({ x: p.x, y: p.y }));
    let pts = rawPts.map(p => ({ x: p.x, y: p.y }));
    for (let it = 0; it < 2 && pts.length >= 3; it++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        next.push({ x: 0.75 * a.x + 0.25 * b.x, y: 0.75 * a.y + 0.25 * b.y });
        next.push({ x: 0.25 * a.x + 0.75 * b.x, y: 0.25 * a.y + 0.75 * b.y });
      }
      next.push(pts[pts.length - 1]);
      pts = next;
    }
    const out = [pts[0]];
    let carry = 0;
    for (let i = 1; i < pts.length; i++) {
      const ax = pts[i - 1].x, ay = pts[i - 1].y;
      const bx = pts[i].x, by = pts[i].y;
      const seg = Math.hypot(bx - ax, by - ay);
      if (seg < 1e-4) continue;
      let d = spacing - carry;
      while (d <= seg) {
        const t = d / seg;
        out.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t });
        d += spacing;
      }
      carry = seg - (d - spacing);
    }
    const last = pts[pts.length - 1];
    if (Math.hypot(last.x - out[out.length - 1].x, last.y - out[out.length - 1].y) > 2) out.push(last);
    return out;
  },

  distToPolyline(px, py, pts) {
    if (!pts.length) return { dist: 1e9, tNorm: 0, nx: 0, ny: -1 };
    if (pts.length === 1) return { dist: Math.hypot(px - pts[0].x, py - pts[0].y), tNorm: 0, nx: 0, ny: -1 };
    let bestD2 = Infinity, bestIdx = 0, bestNx = 0, bestNy = -1;
    const nSeg = pts.length - 1;
    for (let i = 0; i < nSeg; i++) {
      const ax = pts[i].x, ay = pts[i].y, bx = pts[i + 1].x, by = pts[i + 1].y;
      const dx = bx - ax, dy = by - ay;
      const l2 = dx * dx + dy * dy;
      const u = l2 > 1e-5 ? this.clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
      const qx = ax + dx * u, qy = ay + dy * u;
      const d2 = (px - qx) * (px - qx) + (py - qy) * (py - qy);
      if (d2 < bestD2) {
        bestD2 = d2; bestIdx = (i + u) / nSeg;
        const len = Math.sqrt(l2) || 1;
        bestNx = -dy / len; bestNy = dx / len;
      }
    }
    return { dist: Math.sqrt(bestD2), tNorm: bestIdx, nx: bestNx, ny: bestNy };
  },

  // 1A: Strict Zero-Perspective Parallel Oblique Cube (front & back are EXACT identical upright squares sz x sz)
  traceParallelCube(ctx, bx, by, sz, ex, ey) {
    const hs = sz * 0.5;
    const x0 = bx - hs, y0 = by - hs;
    const x1 = x0 + ex, y1 = y0 + ey;
    ctx.rect(x0, y0, sz, sz);
    ctx.rect(x1, y1, sz, sz);
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    ctx.moveTo(x0 + sz, y0); ctx.lineTo(x1 + sz, y1);
    ctx.moveTo(x0 + sz, y0 + sz); ctx.lineTo(x1 + sz, y1 + sz);
    ctx.moveTo(x0, y0 + sz); ctx.lineTo(x1, y1 + sz);
  },

  // 2A: Smooth hard-edged optical disc (ADD horizontal R/G/B rim, zero blur)
  drawOpticalDisc(ctx, x, y, r, dx, dy, alpha = 0.96) {
    if (alpha <= 0.004 || r <= 0.6) return;
    const mag = Math.hypot(dx, dy);
    if (mag < 0.08) {
      ctx.fillStyle = `rgba(244,242,235,${alpha.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      return;
    }
    const prev = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter';
    const ch = [
      { c: `rgba(255,34,52,${alpha.toFixed(3)})`, ox: -dx, oy: -dy },
      { c: `rgba(18,232,102,${alpha.toFixed(3)})`, ox: 0, oy: 0 },
      { c: `rgba(28,108,255,${alpha.toFixed(3)})`, ox: dx, oy: dy }
    ];
    for (const k of ch) {
      ctx.fillStyle = k.c;
      ctx.beginPath(); ctx.arc(x + k.ox, y + k.oy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = prev;
  },

  // 2A: True Quantized Integer-Grid Bitcrush Pixel-Block Disc (Bitcrusher x64 / Bit Bounce)
  drawBitcrushedDisc(ctx, x, y, r, bs, dx, dy, alpha = 0.96) {
    if (alpha <= 0.004 || r <= 0.6) return;
    bs = Math.max(3, Math.round(bs));
    const drawQuantized = (cx, cy, col) => {
      ctx.fillStyle = col;
      const gx0 = Math.floor((cx - r) / bs), gx1 = Math.ceil((cx + r) / bs);
      const gy0 = Math.floor((cy - r) / bs), gy1 = Math.ceil((cy + r) / bs);
      const r2 = r * r;
      for (let gy = gy0; gy <= gy1; gy++) {
        const py = (gy + 0.5) * bs;
        for (let gx = gx0; gx <= gx1; gx++) {
          const px = (gx + 0.5) * bs;
          if ((px - cx) * (px - cx) + (py - cy) * (py - cy) <= r2) {
            ctx.fillRect(gx * bs, gy * bs, bs, bs);
          }
        }
      }
    };
    const mag = Math.hypot(dx, dy);
    if (mag < 0.08) {
      drawQuantized(x, y, `rgba(244,242,235,${alpha.toFixed(3)})`);
      return;
    }
    const prev = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter';
    drawQuantized(x - dx, y - dy, `rgba(255,34,52,${alpha.toFixed(3)})`);
    drawQuantized(x, y, `rgba(18,232,102,${alpha.toFixed(3)})`);
    drawQuantized(x + dx, y + dy, `rgba(28,108,255,${alpha.toFixed(3)})`);
    ctx.globalCompositeOperation = prev;
  },

  // 3A: Exact Euclidean G1-Tangent Peanut / Molecule Capsule Contour (wrapping OUTSIDE sockets A & B)
  traceMoleculeCapsule(ctx, ax, ay, bx, by, R, filletScale = 0.36) {
    const dx = bx - ax, dy = by - ay;
    const D = Math.hypot(dx, dy);
    if (D < 1e-3) return;
    const halfD = D * 0.5;
    // Exact Euclidean minimum fillet radius ensuring open non-kissing waist (>= 0.24 * R wide) even on diagonals
    const minOpenRf = Math.max(R * 0.5, (halfD * halfD - 0.92 * R * R) / Math.max(1, 1.52 * R));
    const rf = Math.max(minOpenRf, D * filletScale);
    if (R + rf <= halfD + 0.5) return;
    const h = Math.sqrt((R + rf) * (R + rf) - halfD * halfD);
    const ux = dx / D, uy = dy / D;
    const nx = -uy, ny = ux; // +90 deg clockwise in canvas coords
    const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5;
    const f1x = mx + nx * h, f1y = my + ny * h;
    const f2x = mx - nx * h, f2y = my - ny * h;

    const aToF1 = Math.atan2(f1y - ay, f1x - ax);
    const aToF2 = Math.atan2(f2y - ay, f2x - ax);
    const bToF2 = Math.atan2(f2y - by, f2x - bx);
    const bToF1 = Math.atan2(f1y - by, f1x - bx);

    ctx.beginPath();
    ctx.arc(ax, ay, R, aToF1, aToF2, false);                                 // outer arc around A
    ctx.arc(f2x, f2y, rf, Math.atan2(ay - f2y, ax - f2x), Math.atan2(by - f2y, bx - f2x), true); // concave waist F2
    ctx.arc(bx, by, R, bToF2, bToF1, false);                                 // outer arc around B
    ctx.arc(f1x, f1y, rf, Math.atan2(by - f1y, bx - f1x), Math.atan2(ay - f1y, ax - f1x), true); // concave waist F1
    ctx.closePath();
  }
};
window.Core = Core;
