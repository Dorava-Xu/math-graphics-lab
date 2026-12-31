// M:PY v8 1-Bit Mathematical Wave UI Engine (Zero Audio, Strict Binary 1-Bit Pixels + Kinetic RGB Transitions)
// 4 True 1-Bit Image Modes:
//   1. wave1bit     : Binary-thresholded Phase-Modulated Optical Wave Engraving (pure 0/1 pixels)
//   2. bayer1bit    : 4x4 Ordered Bayer Matrix Dither rippled by live 2D standing-wave phase
//   3. atkinson1bit : Classic 1984 Bill Atkinson 6/8 Error-Diffusion 1-Bit Engraving + wave modulation
//   4. screen1bit   : Crossed Standing-Wave Binary Bit-Screen Halftone

const BAYER4 = [
  [ 0/16,  8/16,  2/16, 10/16],
  [12/16,  4/16, 14/16,  6/16],
  [ 3/16, 11/16,  1/16,  9/16],
  [15/16,  7/16, 13/16,  5/16]
];

const BIT1_SCENES = [
  { id: 'monolith', code: '01', zh: '序', en: 'MONOLITH', glyph: '形波', kind: 'text',     sub: '1-BIT PHASE TYPOGRAPHY · 字符相位拓扑' },
  { id: 'bust',     code: '02', zh: '像', en: 'BUST',     glyph: '雕像', kind: 'bust',     sub: 'CLASSICAL MARBLE RELIEF · 古典大理石胸像' },
  { id: 'knot',     code: '03', zh: '结', en: 'KNOT',     glyph: '三叶', kind: 'knot',     sub: 'TREFOIL TOPOLOGY · 三叶结 3D 遮挡干涉' },
  { id: 'nautilus', code: '04', zh: '螺', en: 'SHELL',    glyph: '螺旋', kind: 'nautilus', sub: 'LOGARITHMIC SPIRAL · 鹦鹉螺黄金腔室' },
  { id: 'sphere',   code: '05', zh: '球', en: 'SPHERE',   glyph: '刻球', kind: 'sphere',   sub: 'FLUTED MONUMENT · 凹槽石球雕版' }
];

