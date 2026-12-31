// M:PY v3 Spectrum-Dark Ephemeral Line-Growth Effects (1A Zero-Perspective Cube Wave, 2A Bitcrusher Optics, 3A Tangent-Arc Molecules)

const DEFAULT_PARAMS = {
  // Global
  life: 8.8,           // s (3.0..16.0)
  reach: 94,           // CSS px outward growth radius (35..160)
  pitch: 34,           // CSS px base grid spacing (22..60)
  rgbLag: 1.0,         // multiplier on real temporal lag Δt (0.0..2.5)
  speed: 1.0,          // growth speed multiplier (0.4..2.5)
  showFrame: true,
  // 1A Cube Wave
  cubeExtrude: 30,     // parallel oblique extrusion length in CSS px (12..65)
  cubeAngle: -42,      // oblique extrusion angle in deg (-180..180)
  cubePopRatio: 0.28,  // fraction of cells that detach & extrude (0.10..0.75)
  cubeLagMs: 78,       // true temporal echo lag Δt in ms (20..160)
  cubeStroke: 1.05,    // wireframe stroke width CSS px (0.7..2.2)
  // 2A Bitcrusher Optics
  optEmitRate: 5,      // live discs emitted per 100px of draw (1..10)
  optBlockSize: 8,     // quantized pixel block size CSS px (4..16)
  optCrush: 0.85,      // bitcrush trigger intensity / fraction (0..1)
  optDiscSize: 22,     // base disc radius CSS px (10..42)
  optDrift: 1.0,       // outward glide speed multiplier (0.3..2.5)
  // 3A Molecules
  molFillet: 0.36,     // peanut waist tangent fillet scale (0.20..0.62)
  molLinkRatio: 0.72,  // fraction of adjacent sockets paired into capsules (0.20..1.0)
  molFlowSpeed: 1.0,   // droplet transfer speed multiplier (0.4..2.2)
  molSocketR: 0.34,    // socket radius / pitch ratio (0.24..0.42)
  molSatellites: true, // trailing RGB satellite dots
  // 4. Fourier Epicycle Harmonics
  fourierHarmonics: 48,// number of active complex DFT epicycles (4..120)
  fourierSpeed: 1.0,   // epicycle rotation sweep speed (0.4..2.0)
  fourierRingOpacity: 0.62, // orbit circle opacity (0..1)
  fourierLagMs: 72,    // true 3-timestamp RGB shutter lag (20..160)
  fourierShowArms: true,// show connecting mechanical radius arms
  // 5. Standing Wave Nodal Interference
  waveK: 0.10,         // spatial wavenumber k rad/px (0.06..0.22)
  waveSources: 6,      // coherent point emitters along stroke (2..12)
  waveLevels: 1,       // iso-contour count: 1 (Φ=0), 2, or 3
  wavePhaseSpeed: 1.0, // propagation phase sweep speed (0.4..2.2)
  waveLagMs: 52,       // true 3-timestamp RGB wave lag (20..160)
  // 6. Quadtree Affine Folding
  quadDepth: 3,        // max recursive quadtree depth (1..4)
  quadAxis: 0,         // affine folding hinge axis angle deg (0..90)
  quadFoldRatio: 0.45, // fraction of leaves performing affine flip (0.15..0.85)
  quadLagMs: 56,       // true 3-timestamp RGB fold lag (20..140)
  // 7. Sliding Phase-Shift Lenses
  lensPeriod: 14,      // background hairline grating period px (10..26)
  lensCount: 5,        // number of sliding refractive lenses (2..8)
  lensRadius: 42,      // base lens radius px (24..68)
  lensPhase: 0.50,     // phase shift inside lens (0.5 = exact π shift)
  lensLagMs: 36,       // true 3-timestamp RGB lens rim lag (20..150)
  // 8. Truchet Quarter-Arc Lattice
  truchetFlipRatio: 0.45, // fraction of tiles rotating +90° (0.15..0.90)
  truchetLagMs: 68,    // true 3-timestamp RGB rotation lag (20..150)
  truchetStroke: 1.15, // arc line width px (0.8..2.2)
  truchetScale: 1.05,  // tile size multiplier over pitch (0.8..1.8)
  truchetDouble: true, // dual concentric circuit rails
  // 9. Hilbert Space-Filling Unfolding
  hilbertOrder: 3,     // target Hilbert recursion order (2..4)
  hilbertBlock: 92,    // macro-block size px (56..130)
  hilbertLagMs: 72,    // true 3-timestamp RGB unfolding lag (20..150)
  hilbertStroke: 1.0,  // orthogonal trace stroke px (0.7..2.0)
  // 10. Voronoi Crystal & Dual Delaunay
  voronoiSeeds: 20,    // crystal nuclei count along stroke (8..34)
  voronoiSpread: 1.0,  // lateral relaxation spread multiplier (0.4..1.8)
  voronoiLagMs: 54,    // true 3-timestamp RGB facet lag (20..150)
  voronoiStroke: 1.0,  // crystal cell stroke px (0.7..2.0)
  voronoiDual: true,   // overlay exact mathematical dual Delaunay mesh
  // 11. Slit-Scan Phase-Delay Ribbons
  slitCount: 14,       // parallel delayed string slices (6..24)
  slitSpacing: 11,     // spacing between adjacent slices px (7..20)
  slitAmp: 18,         // transverse standing-wave amplitude px (4..36)
  slitLagMs: 66        // true 3-timestamp RGB wave lag (20..150)
};

