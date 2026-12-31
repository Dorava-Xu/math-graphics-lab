// M:PY v7 Wave-Rendered Images & 3D Classical Sculptures Engine (Pure 1px Marching Squares Wave Contours)
// Algorithms:
//   1. hologram : Phase-Modulated Holographic Interference Φ = cos(k·r - φ + β·I) + α·cos(k2·r - φ + 0.6β·I) = 0
//   2. halftone : Standing-Wave Halftone Engraving C(x,y,t) + gain*(I(x,y) - bias) = 0
//   3. chladni  : Auto Edge-Extracted Boundary Huygens Coherent Point-Source Resonance Σ cos(k·r_i - φ) = 0

function smoothMin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function shadeHeightField(H, N, lx = -0.52, ly = -0.58, lz = 0.62) {
  const out = new Float32Array(N * N);
  const ll = Math.hypot(lx, ly, lz) || 1;
  lx /= ll; ly /= ll; lz /= ll;
  for (let y = 1; y < N - 1; y++) {
    const ro = y * N;
    for (let x = 1; x < N - 1; x++) {
      const h = H[ro + x];
      if (h <= 0.002) continue;
      const gx = (H[ro + x + 1] - H[ro + x - 1]) * (N * 0.24);
      const gy = (H[ro + N + x] - H[ro - N + x]) * (N * 0.24);
      const nz = 1.0, nl = Math.hypot(-gx, -gy, nz) || 1;
      const nx = -gx / nl, ny = -gy / nl, nzz = nz / nl;
      const diff = Math.max(0, nx * lx + ny * ly + nzz * lz);
      // Dramatic chiaroscuro gallery key light + subtle back-right sculptural rim light
      const rim = Math.pow(1 - Math.max(0, nzz), 2.2) * Math.max(0, nx * 0.72 - ny * 0.25) * 0.55;
      const spec = Math.pow(Math.max(0, nx * (lx * 0.6) + ny * (ly * 0.6) + nzz * 0.8), 16) * 0.22;
      const ao = Core.clamp(0.18 + h * 0.82, 0, 1);
      out[ro + x] = Core.clamp((0.10 + diff * 0.84 + rim + spec) * ao, 0, 1);
    }
  }
  return out;
}