// Core strict 1-bit pixel bitplane synthesizer -> returns Uint8Array(W*H) strictly 0 or 1!
function synthesize1BitPlane(field, W, H, opts) {
  const { mode, waveK, phaseBeta, phase, contrast, invert, pulseX, pulseY, pulseR, pulseA, hoverX, hoverY, hoverA } = opts;
  const out = new Uint8Array(W * H);
  const k1x = Math.cos(-0.28) * waveK, k1y = Math.sin(-0.28) * waveK;
  const k2x = Math.cos(0.95) * waveK,  k2y = Math.sin(0.95) * waveK;
  const errBuf = mode === 'atkinson1bit' ? new Float32Array(W * H) : null;

  for (let y = 0; y < H; y++) {
    const ro = y * W;
    for (let x = 0; x < W; x++) {
      const idx = ro + x;
      let v = field[idx];
      v = Core.clamp((v - 0.5) * contrast + 0.5, 0, 1);

      // Local interactive cursor wave ripple (gentle organic phase perturbation right under cursor!)
      let locRipple = 0;
      if (hoverA > 0.01) {
        const hd = Math.hypot(x - hoverX, y - hoverY);
        if (hd < 48) {
          locRipple = hoverA * Math.exp(-(hd * hd) / 520) * Math.sin(hd * 0.42 - phase * 2.4) * 0.34;
        }
      }

      // Expanding 1-bit shockwave ring (pure XOR polarity flip inside thin moving ring!)
      let ringFlip = false;
      if (pulseA > 0.02) {
        const pd = Math.hypot(x - pulseX, y - pulseY);
        const band = Math.abs(pd - pulseR);
        if (band < 6.5 * pulseA) ringFlip = true;
      }

      let bit = 0;
      if (mode === 'wave1bit') {
        // Strict binary phase-modulated optical engraving lines (razor 1-bit!)
        const ph = x * k1x + y * k1y - phase + phaseBeta * (v + locRipple);
        const s = Math.sin(ph);
        // Line thickness naturally responds to luminance: brighter highlights -> crisp white ribbon, dark void -> pure 0!
        const thresh = 0.80 - v * 0.34;
        bit = (v > 0.035 && s > thresh) ? 1 : 0;
      } else if (mode === 'bayer1bit') {
        const waveMod = 0.14 * Math.sin(x * k1x * 0.7 + y * k1y * 0.7 - phase) * (v > 0.04 ? 1 : 0);
        const val = Core.clamp(v + waveMod + locRipple * 0.65, 0, 1);
        bit = val > BAYER4[y & 3][x & 3] ? 1 : 0;
      } else if (mode === 'atkinson1bit') {
        const waveMod = 0.10 * Math.sin(x * k1x * 0.65 + y * k1y * 0.65 - phase) * (v > 0.04 ? 1 : 0);
        const oldVal = Core.clamp(v + waveMod + locRipple * 0.55 + errBuf[idx], 0, 1);
        bit = oldVal >= 0.5 ? 1 : 0;
        const err = (oldVal - bit) * 0.125; // Classic Bill Atkinson 6/8 error diffusion!
        if (x + 1 < W) errBuf[idx + 1] += err;
        if (x + 2 < W) errBuf[idx + 2] += err;
        if (y + 1 < H) {
          if (x > 0) errBuf[idx + W - 1] += err;
          errBuf[idx + W] += err;
          if (x + 1 < W) errBuf[idx + W + 1] += err;
        }
        if (y + 2 < H) errBuf[idx + W * 2] += err;
      } else {
        // screen1bit: Crossed 2D standing-wave binary halftone screen!
        const w = 0.5 * (Math.cos(x * k1x + y * k1y - phase) + Math.cos(x * k2x + y * k2y - phase));
        bit = (v > 0.03 && (w + 1.95 * (v + locRipple * 0.6) - 1.02) > 0) ? 1 : 0;
      }

      if (ringFlip) bit ^= 1;
      if (invert) bit ^= 1;
      out[idx] = bit;
    }
  }
  return out;
}

// Blit 1 (pure monochrome 1-bit) or 3 (kinetic RGB temporal bitplanes) into an ImageData buffer
function blit1BitPlanes(imgData, pR, pG, pB, W, H, useRgb) {
  const d = imgData.data;
  const bgR = 13, bgG = 13, bgB = 15;
  const fgR = 244, fgG = 242, fgB = 236;
  const n = W * H;
  if (!useRgb || !pG || !pB) {
    for (let i = 0; i < n; i++) {
      const o = i << 2, on = pR[i];
      d[o] = on ? fgR : bgR;
      d[o + 1] = on ? fgG : bgG;
      d[o + 2] = on ? fgB : bgB;
      d[o + 3] = 255;
    }
    return;
  }
  for (let i = 0; i < n; i++) {
    const o = i << 2, r = pR[i], g = pG[i], b = pB[i];
    if (r === g && g === b) {
      d[o] = r ? fgR : bgR;
      d[o + 1] = r ? fgG : bgG;
      d[o + 2] = r ? fgB : bgB;
    } else {
      // Crisp 1-bit primary RGB split ONLY on moving bit edges!
      d[o] = r ? 255 : bgR;
      d[o + 1] = g ? 255 : bgG;
      d[o + 2] = b ? 255 : bgB;
    }
    d[o + 3] = 255;
  }
}

// Interactive 1-Bit Mathematical Wave-Typography Button (Hover ripple, Press squish/invert/bitcrush, Morph trigger!)
class Bit1TextButton {
  constructor(canvas, cfg, onClick) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cfg = cfg; // { code, zh, en, id }
    this.onClick = onClick;
    this.W = 128; this.H = 44; // 1-bit pixel grid resolution (scaled 2x crisp pixelated!)
    canvas.width = this.W; canvas.height = this.H;
    this.imgData = this.ctx.createImageData(this.W, this.H);

