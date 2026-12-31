// M:PY v5 Optical Field, Voronoi Crystal & Slit-Scan Time-Ribbon Pure-Math Effects:
// 1. LensesStroke: Restrained Local Hairline Grating + Sliding π-Phase Refractive Lenses (Zero Glare)
// 2. VoronoiStroke: Exact Half-Plane Clipped Voronoi Crystal + Dual Delaunay Mesh
// 3. SlitScanStroke: Parallel Normal-Offset Phase-Delayed Vibrating String Ribbons

class LensesStroke {
  constructor(frameRect, seed, params) {
    this.style = 'lenses';
    this.params = params;
    this.seed = seed;
    this.rawNormPts = [];
    this.pts = [];
    this.lenses = [];
    this.angle = 0;
    this.bbox = { x: 0, y: 0, w: 0, h: 0 };
    this.finished = false;
    this.elapsed = 0;
    this.upAt = null;
    this.fr = frameRect;
    this.meanVel = 0;
    this.impactWindow = false;
  }

  get upAge() { return this.finished ? Math.max(0, this.elapsed - this.upAt) : 0; }

  syncFrame(fr) {
    this.fr = fr;
    const rawCss = this.rawNormPts.map(p => ({ x: fr.x + p.u * fr.w, y: fr.y + p.v * fr.h }));
    this.pts = Core.smoothResample(rawCss, 10);
    if (this.finished && this.pts.length >= 2) this.buildLenses();
  }

  addPoint(x, y) {
    const u = Core.clamp((x - this.fr.x) / Math.max(1, this.fr.w), 0, 1);
    const v = Core.clamp((y - this.fr.y) / Math.max(1, this.fr.h), 0, 1);
    const prev = this.rawNormPts[this.rawNormPts.length - 1];
    if (!prev || Math.hypot((u - prev.u) * this.fr.w, (v - prev.v) * this.fr.h) >= 4) {
      this.rawNormPts.push({ u, v });
      this.syncFrame(this.fr);
    }
  }

  finish() {
    this.finished = true;
    this.upAt = this.elapsed;
    if (this.pts.length >= 2) this.buildLenses();
  }