class SpectrumStroke {
  constructor(style, frameRect, seed, params) {
    this.style = style; // 'cubeWave' | 'optics' | 'molecules'
    this.params = params;
    this.rng = Core.createRng(seed);
    this.rawNormPts = [];
    this.pts = [];
    this.finished = false;
    this.elapsed = 0;       // continuous clock since pointerdown!
    this.upAt = null;       // elapsed value when pointerup occurred
    this.cells = new Map();
    this.capsules = [];     // strictly non-crossing 2-socket molecule capsules
    this.discs = [];        // live real-time emitted Bitcrusher discs
    this.lastEmitDist = 0;
    this.arcLen = 0;
    this.meanVel = 0;
    this.impactWindow = false;
    this.fr = frameRect;
  }

  get upAge() { return this.finished ? Math.max(0, this.elapsed - this.upAt) : 0; }

  syncFrame(fr) {
    const oldFr = this.fr;
    this.fr = fr;
    const rawCss = this.rawNormPts.map(p => ({ x: fr.x + p.u * fr.w, y: fr.y + p.v * fr.h }));
    this.pts = Core.smoothResample(rawCss, 10);
    // Re-project live Optics discs proportionally on live resize
    if (oldFr && oldFr.w > 0 && oldFr.h > 0 && (oldFr.w !== fr.w || oldFr.h !== fr.h)) {
      for (const d of this.discs) {
        d.ox = fr.x + ((d.ox - oldFr.x) / oldFr.w) * fr.w;
        d.oy = fr.y + ((d.oy - oldFr.y) / oldFr.h) * fr.h;
      }
      if (this.style !== 'optics') {
        this.cells.clear();
        this.capsules = [];
      }
    }
    if (this.pts.length >= 2 && this.style !== 'optics') this.refreshLattice();
  }

  addPoint(x, y) {
    const u = Core.clamp((x - this.fr.x) / Math.max(1, this.fr.w), 0, 1);
    const v = Core.clamp((y - this.fr.y) / Math.max(1, this.fr.h), 0, 1);
    const prev = this.rawNormPts[this.rawNormPts.length - 1];
    const step = prev ? Math.hypot((u - prev.u) * this.fr.w, (v - prev.v) * this.fr.h) : 999;
    if (step >= 4) {
      this.rawNormPts.push({ u, v });
      if (prev) this.arcLen += step;
      this.syncFrame(this.fr);
      // 2A Optics: live real-time emission WHILE drawing (zero stuck freeze, zero pop stutter!)
      if (this.style === 'optics' && prev) this.maybeEmitLiveDisc(prev, { u, v });
    }
  }