// 1. Classical Greek/Roman Marble Bust 3D Relief Heightfield (cranium, brow, nose, cheeks, lips, neck, draped shoulders)
function buildMarbleBust(N) {
  const H = new Float32Array(N * N);
  const bump = (x, y, cx, cy, rx, ry, amp) => {
    const d2 = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    return d2 < 4 ? amp * Math.exp(-d2 * 1.45) : 0;
  };
  for (let py = 0; py < N; py++) {
    const y = (py / (N - 1)) * 2 - 1; // -1 top .. +1 bottom
    for (let px = 0; px < N; px++) {
      const x = (px / (N - 1)) * 2 - 1;
      // Head ellipsoid (slightly turned 3/4 feel via gentle x-shift of facial features)
      const hx = x / 0.30, hy = (y + 0.24) / 0.39;
      const head = Math.max(0, 1 - (hx * hx + hy * hy));
      let h = head > 0 ? Math.sqrt(head) * 0.68 : 0;

      // Tapered jawline + chin
      const jx = x / 0.23, jy = (y + 0.04) / 0.26;
      const jaw = Math.max(0, 1 - (jx * jx + jy * jy));
      if (jaw > 0) h = Math.max(h, Math.sqrt(jaw) * 0.56);

      // Classical curly hair crown volume
      const hairR = Math.hypot(x * 1.15, (y + 0.36) * 1.05);
      if (hairR < 0.36 && y < -0.14) {
        const curls = 0.045 * Math.sin(x * 34 + Math.cos(y * 28)) * Math.cos(y * 26);
        const hVol = Math.sqrt(Math.max(0, 1 - (hairR / 0.36) ** 2)) * 0.54 + curls;
        if (y < -0.34 || Math.abs(x) > 0.22) h = Math.max(h, hVol);
      }

      // Neck column
      if (y > 0.05 && y < 0.48) {
        const nw = 0.145 + (y - 0.05) * 0.12;
        const nc = 1 - (x / nw) ** 2;
        if (nc > 0) h = Math.max(h, Math.sqrt(nc) * 0.46 + bump(x, y, 0.05, 0.28, 0.04, 0.16, 0.05) + bump(x, y, -0.05, 0.28, 0.04, 0.16, 0.05));
      }

      // Draped Classical Shoulders & Chest Pedestal
      if (y > 0.26 && y < 0.90) {
        const sy = (y - 0.72) / 0.46, sx = x / 0.64;
        const sh = 1 - (sx * sx + sy * sy * 1.15);
        if (sh > 0) {
          const drape = 0.055 * Math.sin(x * 16 + y * 11) * Math.exp(-((y - 0.58) ** 2) * 8);
          h = Math.max(h, Math.sqrt(sh) * 0.58 + drape);
        }
      }

      // Sculpted Facial Anatomy (only on face interior)
      if (h > 0.12 && y > -0.44 && y < 0.18 && Math.abs(x) < 0.28) {
        h += bump(x, y, 0.0, -0.30, 0.17, 0.045, 0.07);          // brow ridge
        h -= bump(x, y, -0.10, -0.23, 0.065, 0.045, 0.11);       // left eye socket
        h -= bump(x, y, 0.10, -0.23, 0.065, 0.045, 0.11);        // right eye socket
        h += bump(x, y, -0.10, -0.23, 0.032, 0.022, 0.055);      // left eyeball/lid
        h += bump(x, y, 0.10, -0.23, 0.032, 0.022, 0.055);       // right eyeball/lid
        h += bump(x, y, 0.0, -0.14, 0.032, 0.11, 0.15);          // classical straight nose bridge
        h += bump(x, y, 0.0, -0.06, 0.045, 0.032, 0.09);         // nose tip
        h += bump(x, y, -0.14, -0.13, 0.075, 0.065, 0.075);      // left cheekbone
        h += bump(x, y, 0.14, -0.13, 0.075, 0.065, 0.075);       // right cheekbone
        h += bump(x, y, 0.0, 0.025, 0.078, 0.022, 0.065);        // upper lip
        h -= bump(x, y, 0.0, 0.042, 0.072, 0.010, 0.055);        // lip parting line
        h += bump(x, y, 0.0, 0.062, 0.068, 0.024, 0.068);        // lower lip
        h += bump(x, y, 0.0, 0.125, 0.065, 0.045, 0.085);        // sculpted chin
      }
      H[py * N + px] = Math.max(0, h);
    }
  }
  return shadeHeightField(H, N, -0.56, -0.52, 0.64);
}

// 2. 3D Depth-Buffered Trefoil Marble Knot Sculpture (p=2, q=3 true self-occluding twisted marble tube!)
function buildTrefoilKnot(N) {
  const Z = new Float32Array(N * N).fill(-999);
  const I = new Float32Array(N * N);
  const samples = 420;
  const tubeR = 0.145;
  const lx = -0.52, ly = -0.58, lz = 0.62, ll = Math.hypot(lx, ly, lz);
  const lxn = lx / ll, lyn = ly / ll, lzn = lz / ll;
  const radPx = Math.ceil(tubeR * N * 0.55);

  for (let s = 0; s < samples; s++) {
    const t = (s / samples) * Math.PI * 2;
    const cx = (Math.sin(t) + 2 * Math.sin(2 * t)) * 0.235;
    const cy = (Math.cos(t) - 2 * Math.cos(2 * t)) * 0.235;
    const cz = -Math.sin(3 * t) * 0.34;
    const gcx = (cx * 0.5 + 0.5) * (N - 1);
    const gcy = (cy * 0.5 + 0.5) * (N - 1);
    const x0 = Math.max(0, Math.floor(gcx - radPx)), x1 = Math.min(N - 1, Math.ceil(gcx + radPx));
    const y0 = Math.max(0, Math.floor(gcy - radPx)), y1 = Math.min(N - 1, Math.ceil(gcy + radPx));
    for (let py = y0; py <= y1; py++) {
      const y = (py / (N - 1)) * 2 - 1;
      const dy = y - cy;
      for (let px = x0; px <= x1; px++) {
        const x = (px / (N - 1)) * 2 - 1;
        const dx = x - cx;
        const d2 = dx * dx + dy * dy;
        if (d2 >= tubeR * tubeR) continue;
        const dz = Math.sqrt(tubeR * tubeR - d2);
        const z = cz + dz;
        const idx = py * N + px;
        if (z > Z[idx]) {
          Z[idx] = z;
          const nx = dx / tubeR, ny = dy / tubeR, nz = dz / tubeR;
          const diff = Math.max(0, nx * lxn + ny * lyn + nz * lzn);
          const rim = Math.pow(1 - nz, 2.0) * 0.38;
          const depthCue = Core.clamp(0.45 + (z + 0.45) * 0.65, 0.25, 1.0);
          I[idx] = Core.clamp((0.12 + diff * 0.85 + rim) * depthCue, 0, 1);
        }
      }
    }
  }
  return I;
}

