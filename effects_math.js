// M:PY v4 Pure-Math Digital Art Effects:
// 1. FourierStroke: Palindrome-folded Complex DFT Epicycle Harmonics with real t/t-dt/t-2dt lag & harmonic collapse
// 2. WaveStroke + renderWaveField: Multi-stroke Coherent Scalar Wave + Marching Squares Φ=0 Nodal Interference

class FourierStroke {
  constructor(frameRect, seed, params) {
    this.style = 'fourier';
    this.params = params;
    this.rawNormPts = [];
    this.pts = [];
    this.finished = false;
    this.elapsed = 0;
    this.upAt = null;
    this.fr = frameRect;
    this.dc = { x: 0, y: 0 };
    this.harmonics = []; // sorted by descending amplitude: { freq, amp, phase }
    this.isClosed = false;
    this.maxSweepTheta = Math.PI;
    this.curveCacheK = -1;
    this.curveCache = [];
    this.meanVel = 0;
    this.impactWindow = false;
  }

  get upAge() { return this.finished ? Math.max(0, this.elapsed - this.upAt) : 0; }

  syncFrame(fr) {
    this.fr = fr;
    // Preserve exact user vertices (zero Chaikin corner-cutting!)
    this.pts = this.rawNormPts.map(p => ({ x: fr.x + p.u * fr.w, y: fr.y + p.v * fr.h }));
    if (this.finished && this.pts.length >= 2) this.computeDFT();
  }

  addPoint(x, y) {
    const u = Core.clamp((x - this.fr.x) / Math.max(1, this.fr.w), 0, 1);
    const v = Core.clamp((y - this.fr.y) / Math.max(1, this.fr.h), 0, 1);
    const prev = this.rawNormPts[this.rawNormPts.length - 1];
    if (!prev || Math.hypot((u - prev.u) * this.fr.w, (v - prev.v) * this.fr.h) >= 3) {
      this.rawNormPts.push({ u, v });
      this.syncFrame(this.fr);
    }
  }

  finish() {
    this.finished = true;
    this.upAt = this.elapsed;
    if (this.pts.length >= 2) this.computeDFT();
  }

