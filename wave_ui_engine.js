// M:PY v9 Pure Continuous 1px Wave-Field Typography Interface (Zero Box Chrome, Zero Audio, Zero Side Stripes)
// Architecture: High-density continuous tilted 1px optical wave strings (dy=4.0px, dx=2.4px) across ONE unified canvas:
//   - Every Chinese/Latin button is sculpted purely out of 15-26 continuous flowing 1px wave lines (zero solid fill!)
//   - Idle  : Smooth bevelled wave lines arch gently over carved typography and catch directional crest light
//   - Hover : Physical elevation surge (+11.5px), scale swell (1.0->1.15x), undulating 1px wave underline, kinetic RGB glint
//   - Press : Concave inversion (-8.5px into the wave plane), scale compress (0.92x), expanding concentric ripple
//   - Click : Expanding circular wavefront sweeps the whole canvas, morphing Index Wall <-> 3D Wave Sculptures

function separableBlur(src, W, H, rad) {
  const tmp = new Float32Array(W * H), dst = new Float32Array(W * H);
  const inv = 1 / (rad * 2 + 1);
  for (let y = 0; y < H; y++) {
    const ro = y * W;
    for (let x = 0; x < W; x++) {
      let s = 0; for (let k = -rad; k <= rad; k++) s += src[ro + Core.clamp(x + k, 0, W - 1)];
      tmp[ro + x] = s * inv;
    }
  }
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) {
      let s = 0; for (let k = -rad; k <= rad; k++) s += tmp[Core.clamp(y + k, 0, H - 1) * W + x];
      dst[y * W + x] = s * inv;
    }
  }
  return dst;
}

// Bake dual-channel typography relief: crisp stroke core (for instant legibility) + smooth bevel (for continuous wave bending)
function bakeWaveWordRelief(zh, W, H, isHero = true) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#FFF';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const fontSz = Math.round(H * (isHero ? 0.68 : 0.64));
  g.font = `900 ${fontSz}px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif`;
  // Add gentle letter spacing by rendering characters slightly separated so strokes never merge!
  const chars = [...zh];
  if (chars.length === 2) {
    const dx = fontSz * 0.56;
    g.fillText(chars[0], W * 0.5 - dx, H * 0.52);
    g.fillText(chars[1], W * 0.5 + dx, H * 0.52);
  } else {
    g.fillText(zh, W * 0.5, H * 0.52);
  }
  const px = g.getImageData(0, 0, W, H).data;
  const raw = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) raw[i] = px[i * 4] / 255;

  const core = separableBlur(raw, W, H, 1);
  const bev1 = separableBlur(raw, W, H, 3);
  const bevel = separableBlur(bev1, W, H, 4);
  return { core, bevel, w: W, h: H };
}

class WaveButtonNode {
  constructor(spec) {
    this.spec = spec;
    this.relief = bakeWaveWordRelief(spec.zh, spec.hero ? 260 : 180, spec.hero ? 128 : 88, spec.hero);
    this.hover = false;
    this.pressed = false;
    this.hoverT = 0;
    this.pressT = 0;
    this.scale = 1.0;
    this.lift = 1.0;      // +1.0 idle -> +2.15 hover lift -> -1.55 concave press!
    this.vel = 0;
    this.vis = 1.0;
  }

  getRect(fr) {
    const bw = fr.w * this.spec.wFrac;
    const bh = fr.h * this.spec.hFrac;
    const cx = fr.x + fr.w * this.spec.u;
    const cy = fr.y + fr.h * this.spec.v;
    return { cx, cy, w: bw, h: bh, x0: cx - bw * 0.5, y0: cy - bh * 0.5 };
  }

  hitTest(px, py, fr) {
    if (this.vis < 0.45) return false;
    const r = this.getRect(fr);
    return px >= r.x0 && px <= r.x0 + r.w && py >= r.y0 && py <= r.y0 + r.h;
  }