    this.hover = false;
    this.pressed = false;
    this.active = false;
    this.hoverAmt = 0;
    this.pressAmt = 0;
    this.pressPulse = 0;
    this.hx = this.W * 0.5; this.hy = this.H * 0.5;
    this.phase = Math.random() * 6;
    this.prevPlane = null;
    this.prevPlane2 = null;

    this.glyphField = this.bakeGlyphField();
    this.bindEvents();
  }

  bakeGlyphField() {
    const { W, H } = this;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#FFF';
    g.textBaseline = 'middle';
    g.font = '700 10px ui-monospace, Consolas, monospace';
    g.fillText(this.cfg.code, 7, 13);
    g.font = '900 19px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText(this.cfg.zh, 7, 30);
    g.font = '800 11px ui-monospace, Consolas, monospace';
    g.fillText(this.cfg.en, 34, 24);
    const data = g.getImageData(0, 0, W, H).data;
    const raw = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) raw[i] = data[i * 4] / 255;
    // Soft 1-pixel sculptural bevel so wave phase bends gracefully around stroke edges!
    const out = new Float32Array(W * H);
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        out[i] = raw[i] * 0.58 + (raw[i - 1] + raw[i + 1] + raw[i - W] + raw[i + W]) * 0.105;
      }
    }
    return out;
  }

  bindEvents() {
    const toLocal = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / Math.max(1, r.width)) * this.W, y: ((e.clientY - r.top) / Math.max(1, r.height)) * this.H };
    };
    this.canvas.addEventListener('pointerenter', (e) => { this.hover = true; const p = toLocal(e); this.hx = p.x; this.hy = p.y; });
    this.canvas.addEventListener('pointermove', (e) => { this.hover = true; const p = toLocal(e); this.hx = p.x; this.hy = p.y; });
    this.canvas.addEventListener('pointerleave', () => { this.hover = false; this.pressed = false; });
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.pressed = true;
      this.pressPulse = 1.0;
      const p = toLocal(e); this.hx = p.x; this.hy = p.y;
    });
    this.canvas.addEventListener('pointerup', () => {
      if (this.pressed) { this.pressed = false; if (this.onClick) this.onClick(this.cfg, this.hx / this.W, this.hy / this.H); }
    });
    window.addEventListener('pointerup', () => { this.pressed = false; });
  }

  updateAndRender(dt, globalOpts) {
    const { W, H } = this;
    this.hoverAmt = Core.lerp(this.hoverAmt, this.hover ? 1 : 0, Math.min(1, dt * 11));
    this.pressAmt = Core.lerp(this.pressAmt, this.pressed ? 1 : 0, Math.min(1, dt * 18));
    this.pressPulse = Math.max(0, this.pressPulse - dt * 2.4);
    this.phase += dt * (1.2 + this.hoverAmt * 5.2 + this.pressAmt * 8.0);

    const plane = new Uint8Array(W * H);
    const inv = (this.active ? 1 : 0) ^ (this.pressed ? 1 : 0) ^ (globalOpts.invert ? 1 : 0);
    // Spring vertical affine compression & horizontal stretch on press (tactile rubbery 1-bit punch!)
    const sy = 1 + this.pressAmt * 0.24;
    const sx = 1 - this.pressAmt * 0.06;
    const crushStep = this.pressAmt > 0.25 ? 2 : 1; // 2x2 pixel bitcrush quantization while pressed!

    for (let y = 0; y < H; y++) {
      const ro = y * W;
      const isBorder = (y === 0 || y === H - 1);
      for (let x = 0; x < W; x++) {
        if (isBorder || x === 0 || x === W - 1) {
          plane[ro + x] = (this.active || this.hover || this.pressed) ? (1 ^ (globalOpts.invert ? 1 : 0)) : (globalOpts.invert ? 0 : 1);
          continue;
        }
        // Quantized bitcrush coordinate on press + cursor-centered wave shear on hover!
        const qx = crushStep > 1 ? (x & ~1) : x;
        const qy = crushStep > 1 ? (y & ~1) : y;
        const dx = qx - this.hx, dy = qy - this.hy;
        const dist = Math.hypot(dx, dy);
        const hWave = this.hoverAmt * Math.exp(-(dist * dist) / 420) * Math.sin(dist * 0.48 - this.phase * 1.4);
        const shearX = hWave * 2.8;
        const shearY = hWave * 1.6;

        const u = Math.round((qx - W * 0.5) * sx + W * 0.5 + shearX);
        const v = Math.round((qy - H * 0.5) * sy + H * 0.5 + shearY);
        const gVal = (u >= 0 && u < W && v >= 0 && v < H) ? this.glyphField[v * W + u] : 0;

        let bit = 0;
        if (gVal > 0.36) {
          // Inside glyph: crisp solid 1-bit core, broken by fine phase ripple at hover wave crests!
          bit = (this.hoverAmt > 0.2 && Math.sin(qx * 0.45 + qy * 0.18 - this.phase + gVal * 4.5) < -0.78) ? 0 : 1;
        } else if (this.hoverAmt > 0.04 || this.pressPulse > 0.05) {
          // Hover/press background aura: ordered 4x4 Bayer dither wave radiating cleanly from cursor!
          const aura = this.hoverAmt * Math.exp(-(dist * dist) / 980) * (0.38 + 0.24 * Math.sin(dist * 0.36 - this.phase));
          const pRing = this.pressPulse > 0.05 && Math.abs(dist - (1 - this.pressPulse) * 95) < 4.5 ? 0.85 : 0;
          const bgV = Core.clamp(gVal * 0.8 + aura + pRing, 0, 1);
          bit = bgV > BAYER4[y & 3][x & 3] ? 1 : 0;
        }
        plane[ro + x] = bit ^ inv;
      }
    }

    const kinetic = globalOpts.kineticRgb && (this.hoverAmt > 0.05 || this.pressAmt > 0.05 || this.pressPulse > 0.05);
    blit1BitPlanes(this.imgData, plane, this.prevPlane, this.prevPlane2, W, H, kinetic);
    this.ctx.putImageData(this.imgData, 0, 0);
    this.prevPlane2 = this.prevPlane;
    this.prevPlane = plane;
  }
}