  maybeEmitLiveDisc(prevN, currN) {
    const stepPx = Math.max(18, 125 - this.params.optEmitRate * 10);
    if (this.discs.length >= 16) return;
    if (this.discs.length === 0 || (this.arcLen - this.lastEmitDist) >= stepPx) {
      this.lastEmitDist = this.arcLen;
      const ax = this.fr.x + prevN.u * this.fr.w, ay = this.fr.y + prevN.v * this.fr.h;
      const bx = this.fr.x + currN.u * this.fr.w, by = this.fr.y + currN.v * this.fr.h;
      const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
      const side = (this.discs.length % 2 === 0) ? 1 : -1;
      const nx = (-dy / l) * side, ny = (dx / l) * side;
      this.discs.push({
        ox: bx, oy: by,
        // Gentle blend of outward normal + subtle forward cursor momentum
        vx: nx * 0.85 + (dx / l) * 0.30,
        vy: ny * 0.85 + (dy / l) * 0.30,
        travel: (44 + this.rng() * 48) * this.params.optDrift,
        r: this.params.optDiscSize * (0.68 + this.rng() * 0.52),
        bornAt: this.elapsed,
        willCrush: this.rng() < this.params.optCrush,
        crushCenter: 1.45 + this.rng() * 0.45
      });
    }
  }

  finish() {
    this.finished = true;
    this.upAt = this.elapsed;
    if (this.pts.length >= 2 && this.style !== 'optics') this.refreshLattice();
  }