  buildLenses() {
    this.lenses = [];
    const rng = Core.createRng(this.seed);
    const p = this.params, pts = this.pts;
    const p0 = pts[0], p1 = pts[pts.length - 1];
    this.angle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const q of pts) {
      if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x;
      if (q.y < y0) y0 = q.y; if (q.y > y1) y1 = q.y;
    }
    const pad = p.reach * 1.15;
    this.bbox = { x: x0 - pad, y: y0 - pad, w: (x1 - x0) + pad * 2, h: (y1 - y0) + pad * 2 };
    const count = Math.max(2, Math.min(8, Math.round(p.lensCount)));
    for (let i = 0; i < count; i++) {
      const f = (i + 0.5) / count;
      const idx = Math.min(pts.length - 2, Math.floor(f * (pts.length - 1)));
      const a = pts[idx], b = pts[idx + 1];
      const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
      const side = (i % 2 === 0) ? 1 : -1;
      const nx = (-dy / l) * side, ny = (dx / l) * side;
      const travel = (34 + rng() * 36) * (p.reach / 94);
      this.lenses.push({
        ox: a.x, oy: a.y,
        tx: a.x + nx * travel + (dx / l) * (12 * side),
        ty: a.y + ny * travel + (dy / l) * (12 * side),
        r: p.lensRadius * (0.82 + rng() * 0.36),
        appearAt: (0.04 + i * 0.07) / p.speed
      });
    }
  }

  update(dt) {
    this.elapsed += dt;
    if (!this.finished) { this.meanVel = 0.85; return true; }
    this.meanVel = this.upAge < 3.4 ? Math.sin(Core.clamp(this.upAge / 3.4, 0, 1) * Math.PI) : 0;
    return this.upAge < this.params.life;
  }

  evalLens(L, tau) {
    const dur = Math.max(0.8, 2.85 / this.params.speed);
    const u = MathEase.smoother((tau - L.appearAt) / dur);
    return { x: Core.lerp(L.ox, L.tx, u), y: Core.lerp(L.oy, L.ty, u), u };
  }

  render(ctx) {
    if (this.pts.length < 2) return;
    if (!this.finished) {
      ctx.strokeStyle = 'rgba(242,238,230,0.78)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(this.pts[0].x, this.pts[0].y);
      for (let i = 1; i < this.pts.length; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      ctx.stroke();
      return;
    }
    const p = this.params, t = this.upAge, life = p.life;
    const spineA = Math.max(0, 0.56 * (1 - Core.easeInOutSine(t / 1.9)));
    if (spineA > 0.01) {
      ctx.strokeStyle = `rgba(218,215,208,${spineA.toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(this.pts[0].x, this.pts[0].y);
      for (let i = 1; i < this.pts.length; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      ctx.stroke();
    }
    const rise = Core.easeOutCubic(Core.clamp(t / Math.max(0.25, 0.75 / p.speed), 0, 1));
    const fadeStart = life * 0.58;
    const fade = t < fadeStart ? 1.0 : Math.max(0, 1 - Core.easeInOutSine((t - fadeStart) / Math.max(1.2, life - fadeStart - 0.15)));
    const a = rise * fade;
    if (a <= 0.008) return;

    const per = Math.max(10, p.lensPeriod);
    const grow = Core.easeOutCubic(Core.clamp(t / Math.max(0.35, 1.25 / p.speed), 0, 1));
    const maxH = p.reach * 0.82 * grow;

    // 1. Restrained local parallel hairline grating along stroke normal (<=9% duty -> 0.0% glare!)
    const pts = this.pts;
    let acc = 0, nextD = per * 0.5;
    const totalLen = pts.reduce((s, q, i) => i ? s + Math.hypot(q.x - pts[i - 1].x, q.y - pts[i - 1].y) : 0, 0) || 1;
    ctx.strokeStyle = `rgba(225,222,216,${(a * 0.56).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 1; i < pts.length; i++) {
      const ax = pts[i - 1].x, ay = pts[i - 1].y, bx = pts[i].x, by = pts[i].y;
      const seg = Math.hypot(bx - ax, by - ay);
      if (seg < 1e-4) continue;
      const nx = -(by - ay) / seg, ny = (bx - ax) / seg;
      while (nextD <= acc + seg) {
        const f = (nextD - acc) / seg;
        const px = ax + (bx - ax) * f, py = ay + (by - ay) * f;
        const env = Math.pow(Math.sin(Core.clamp(nextD / totalLen, 0.02, 0.98) * Math.PI), 0.42);
        const hh = maxH * env;
        ctx.moveTo(px - nx * hh, py - ny * hh);
        ctx.lineTo(px + nx * hh, py + ny * hh);
        nextD += per;
      }
      acc += seg;
    }
    ctx.stroke();

    // 2. Sliding refractive phase-shift lenses (π-phase shift + 1.18× magnification + true 3-timestamp RGB rims)
    const dtLag = (p.lensLagMs / 1000) * p.rgbLag;
    const ang = this.angle;
    const ux = Math.cos(ang), uy = Math.sin(ang);
    const nx = -uy, ny = ux;
    const prevOp = ctx.globalCompositeOperation;
    const drawLensPass = (cx, cy, r, col, phaseShift) => {
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
      const rPer = per * 1.18;
      const proj = cx * ux + cy * uy;
      const base = Math.floor((proj - r) / rPer) * rPer + phaseShift * rPer;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let s = base - rPer; s <= proj + r + rPer; s += rPer) {
        const d = s - proj;
        const mx = cx + ux * d, my = cy + uy * d;
        ctx.moveTo(mx - nx * (r + 2), my - ny * (r + 2));
        ctx.lineTo(mx + nx * (r + 2), my + ny * (r + 2));
      }
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    };

    for (const L of this.lenses) {
      const pR = this.evalLens(L, t);
      const pG = this.evalLens(L, Math.max(0, t - dtLag));
      const pB = this.evalLens(L, Math.max(0, t - dtLag * 2));
      const r = L.r * (0.35 + 0.65 * grow) * (0.75 + 0.25 * fade);
      if (r < 2) continue;
      // Occlude background grating cleanly inside lens aperture
      ctx.globalCompositeOperation = prevOp;
      ctx.fillStyle = '#131315';
      ctx.beginPath(); ctx.arc(pG.x, pG.y, r, 0, Math.PI * 2); ctx.fill();
      const sep = Math.hypot(pR.x - pB.x, pR.y - pB.y);
      if (sep < 0.08) {
        drawLensPass(pR.x, pR.y, r, `rgba(255,255,255,${(a * 0.90).toFixed(3)})`, p.lensPhase);
      } else {
        ctx.globalCompositeOperation = 'lighter';
        drawLensPass(pR.x, pR.y, r, `rgba(255,0,0,${(a * 0.90).toFixed(3)})`, p.lensPhase);
        drawLensPass(pG.x, pG.y, r, `rgba(0,255,0,${(a * 0.90).toFixed(3)})`, p.lensPhase);
        drawLensPass(pB.x, pB.y, r, `rgba(0,0,255,${(a * 0.90).toFixed(3)})`, p.lensPhase);
      }
    }
    ctx.globalCompositeOperation = prevOp;
  }
}

// Exact Sutherland-Hodgman half-plane clipper for Voronoi cell of site i vs site j
function clipVoronoiPoly(poly, ax, ay, bx, by, jIdx) {
  if (!poly.length) return poly;
  const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5;
  const dx = bx - ax, dy = by - ay;
  const out = [];
  const n = poly.length;
  for (let k = 0; k < n; k++) {
    const cur = poly[k], nxt = poly[(k + 1) % n];
    const dCur = (cur.x - mx) * dx + (cur.y - my) * dy;
    const dNxt = (nxt.x - mx) * dx + (nxt.y - my) * dy;
    const inCur = dCur <= 0, inNxt = dNxt <= 0;
    if (inCur && inNxt) {
      out.push(nxt);
    } else if (inCur && !inNxt) {
      const f = dCur / (dCur - dNxt);
      out.push({ x: cur.x + (nxt.x - cur.x) * f, y: cur.y + (nxt.y - cur.y) * f, id: cur.id });
    } else if (!inCur && inNxt) {
      const f = dCur / (dCur - dNxt);
      out.push({ x: cur.x + (nxt.x - cur.x) * f, y: cur.y + (nxt.y - cur.y) * f, id: jIdx });
      out.push(nxt);
    }
  }
  return out;
}

class VoronoiStroke {
  constructor(frameRect, seed, params) {
    this.style = 'voronoi';
    this.params = params;
    this.seed = seed;
    this.rawNormPts = [];
    this.pts = [];
    this.sites = [];
    this.finished = false;
    this.elapsed = 0;
    this.upAt = null;
    this.fr = frameRect;
    this.meanVel = 0;
    this.impactWindow = false;
  }

  get upAge() { return this.finished ? Math.max(0, this.elapsed - this.upAt) : 0; }

  syncFrame(fr) {
    this.fr = fr;
    const rawCss = this.rawNormPts.map(p => ({ x: fr.x + p.u * fr.w, y: fr.y + p.v * fr.h }));
    this.pts = Core.smoothResample(rawCss, 10);
    if (this.finished && this.pts.length >= 2) this.buildSites();
  }

  addPoint(x, y) {
    const u = Core.clamp((x - this.fr.x) / Math.max(1, this.fr.w), 0, 1);
    const v = Core.clamp((y - this.fr.y) / Math.max(1, this.fr.h), 0, 1);
    const prev = this.rawNormPts[this.rawNormPts.length - 1];
    if (!prev || Math.hypot((u - prev.u) * this.fr.w, (v - prev.v) * this.fr.h) >= 4) {
      this.rawNormPts.push({ u, v });
      this.syncFrame(this.fr);
    }
  }

  finish() {
    this.finished = true;
    this.upAt = this.elapsed;
    if (this.pts.length >= 2) this.buildSites();
  }

  buildSites() {
    this.sites = [];
    const rng = Core.createRng(this.seed);
    const p = this.params, pts = this.pts;
    const N = Math.max(8, Math.min(34, Math.round(p.voronoiSeeds)));
    const spread = p.reach * 0.85 * p.voronoiSpread;
    for (let i = 0; i < N; i++) {
      const f = (i + 0.5) / N;
      const idx = Math.min(pts.length - 2, Math.floor(f * (pts.length - 1)));
      const a = pts[idx], b = pts[idx + 1];
      const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l, ny = dx / l;
      const side = (i % 3 === 0) ? 0 : ((i % 2 === 0) ? 1 : -1);
      const off = side === 0 ? (rng() - 0.5) * 26 : side * (24 + rng() * spread);
      const tang = (rng() - 0.5) * 34;
      this.sites.push({
        sx: a.x + (rng() - 0.5) * 8, sy: a.y + (rng() - 0.5) * 8,
        tx: a.x + nx * off + (dx / l) * tang, ty: a.y + ny * off + (dy / l) * tang
      });
    }
    // 3 light repulsive Lloyd-like relaxation passes on target sites -> balanced organic crystal facets!
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < N; i++) {
        let fx = 0, fy = 0;
        for (let j = 0; j < N; j++) {
          if (i === j) continue;
          const dx = this.sites[i].tx - this.sites[j].tx, dy = this.sites[i].ty - this.sites[j].ty;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 46) { const push = (46 - d) * 0.22; fx += (dx / d) * push; fy += (dy / d) * push; }
        }
        this.sites[i].tx += fx; this.sites[i].ty += fy;
      }
    }
  }

  update(dt) {
    this.elapsed += dt;
    if (!this.finished) { this.meanVel = 0.85; return true; }
    this.meanVel = this.upAge < 3.4 ? Math.sin(Core.clamp(this.upAge / 3.4, 0, 1) * Math.PI) : 0;
    return this.upAge < this.params.life;
  }

  traceVoronoiAt(ctx, tau, colCell, colDual) {
    const p = this.params, sites = this.sites, N = sites.length;
    const u = MathEase.smoother(tau / Math.max(0.8, 3.35 / p.speed));
    const cellR = Core.lerp(18, Math.max(36, p.reach * 0.68), Core.easeOutCubic(Core.clamp(tau / Math.max(0.35, 1.35 / p.speed), 0, 1)));
    const cur = sites.map(s => ({ x: Core.lerp(s.sx, s.tx, u), y: Core.lerp(s.sy, s.ty, u) }));
    const dualSet = new Set();

    ctx.strokeStyle = colCell;
    ctx.lineWidth = p.voronoiStroke;
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const ci = cur[i];
      let poly = [];
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2 + Math.PI / 8;
        poly.push({ x: ci.x + Math.cos(ang) * cellR, y: ci.y + Math.sin(ang) * cellR, id: -1 });
      }
      for (let j = 0; j < N; j++) {
        if (i === j) continue;
        if (Math.hypot(cur[j].x - ci.x, cur[j].y - ci.y) > cellR * 2.05) continue;
        poly = clipVoronoiPoly(poly, ci.x, ci.y, cur[j].x, cur[j].y, j);
        if (poly.length < 3) break;
      }
      if (poly.length < 3) continue;
      ctx.moveTo(poly[0].x, poly[0].y);
      for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k].x, poly[k].y);
      ctx.closePath();
      if (p.voronoiDual) {
        for (let k = 0; k < poly.length; k++) {
          const j = poly[k].id;
          if (j > i) dualSet.add(i * 100 + j);
        }
      }
    }
    ctx.stroke();

    if (p.voronoiDual && dualSet.size) {
      ctx.strokeStyle = colDual;
      ctx.lineWidth = Math.max(0.65, p.voronoiStroke * 0.65);
      ctx.beginPath();
      for (const code of dualSet) {
        const i = Math.floor(code / 100), j = code % 100;
        ctx.moveTo(cur[i].x, cur[i].y); ctx.lineTo(cur[j].x, cur[j].y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = colCell;
    for (let i = 0; i < N; i++) {
      ctx.beginPath(); ctx.arc(cur[i].x, cur[i].y, 1.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  render(ctx) {
    if (this.pts.length < 2) return;
    if (!this.finished || !this.sites.length) {
      ctx.strokeStyle = 'rgba(242,238,230,0.78)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(this.pts[0].x, this.pts[0].y);
      for (let i = 1; i < this.pts.length; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      ctx.stroke();
      return;
    }
    const p = this.params, t = this.upAge, life = p.life;
    const spineA = Math.max(0, 0.52 * (1 - Core.easeInOutSine(t / 1.9)));
    if (spineA > 0.01) {
      ctx.strokeStyle = `rgba(218,215,208,${spineA.toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(this.pts[0].x, this.pts[0].y);
      for (let i = 1; i < this.pts.length; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      ctx.stroke();
    }
    const rise = Core.easeOutCubic(Core.clamp(t / Math.max(0.25, 0.65 / p.speed), 0, 1));
    const fadeStart = life * 0.58;
    const fade = t < fadeStart ? 1.0 : Math.max(0, 1 - Core.easeInOutSine((t - fadeStart) / Math.max(1.2, life - fadeStart - 0.15)));
    const a = rise * fade;
    if (a <= 0.008) return;

    const dtLag = (p.voronoiLagMs / 1000) * p.rgbLag;
    const dur = Math.max(0.8, 3.35 / p.speed);
    const du = Math.abs(MathEase.smoother(t / dur) - MathEase.smoother(Math.max(0, t - dtLag * 2) / dur));
    if (du * p.reach < 0.08) {
      this.traceVoronoiAt(ctx, t, `rgba(255,255,255,${(a * 0.88).toFixed(3)})`, `rgba(255,255,255,${(a * 0.30).toFixed(3)})`);
    } else {
      const prevOp = ctx.globalCompositeOperation;
      ctx.globalCompositeOperation = 'lighter';
      this.traceVoronoiAt(ctx, t, `rgba(255,0,0,${(a * 0.88).toFixed(3)})`, `rgba(255,0,0,${(a * 0.30).toFixed(3)})`);
      this.traceVoronoiAt(ctx, Math.max(0, t - dtLag), `rgba(0,255,0,${(a * 0.88).toFixed(3)})`, `rgba(0,255,0,${(a * 0.30).toFixed(3)})`);
      this.traceVoronoiAt(ctx, Math.max(0, t - dtLag * 2), `rgba(0,0,255,${(a * 0.88).toFixed(3)})`, `rgba(0,0,255,${(a * 0.30).toFixed(3)})`);
      ctx.globalCompositeOperation = prevOp;
    }
  }
}

class SlitScanStroke {
  constructor(frameRect, seed, params) {
    this.style = 'slitscan';
    this.params = params;
    this.seed = seed;
    this.rawNormPts = [];
    this.pts = [];
    this.samples = []; // uniform resampled points with smoothed normals { x, y, nx, ny, s }
    this.finished = false;
    this.elapsed = 0;
    this.upAt = null;
    this.fr = frameRect;
    this.meanVel = 0;
    this.impactWindow = false;
  }

  get upAge() { return this.finished ? Math.max(0, this.elapsed - this.upAt) : 0; }

  syncFrame(fr) {
    this.fr = fr;
    const rawCss = this.rawNormPts.map(p => ({ x: fr.x + p.u * fr.w, y: fr.y + p.v * fr.h }));
    this.pts = Core.smoothResample(rawCss, 10);
    if (this.finished && this.pts.length >= 2) this.buildSamples();
  }

  addPoint(x, y) {
    const u = Core.clamp((x - this.fr.x) / Math.max(1, this.fr.w), 0, 1);
    const v = Core.clamp((y - this.fr.y) / Math.max(1, this.fr.h), 0, 1);
    const prev = this.rawNormPts[this.rawNormPts.length - 1];
    if (!prev || Math.hypot((u - prev.u) * this.fr.w, (v - prev.v) * this.fr.h) >= 4) {
      this.rawNormPts.push({ u, v });
      this.syncFrame(this.fr);
    }
  }

  finish() {
    this.finished = true;
    this.upAt = this.elapsed;
    if (this.pts.length >= 2) this.buildSamples();
  }

  buildSamples() {
    const src = this.pts, M = 54;
    const out = [];
    for (let i = 0; i < M; i++) {
      const f = i / (M - 1);
      const idx = f * (src.length - 1);
      const i0 = Math.floor(idx), i1 = Math.min(src.length - 1, i0 + 1), t = idx - i0;
      const x = Core.lerp(src[i0].x, src[i1].x, t), y = Core.lerp(src[i0].y, src[i1].y, t);
      const pA = src[Math.max(0, i0 - 1)], pB = src[Math.min(src.length - 1, i1 + 1)];
      const dx = pB.x - pA.x, dy = pB.y - pA.y, l = Math.hypot(dx, dy) || 1;
      out.push({ x, y, nx: -dy / l, ny: dx / l, s: f });
    }
    this.samples = out;
  }

  update(dt) {
    this.elapsed += dt;
    if (!this.finished) { this.meanVel = 0.85; return true; }
    this.meanVel = this.upAge < 3.4 ? Math.sin(Core.clamp(this.upAge / 3.4, 0, 1) * Math.PI) : 0;
    return this.upAge < this.params.life;
  }

  render(ctx) {
    if (this.pts.length < 2) return;
    if (!this.finished || !this.samples.length) {
      ctx.strokeStyle = 'rgba(242,238,230,0.78)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(this.pts[0].x, this.pts[0].y);
      for (let i = 1; i < this.pts.length; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      ctx.stroke();
      return;
    }
    const p = this.params, t = this.upAge, life = p.life;
    const spineA = Math.max(0, 0.56 * (1 - Core.easeInOutSine(t / 1.9)));
    if (spineA > 0.01) {
      ctx.strokeStyle = `rgba(218,215,208,${spineA.toFixed(3)})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(this.pts[0].x, this.pts[0].y);
      for (let i = 1; i < this.pts.length; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      ctx.stroke();
    }
    const rise = Core.easeOutCubic(Core.clamp(t / Math.max(0.25, 0.70 / p.speed), 0, 1));
    const fadeStart = life * 0.58;
    const fade = t < fadeStart ? 1.0 : Math.max(0, 1 - Core.easeInOutSine((t - fadeStart) / Math.max(1.2, life - fadeStart - 0.15)));
    const a = rise * fade;
    if (a <= 0.008) return;

    const N = Math.max(6, Math.min(24, Math.round(p.slitCount)));
    const half = (N - 1) * 0.5;
    const sp = p.slitSpacing * (p.reach / 94);
    const dtLag = (p.slitLagMs / 1000) * p.rgbLag;
    const dur = Math.max(0.9, 3.25 / p.speed);
    const drawRibbons = (tau, rgb) => {
      const grow = Core.easeOutCubic(Core.clamp(tau / Math.max(0.35, 1.45 / p.speed), 0, 1));
      ctx.lineWidth = 0.92;
      for (let k = 0; k < N; k++) {
        const idx = k - half;
        const absNorm = Math.abs(idx) / Math.max(1, half);
        const layerDelay = absNorm * 0.42;
        const u = MathEase.smoother((tau - layerDelay) / dur);
        const phase = 4.6 * u + absNorm * 2.1;
        const baseOff = idx * sp * grow;
        const envA = a * (0.92 - 0.52 * absNorm * absNorm);
        ctx.strokeStyle = `rgba(${rgb},${envA.toFixed(3)})`;
        ctx.beginPath();
        for (let i = 0; i < this.samples.length; i++) {
          const q = this.samples[i];
          const pin = Math.sin(q.s * Math.PI);
          const wave = p.slitAmp * pin * Math.sin(q.s * Math.PI * 3.0 - phase) * (0.35 + 0.65 * grow);
          const d = baseOff + wave;
          const px = q.x + q.nx * d, py = q.y + q.ny * d;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    };

    const maxDiff = Math.abs(MathEase.smoother(t / dur) - MathEase.smoother(Math.max(0, t - dtLag * 2) / dur)) +
                    Math.abs(MathEase.smoother((t - 0.42) / dur) - MathEase.smoother(Math.max(0, t - 0.42 - dtLag * 2) / dur));
    if (maxDiff * p.slitAmp < 0.06) {
      drawRibbons(t, '255,255,255');
    } else {
      const prevOp = ctx.globalCompositeOperation;
      ctx.globalCompositeOperation = 'lighter';
      drawRibbons(t, '255,0,0');
      drawRibbons(Math.max(0, t - dtLag), '0,255,0');
      drawRibbons(Math.max(0, t - dtLag * 2), '0,0,255');
      ctx.globalCompositeOperation = prevOp;
    }
  }
}

window.LensesStroke = LensesStroke;
window.VoronoiStroke = VoronoiStroke;
window.SlitScanStroke = SlitScanStroke;