  update(dt, targetVis) {
    const prevLift = this.lift;
    this.vis = Core.lerp(this.vis, targetVis, Math.min(1, dt * 6.5));
    const hGoal = (this.hover && targetVis > 0.5) ? 1 : 0;
    const pGoal = (this.pressed && targetVis > 0.5) ? 1 : 0;
    this.hoverT = Core.lerp(this.hoverT, hGoal, Math.min(1, dt * 11));
    this.pressT = Core.lerp(this.pressT, pGoal, Math.min(1, dt * 22));
    const targetScale = 1.0 + this.hoverT * 0.15 - this.pressT * 0.22;
    const targetLift = 1.0 + this.hoverT * 1.15 - this.pressT * 3.70;
    this.scale = Core.lerp(this.scale, targetScale, Math.min(1, dt * 15));
    this.lift = Core.lerp(this.lift, targetLift, Math.min(1, dt * 17));
    this.vel = Math.abs(this.lift - prevLift) / Math.max(0.008, dt);
  }
}

const INDEX_SPECS = [
  { id: 'bust',     zh: '胸像', u: 0.28, v: 0.24, wFrac: 0.36, hFrac: 0.20, hero: true,  action: 'scene' },
  { id: 'knot',     zh: '三叶', u: 0.72, v: 0.24, wFrac: 0.36, hFrac: 0.20, hero: true,  action: 'scene' },
  { id: 'nautilus', zh: '螺壳', u: 0.28, v: 0.52, wFrac: 0.36, hFrac: 0.20, hero: true,  action: 'scene' },
  { id: 'sphere',   zh: '石球', u: 0.72, v: 0.52, wFrac: 0.36, hFrac: 0.20, hero: true,  action: 'scene' },
  { id: 'poem',     zh: '波光', u: 0.22, v: 0.80, wFrac: 0.26, hFrac: 0.145, hero: false, action: 'scene' },
  { id: 'upload',   zh: '传图', u: 0.51, v: 0.80, wFrac: 0.26, hFrac: 0.145, hero: false, action: 'upload' },
  { id: 'flow',     zh: '流静', u: 0.80, v: 0.80, wFrac: 0.26, hFrac: 0.145, hero: false, action: 'toggleFlow' }
];

const NAV_SPECS = [
  { id: 'back',     zh: '目录', u: 0.15, v: 0.11, wFrac: 0.22, hFrac: 0.125, hero: false, action: 'index' },
  { id: 'wavemode', zh: '交织', u: 0.15, v: 0.89, wFrac: 0.22, hFrac: 0.125, hero: false, action: 'toggleCross' },
  { id: 'next',     zh: '下个', u: 0.85, v: 0.89, wFrac: 0.22, hFrac: 0.125, hero: false, action: 'nextScene' }
];

const SCENE_CYCLE = ['bust', 'knot', 'nautilus', 'sphere', 'poem'];
const POEM_CHARS = ['波', '光', '形', '静'];

class WaveUIApp {
  constructor(canvas, fileInput) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.fileInput = fileInput;
    const q = new URLSearchParams(location.search);
    this.testClock = q.get('testClock') === '1';

    this.scene = q.get('scene') || 'index';
    this.poemIdx = 0;
    this.flowing = true;
    this.crossed = false;
    this.uploadedImg = null;

    this.indexBtns = INDEX_SPECS.map(s => new WaveButtonNode(s));
    this.navBtns = NAV_SPECS.map(s => new WaveButtonNode(s));
    for (const b of this.indexBtns) b.vis = this.scene === 'index' ? 1 : 0;
    for (const b of this.navBtns) b.vis = this.scene === 'index' ? 0 : 1;

    this.width = 800; this.height = 720;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.frameRect = { x: 24, y: 24, w: 752, h: 672 };
    this.phase = 0;
    this.lastNow = performance.now();

    this.grid = null;
    this.sculptureCache = {};
    this.morph = { active: false, t: 1, dur: 1.05, ox: 400, oy: 360, fromScene: 'index' };
    this.ripples = [];
    this.ptr = { x: -999, y: -999, inside: false };
    this.pressedBtn = null;