  refreshLattice() {
    const pitch = this.style === 'molecules' ? Math.max(36, Math.round(this.params.pitch * 1.38)) : this.params.pitch;
    const maxReach = this.params.reach;
    const fr = this.fr;
    const cols = Math.floor(fr.w / pitch), rows = Math.floor(fr.h / pitch);
    const ox = fr.x + (fr.w - cols * pitch) * 0.5;
    const oy = fr.y + (fr.h - rows * pitch) * 0.5;
    const reachNow = this.finished ? maxReach : 24;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = `${c}_${r}`;
        if (this.cells.has(key)) continue;
        const cx = ox + (c + 0.5) * pitch, cy = oy + (r + 0.5) * pitch;
        const dInfo = Core.distToPolyline(cx, cy, this.pts);
        if (dInfo.dist <= reachNow) {
          const popRoll = ((c * 17 + r * 31 + Math.floor(this.rng() * 100)) % 100) / 100;
          this.cells.set(key, {
            key, c, r, x: cx, y: cy, pitch, dist: dInfo.dist,
            isPop: popRoll < this.params.cubePopRatio && dInfo.dist < maxReach * 0.90,
            charged: this.rng() < 0.44,
            // Slight natural variation in phase delay so cubes unfold like a real wave
            appearAt: dInfo.dist <= 24 ? 0 : (0.08 + ((dInfo.dist - 24) / Math.max(1, maxReach)) * 0.85) / this.params.speed,
            dirSign: (c + r) % 2 === 0 ? 1 : -1
          });
        }
      }
    }
    if (this.style === 'molecules') this.rebuildPlanarCapsules();
  }

  // 3A: Strictly planar, zero-crossing dumbbell capsule matcher (every socket in <=1 capsule, zero X-crossings!)
  rebuildPlanarCapsules() {
    this.capsules = [];
    const used = new Set();
    const usedDiagQuads = new Set(); // blocks (c,r)-(c+1,r+1) crossing (c+1,r)-(c,r+1)
    const cells = Array.from(this.cells.values()).sort((a, b) => a.dist - b.dist);
    // Prefer clean 45-deg diagonals (like final_step_122.png), then orthogonal neighbors
    const offsets = [[1, 1], [1, -1], [1, 0], [0, 1]];
    for (const a of cells) {
      if (used.has(a.key)) continue;
      if (this.rng() > this.params.molLinkRatio) continue;
      // Rotate candidate preference deterministically for organic variety without crossings
      const startOff = (a.c + a.r) % offsets.length;
      for (let k = 0; k < offsets.length; k++) {
        const [dc, dr] = offsets[(startOff + k) % offsets.length];
        const b = this.cells.get(`${a.c + dc}_${a.r + dr}`);
        if (!b || used.has(b.key)) continue;
        const quadKey = (dc !== 0 && dr !== 0) ? `${Math.min(a.c, b.c)}_${Math.min(a.r, b.r)}` : null;
        if (quadKey && usedDiagQuads.has(quadKey)) continue;
        used.add(a.key); used.add(b.key);
        if (quadKey) usedDiagQuads.add(quadKey);
        this.capsules.push({
          a, b,
          appearAt: Math.max(a.appearAt, b.appearAt),
          dir: this.rng() > 0.5 ? 1 : -1,
          phaseOff: this.rng() * 0.25
        });
        break;
      }
    }
  }

  update(dt) {
    this.elapsed += dt;
    if (!this.finished) {
      this.meanVel = 0.85;
      return true;
    }
    const life = this.params.life;
    this.meanVel = this.upAge < 2.8 ? Math.sin(Core.clamp(this.upAge / 2.8, 0, 1) * Math.PI) : 0;
    return this.upAge < life;
  }

  cellAlpha(appearAt, dist) {
    if (!this.finished) return dist <= 24 ? Core.clamp(0.45 + this.elapsed * 1.4, 0, 0.92) : 0;
    const t = this.upAge, life = this.params.life;
    if (t < appearAt) return 0;
    const rise = Core.easeOutCubic((t - appearAt) / (0.42 / this.params.speed));
    const fadeStart = life * 0.54 - (dist / Math.max(1, this.params.reach)) * 0.55;
    const fadeDur = Math.max(1.2, life - fadeStart - 0.15);
    const fade = t < fadeStart ? 1.0 : Math.max(0, 1 - Core.easeInOutSine((t - fadeStart) / fadeDur));
    return rise * fade;
  }

  // 1A: Pure closed-form zero-perspective parallel oblique cube trajectory at arbitrary exact timestamp tau
  evalCubeAt(cell, tau) {
    const startT = cell.appearAt + 0.08;
    const riseDur = 2.35 / this.params.speed;
    const life = this.params.life;
    const retStart = life * 0.58;
    const retDur = Math.max(1.4, life - retStart - 0.20);
    const localT = tau - startT;
    if (localT <= 0) return { lift: 0, bx: cell.x, by: cell.y, ex: 0, ey: 0 };
    const rise = Core.easeInOutSine(Core.clamp(localT / riseDur, 0, 1));
    const ret = tau < retStart ? 1.0 : Math.max(0, 1 - Core.easeInOutSine((tau - retStart) / retDur));
    const lift = rise * ret;
    const rad = (this.params.cubeAngle * Math.PI) / 180;
    const ux = Math.cos(rad), uy = Math.sin(rad);
    const ext = this.params.cubeExtrude * lift;
    const drift = ext * 0.52;
    return { lift, bx: cell.x + ux * drift, by: cell.y + uy * drift, ex: ux * ext, ey: uy * ext };
  }

  render(ctx) {
    if (this.pts.length < 2 && this.discs.length === 0) return;
    if (this.style === 'cubeWave') this.renderCubeWave(ctx);
    else if (this.style === 'optics') this.renderOptics(ctx);
    else if (this.style === 'molecules') this.renderMolecules(ctx);
  }

  renderCubeWave(ctx) {
    const t = this.finished ? this.upAge : 0;
    const spineA = this.finished ? Math.max(0, 0.40 * (1 - Core.easeInOutSine(t / 1.8))) : 0.65;
    if (spineA > 0.01 && this.pts.length >= 2) {
      ctx.strokeStyle = `rgba(242,238,230,${spineA.toFixed(3)})`;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(this.pts[0].x, this.pts[0].y);
      for (let i = 1; i < this.pts.length; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      ctx.stroke();
    }

    const sw = this.params.cubeStroke;
    // Pass 1: Quiet 1px flat upright lattice squares (omitting popped cells -> authentic dark voids!)
    for (const cell of this.cells.values()) {
      const a = this.cellAlpha(cell.appearAt, cell.dist);
      if (a <= 0.01) continue;
      const st = (cell.isPop && this.finished) ? this.evalCubeAt(cell, t) : { lift: 0 };
      if (!cell.isPop || st.lift < 0.03) {
        const hs = cell.pitch * 0.5;
        ctx.strokeStyle = `rgba(235,232,225,${(a * 0.72).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.75, sw * 0.9);
        ctx.strokeRect(cell.x - hs, cell.y - hs, cell.pitch, cell.pitch);
      }
    }

    // Pass 2: 1A Zero-Perspective Parallel Oblique Cubes with TRUE Temporal R/G/B Time-Lag (t, t-Δt, t-2Δt)
    const dtLag = (this.params.cubeLagMs / 1000) * this.params.rgbLag;
    const prevOp = ctx.globalCompositeOperation;
    ctx.lineWidth = sw;
    for (const cell of this.cells.values()) {
      if (!cell.isPop || !this.finished) continue;
      const a = this.cellAlpha(cell.appearAt, cell.dist);
      if (a <= 0.01) continue;
      const sR = this.evalCubeAt(cell, t);
      if (sR.lift < 0.03) continue;
      const sG = this.evalCubeAt(cell, Math.max(0, t - dtLag));
      const sB = this.evalCubeAt(cell, Math.max(0, t - dtLag * 2));
      const sep = Math.hypot(sR.ex - sB.ex, sR.ey - sB.ey) + Math.hypot(sR.bx - sB.bx, sR.by - sB.by);
      if (sep < 0.15) {
        ctx.globalCompositeOperation = prevOp;
        ctx.strokeStyle = `rgba(244,241,234,${(a * 0.94).toFixed(3)})`;
        ctx.beginPath(); Core.traceParallelCube(ctx, sR.bx, sR.by, cell.pitch, sR.ex, sR.ey); ctx.stroke();
      } else {
        ctx.globalCompositeOperation = 'lighter';
        const passes = [
          { st: sR, col: `rgba(255,34,54,${(a * 0.94).toFixed(3)})` },
          { st: sG, col: `rgba(18,232,102,${(a * 0.94).toFixed(3)})` },
          { st: sB, col: `rgba(28,108,255,${(a * 0.94).toFixed(3)})` }
        ];
        for (const p of passes) {
          if (p.st.lift < 0.02) continue;
          ctx.strokeStyle = p.col;
          ctx.beginPath(); Core.traceParallelCube(ctx, p.st.bx, p.st.by, cell.pitch, p.st.ex, p.st.ey); ctx.stroke();
        }
      }
    }
    ctx.globalCompositeOperation = prevOp;
  }

  renderOptics(ctx) {
    // 2A: Live dynamic gliding optical discs (moves IMMEDIATELY while drawing!) + crisp quantized Bitcrush blocks
    const life = this.params.life;
    const bs = this.params.optBlockSize;
    const lagScale = this.params.rgbLag;
    const riseDur = 2.4 / this.params.speed;
    let anyCrush = false;
    for (const d of this.discs) {
      const age = Math.max(0, this.elapsed - d.bornAt);
      const u = Core.easeInOutSine(Core.clamp(age / riseDur, 0, 1));
      // Instantaneous speed du/dt = 0 at rest (>= riseDur) -> dispersion naturally converges to 0px!
      const vel = (age < riseDur) ? (Math.PI / (2 * riseDur)) * Math.sin((age / riseDur) * Math.PI) : 0;
      const fadeStart = life * 0.56;
      const tFade = this.finished ? this.upAge : 0;
      const fade = !this.finished ? 1.0 : (tFade < fadeStart ? 1.0 : Math.max(0, 1 - Core.easeInOutSine((tFade - fadeStart) / Math.max(1.2, life - fadeStart - 0.15))));
      if (fade <= 0.008) continue;

      const px = d.ox + d.vx * d.travel * u;
      const py = d.oy + d.vy * d.travel * u;
      const r = d.r * (0.24 + 0.76 * Core.easeOutCubic(Math.min(1, age / 1.15))) * (0.55 + 0.45 * fade);
      const dx = vel * d.travel * 0.068 * lagScale; // horizontal Red/Yellow left & Cyan/Blue right rim

      // Trigger crisp Bitcrush pixel-block transformation during peak impact/decay window!
      const inCrush = d.willCrush && this.params.optCrush > 0.05 && Math.abs(age - d.crushCenter) < 0.52;
      if (inCrush) {
        anyCrush = true;
        Core.drawBitcrushedDisc(ctx, px, py, r, bs, dx, 0, fade * 0.96);
      } else {
        Core.drawOpticalDisc(ctx, px, py, r, dx, 0, fade * 0.96);
      }
    }
    this.impactWindow = anyCrush;
  }

  renderMolecules(ctx) {
    // 3A: Exact @M_Pierini final_step_122.png Euclidean G1-Tangent Peanut Capsules + Non-Crossing Droplet Transfer
    const t = this.finished ? this.upAge : 0;
    const lagSec = 0.065 * this.params.rgbLag;
    const flowDur = 2.65 / (this.params.speed * this.params.molFlowSpeed);
    const pairedKeys = new Set();
    for (const cap of this.capsules) { pairedKeys.add(cap.a.key); pairedKeys.add(cap.b.key); }

    // 1. Faint circular socket rings for all activated cells + solid cream-blush or nucleus dot for unpaired sockets
    for (const cell of this.cells.values()) {
      const a = this.cellAlpha(cell.appearAt, cell.dist);
      if (a <= 0.01) continue;
      const R = cell.pitch * this.params.molSocketR;
      ctx.strokeStyle = `rgba(176,178,186,${(a * 0.36).toFixed(3)})`;
      ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.arc(cell.x, cell.y, R, 0, Math.PI * 2); ctx.stroke();

      if (!pairedKeys.has(cell.key)) {
        if (cell.charged) {
          ctx.fillStyle = `rgba(248,236,240,${(a * 0.88).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(cell.x, cell.y, R * 0.56, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = `rgba(235,233,228,${(a * 0.78).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(cell.x, cell.y, Math.max(2.2, R * 0.18), 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // 2. Crisp 1px White Euclidean Tangent-Arc Peanut Capsules (ZERO crossings, wraps OUTSIDE sockets!)
    const evalPos = (cap, tau) => {
      const src = cap.dir > 0 ? cap.a : cap.b;
      const dst = cap.dir > 0 ? cap.b : cap.a;
      const start = cap.appearAt + 0.10 + cap.phaseOff;
      const u = Core.easeInOutSine(Core.clamp((tau - start) / flowDur, 0, 1));
      return { x: Core.lerp(src.x, dst.x, u), y: Core.lerp(src.y, dst.y, u), u };
    };

    for (const cap of this.capsules) {
      const a = Math.min(this.cellAlpha(cap.a.appearAt, cap.a.dist), this.cellAlpha(cap.b.appearAt, cap.b.dist));
      if (a <= 0.01) continue;
      const R = cap.a.pitch * this.params.molSocketR;
      ctx.strokeStyle = `rgba(238,235,228,${(a * 0.72).toFixed(3)})`;
      ctx.lineWidth = 1.0;
      Core.traceMoleculeCapsule(ctx, cap.a.x, cap.a.y, cap.b.x, cap.b.y, R, this.params.molFillet);
      ctx.stroke();

      // Tiny nucleus dot at source socket once droplet departs
      const pR = evalPos(cap, t);
      const src = cap.dir > 0 ? cap.a : cap.b;
      if (pR.u > 0.18) {
        ctx.fillStyle = `rgba(236,234,228,${(a * 0.78).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(src.x, src.y, Math.max(2.2, R * 0.18), 0, Math.PI * 2); ctx.fill();
      }

      // 3. Time-lagged R/G/B droplet gliding straight along A -> B inside peanut waist (exact final_step_122.png!)
      const pG = evalPos(cap, Math.max(0, t - lagSec));
      const pB = evalPos(cap, Math.max(0, t - lagSec * 2));
      // Droplet radius swells cleanly at sockets (0.56*R), pinches gracefully through waist (0.38*R)
      const waistPinch = 1 - 0.30 * Math.sin(pR.u * Math.PI);
      const dr = R * 0.54 * waistPinch;
      const sep = Math.hypot(pR.x - pB.x, pR.y - pB.y);
      if (sep < 0.18) {
        ctx.fillStyle = `rgba(248,236,240,${(a * 0.94).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(pR.x, pR.y, dr, 0, Math.PI * 2); ctx.fill();
      } else {
        const prev = ctx.globalCompositeOperation;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255,34,54,${(a * 0.94).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(pR.x, pR.y, dr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(18,232,102,${(a * 0.94).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(pG.x, pG.y, dr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(28,108,255,${(a * 0.94).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(pB.x, pB.y, dr, 0, Math.PI * 2); ctx.fill();
        // Optional tiny trailing R/B satellite dots during mid-flight
        if (this.params.molSatellites && sep > 1.2) {
          const pS1 = evalPos(cap, Math.max(0, t - lagSec * 3.1));
          const pS2 = evalPos(cap, Math.max(0, t - lagSec * 4.0));
          ctx.fillStyle = `rgba(255,44,68,${(a * 0.85).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(pS1.x, pS1.y, Math.max(1.8, dr * 0.28), 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(30,112,255,${(a * 0.85).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(pS2.x, pS2.y, Math.max(1.5, dr * 0.22), 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalCompositeOperation = prev;
      }
    }
  }
}

window.DEFAULT_PARAMS = DEFAULT_PARAMS;
window.SpectrumStroke = SpectrumStroke;