class Bit1Studio {
  constructor(stageCanvas) {
    this.canvas = stageCanvas;
    this.ctx = stageCanvas.getContext('2d');
    const q = new URLSearchParams(location.search);
    this.testClock = q.get('testClock') === '1';

    this.params = {
      mode: q.get('mode') || 'wave1bit', // 'wave1bit' | 'bayer1bit' | 'atkinson1bit' | 'screen1bit'
      pixelScale: 2,                     // 1 | 2 | 3 (native 1-bit pixel crispness!)
      waveK: 0.56,                       // spatial wavenumber on logical 1-bit grid
      phaseBeta: 5.8,                    // optical phase modulation depth
      flowSpeed: 0.9,                    // live phase drift speed
      contrast: 1.18,
      invert: false,
      kineticRgb: true,                  // crisp RGB bitplanes ONLY while morphing/hovering/pulsing!
      customText: '形波'
    };

    this.gridW = 240; this.gridH = 240;
    this.canvas.width = this.gridW; this.canvas.height = this.gridH;
    this.imgData = this.ctx.createImageData(this.gridW, this.gridH);

    // Pre-bake & cache fields per grid size
    this.sceneCache = {};
    this.activeSceneId = q.get('scene') || 'monolith';
    this.fromField = new Float32Array(this.gridW * this.gridH);
    this.toField = new Float32Array(this.gridW * this.gridH);
    this.blendField = new Float32Array(this.gridW * this.gridH);
    this.uploadedImg = null;

    // Scene Morph Wavefront state
    this.morph = { active: false, t: 1, dur: 0.90, ox: 120, oy: 20 };
    this.pulse = { x: 120, y: 120, r: 0, a: 0 };
    this.hover = { x: 120, y: 120, a: 0, inside: false };
    this.phase = 0;
    this.prevPlane = null;
    this.prevPlane2 = null;
    this.buttons = [];
    this.lastNow = performance.now();

    this.setPixelScale(this.params.pixelScale, true);
    this.selectScene(this.activeSceneId, 0.5, 0.1, true);
    this.bindStageEvents();
    this.exposeHooks();

    if (!this.testClock) {
      const loop = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastNow) / 1000));
        this.lastNow = now;
        this.stepFrame(dt);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    } else {
      this.stepFrame(0.0167);
    }
  }

  setPixelScale(sc, silent = false) {
    this.params.pixelScale = sc;
    const N = sc === 1 ? 320 : (sc === 2 ? 220 : 156);
    if (N !== this.gridW || !this.imgData) {
      this.gridW = N; this.gridH = N;
      this.canvas.width = N; this.canvas.height = N;
      this.imgData = this.ctx.createImageData(N, N);
      this.sceneCache = {};
      this.fromField = new Float32Array(N * N);
      this.toField = new Float32Array(N * N);
      this.blendField = new Float32Array(N * N);
      this.prevPlane = null; this.prevPlane2 = null;
      this.toField.set(this.getSceneField(this.activeSceneId));
      this.fromField.set(this.toField);
    }
    if (!silent) this.renderStage();
  }

  getSceneField(id) {
    const N = this.gridW, SF = window.SculptureFields;
    if (id === 'upload' && this.uploadedImg) return SF.extractImageField(this.uploadedImg, N);
    if (id === 'monolith') return SF.buildTextField(this.params.customText || '形波', N);
    if (this.sceneCache[id]) return this.sceneCache[id];
    let f;
    if (id === 'bust') f = SF.buildMarbleBust(N);
    else if (id === 'knot') f = SF.buildTrefoilKnot(N);
    else if (id === 'nautilus') f = SF.buildNautilus(N);
    else if (id === 'sphere') f = SF.buildFlutedSphere(N);
    else f = SF.buildTextField('形波', N);
    this.sceneCache[id] = f;
    return f;
  }

  selectScene(id, originU = 0.5, originV = 0.15, instant = false) {
    this.activeSceneId = id;
    const nextF = this.getSceneField(id);
    if (instant) {
      this.fromField.set(nextF);
      this.toField.set(nextF);
      this.morph.active = false; this.morph.t = 1;
    } else {
      this.fromField.set(this.blendField.some(v => v > 0) ? this.blendField : this.toField);
      this.toField.set(nextF);
      this.morph = { active: true, t: 0, dur: 0.92, ox: originU * this.gridW, oy: originV * this.gridH };
      this.triggerPulse(originU * this.gridW, originV * this.gridH);
    }
    this.buttons.forEach(b => { b.active = (b.cfg.id === id); });
    if (this.onSceneChange) this.onSceneChange(id);
  }

  loadUploadedImage(imgEl) {
    this.uploadedImg = imgEl;
    delete this.sceneCache.upload;
    this.selectScene('upload', 0.5, 0.5, false);
  }

  setCustomText(str) {
    this.params.customText = (str || '形波').trim().slice(0, 6) || '形波';
    delete this.sceneCache.monolith;
    this.selectScene('monolith', 0.5, 0.5, false);
  }

  triggerPulse(gx, gy) {
    this.pulse = { x: gx != null ? gx : this.gridW * 0.5, y: gy != null ? gy : this.gridH * 0.5, r: 2, a: 1.0 };
  }

  bindStageEvents() {
    const toGrid = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / Math.max(1, r.width)) * this.gridW, y: ((e.clientY - r.top) / Math.max(1, r.height)) * this.gridH };
    };
    this.canvas.addEventListener('pointermove', (e) => {
      const p = toGrid(e);
      this.hover.x = p.x; this.hover.y = p.y; this.hover.inside = true;
    });
    this.canvas.addEventListener('pointerleave', () => { this.hover.inside = false; });
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const p = toGrid(e);
      this.triggerPulse(p.x, p.y);
    });
  }

  stepFrame(dt) {
    const p = this.params;
    this.phase += dt * p.flowSpeed * 2.2;
    this.hover.a = Core.lerp(this.hover.a, this.hover.inside ? 1 : 0, Math.min(1, dt * 8));
    if (this.pulse.a > 0.005) {
      this.pulse.r += dt * (this.gridW * 1.45);
      this.pulse.a = Math.max(0, 1 - this.pulse.r / (this.gridW * 1.35));
    }
    if (this.morph.active) {
      this.morph.t = Math.min(1, this.morph.t + dt / this.morph.dur);
      if (this.morph.t >= 1) this.morph.active = false;
    }
    this.renderStage();
    for (const btn of this.buttons) btn.updateAndRender(dt, p);
  }

  renderStage() {
    const { gridW: W, gridH: H, params: p } = this;
    const total = W * H;
    if (this.morph.active) {
      // Radial Wavefront Morph Wipe: field transforms spatially as the wave ring expands from the clicked button!
      const frontR = Core.easeInOutSine(this.morph.t) * Math.hypot(W, H) * 1.05;
      const band = Math.max(18, W * 0.16);
      const ox = this.morph.ox, oy = this.morph.oy;
      for (let y = 0; y < H; y++) {
        const ro = y * W;
        for (let x = 0; x < W; x++) {
          const d = Math.hypot(x - ox, y - oy);
          const u = Core.clamp((frontR - d + band * 0.5) / band, 0, 1);
          const su = u * u * (3 - 2 * u);
          const i = ro + x;
          // Wave interference shimmer right along the morph frontier!
          const ridge = Math.sin(u * Math.PI) * 0.28 * Math.sin(d * 0.55 - this.phase * 2.5);
          this.blendField[i] = Core.clamp(Core.lerp(this.fromField[i], this.toField[i], su) + ridge, 0, 1);
        }
      }
    } else {
      this.blendField.set(this.toField);
    }

    const plane = synthesize1BitPlane(this.blendField, W, H, {
      mode: p.mode, waveK: p.waveK, phaseBeta: p.phaseBeta, phase: this.phase,
      contrast: p.contrast, invert: p.invert,
      pulseX: this.pulse.x, pulseY: this.pulse.y, pulseR: this.pulse.r, pulseA: this.pulse.a,
      hoverX: this.hover.x, hoverY: this.hover.y, hoverA: this.hover.a
    });
    const isMoving = this.morph.active || this.pulse.a > 0.04 || this.hover.a > 0.08 || p.flowSpeed > 0.05;
    blit1BitPlanes(this.imgData, plane, this.prevPlane, this.prevPlane2, W, H, p.kineticRgb && isMoving);
    this.ctx.putImageData(this.imgData, 0, 0);
    this.prevPlane2 = this.prevPlane;
    this.prevPlane = plane;
  }

  exportPNG() {
    this.renderStage();
    const out = document.createElement('canvas');
    out.width = this.gridW * 3; out.height = this.gridH * 3;
    const g = out.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(this.canvas, 0, 0, out.width, out.height);
    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `mpy-1bit-${this.activeSceneId}-${this.params.mode}-${Date.now()}.png`;
    a.click();
  }

  exposeHooks() {
    window.__bit1 = this;
    if (this.testClock) {
      window.__clock = {
        step: (ms) => {
          const n = Math.max(1, Math.round(ms / 16.6667));
          for (let i = 0; i < n; i++) this.stepFrame((ms / n) / 1000);
        }
      };
    }
  }
}

window.BIT1_SCENES = BIT1_SCENES;
window.Bit1TextButton = Bit1TextButton;
window.Bit1Studio = Bit1Studio;