    this.resize();
    this.bindEvents();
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
    const padX = Math.round(Math.max(16, this.width * 0.032));
    const padY = Math.round(Math.max(16, this.height * 0.036));
    this.frameRect = { x: padX, y: padY, w: this.width - padX * 2, h: this.height - padY * 2 };
    // High-density continuous wave string lattice with overscan so tilted waves sample upright coordinates with 0 shear!
    const dx = this.frameRect.w >= 640 ? 2.6 : 2.3;
    const dy = this.frameRect.h >= 580 ? 4.0 : 3.6;
    const tiltSlope = -0.042;
    const yPad = Math.ceil(this.frameRect.w * 0.5 * Math.abs(tiltSlope)) + 16;
    const cols = Math.floor(this.frameRect.w / dx) + 1;
    const rows = Math.floor((this.frameRect.h + yPad * 2) / dy) + 1;
    const total = cols * rows;
    this.grid = { dx, dy, tiltSlope, yPad, cols, rows, total, disp: new Float32Array(total), glow: new Float32Array(total), kin: new Float32Array(total) };
    this.sculptureCache = {};
  }

  getSculptureGrid(sceneId) {
    if (sceneId === 'index') return null;
    const key = sceneId === 'poem' ? `poem_${this.poemIdx}` : sceneId;
    if (this.sculptureCache[key]) return this.sculptureCache[key];
    const { cols, rows, total, dx, dy, tiltSlope, yPad } = this.grid, fr = this.frameRect;
    const N = 160, SF = window.SculptureFields;
    let src;
    if (sceneId === 'bust') src = SF.buildMarbleBust(N);
    else if (sceneId === 'knot') src = SF.buildTrefoilKnot(N);
    else if (sceneId === 'nautilus') src = SF.buildNautilus(N);
    else if (sceneId === 'sphere') src = SF.buildFlutedSphere(N);
    else if (sceneId === 'poem') src = SF.buildTextField(POEM_CHARS[this.poemIdx], N);
    else if (sceneId === 'upload' && this.uploadedImg) src = SF.extractImageField(this.uploadedImg, N);
    else return null;

    const side = Math.min(fr.w, fr.h) * 0.88;
    const sx0 = (fr.w - side) * 0.5, sy0 = (fr.h - side) * 0.5;
    const out = new Float32Array(total);
    for (let r = 0; r < rows; r++) {
      const yRow = -yPad + r * dy, ro = r * cols;
      for (let c = 0; c < cols; c++) {
        const px = c * dx, py = yRow + (px - fr.w * 0.5) * tiltSlope;
        const fu = (px - sx0) / side, fv = (py - sy0) / side;
        if (fu < 0 || fu > 1 || fv < 0 || fv > 1) continue;
        const x0 = Math.floor(fu * (N - 1)), x1 = Math.min(N - 1, x0 + 1), fx = fu * (N - 1) - x0;
        const y0 = Math.floor(fv * (N - 1)), y1 = Math.min(N - 1, y0 + 1), fy = fv * (N - 1) - y0;
        const v0 = Core.lerp(src[y0 * N + x0], src[y0 * N + x1], fx);
        const v1 = Core.lerp(src[y1 * N + x0], src[y1 * N + x1], fx);
        out[ro + c] = Core.lerp(v0, v1, fy);
      }
    }
    this.sculptureCache[key] = out;
    return out;
  }

  switchScene(nextScene, ox, oy) {
    this.morph = { active: true, t: 0, dur: 1.05, ox: ox ?? this.width * 0.5, oy: oy ?? this.height * 0.5, fromScene: this.scene };
    this.scene = nextScene;
    this.ripples.push({ x: this.morph.ox, y: this.morph.oy, r: 10, a: 1.0, strength: 9.5 });
    if (this.ripples.length > 5) this.ripples.shift();
  }

  handleAction(btn, px, py) {
    const a = btn.spec.action;
    if (a === 'scene') this.switchScene(btn.spec.id, px, py);
    else if (a === 'index') this.switchScene('index', px, py);
    else if (a === 'nextScene') {
      const i = SCENE_CYCLE.indexOf(this.scene);
      this.switchScene(SCENE_CYCLE[(i + 1) % SCENE_CYCLE.length], px, py);
    } else if (a === 'toggleFlow') {
      this.flowing = !this.flowing;
      this.ripples.push({ x: px, y: py, r: 8, a: 0.9, strength: 7.0 });
    } else if (a === 'toggleCross') {
      this.crossed = !this.crossed;
      this.ripples.push({ x: px, y: py, r: 8, a: 0.9, strength: 7.0 });
    } else if (a === 'upload' && this.fileInput) {
      this.fileInput.click();
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => { this.resize(); this.render(); });
    const getPos = (e) => { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const activeBtns = () => this.scene === 'index' ? this.indexBtns : this.navBtns;

    this.canvas.addEventListener('pointermove', (e) => {
      const p = getPos(e);
      this.ptr.x = p.x; this.ptr.y = p.y; this.ptr.inside = true;
      let anyH = false;
      for (const b of [...this.indexBtns, ...this.navBtns]) {
        const hit = b.hitTest(p.x, p.y, this.frameRect);
        b.hover = hit;
        if (hit) anyH = true;
      }
      this.canvas.style.cursor = anyH ? 'pointer' : 'default';
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.ptr.inside = false;
      for (const b of [...this.indexBtns, ...this.navBtns]) { b.hover = false; b.pressed = false; }
      this.pressedBtn = null;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const p = getPos(e);
      const hit = activeBtns().find(b => b.hitTest(p.x, p.y, this.frameRect));
      if (hit) {
        hit.pressed = true;
        this.pressedBtn = hit;
        this.ripples.push({ x: p.x, y: p.y, r: 6, a: 0.90, strength: 7.5 });
      } else if (this.scene === 'poem') {
        this.poemIdx = (this.poemIdx + 1) % POEM_CHARS.length;
        this.switchScene('poem', p.x, p.y);
      } else {
        this.ripples.push({ x: p.x, y: p.y, r: 6, a: 0.85, strength: 8.5 });
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.pressedBtn) return;
      const b = this.pressedBtn;
      this.pressedBtn = null;
      b.pressed = false;
      const p = getPos(e);
      if (b.hitTest(p.x, p.y, this.frameRect)) this.handleAction(b, p.x, p.y);
    });

    if (this.fileInput) {
      this.fileInput.addEventListener('change', () => {
        const f = this.fileInput.files && this.fileInput.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          const im = new Image();
          im.onload = () => { this.uploadedImg = im; delete this.sculptureCache.upload; this.switchScene('upload', this.width * 0.5, this.height * 0.5); };
          im.src = rd.result;
        };
        rd.readAsDataURL(f);
        this.fileInput.value = '';
      });
    }
    this.canvas.addEventListener('dragover', (e) => e.preventDefault());
    this.canvas.addEventListener('drop', (e) => {
      e.preventDefault();
      const f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f || !f.type.startsWith('image/')) return;
      const rd = new FileReader();
      rd.onload = () => { const im = new Image(); im.onload = () => { this.uploadedImg = im; delete this.sculptureCache.upload; this.switchScene('upload', this.width * 0.5, this.height * 0.5); }; im.src = rd.result; };
      rd.readAsDataURL(f);
    });
  }

  update(dt) {
    dt = Math.min(0.05, Math.max(0, dt));
    if (this.flowing) this.phase += dt * 1.15;
    if (this.morph.active) {
      this.morph.t = Math.min(1, this.morph.t + dt / this.morph.dur);
      if (this.morph.t >= 1) this.morph.active = false;
    }
    for (const b of this.indexBtns) b.update(dt, this.scene === 'index' ? 1 : 0);
    for (const b of this.navBtns) b.update(dt, this.scene === 'index' ? 0 : 1);
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += dt * Math.max(this.width, this.height) * 0.85;
      rp.a = Math.max(0, rp.a - dt * 0.92);
      if (rp.a <= 0.01) this.ripples.splice(i, 1);
    }
  }

  composeField() {
    const { dx, dy, tiltSlope, yPad, cols, rows, total, disp, glow, kin } = this.grid;
    const fr = this.frameRect, halfW = fr.w * 0.5;
    disp.fill(0); glow.fill(0); kin.fill(0);

    // 1. Sculpture / Scene relief (radial expanding wavefront seamlessly swaps Index <-> Sculpture)
    const toGrid = this.getSculptureGrid(this.scene);
    const fromGrid = this.morph.active ? this.getSculptureGrid(this.morph.fromScene) : null;
    if (this.morph.active) {
      const maxR = Math.hypot(fr.w, fr.h) * 1.12;
      const frontR = Core.easeInOutSine(this.morph.t) * maxR;
      const band = Math.max(76, Math.min(fr.w, fr.h) * 0.24);
      const ox = this.morph.ox - fr.x, oy = this.morph.oy - fr.y;
      for (let r = 0; r < rows; r++) {
        const yRow = -yPad + r * dy, ro = r * cols;
        for (let c = 0; c < cols; c++) {
          const i = ro + c, px = c * dx, py = yRow + (px - halfW) * tiltSlope;
          const d = Math.hypot(px - ox, py - oy);
          const u = Core.clamp((frontR - d + band * 0.5) / band, 0, 1);
          const su = u * u * (3 - 2 * u);
          const v = Core.lerp(fromGrid ? fromGrid[i] : 0, toGrid ? toGrid[i] : 0, su);
          if (v > 0.005) { disp[i] += v * 15.5; glow[i] = Math.max(glow[i], v); }
          const ring = Math.exp(-((d - frontR) ** 2) / 1400);
          if (ring > 0.02) {
            disp[i] += ring * 9.5 * Math.sin((d - frontR) * 0.16);
            glow[i] = Math.max(glow[i], ring * 0.72);
            kin[i] = Math.max(kin[i], ring * 1.1);
          }
        }
      }
    } else if (toGrid) {
      for (let i = 0; i < total; i++) {
        const v = toGrid[i];
        if (v > 0.005) { disp[i] += v * 15.5; glow[i] = Math.max(glow[i], v); }
      }
    }

    // 2. Stamp every visible Wave-Text Button using true tilted screen coordinates (0 shear, pixel-exact alignment!)
    const allBtns = [...this.indexBtns, ...this.navBtns];
    const tiltPad = Math.ceil(fr.w * 0.5 * Math.abs(tiltSlope)) + 4;
    for (const b of allBtns) {
      if (b.vis < 0.02) continue;
      const rect = b.getRect(fr);
      const sw = rect.w * b.scale, sh = rect.h * b.scale;
      const cy = rect.cy - b.hoverT * 5.0 + b.pressT * 5.5;
      const x0 = rect.cx - sw * 0.5 - fr.x, y0 = cy - sh * 0.5 - fr.y;
      const c0 = Math.max(0, Math.floor(x0 / dx)), c1 = Math.min(cols - 1, Math.ceil((x0 + sw) / dx));
      const r0 = Math.max(0, Math.floor((y0 + yPad - tiltPad) / dy));
      const r1 = Math.min(rows - 1, Math.ceil((y0 + sh + yPad + tiltPad) / dy));
      const { core, bevel, w: bw, h: bh } = b.relief;
      const amp = (b.spec.hero ? 5.2 : 4.2) * b.lift * b.vis;
      const bKin = Math.min(1.2, b.vel * 0.16 + b.hoverT * 0.25 + b.pressT * 0.55) * b.vis;

      for (let r = r0; r <= r1; r++) {
        const yRow = -yPad + r * dy, ro = r * cols;
        for (let c = c0; c <= c1; c++) {
          const px = c * dx, py = yRow + (px - halfW) * tiltSlope;
          const fy = ((py - y0) / Math.max(1, sh)) * (bh - 1);
          if (fy < 0 || fy > bh - 1) continue;
          const fx = ((px - x0) / Math.max(1, sw)) * (bw - 1);
          if (fx < 0 || fx > bw - 1) continue;
          const bi = Math.floor(fy) * bw + Math.floor(fx);
          const cor = core[bi], bev = bevel[bi];
          if (bev < 0.015 && cor < 0.015) continue;
          const idx = ro + c;
          disp[idx] += (bev * 0.55 + cor * 0.45) * amp;
          const gVal = (cor * (0.76 + b.hoverT * 0.24 - b.pressT * 0.10) + bev * (0.20 + b.hoverT * 0.16)) * b.vis;
          if (gVal > glow[idx]) glow[idx] = Math.min(1, gVal);
          if (bKin > 0.02 && bev > 0.05) kin[idx] = Math.max(kin[idx], bKin * (0.4 + 0.6 * bev));
        }
      }
    }

    // 3. Expanding coherent concentric press & click ripples bending ALL surrounding wave strings
    for (const rp of this.ripples) {
      const rx = rp.x - fr.x, ry = rp.y - fr.y;
      for (let r = 0; r < rows; r++) {
        const yRow = -yPad + r * dy, ro = r * cols;
        for (let c = 0; c < cols; c++) {
          const px = c * dx, py = yRow + (px - halfW) * tiltSlope;
          const d = Math.hypot(px - rx, py - ry);
          const band = d - rp.r;
          if (Math.abs(band) < 68) {
            const env = Math.exp(-(band * band) / 680) * rp.a;
            const i = ro + c;
            disp[i] += env * rp.strength * Math.sin(band * 0.17);
            glow[i] = Math.max(glow[i], env * 0.58);
            kin[i] = Math.max(kin[i], env * 0.95);
          }
        }
      }
    }
  }

  render() {
    this.composeField();
    const ctx = this.ctx, fr = this.frameRect;
    const { dx, dy, tiltSlope, yPad, cols, rows, disp, glow, kin } = this.grid;

    ctx.fillStyle = '#F1ECE5';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.save();
    ctx.beginPath(); ctx.rect(fr.x, fr.y, fr.w, fr.h); ctx.clip();
    ctx.fillStyle = '#131315';
    ctx.fillRect(fr.x, fr.y, fr.w, fr.h);

    const halfW = fr.w * 0.5;
    const strata = [
      { lo: -1,   hi: 0.16, lw: 0.85, al: 0.21 }, // calm obsidian wave ocean
      { lo: 0.16, hi: 0.44, lw: 0.98, al: 0.52 }, // bevel slopes & sculptural shadow midtones
      { lo: 0.44, hi: 0.74, lw: 1.12, al: 0.82 }, // idle wave-text strokes & marble body
      { lo: 0.74, hi: 9.0,  lw: 1.24, al: 0.98 }  // hovered lifted crests & marble highlights
    ];
    const ptsY = new Float32Array(cols);

    const baseShift = this.flowing ? 0.35 : 0.0;
    const renderWavePass = (chIdx, ph, rgb) => {
      const chSign = chIdx - 1; // -1 (R), 0 (G), +1 (B)
      for (let si = 0; si < strata.length; si++) {
        const st = strata[si];
        ctx.lineWidth = st.lw;
        ctx.strokeStyle = `rgba(${rgb},${st.al})`;
        ctx.beginPath();
        for (let r = 0; r < rows; r++) {
          const ro = r * cols, y0 = fr.y - yPad + r * dy;
          let inRun = false;
          for (let c = 0; c < cols; c++) {
            const i = ro + c;
            const px = fr.x + c * dx;
            const ocean = Math.sin(c * 0.055 - ph + r * 0.24) * 1.15;
            const shift = chSign * (baseShift + kin[i] * 2.1);
            const py = y0 + (c * dx - halfW) * tiltSlope + ocean - disp[i] + shift;
            ptsY[c] = py;
            const gVal = glow[i];
            const inside = (gVal >= st.lo && gVal < st.hi);
            if (inside) {
              if (!inRun) {
                if (c > 0) { ctx.moveTo(px - dx, ptsY[c - 1]); ctx.lineTo(px, py); }
                else ctx.moveTo(px, py);
                inRun = true;
              } else {
                ctx.lineTo(px, py);
              }
            } else {
              if (inRun) { ctx.lineTo(px, py); inRun = false; }
            }
          }
        }
        ctx.stroke();
      }

      // Optional crossed wave interference lattice ('交织' mode): weaves secondary tilted 1px wave family across relief!
      if (this.crossed) {
        ctx.lineWidth = 0.85;
        ctx.strokeStyle = `rgba(${rgb},0.34)`;
        ctx.beginPath();
        const stepX = 11.5;
        for (let sx = -fr.h * 0.6; sx < fr.w + fr.h * 0.6; sx += stepX) {
          let started = false;
          for (let r = 0; r < rows; r += 2) {
            const yLocal = -yPad + r * dy;
            const pxLocal = sx + yLocal * 0.48;
            if (pxLocal < -4 || pxLocal > fr.w + 4) { started = false; continue; }
            const sc = Core.clamp(Math.round(pxLocal / dx), 0, cols - 1);
            const i = r * cols + sc;
            const waveX = Math.sin(r * 0.22 - ph * 1.1 + sx * 0.03) * 1.4 - disp[i] * 0.45 + chSign * (0.4 + kin[i] * 1.6);
            const wx = fr.x + pxLocal + waveX, wy = fr.y + yLocal + (pxLocal - halfW) * tiltSlope;
            if (!started) { ctx.moveTo(wx, wy); started = true; } else ctx.lineTo(wx, wy);
          }
        }
        ctx.stroke();
      }

      // Sculpted 1px undulating optical wave underline blooming beneath hovered wave-text buttons
      ctx.lineWidth = 1.35;
      for (const b of [...this.indexBtns, ...this.navBtns]) {
        if (b.vis < 0.25 || b.hoverT < 0.03) continue;
        const rect = b.getRect(fr);
        const halfW = rect.w * b.scale * 0.38 * Core.easeOutCubic(b.hoverT);
        const uy = rect.cy + rect.h * b.scale * 0.46 - b.hoverT * 5.0 + b.pressT * 5.5 + chSign * (0.5 + b.vel * 0.15);
        const ua = Math.min(1, b.hoverT * 1.15) * b.vis * (1 - b.pressT * 0.32);
        ctx.strokeStyle = `rgba(${rgb},${(ua * 0.96).toFixed(3)})`;
        ctx.beginPath();
        const segs = 32;
        for (let s = 0; s <= segs; s++) {
          const ux = rect.cx - halfW + (s / segs) * halfW * 2;
          const wy = Math.sin(ux * 0.085 - ph * 1.8) * (1.85 - b.pressT * 0.9);
          if (s === 0) ctx.moveTo(ux, uy + wy); else ctx.lineTo(ux, uy + wy);
        }
        ctx.stroke();
      }
    };

    const anyKin = this.flowing || this.morph.active || this.ripples.length > 0 ||
      [...this.indexBtns, ...this.navBtns].some(b => b.vel > 0.05 || b.hoverT > 0.05 || b.pressT > 0.05);
    if (!anyKin) {
      renderWavePass(1, this.phase, '255,255,255');
    } else {
      const prev = ctx.globalCompositeOperation;
      ctx.globalCompositeOperation = 'lighter';
      renderWavePass(0, this.phase, '255,0,0');
      renderWavePass(1, this.phase - 0.12, '0,255,0');
      renderWavePass(2, this.phase - 0.24, '0,0,255');
      ctx.globalCompositeOperation = prev;
    }
    ctx.restore();

    const sw = 8, gap = 2, sx = fr.x + fr.w - (sw * 3 + gap * 2);
    const sy = fr.y + fr.h + Math.max(5, Math.floor((this.height - (fr.y + fr.h) - sw) * 0.5));
    ctx.fillStyle = '#0038FF'; ctx.fillRect(sx, sy, sw, sw);
    ctx.fillStyle = '#00C853'; ctx.fillRect(sx + sw + gap, sy, sw, sw);
    ctx.fillStyle = '#FF1E3C'; ctx.fillRect(sx + (sw + gap) * 2, sy, sw, sw);
  }

  exposeHooks() {
    window.__waveUI = this;
    if (this.testClock) {
      window.__clock = {
        step: (ms) => { const n = Math.max(1, Math.round(ms / 16.6667)); for (let i = 0; i < n; i++) this.update((ms / n) / 1000); this.render(); }
      };
    }
  }
}

window.WaveUIApp = WaveUIApp;