// 3. 3D Chambered Nautilus Golden-Spiral Shell Sculpture
function buildNautilus(N) {
  const H = new Float32Array(N * N);
  for (let py = 0; py < N; py++) {
    const y = (py / (N - 1)) * 2 - 1;
    for (let px = 0; px < N; px++) {
      const x = (px / (N - 1)) * 2 - 1;
      const rx = x + 0.06, ry = y - 0.04;
      const r = Math.hypot(rx, ry);
      if (r < 0.02 || r > 0.86) continue;
      const th = Math.atan2(ry, rx); // -pi..pi
      // Logarithmic spiral turns r(a) = 0.075 * exp(0.24 * a)
      let bestH = 0;
      for (let turn = 0; turn < 3; turn++) {
        const a = th + Math.PI + turn * Math.PI * 2;
        if (a > 10.6) continue;
        const rc = 0.072 * Math.exp(0.225 * a);
        const w = rc * 0.46;
        const dr = Math.abs(r - rc);
        if (dr < w) {
          const cross = Math.sqrt(Math.max(0, 1 - (dr / w) ** 2));
          const ribs = 1 + 0.14 * Math.cos(a * 11.5);
          const val = cross * (0.28 + 0.72 * Math.min(1, rc / 0.68)) * ribs;
          if (val > bestH) bestH = val;
        }
      }
      H[py * N + px] = bestH;
    }
  }
  return shadeHeightField(H, N, -0.55, -0.55, 0.62);
}

// 4. 3D Fluted Classical Architectural Sphere Sculpture
function buildFlutedSphere(N) {
  const H = new Float32Array(N * N);
  for (let py = 0; py < N; py++) {
    const y = (py / (N - 1)) * 2 - 1;
    for (let px = 0; px < N; px++) {
      const x = (px / (N - 1)) * 2 - 1;
      const r = Math.hypot(x, y);
      if (r >= 0.78) continue;
      const sph = Math.sqrt(Math.max(0, 1 - (r / 0.78) ** 2));
      const ang = Math.atan2(y, x);
      const twist = ang + sph * 1.45;
      const flutes = 0.075 * Math.cos(twist * 14) * Math.sin((r / 0.78) * Math.PI);
      const rings = 0.038 * Math.sin(r * 24);
      H[py * N + px] = Math.max(0, sph * 0.85 + flutes + rings);
    }
  }
  return shadeHeightField(H, N, -0.58, -0.50, 0.64);
}

