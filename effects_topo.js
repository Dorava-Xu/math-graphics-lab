// M:PY v5 Geometry & Topology Pure-Math Effects (Zero Perspective, Linear-Conserving Additive RGB):
// 1. QuadtreeStroke: Recursive 2^k Quadtree + Zero-Perspective Affine Folding (scale = cos θ)
// 2. TruchetStroke: 100% G1-Tangent Quarter-Arc Topological Lattice + 90° Live Reconnection
// 3. HilbertStroke: Strict 90° Orthogonal Space-Filling Curve Unfolding (Order k-1 -> Order k)

const MathEase = {
  smoother(t) {
    t = Core.clamp(t, 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  }
};

class QuadtreeStroke {
  constructor(frameRect, seed, params) {
    this.style = 'quadtree';
    this.params = params;
    this.seed = seed;
    this.rng = Core.createRng(seed);
    this.rawNormPts = [];
    this.pts = [];
    this.leaves = [];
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
    if (this.finished && this.pts.length >= 2) this.buildQuadtree();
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
    if (this.pts.length >= 2) this.buildQuadtree();
  }

  buildQuadtree() {
    this.leaves = [];
    const rng = Core.createRng(this.seed);
    const p = this.params, fr = this.fr;
    const maxReach = p.reach * 1.28;
    const baseS = Math.max(52, Math.round(p.pitch * 2.25));
    const maxDepth = Math.max(1, Math.min(4, Math.round(p.quadDepth)));
    const cols = Math.floor(fr.w / baseS), rows = Math.floor(fr.h / baseS);
    const ox = fr.x + (fr.w - cols * baseS) * 0.5;
    const oy = fr.y + (fr.h - rows * baseS) * 0.5;

    const split = (x, y, s, depth) => {
      const cx = x + s * 0.5, cy = y + s * 0.5;
      const d = Core.distToPolyline(cx, cy, this.pts).dist;
      if (d > maxReach + s * 0.55) return;
      // Deeper subdivision nearer the spine -> crisp architectural quadtree density gradient
      const threshold = maxReach * (0.78 / Math.pow(1.62, depth));
      if (depth < maxDepth && s >= 22 && d < threshold) {
        const hs = s * 0.5;
        split(x, y, hs, depth + 1);
        split(x + hs, y, hs, depth + 1);
        split(x, y + hs, hs, depth + 1);
        split(x + hs, y + hs, hs, depth + 1);
      } else if (d <= maxReach) {
        this.leaves.push({
          cx, cy, s, depth, dist: d,
          willFold: rng() < p.quadFoldRatio,
          checker: ((Math.round(cx / s) + Math.round(cy / s)) & 1) === 0,
          appearAt: (0.06 + (d / Math.max(1, maxReach)) * 0.72) / p.speed,
          phaseOff: rng() * 0.22
        });
      }
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) split(ox + c * baseS, oy + r * baseS, baseS, 0);
  }

  update(dt) {
    this.elapsed += dt;
    if (!this.finished) { this.meanVel = 0.85; return true; }
    this.meanVel = this.upAge < 3.4 ? Math.sin(Core.clamp(this.upAge / 3.4, 0, 1) * Math.PI) : 0;
    return this.upAge < this.params.life;
  }

  leafAlpha(lf, t) {
    const p = this.params, life = p.life;
    if (t < lf.appearAt) return 0;
    const rise = Core.easeOutCubic((t - lf.appearAt) / (0.42 / p.speed));
    const fadeStart = life * 0.56 - (lf.dist / Math.max(1, p.reach * 1.28)) * 0.45;
    const fadeDur = Math.max(1.2, life - fadeStart - 0.15);
    const fade = t < fadeStart ? 1.0 : Math.max(0, 1 - Core.easeInOutSine((t - fadeStart) / fadeDur));
    return rise * fade;
  }

  evalFoldScale(lf, tau) {
    if (!lf.willFold) return 1.0;
    const start = lf.appearAt + 0.10 + lf.phaseOff;
    const dur = Math.max(0.7, 2.35 / this.params.speed);
    const u = MathEase.smoother((tau - start) / dur);
    return Math.cos(u * Math.PI); // Strict zero-perspective affine projection scaleX = cos(θ)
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
    const p = this.params, t = this.upAge;
    const spineA = Math.max(0, 0.52 * (1 - Core.easeInOutSine(t / 1.9)));
    if (spineA > 0.01) {
      ctx.strokeStyle = `rgba(218,215,208,${spineA.toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(this.pts[0].x, this.pts[0].y);
      for (let i = 1; i < this.pts.length; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      ctx.stroke();
    }

    const axisRad = (p.quadAxis * Math.PI) / 180;
    const dtLag = (p.quadLagMs / 1000) * 0.62 * p.rgbLag;
    const prevOp = ctx.globalCompositeOperation;
    const drawLeaf = (lf, sc, col, lw) => {
      const hs = lf.s * 0.46;
      const sx = Math.abs(sc) < 0.025 ? (sc >= 0 ? 0.025 : -0.025) : sc;
      ctx.save();
      ctx.translate(lf.cx, lf.cy);
      if (axisRad !== 0) ctx.rotate(axisRad);
      ctx.scale(sx, 1);
      if (axisRad !== 0) ctx.rotate(-axisRad);
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.strokeRect(-hs, -hs, hs * 2, hs * 2);
      if (lf.checker) {
        const is = hs * 0.58;
        ctx.strokeRect(-is, -is, is * 2, is * 2);
        ctx.beginPath();
        ctx.moveTo(-hs, -hs); ctx.lineTo(-is, -is);
        ctx.moveTo(hs, hs); ctx.lineTo(is, is);
        ctx.stroke();
      }
      ctx.restore();
    };

    for (const lf of this.leaves) {
      const a = this.leafAlpha(lf, t);
      if (a <= 0.01) continue;
      const sR = this.evalFoldScale(lf, t);
      const sG = this.evalFoldScale(lf, Math.max(0, t - dtLag));
      const sB = this.evalFoldScale(lf, Math.max(0, t - dtLag * 2));
      const sepPx = Math.abs(sR - sB) * lf.s * 0.5;
      if (sepPx < 0.08) {
        ctx.globalCompositeOperation = prevOp;
        drawLeaf(lf, sR, `rgba(255,255,255,${(a * 0.86).toFixed(3)})`, 0.95);
      } else {
        ctx.globalCompositeOperation = 'lighter';
        drawLeaf(lf, sR, `rgba(255,0,0,${(a * 0.90).toFixed(3)})`, 1.0);
        drawLeaf(lf, sG, `rgba(0,255,0,${(a * 0.90).toFixed(3)})`, 1.0);
        drawLeaf(lf, sB, `rgba(0,0,255,${(a * 0.90).toFixed(3)})`, 1.0);
      }
    }
    ctx.globalCompositeOperation = prevOp;
  }
}

class TruchetStroke {
  constructor(frameRect, seed, params) {
    this.style = 'truchet';
    this.params = params;
    this.seed = seed;
    this.rawNormPts = [];
    this.pts = [];
    this.tiles = [];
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
    if (this.finished && this.pts.length >= 2) this.buildTiles();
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
    if (this.pts.length >= 2) this.buildTiles();
  }

  buildTiles() {
    this.tiles = [];
    const rng = Core.createRng(this.seed);
    const p = this.params, fr = this.fr;
    const sz = Math.max(24, Math.round(p.pitch * p.truchetScale));
    const maxReach = p.reach * 1.18;
    const cols = Math.floor(fr.w / sz), rows = Math.floor(fr.h / sz);
    const ox = fr.x + (fr.w - cols * sz) * 0.5;
    const oy = fr.y + (fr.h - rows * sz) * 0.5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = ox + (c + 0.5) * sz, cy = oy + (r + 0.5) * sz;
        const d = Core.distToPolyline(cx, cy, this.pts).dist;
        if (d <= maxReach) {
          this.tiles.push({
            cx, cy, sz, dist: d,
            baseRot: rng() > 0.5 ? 0 : Math.PI * 0.5,
            willFlip: rng() < p.truchetFlipRatio,
            flipDir: rng() > 0.5 ? 1 : -1,
            appearAt: (0.06 + (d / Math.max(1, maxReach)) * 0.72) / p.speed,
            phaseOff: rng() * 0.22
          });
        }
      }
    }
  }

  update(dt) {
    this.elapsed += dt;
    if (!this.finished) { this.meanVel = 0.85; return true; }
    this.meanVel = this.upAge < 3.4 ? Math.sin(Core.clamp(this.upAge / 3.4, 0, 1) * Math.PI) : 0;
    return this.upAge < this.params.life;
  }

  tileAlpha(tl, t) {
    const p = this.params, life = p.life;
    if (t < tl.appearAt) return 0;
    const rise = Core.easeOutCubic((t - tl.appearAt) / (0.40 / p.speed));
    const fadeStart = life * 0.56 - (tl.dist / Math.max(1, p.reach * 1.18)) * 0.45;
    const fadeDur = Math.max(1.2, life - fadeStart - 0.15);
    const fade = t < fadeStart ? 1.0 : Math.max(0, 1 - Core.easeInOutSine((t - fadeStart) / fadeDur));
    return rise * fade;
  }

  evalAngle(tl, tau) {
    if (!tl.willFlip) return tl.baseRot;
    const start = tl.appearAt + 0.08 + tl.phaseOff;
    const dur = Math.max(0.7, 2.35 / this.params.speed);
    const u = MathEase.smoother((tau - start) / dur);
    return tl.baseRot + tl.flipDir * (Math.PI * 0.5) * u;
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
    const p = this.params, t = this.upAge;
    const spineA = Math.max(0, 0.48 * (1 - Core.easeInOutSine(t / 1.9)));
    if (spineA > 0.01) {
      ctx.strokeStyle = `rgba(218,215,208,${spineA.toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(this.pts[0].x, this.pts[0].y);
      for (let i = 1; i < this.pts.length; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      ctx.stroke();
    }

    const dtLag = (p.truchetLagMs / 1000) * p.rgbLag;
    const sw = p.truchetStroke, dbl = p.truchetDouble;
    const prevOp = ctx.globalCompositeOperation;
    const drawTile = (tl, ang, col) => {
      const hs = tl.sz * 0.5;
      const radii = dbl ? [hs - 2.6, hs + 2.6] : [hs];
      ctx.save();
      ctx.translate(tl.cx, tl.cy);
      ctx.rotate(ang);
      ctx.strokeStyle = col;
      ctx.lineWidth = dbl ? Math.max(0.75, sw * 0.82) : sw;
      ctx.beginPath();
      for (const r of radii) {
        if (r <= 2) continue;
        ctx.moveTo(-hs + r, -hs);
        ctx.arc(-hs, -hs, r, 0, Math.PI * 0.5);
        ctx.moveTo(hs - r, hs);
        ctx.arc(hs, hs, r, Math.PI, Math.PI * 1.5);
      }
      ctx.stroke();
      ctx.restore();
    };

    for (const tl of this.tiles) {
      const a = this.tileAlpha(tl, t);
      if (a <= 0.01) continue;
      const aR = this.evalAngle(tl, t);
      const aG = this.evalAngle(tl, Math.max(0, t - dtLag));
      const aB = this.evalAngle(tl, Math.max(0, t - dtLag * 2));
      const sepPx = Math.abs(aR - aB) * tl.sz * 0.5;
      if (sepPx < 0.06) {
        ctx.globalCompositeOperation = prevOp;
        drawTile(tl, aR, `rgba(255,255,255,${(a * 0.88).toFixed(3)})`);
      } else {
        ctx.globalCompositeOperation = 'lighter';
        drawTile(tl, aR, `rgba(255,0,0,${(a * 0.90).toFixed(3)})`);
        drawTile(tl, aG, `rgba(0,255,0,${(a * 0.90).toFixed(3)})`);
        drawTile(tl, aB, `rgba(0,0,255,${(a * 0.90).toFixed(3)})`);
      }
    }
    ctx.globalCompositeOperation = prevOp;
  }
}

function hilbertD2XY(n, d) {
  let x = 0, y = 0, t = d;
  for (let s = 1; s < n; s <<= 1) {
    const rx = 1 & (t >> 1);
    const ry = 1 & (t ^ rx);
    if (ry === 0) {
      if (rx === 1) { x = s - 1 - x; y = s - 1 - y; }
      const tmp = x; x = y; y = tmp;
    }
    x += s * rx; y += s * ry;
    t >>= 2;
  }
  return [x, y];
}

class HilbertStroke {
  constructor(frameRect, seed, params) {
    this.style = 'hilbert';
    this.params = params;
    this.seed = seed;
    this.rawNormPts = [];
    this.pts = [];
    this.blocks = [];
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
    if (this.finished && this.pts.length >= 2) this.buildBlocks();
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
    if (this.pts.length >= 2) this.buildBlocks();
  }

  buildBlocks() {
    this.blocks = [];
    const rng = Core.createRng(this.seed);
    const p = this.params, fr = this.fr;
    const bs = Math.max(56, Math.round(p.hilbertBlock));
    const maxReach = p.reach * 1.15;
    const ord = Math.max(2, Math.min(4, Math.round(p.hilbertOrder)));
    const nFin = 1 << ord, nMid = 1 << Math.max(1, ord - 1), nCoarse = 2;
    const count = nFin * nFin;
    const fine = [], mid = [], coarse = [];
    for (let i = 0; i < count; i++) {
      const [fx, fy] = hilbertD2XY(nFin, i);
      const [mx, my] = hilbertD2XY(nMid, i >> 2);
      const [cx, cy] = hilbertD2XY(nCoarse, i >> Math.max(2, (ord - 1) * 2));
      fine.push([(fx + 0.5) / nFin, (fy + 0.5) / nFin]);
      mid.push([(mx + 0.5) / nMid, (my + 0.5) / nMid]);
      coarse.push([(cx + 0.5) / nCoarse, (cy + 0.5) / nCoarse]);
    }
    this.curveLevels = { fine, mid, coarse, count };

    const cols = Math.floor(fr.w / bs), rows = Math.floor(fr.h / bs);
    const ox = fr.x + (fr.w - cols * bs) * 0.5;
    const oy = fr.y + (fr.h - rows * bs) * 0.5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = ox + c * bs, by = oy + r * bs;
        const d = Core.distToPolyline(bx + bs * 0.5, by + bs * 0.5, this.pts).dist;
        if (d <= maxReach) {
          this.blocks.push({
            x: bx, y: by, bs, dist: d,
            rot: ((c + r) & 3) * (Math.PI * 0.5),
            appearAt: (0.06 + (d / Math.max(1, maxReach)) * 0.68) / p.speed,
            phaseOff: rng() * 0.18
          });
        }
      }
    }
  }

  update(dt) {
    this.elapsed += dt;
    if (!this.finished) { this.meanVel = 0.85; return true; }
    this.meanVel = this.upAge < 3.4 ? Math.sin(Core.clamp(this.upAge / 3.4, 0, 1) * Math.PI) : 0;
    return this.upAge < this.params.life;
  }

  blockAlpha(b, t) {
    const p = this.params, life = p.life;
    if (t < b.appearAt) return 0;
    const rise = Core.easeOutCubic((t - b.appearAt) / (0.42 / p.speed));
    const fadeStart = life * 0.56 - (b.dist / Math.max(1, p.reach * 1.15)) * 0.45;
    const fadeDur = Math.max(1.2, life - fadeStart - 0.15);
    const fade = t < fadeStart ? 1.0 : Math.max(0, 1 - Core.easeInOutSine((t - fadeStart) / fadeDur));
    return rise * fade;
  }

  evalUnfold(b, tau) {
    const start = b.appearAt + 0.08 + b.phaseOff;
    const dur = Math.max(0.8, 2.55 / this.params.speed);
    return MathEase.smoother((tau - start) / dur);
  }

  render(ctx) {
    if (this.pts.length < 2) return;
    if (!this.finished || !this.curveLevels) {
      ctx.strokeStyle = 'rgba(242,238,230,0.78)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(this.pts[0].x, this.pts[0].y);
      for (let i = 1; i < this.pts.length; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      ctx.stroke();
      return;
    }
    const p = this.params, t = this.upAge;
    const spineA = Math.max(0, 0.48 * (1 - Core.easeInOutSine(t / 1.9)));
    if (spineA > 0.01) {
      ctx.strokeStyle = `rgba(218,215,208,${spineA.toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(this.pts[0].x, this.pts[0].y);
      for (let i = 1; i < this.pts.length; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      ctx.stroke();
    }

    const { fine, mid, coarse, count } = this.curveLevels;
    const dtLag = (p.hilbertLagMs / 1000) * 1.45 * p.rgbLag;
    const sw = p.hilbertStroke;
    const prevOp = ctx.globalCompositeOperation;
    const drawCurve = (b, u, col) => {
      const hs = b.bs * 0.5;
      ctx.save();
      ctx.translate(b.x + hs, b.y + hs);
      ctx.rotate(b.rot);
      ctx.strokeStyle = col;
      ctx.lineWidth = sw;
      ctx.beginPath();
      const stage1 = u <= 0.36;
      const f = stage1 ? (u / 0.36) : ((u - 0.36) / 0.64);
      for (let i = 0; i < count; i++) {
        const aP = stage1 ? coarse[i] : mid[i];
        const bP = stage1 ? mid[i] : fine[i];
        const px = (Core.lerp(aP[0], bP[0], f) - 0.5) * b.bs * 0.90;
        const py = (Core.lerp(aP[1], bP[1], f) - 0.5) * b.bs * 0.90;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    };

    for (const b of this.blocks) {
      const a = this.blockAlpha(b, t);
      if (a <= 0.01) continue;
      const uR = this.evalUnfold(b, t);
      const uG = this.evalUnfold(b, Math.max(0, t - dtLag));
      const uB = this.evalUnfold(b, Math.max(0, t - dtLag * 2));
      const sepPx = Math.abs(uR - uB) * b.bs * 0.35;
      if (sepPx < 0.06) {
        ctx.globalCompositeOperation = prevOp;
        drawCurve(b, uR, `rgba(255,255,255,${(a * 0.86).toFixed(3)})`);
      } else {
        ctx.globalCompositeOperation = 'lighter';
        drawCurve(b, uR, `rgba(255,0,0,${(a * 0.88).toFixed(3)})`);
        drawCurve(b, uG, `rgba(0,255,0,${(a * 0.88).toFixed(3)})`);
        drawCurve(b, uB, `rgba(0,0,255,${(a * 0.88).toFixed(3)})`);
      }
    }
    ctx.globalCompositeOperation = prevOp;
  }
}

window.MathEase = MathEase;
window.QuadtreeStroke = QuadtreeStroke;
window.TruchetStroke = TruchetStroke;
window.HilbertStroke = HilbertStroke;