  resampleArcLen(src, M) {
    const cum = [0];
    for (let i = 1; i < src.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(src[i].x - src[i - 1].x, src[i].y - src[i - 1].y));
    }
    const total = cum[cum.length - 1] || 1;
    const out = [];
    for (let k = 0; k < M; k++) {
      const target = (k / (M - 1)) * total;
      let j = 0;
      while (j < cum.length - 2 && cum[j + 1] < target) j++;
      const seg = Math.max(1e-6, cum[j + 1] - cum[j]);
      const f = (target - cum[j]) / seg;
      out.push({ x: Core.lerp(src[j].x, src[j + 1].x, f), y: Core.lerp(src[j].y, src[j + 1].y, f) });
    }
    return { pts: out, totalLen: total };
  }

  // Exact uniform arc-length Complex DFT (auto closed-loop or palindrome-folded open path, zero Nyquist double-count)
  computeDFT() {
    const raw = this.pts;
    const endGap = Math.hypot(raw[0].x - raw[raw.length - 1].x, raw[0].y - raw[raw.length - 1].y);
    const { pts: s64, totalLen } = this.resampleArcLen(raw, 64);
    this.isClosed = totalLen > 120 && endGap < 36;
    let loop;
    if (this.isClosed) {
      const { pts: s96 } = this.resampleArcLen(raw, 96);
      loop = s96.slice(0, 95);
      this.maxSweepTheta = Math.PI * 2;
    } else {
      loop = s64.slice();
      for (let i = s64.length - 2; i >= 1; i--) loop.push(s64[i]);
      this.maxSweepTheta = Math.PI;
    }
    const N = loop.length;
    const coeffs = [];
    const kMin = -Math.floor((N - 1) / 2), kMax = Math.floor(N / 2);
    for (let k = kMin; k <= kMax; k++) {
      let re = 0, im = 0;
      const wBase = (-2 * Math.PI * k) / N;
      for (let n = 0; n < N; n++) {
        const ang = wBase * n;
        const c = Math.cos(ang), s = Math.sin(ang);
        re += loop[n].x * c - loop[n].y * s;
        im += loop[n].x * s + loop[n].y * c;
      }
      re /= N; im /= N;
      if (k === 0) this.dc = { x: re, y: im };
      else coeffs.push({ freq: k, amp: Math.hypot(re, im), phase: Math.atan2(im, re) });
    }
    coeffs.sort((a, b) => b.amp - a.amp);
    this.harmonics = coeffs;
    this.curveCacheK = -1;
    this.curveCache = [];
  }

  update(dt) {
    this.elapsed += dt;
    if (!this.finished) { this.meanVel = 0.85; return true; }
    this.meanVel = this.upAge < 3.0 ? Math.sin(Core.clamp(this.upAge / 3.0, 0, 1) * Math.PI) : 0;
    return this.upAge < this.params.life;
  }

  ensureCurveCache(K) {
    if (this.curveCacheK === K && this.curveCache.length) return;
    const M = 220;
    const out = new Array(M + 1);
    for (let s = 0; s <= M; s++) {
      const th = (s / M) * this.maxSweepTheta;
      let px = this.dc.x, py = this.dc.y;
      for (let i = 0; i < K; i++) {
        const h = this.harmonics[i];
        const ang = h.freq * th + h.phase;
        px += h.amp * Math.cos(ang);
        py += h.amp * Math.sin(ang);
      }
      out[s] = { x: px, y: py };
    }
    this.curveCache = out;
    this.curveCacheK = K;
  }

  // Evaluate exact full-scale (1.0 * h.amp) epicycle chain at timestamp tau — ZERO radial shrinking or path drift!
  evalState(tau, K) {
    const p = this.params, life = p.life;
    const sweepDur = Math.max(0.8, 3.60 / Math.max(0.25, p.speed * p.fourierSpeed));
    const tn = Core.clamp(tau / sweepDur, 0, 1);
    const u = tn * tn * tn * (tn * (tn * 6 - 15) + 10); // C2 quintic smootherstep
    const rigIn = Core.easeOutCubic(Core.clamp(tau / Math.max(0.25, 0.65 / p.speed), 0, 1));
    const fadeStart = life * 0.58;
    const fadeDur = Math.max(1.2, life - fadeStart - 0.15);
    const fadeT = tau < fadeStart ? 0 : Core.clamp((tau - fadeStart) / fadeDur, 0, 1);
    const alpha = 1 - Core.easeInOutSine(fadeT);
    const theta = u * this.maxSweepTheta;
    let x = this.dc.x, y = this.dc.y;
    const nodes = [{ x, y, r: 0 }];
    for (let i = 0; i < K; i++) {
      const h = this.harmonics[i];
      const ang = h.freq * theta + h.phase;
      nodes[i].r = h.amp;
      x += h.amp * Math.cos(ang);
      y += h.amp * Math.sin(ang);
      nodes.push({ x, y, r: 0 });
    }
    return { nodes, tip: { x, y }, u, theta, alpha, rigIn };
  }

  traceCurve(ctx, st, K) {
    if (st.u <= 0.002) return;
    this.ensureCurveCache(K);
    const pts = this.curveCache, M = pts.length - 1;
    const endIdx = Math.floor(st.u * M);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let s = 1; s <= endIdx; s++) ctx.lineTo(pts[s].x, pts[s].y);
    ctx.lineTo(st.tip.x, st.tip.y);
    ctx.stroke();
  }

  render(ctx) {
    if (this.pts.length < 2) return;
    if (!this.finished || !this.harmonics.length) {
      ctx.strokeStyle = 'rgba(242,238,230,0.78)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(this.pts[0].x, this.pts[0].y);
      for (let i = 1; i < this.pts.length; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      ctx.stroke();
      return;
    }
    const p = this.params, t = this.upAge;
    const K = Math.min(this.harmonics.length, Math.max(4, Math.round(p.fourierHarmonics)));
    let velScale = 28;
    for (let i = 0; i < Math.min(4, K); i++) {
      velScale = Math.max(velScale, this.harmonics[i].amp * Math.abs(this.harmonics[i].freq));
    }
    // True constant per-stroke shutter Δt normalized by dominant angular velocity |freq|*amp (~2.6-3.2px R-B split on lines & spirals alike!)
    const dtLag = (p.fourierLagMs / 1000) * p.rgbLag * (4.6 / velScale) * ((Math.PI * 2) / this.maxSweepTheta);
    const sR = this.evalState(t, K);
    if (sR.alpha <= 0.008) return;
    const sG = this.evalState(Math.max(0, t - dtLag), K);
    const sB = this.evalState(Math.max(0, t - dtLag * 2), K);
    const sep = Math.hypot(sR.tip.x - sB.tip.x, sR.tip.y - sB.tip.y) +
                (sR.nodes.length > 2 ? Math.hypot(sR.nodes[1].x - sB.nodes[1].x, sR.nodes[1].y - sB.nodes[1].y) : 0);

    // Subtle memory of original user stroke fading smoothly as the epicycle faithfully re-traces over it
    const spineA = Math.max(0, 0.56 * (1 - Core.easeInOutSine(t / 1.9))) * sR.alpha;
    if (spineA > 0.01) {
      ctx.strokeStyle = `rgba(218,215,208,${spineA.toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(this.pts[0].x, this.pts[0].y);
      for (let i = 1; i < this.pts.length; i++) ctx.lineTo(this.pts[i].x, this.pts[i].y);
      ctx.stroke();
    }

    const drawRig = (st, colRing, colArm, colTrace) => {
      if (st.alpha <= 0.008) return;
      // 1. Nested Epicycle Orbit Circles (draw legible rings r >= 1.8px; micro-harmonics still sum accurately into tip!)
      if (p.fourierRingOpacity > 0.02 && st.rigIn > 0.01) {
        ctx.strokeStyle = colRing;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        for (let i = 0; i < st.nodes.length - 1; i++) {
          const n = st.nodes[i];
          if (n.r < 1.8) continue;
          ctx.moveTo(n.x + n.r, n.y);
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        }
        ctx.stroke();
      }
      // 2. Mechanical Radius Arms + Pivot Ticks
      if (p.fourierShowArms && st.nodes.length >= 2 && st.rigIn > 0.01) {
        ctx.strokeStyle = colArm;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(st.nodes[0].x, st.nodes[0].y);
        for (let i = 1; i < st.nodes.length - 1; i++) {
          if (st.nodes[i - 1].r >= 0.6) ctx.lineTo(st.nodes[i].x, st.nodes[i].y);
        }
        ctx.lineTo(st.tip.x, st.tip.y);
        ctx.stroke();
        ctx.fillStyle = colArm;
        for (let i = 0; i < st.nodes.length - 1; i++) {
          if (st.nodes[i].r < 3.5) continue;
          ctx.beginPath();
          ctx.arc(st.nodes[i].x, st.nodes[i].y, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // 3. Reconstructed Fourier Curve (exact 1:1 path cache, zero drift!) + Crisp Tip Dot
      ctx.strokeStyle = colTrace;
      ctx.lineWidth = 1.35;
      this.traceCurve(ctx, st, K);
      ctx.fillStyle = colTrace;
      ctx.beginPath();
      ctx.arc(st.tip.x, st.tip.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    };

    const a = sR.alpha, ri = sR.rigIn, ro = p.fourierRingOpacity;
    // Pure orthogonal additive R+G+B strictly conserves linear luminance Y_lin (0.2126+0.7152+0.0722 = 1.0) -> ZERO merge drop!
    if (sep < 0.04) {
      drawRig(
        sR,
        `rgba(255,255,255,${(a * ri * ro * 0.70).toFixed(3)})`,
        `rgba(255,255,255,${(a * ri * 0.78).toFixed(3)})`,
        `rgba(255,255,255,${(a * 0.94).toFixed(3)})`
      );
    } else {
      const prev = ctx.globalCompositeOperation;
      ctx.globalCompositeOperation = 'lighter';
      const passes = [
        { st: sR, rgb: '255,0,0' },
        { st: sG, rgb: '0,255,0' },
        { st: sB, rgb: '0,0,255' }
      ];
      for (const ch of passes) {
        drawRig(
          ch.st,
          `rgba(${ch.rgb},${(ch.st.alpha * ch.st.rigIn * ro * 0.70).toFixed(3)})`,
          `rgba(${ch.rgb},${(ch.st.alpha * ch.st.rigIn * 0.78).toFixed(3)})`,
          `rgba(${ch.rgb},${(ch.st.alpha * 0.94).toFixed(3)})`
        );
      }
      ctx.globalCompositeOperation = prev;
    }
  }
}

class WaveStroke {
  constructor(frameRect, seed, params) {
    this.style = 'wave';
    this.params = params;
    this.rawNormPts = [];
    this.pts = [];
    this.emitters = [];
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
    this.rebuildEmitters();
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
    this.rebuildEmitters();
  }

  rebuildEmitters() {
    this.emitters = [];
    if (this.pts.length < 2) return;
    const M = Math.max(2, Math.min(12, Math.round(this.params.waveSources)));
    for (let i = 0; i < M; i++) {
      const f = M === 1 ? 0.5 : i / (M - 1);
      const idx = f * (this.pts.length - 1);
      const i0 = Math.floor(idx), i1 = Math.min(this.pts.length - 1, i0 + 1), t = idx - i0;
      this.emitters.push({
        x: Core.lerp(this.pts[i0].x, this.pts[i1].x, t),
        y: Core.lerp(this.pts[i0].y, this.pts[i1].y, t)
      });
    }
  }

  update(dt) {
    this.elapsed += dt;
    if (!this.finished) { this.meanVel = 0.85; return true; }
    this.meanVel = this.upAge < 3.15 ? Math.sin(Core.clamp(this.upAge / 3.15, 0, 1) * Math.PI) : 0;
    return this.upAge < this.params.life;
  }

  evalEnvelope(tau) {
    const p = this.params, life = p.life;
    if (!this.finished) {
      return { alpha: Core.clamp(0.45 + this.elapsed * 1.4, 0, 0.92), reach: 22, phi: 0 };
    }
    const rise = Core.easeOutCubic(Core.clamp(tau / Math.max(0.25, 0.85 / p.speed), 0, 1));
    const fadeStart = life * 0.56;
    const fadeDur = Math.max(1.2, life - fadeStart - 0.15);
    const fadeT = tau < fadeStart ? 0 : Core.clamp((tau - fadeStart) / fadeDur, 0, 1);
    const fade = 1 - Core.easeInOutSine(fadeT);
    const grow = Core.easeOutCubic(Core.clamp(tau / Math.max(0.35, 1.85 / p.speed), 0, 1));
    const reach = Core.lerp(22, p.reach * 1.38, grow) * (1 - 0.22 * fadeT);
    const phaseDur = Math.max(0.8, 3.55 / Math.max(0.25, p.speed));
    const tn = Core.clamp(tau / phaseDur, 0, 1);
    const u = tn * tn * tn * (tn * (tn * 6 - 15) + 10);
    const phi = 3.8 * p.wavePhaseSpeed * u;
    return { alpha: rise * fade, reach, phi };
  }

  // Fallback per-stroke spine draw when drawing live (actual field is rendered jointly by WaveFieldRenderer)
  render() {}
}

class WaveFieldRenderer {
  render(ctx, strokes, fr, params) {
    if (!strokes.length) return;
    // Draw live drawing spine + subtle coherent emitter ticks
    for (const s of strokes) {
      if (s.pts.length < 2) continue;
      const t = s.finished ? s.upAge : 0;
      const env = s.evalEnvelope(t);
      const spineA = s.finished ? Math.max(0, 0.56 * (1 - Core.easeInOutSine(t / 2.1))) : 0.78;
      if (spineA > 0.01) {
        ctx.strokeStyle = `rgba(242,238,230,${spineA.toFixed(3)})`;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(s.pts[0].x, s.pts[0].y);
        for (let i = 1; i < s.pts.length; i++) ctx.lineTo(s.pts[i].x, s.pts[i].y);
        ctx.stroke();
      }
      if (s.finished && env.alpha > 0.04) {
        ctx.fillStyle = `rgba(235,232,226,${(env.alpha * 0.45).toFixed(3)})`;
        for (const em of s.emitters) {
          ctx.beginPath(); ctx.arc(em.x, em.y, 1.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    const active = [];
    let minX = fr.x + fr.w, minY = fr.y + fr.h, maxX = fr.x, maxY = fr.y;
    const dtLag = (params.waveLagMs / 1000) * params.rgbLag;
    let maxPhiDiff = 0, peakAlpha = 0;
    for (const s of strokes) {
      if (!s.finished || s.emitters.length < 2) continue;
      const t = s.upAge;
      const eR = s.evalEnvelope(t);
      if (eR.alpha <= 0.01) continue;
      const eG = s.evalEnvelope(Math.max(0, t - dtLag));
      const eB = s.evalEnvelope(Math.max(0, t - dtLag * 2));
      maxPhiDiff = Math.max(maxPhiDiff, Math.abs(eR.phi - eB.phi));
      peakAlpha = Math.max(peakAlpha, eR.alpha);
      const pad = eR.reach * 1.95;
      for (const em of s.emitters) {
        if (em.x - pad < minX) minX = em.x - pad;
        if (em.x + pad > maxX) maxX = em.x + pad;
        if (em.y - pad < minY) minY = em.y - pad;
        if (em.y + pad > maxY) maxY = em.y + pad;
      }
      active.push({ s, eR, eG, eB });
    }
    if (!active.length) return;

    const step = 9;
    const x0 = Math.max(fr.x, Math.floor(minX / step) * step);
    const y0 = Math.max(fr.y, Math.floor(minY / step) * step);
    const x1 = Math.min(fr.x + fr.w, Math.ceil(maxX / step) * step);
    const y1 = Math.min(fr.y + fr.h, Math.ceil(maxY / step) * step);
    const cols = Math.floor((x1 - x0) / step) + 1;
    const rows = Math.floor((y1 - y0) / step) + 1;
    if (cols < 2 || rows < 2) return;

    const n = cols * rows;
    const fR = new Float32Array(n), fG = new Float32Array(n), fB = new Float32Array(n), wMap = new Float32Array(n);
    const k = params.waveK;
    const isCalm = (maxPhiDiff / Math.max(0.04, k)) < 0.05;

    // C-infinity smooth coherent superposition (zero radial cutoff seams!)
    for (const item of active) {
      const ems = item.s.emitters, invM = 1 / ems.length;
      const sigma = Math.max(16, item.eR.reach * 0.50);
      const inv2Sig2 = 0.5 / (sigma * sigma);
      const cR = Math.cos(item.eR.phi), sR = Math.sin(item.eR.phi);
      const cG = Math.cos(item.eG.phi), sG = Math.sin(item.eG.phi);
      const cB = Math.cos(item.eB.phi), sB = Math.sin(item.eB.phi);
      const aR = item.eR.alpha, aG = item.eG.alpha, aB = item.eB.alpha;

      for (let r = 0; r < rows; r++) {
        const py = y0 + r * step, rowOff = r * cols;
        for (let c = 0; c < cols; c++) {
          const px = x0 + c * step;
          let sumC = 0, sumS = 0, dMin = 1e9;
          for (let i = 0; i < ems.length; i++) {
            const d = Math.hypot(px - ems[i].x, py - ems[i].y);
            if (d < dMin) dMin = d;
            const att = 1 / (1 + 0.004 * d);
            const kr = k * d;
            sumC += Math.cos(kr) * att;
            sumS += Math.sin(kr) * att;
          }
          const env = Math.exp(-dMin * dMin * inv2Sig2);
          if (env < 0.004) continue;
          const idx = rowOff + c;
          wMap[idx] += env * aR;
          const sc = sumC * invM * env, ss = sumS * invM * env;
          fR[idx] += aR * (sc * cR + ss * sR);
          if (!isCalm) {
            fG[idx] += aG * (sc * cG + ss * sG);
            fB[idx] += aB * (sc * cB + ss * sB);
          }
        }
      }
    }

    const lvCount = Math.max(1, Math.min(3, Math.round(params.waveLevels)));
    const levels = lvCount === 1 ? [0] : (lvCount === 2 ? [-0.20, 0.20] : [-0.24, 0, 0.24]);
    const traceIso = (field, minW, maxW) => {
      ctx.beginPath();
      for (const lv of levels) {
        for (let r = 0; r < rows - 1; r++) {
          const r0 = r * cols, r1 = r0 + cols;
          const cy = y0 + r * step;
          for (let c = 0; c < cols - 1; c++) {
            const wm = 0.25 * (wMap[r0 + c] + wMap[r0 + c + 1] + wMap[r1 + c + 1] + wMap[r1 + c]);
            if (wm < minW || wm >= maxW) continue;
            const v0 = field[r0 + c] - lv;
            const v1 = field[r0 + c + 1] - lv;
            const v2 = field[r1 + c + 1] - lv;
            const v3 = field[r1 + c] - lv;
            const b0 = v0 >= 0 ? 1 : 0, b1 = v1 >= 0 ? 1 : 0, b2 = v2 >= 0 ? 1 : 0, b3 = v3 >= 0 ? 1 : 0;
            const mask = b0 | (b1 << 1) | (b2 << 2) | (b3 << 3);
            if (mask === 0 || mask === 15) continue;
            const cx = x0 + c * step;
            const pts = [];
            if (b0 !== b1) pts.push([cx + (v0 / (v0 - v1)) * step, cy]);
            if (b1 !== b2) pts.push([cx + step, cy + (v1 / (v1 - v2)) * step]);
            if (b2 !== b3) pts.push([cx + (v3 / (v3 - v2)) * step, cy + step]);
            if (b3 !== b0) pts.push([cx, cy + (v0 / (v0 - v3)) * step]);
            if (pts.length === 2) {
              ctx.moveTo(pts[0][0], pts[0][1]);
              ctx.lineTo(pts[1][0], pts[1][1]);
            } else if (pts.length === 4) {
              const vm = 0.25 * (v0 + v1 + v2 + v3);
              if ((vm >= 0) === (v0 >= 0)) {
                ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[3][0], pts[3][1]);
                ctx.moveTo(pts[1][0], pts[1][1]); ctx.lineTo(pts[2][0], pts[2][1]);
              } else {
                ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]);
                ctx.moveTo(pts[2][0], pts[2][1]); ctx.lineTo(pts[3][0], pts[3][1]);
              }
            }
          }
        }
      }
      ctx.stroke();
    };

    const baseA = Math.min(1, peakAlpha * 1.05);
    const strata = [
      { lo: 0.44, hi: 999, lw: 1.05, al: 0.92 },
      { lo: 0.25, hi: 0.44, lw: 0.98, al: 0.68 },
      { lo: 0.13, hi: 0.25, lw: 0.90, al: 0.42 },
      { lo: 0.05, hi: 0.13, lw: 0.82, al: 0.18 }
    ];
    const drawBands = (field, rgb) => {
      for (const st of strata) {
        ctx.lineWidth = st.lw;
        ctx.strokeStyle = `rgba(${rgb},${(baseA * st.al).toFixed(3)})`;
        traceIso(field, st.lo, st.hi);
      }
    };

    // Pure orthogonal linear-conserving additive RGB (0.2126+0.7152+0.0722 = 1.0) -> zero merge step!
    if (isCalm) {
      drawBands(fR, '255,255,255');
    } else {
      const prev = ctx.globalCompositeOperation;
      ctx.globalCompositeOperation = 'lighter';
      drawBands(fR, '255,0,0');
      drawBands(fG, '0,255,0');
      drawBands(fB, '0,0,255');
      ctx.globalCompositeOperation = prev;
    }
  }
}

window.FourierStroke = FourierStroke;
window.WaveStroke = WaveStroke;
window.WaveFieldRenderer = WaveFieldRenderer;