// 5. Embossed 3D Typographic Relief Field (any Chinese/Latin characters!)
function buildTextField(text, N) {
  const c = document.createElement('canvas');
  c.width = N; c.height = N;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, N, N);
  const str = (text || '波').trim().slice(0, 6) || '波';
  const sz = str.length === 1 ? Math.round(N * 0.72) : Math.round(N * (0.92 / Math.max(1.4, str.length * 0.62)));
  ctx.fillStyle = '#FFF';
  ctx.font = `900 ${sz}px "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, N * 0.5, N * 0.52);
  const data = ctx.getImageData(0, 0, N, N).data;
  const raw = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) raw[i] = data[i * 4] / 255;
  // 2-pass separable box blur creates smooth 3D sculpted bevel slopes for Hologram phase bending!
  const blur = (src, rad) => {
    const tmp = new Float32Array(N * N), dst = new Float32Array(N * N);
    const inv = 1 / (rad * 2 + 1);
    for (let y = 0; y < N; y++) {
      const ro = y * N;
      for (let x = 0; x < N; x++) {
        let s = 0; for (let k = -rad; k <= rad; k++) s += src[ro + Core.clamp(x + k, 0, N - 1)];
        tmp[ro + x] = s * inv;
      }
    }
    for (let x = 0; x < N; x++) {
      for (let y = 0; y < N; y++) {
        let s = 0; for (let k = -rad; k <= rad; k++) s += tmp[Core.clamp(y + k, 0, N - 1) * N + x];
        dst[y * N + x] = s * inv;
      }
    }
    return dst;
  };
  return blur(blur(raw, 2), 2);
}

// 6. Arbitrary User Image -> Luminance Field (object-fit contain, clean dark margins)
function extractImageField(imgEl, N) {
  const c = document.createElement('canvas');
  c.width = N; c.height = N;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, N, N);
  const iw = imgEl.naturalWidth || imgEl.width || N;
  const ih = imgEl.naturalHeight || imgEl.height || N;
  const scale = Math.min((N * 0.90) / iw, (N * 0.90) / ih);
  const dw = iw * scale, dh = ih * scale;
  ctx.drawImage(imgEl, (N - dw) * 0.5, (N - dh) * 0.5, dw, dh);
  const data = ctx.getImageData(0, 0, N, N).data;
  const out = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const r = data[i * 4] / 255, g = data[i * 4 + 1] / 255, b = data[i * 4 + 2] / 255, a = data[i * 4 + 3] / 255;
    out[i] = (0.2126 * r + 0.7152 * g + 0.0722 * b) * a;
  }
  return out;
}

// Auto-extract well-spaced coherent boundary emitters via Sobel edge magnitude for Chladni mode
function extractEdgeEmitters(field, N, count = 28) {
  const cands = [];
  for (let y = 2; y < N - 2; y += 2) {
    for (let x = 2; x < N - 2; x += 2) {
      const gx = field[y * N + x + 1] - field[y * N + x - 1];
      const gy = field[(y + 1) * N + x] - field[(y - 1) * N + x];
      const mag = Math.hypot(gx, gy);
      if (mag > 0.14) cands.push({ u: x / (N - 1), v: y / (N - 1), mag });
    }
  }
  cands.sort((a, b) => b.mag - a.mag);
  const picked = [];
  const minD = 0.085;
  for (const c of cands) {
    if (picked.length >= count) break;
    if (picked.every(p => Math.hypot(p.u - c.u, p.v - c.v) >= minD)) picked.push(c);
  }
  return picked;
}

const WAVE_LAB_DEFAULTS = {
  source: 'bust',       // 'bust' | 'knot' | 'nautilus' | 'sphere' | 'text' | 'upload'
  algo: 'hologram',     // 'hologram' | 'halftone' | 'chladni'
  interactMode: 'always', // 'always' (live gallery engraving) | 'reveal' (draw/hover wavefront reveal)
  waveK: 0.34,          // spatial wavenumber rad/px (0.12..0.58)
  phaseBeta: 6.4,       // optical phase modulation depth β rad (1.0..12.0)
  crossMix: 0.10,       // secondary crossed wave interference weight (0.0..1.0)
  waveAngle: -16,       // carrier wavefront angle deg (-90..90)
  flowSpeed: 0.85,      // phase drift velocity rad/s (0.0..2.8)
  rgbLag: 1.0,          // true 3-timestamp R/G/B optical lag multiplier (0.0..2.5)
  contrast: 1.15,       // image/sculpture luminance contrast (0.5..2.2)
  maskBg: true,         // keep empty void quiet dark so sculpture floats dramatically
  invertImg: false,
  textStr: '波光'
};

class WaveSculptureLab {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    const q = new URLSearchParams(location.search);
    this.testClock = q.get('testClock') === '1';
    this.params = { ...WAVE_LAB_DEFAULTS };
    if (q.get('source')) this.params.source = q.get('source');
    if (q.get('algo')) this.params.algo = q.get('algo');
    if (q.get('interact')) this.params.interactMode = q.get('interact');

    this.fieldN = 160;
    this.rawField = new Float32Array(this.fieldN * this.fieldN);
    this.emitters = [];
    this.uploadedImg = null;

    this.width = 720; this.height = 720;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.frameRect = { x: 24, y: 24, w: 672, h: 672 };
    this.elapsed = 0;
    this.phase = 0;
    this.lastNow = performance.now();

    // Trig-cached Marching Squares grid buffers (rebuilt only on resize/source/param change!)
    this.cacheDirty = true;
    this.grid = null;

    // Wavefront Reveal pulses (for 'reveal' interactive mode: draw line / click / hover!)
    this.reveals = [];
    this.drawing = false;

    this.resize();
    this.loadSource(this.params.source);
    this.bindCanvasEvents();
    this.exposeHooks();
    this.render();

    if (!this.testClock) {
      const loop = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastNow) / 1000));
        this.lastNow = now;
        this.update(dt);
        this.render();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(r.width));
    this.height = Math.max(320, Math.floor(r.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const padX = Math.round(Math.max(18, this.width * 0.04));
    const padY = Math.round(Math.max(18, this.height * 0.045));
    const side = Math.min(this.width - padX * 2, this.height - padY * 2);
    this.frameRect = { x: Math.round((this.width - side) * 0.5), y: Math.round((this.height - side) * 0.5), w: side, h: side };
    this.cacheDirty = true;
  }

  loadSource(src) {
    this.params.source = src;
    const N = this.fieldN;
    if (src === 'bust') this.rawField = buildMarbleBust(N);
    else if (src === 'knot') this.rawField = buildTrefoilKnot(N);
    else if (src === 'nautilus') this.rawField = buildNautilus(N);
    else if (src === 'sphere') this.rawField = buildFlutedSphere(N);
    else if (src === 'text') this.rawField = buildTextField(this.params.textStr, N);
    else if (src === 'upload' && this.uploadedImg) this.rawField = extractImageField(this.uploadedImg, N);
    else this.rawField = buildMarbleBust(N);
    this.emitters = extractEdgeEmitters(this.rawField, N, 28);
    this.cacheDirty = true;
    this.render();
  }

  loadUploadedImage(imgEl) {
    this.uploadedImg = imgEl;
    this.loadSource('upload');
  }

  rebuildTrigCache() {
    this.cacheDirty = false;
    const p = this.params, fr = this.frameRect, N = this.fieldN;
    const step = fr.w >= 540 ? 4.5 : 4.0;
    const cols = Math.floor(fr.w / step) + 1;
    const rows = Math.floor(fr.h / step) + 1;
    const total = cols * rows;
    const lum = new Float32Array(total);
    const c1 = new Float32Array(total), s1 = new Float32Array(total);
    const c2 = new Float32Array(total), s2 = new Float32Array(total);

    const k = p.waveK;
    const a1 = (p.waveAngle * Math.PI) / 180;
    const a2 = a1 + (68 * Math.PI) / 180;
    const k1x = Math.cos(a1) * k, k1y = Math.sin(a1) * k;
    const k2x = Math.cos(a2) * k, k2y = Math.sin(a2) * k;
    const beta = p.phaseBeta, con = p.contrast, inv = p.invertImg;
    const ems = this.emitters.map(e => ({ x: fr.x + e.u * fr.w, y: fr.y + e.v * fr.h }));

    for (let r = 0; r < rows; r++) {
      const py = fr.y + r * step, fv = Core.clamp((r * step) / Math.max(1, fr.h), 0, 1) * (N - 1);
      const y0 = Math.floor(fv), y1 = Math.min(N - 1, y0 + 1), fy = fv - y0;
      const ro = r * cols;
      for (let c = 0; c < cols; c++) {
        const px = fr.x + c * step, fu = Core.clamp((c * step) / Math.max(1, fr.w), 0, 1) * (N - 1);
        const x0 = Math.floor(fu), x1 = Math.min(N - 1, x0 + 1), fx = fu - x0;
        const v00 = this.rawField[y0 * N + x0], v10 = this.rawField[y0 * N + x1];
        const v01 = this.rawField[y1 * N + x0], v11 = this.rawField[y1 * N + x1];
        let v = Core.lerp(Core.lerp(v00, v10, fx), Core.lerp(v01, v11, fx), fy);
        if (inv) v = 1 - v;
        v = Core.clamp((v - 0.5) * con + 0.5, 0, 1);
        const idx = ro + c;
        lum[idx] = v;

        if (p.algo === 'chladni') {
          let sc = 0, ss = 0;
          const invE = 1 / Math.max(1, ems.length);
          for (let i = 0; i < ems.length; i++) {
            const d = Math.hypot(px - ems[i].x, py - ems[i].y);
            const att = 1 / (1 + 0.0055 * d);
            const kr = k * 0.52 * d;
            sc += Math.cos(kr) * att;
            ss += Math.sin(kr) * att;
          }
          c1[idx] = sc * invE; s1[idx] = ss * invE;
        } else if (p.algo === 'halftone') {
          const ph1 = px * k1x + py * k1y;
          const ph2 = px * k2x + py * k2y;
          c1[idx] = Math.cos(ph1); s1[idx] = Math.sin(ph1);
          c2[idx] = Math.cos(ph2); s2[idx] = Math.sin(ph2);
        } else {
          // hologram: local image luminance bends carrier optical phase directly!
          const ph1 = px * k1x + py * k1y + beta * v;
          const ph2 = px * k2x + py * k2y + beta * 0.62 * v;
          c1[idx] = Math.cos(ph1); s1[idx] = Math.sin(ph1);
          c2[idx] = Math.cos(ph2); s2[idx] = Math.sin(ph2);
        }
      }
    }
    this.grid = { step, cols, rows, total, lum, c1, s1, c2, s2, fld: new Float32Array(total), mask: new Float32Array(total) };
  }

  bindCanvasEvents() {
    window.addEventListener('resize', () => { this.resize(); this.render(); });
    const getP = (e) => { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || this.params.interactMode !== 'reveal') return;
      this.drawing = true;
      const p = getP(e);
      this.reveals.push({ x: p.x, y: p.y, age: 0 });
      if (this.reveals.length > 22) this.reveals.shift();
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.drawing || this.params.interactMode !== 'reveal') return;
      const p = getP(e);
      const last = this.reveals[this.reveals.length - 1];
      if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 24) {
        this.reveals.push({ x: p.x, y: p.y, age: 0 });
        if (this.reveals.length > 22) this.reveals.shift();
      }
    });
    window.addEventListener('pointerup', () => { this.drawing = false; });
    window.addEventListener('blur', () => { this.drawing = false; });
  }

  update(dt) {
    dt = Math.min(0.05, Math.max(0, dt));
    this.elapsed += dt;
    this.phase += dt * this.params.flowSpeed;
    for (let i = this.reveals.length - 1; i >= 0; i--) {
      this.reveals[i].age += dt;
      if (this.reveals[i].age > 8.2) this.reveals.splice(i, 1);
    }
  }

  render() {
    if (this.cacheDirty || !this.grid) this.rebuildTrigCache();
    const ctx = this.ctx, fr = this.frameRect, p = this.params, g = this.grid;
    ctx.fillStyle = '#F1ECE5';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.beginPath(); ctx.rect(fr.x, fr.y, fr.w, fr.h); ctx.clip();
    ctx.fillStyle = '#131315';
    ctx.fillRect(fr.x, fr.y, fr.w, fr.h);

    const { step, cols, rows, total, lum, c1, s1, c2, s2, fld, mask } = g;
    const isReveal = p.interactMode === 'reveal';
    // Build spatial visibility mask (1.0 everywhere in alwaysOn, or expanding Gaussian wavefront in reveal!)
    if (!isReveal) {
      for (let i = 0; i < total; i++) mask[i] = p.maskBg && p.algo !== 'chladni' ? (lum[i] > 0.03 ? 1.0 : 0.02) : 1.0;
    } else {
      mask.fill(0);
      if (this.reveals.length) {
        for (const rv of this.reveals) {
          const grow = Core.easeOutCubic(Core.clamp(rv.age / 1.4, 0, 1));
          const fade = rv.age < 4.5 ? 1.0 : Math.max(0, 1 - Core.easeInOutSine((rv.age - 4.5) / 3.5));
          const rad = 28 + 155 * grow;
          const inv2s2 = 0.5 / Math.max(100, (rad * 0.62) ** 2);
          for (let r = 0; r < rows; r++) {
            const py = fr.y + r * step, ro = r * cols;
            for (let c = 0; c < cols; c++) {
              const d2 = ((fr.x + c * step) - rv.x) ** 2 + (py - rv.y) ** 2;
              const v = Math.exp(-d2 * inv2s2) * fade;
              if (v > mask[ro + c]) mask[ro + c] = v;
            }
          }
        }
        if (p.maskBg && p.algo !== 'chladni') {
          for (let i = 0; i < total; i++) if (lum[i] <= 0.03) mask[i] *= 0.16;
        }
      }
    }

    const levels = p.algo === 'halftone' ? [-0.12, 0.28, 0.68] : [0.0];
    const cm = p.crossMix;
    const renderChannel = (ph, rgb) => {
      const cp = Math.cos(ph), sp = Math.sin(ph);
      if (p.algo === 'chladni') {
        for (let i = 0; i < total; i++) fld[i] = c1[i] * cp + s1[i] * sp;
      } else if (p.algo === 'halftone') {
        for (let i = 0; i < total; i++) {
          const wave = 0.66 * (c1[i] * cp + s1[i] * sp) + 0.34 * (c2[i] * cp + s2[i] * sp);
          fld[i] = wave + 1.68 * lum[i] - 0.72;
        }
      } else {
        for (let i = 0; i < total; i++) {
          fld[i] = (c1[i] * cp + s1[i] * sp) + cm * (c2[i] * cp + s2[i] * sp);
        }
      }

      const traceBand = (loM, hiM, lw, alpha) => {
        ctx.lineWidth = lw;
        ctx.strokeStyle = `rgba(${rgb},${alpha})`;
        ctx.beginPath();
        for (const lv of levels) {
          for (let r = 0; r < rows - 1; r++) {
            const r0 = r * cols, r1 = r0 + cols, cy = fr.y + r * step;
            for (let c = 0; c < cols - 1; c++) {
              const wm = mask[r0 + c];
              if (wm < loM || wm >= hiM) continue;
              const v0 = fld[r0 + c] - lv, v1 = fld[r0 + c + 1] - lv, v2 = fld[r1 + c + 1] - lv, v3 = fld[r1 + c] - lv;
              const b0 = v0 >= 0 ? 1 : 0, b1 = v1 >= 0 ? 1 : 0, b2 = v2 >= 0 ? 1 : 0, b3 = v3 >= 0 ? 1 : 0;
              const m = b0 | (b1 << 1) | (b2 << 2) | (b3 << 3);
              if (m === 0 || m === 15) continue;
              const cx = fr.x + c * step, pts = [];
              if (b0 !== b1) pts.push([cx + (v0 / (v0 - v1)) * step, cy]);
              if (b1 !== b2) pts.push([cx + step, cy + (v1 / (v1 - v2)) * step]);
              if (b2 !== b3) pts.push([cx + (v3 / (v3 - v2)) * step, cy + step]);
              if (b3 !== b0) pts.push([cx, cy + (v0 / (v0 - v3)) * step]);
              if (pts.length >= 2) { ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); }
            }
          }
        }
        ctx.stroke();
      };
      traceBand(0.45, 9, 1.0, '0.92');
      traceBand(0.08, 0.45, 0.82, '0.28');
    };

    // Real optical phase lag Δφ = flowSpeed * Δt (auto-converges to pure white when flowSpeed=0 or rgbLag=0!)
    const dPhi = Math.min(0.42, p.flowSpeed * 0.16 * p.rgbLag);
    if (dPhi < 0.015) {
      renderChannel(this.phase, '255,255,255');
    } else {
      const prev = ctx.globalCompositeOperation;
      ctx.globalCompositeOperation = 'lighter';
      renderChannel(this.phase, '255,0,0');
      renderChannel(this.phase - dPhi, '0,255,0');
      renderChannel(this.phase - dPhi * 2, '0,0,255');
      ctx.globalCompositeOperation = prev;
    }
    ctx.restore();

    // Signature M:PY 3-square corner badge
    const sw = 8, gap = 2, sx = fr.x + fr.w - (sw * 3 + gap * 2);
    const sy = fr.y + fr.h + Math.max(5, Math.floor((this.height - (fr.y + fr.h) - sw) * 0.5));
    ctx.fillStyle = '#0038FF'; ctx.fillRect(sx, sy, sw, sw);
    ctx.fillStyle = '#00C853'; ctx.fillRect(sx + sw + gap, sy, sw, sw);
    ctx.fillStyle = '#FF1E3C'; ctx.fillRect(sx + (sw + gap) * 2, sy, sw, sw);
  }

  exportPNG() {
    this.render();
    const a = document.createElement('a');
    a.href = this.canvas.toDataURL('image/png');
    a.download = `mpy-wave-${this.params.source}-${this.params.algo}-${Date.now()}.png`;
    a.click();
  }

  exposeHooks() {
    window.__waveLab = this;
    if (this.testClock) {
      window.__clock = {
        step: (ms) => { const n = Math.max(1, Math.round(ms / 16.6667)); for (let i = 0; i < n; i++) this.update((ms / n) / 1000); this.render(); }
      };
    }
  }
}

window.WAVE_LAB_DEFAULTS = WAVE_LAB_DEFAULTS;
window.WaveSculptureLab = WaveSculptureLab;
window.SculptureFields = { buildMarbleBust, buildTrefoilKnot, buildNautilus, buildFlutedSphere, buildTextField, extractImageField };
