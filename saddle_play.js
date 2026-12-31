// M:PY Saddle Play ('鞍点游戏') — 100% Pure v4 Wide-Spaced Zero-Contour Dual-Mode Topological Game
// Mode 1: 'slip' (鞍点逃生 / Saddle Slip)  — Navigate wide 34px black chambers between 1px white W(p)=0 walls; slip through live/pulled RGB saddle pinches to gather Star Cores!
// Mode 2: 'trap' (捏核围捕 / Mitosis Trap) — Drag wave nodes to MERGE cells at RGB saddles (ferry Cyan Motes to Sanctuary) & SNAP saddles shut (seal Red Rogue Motes in isolated cells)!
// Mathematical Unity: GPU shader & CPU physics evaluate the EXACT SAME coherent wave field W(p)=0 -> every white pixel IS the true physical barrier! Zero audio, 179 FPS!

const SADDLE_DEFAULTS = {
  mode: 'slip',       // 'slip' | 'trap'
  paperMode: false,
  spacingPx: 34,      // generous wide corridor spacing between 1px white contour walls (22..52 px)
  reachPx: 270,       // negative-space Gaussian fade reach px
  lineWidth: 1.05,    // crisp 1px v4 zero-contour stroke
  rgbLag: 1.15,       // electric RGB prism fringe on breathing/pinching saddles
  breathSpeed: 0.90,  // gentle oscillation speed in Mode 1 (and subtle living pulse in Mode 2)
  contrast: 1.06
};

const VS_SP = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FS_SP = `
precision highp float;
varying vec2 vUv;

uniform vec2 uRes;
uniform float uPhase, uWaveK, uReach, uLineW, uRgbLag, uPaper, uContrast, uFlash;
uniform int uCount;
uniform vec4 uNodes[10];   // (xPx, yPx, amp, phaseOff)
uniform vec4 uNodeAux[10]; // (spinCharge m, 0, 0, 0)

void evalField(vec2 pPx, out vec2 Z, out vec2 gRe, out vec2 gIm, out float envAlpha) {
  float fRe = 0.0, fIm = 0.0, wSum = 0.0001, envMax = 0.0;
  vec2 fgRe = vec2(0.0), fgIm = vec2(0.0);
  float inv2Sig2 = 0.5 / max(2400.0, uReach * uReach * 0.44);

  for (int i = 0; i < 10; i++) {
    if (i >= uCount) break;
    vec4 nd = uNodes[i];
    if (abs(nd.z) < 0.005) continue;
    vec2 dv = pPx - nd.xy;
    float d2 = dot(dv, dv);
    float d = sqrt(d2) + 0.001;
    envMax = max(envMax, exp(-d2 * inv2Sig2));
    vec2 dir = dv / d;
    vec2 tanv = vec2(-dir.y, dir.x);
    float att = nd.z / (1.0 + 0.0024 * d);
    float spin = uNodeAux[i].x;
    float ang = uWaveK * d + nd.w + (abs(spin) > 0.01 ? spin * atan(dv.y, dv.x) : 0.0);
    float c = cos(ang), s = sin(ang);
    vec2 gAng = uWaveK * dir + (abs(spin) > 0.01 ? (spin / max(12.0, d)) * tanv : vec2(0.0));
    fRe += att * c; fIm += att * s;
    fgRe += (-att * s) * gAng;
    fgIm += ( att * c) * gAng;
    wSum += abs(nd.z);
  }
  float invN = 1.0 / max(0.85, sqrt(wSum));
  Z = vec2(fRe, fIm) * invN;
  gRe = fgRe * invN; gIm = fgIm * invN;
  envAlpha = clamp(pow(envMax, 0.65) * 1.15, 0.0, 1.0);
}

float evalCh(vec2 Z, vec2 gRe, vec2 gIm, float ph, float hw) {
  float cp = cos(ph), sp = sin(ph);
  float w = Z.x * cp + Z.y * sp;
  float grad = max(0.015, length(gRe * cp + gIm * sp));
  return 1.0 - smoothstep(max(0.0, hw - 0.55), hw + 0.55, abs(w) / grad);
}

void main() {
  vec2 pPx = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec2 Z, gRe, gIm;
  float envAlpha;
  evalField(pPx, Z, gRe, gIm, envAlpha);

  float hw = (uLineW * (0.82 + 0.25 * envAlpha)) * 0.5;
  float alpha = envAlpha * 0.95;
  float dPhi = min(0.48, (0.145 + uFlash * 0.28) * uRgbLag);

  vec3 cov = (dPhi < 0.008) ? vec3(evalCh(Z, gRe, gIm, uPhase, hw) * alpha)
    : vec3(evalCh(Z, gRe, gIm, uPhase, hw), evalCh(Z, gRe, gIm, uPhase - dPhi, hw), evalCh(Z, gRe, gIm, uPhase - dPhi * 2.0, hw)) * alpha;

  vec3 col;
  if (uPaper > 0.5) {
    vec3 paper = vec3(0.945, 0.925, 0.898);
    vec3 sub = cov.r * vec3(0.08, 0.72, 0.78) + cov.g * vec3(0.76, 0.12, 0.58) + cov.b * vec3(0.78, 0.58, 0.05);
    col = clamp(paper - sub * 0.62, vec3(0.07), paper);
  } else {
    col = clamp(vec3(0.059, 0.059, 0.067) + cov * 0.96, 0.0, 1.0);
  }
  gl_FragColor = vec4(clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0), 1.0);
}
`;

// Mode 1: 4 Progressive Stages of 'Saddle Slip' (鞍点逃生 — slip through opening RGB saddle pinches!)
const SLIP_LEVELS = [
  { name: 'S1 · 双核破壁', hint: 'WASD/方向键（或按住空白处）在黑色通道游动，拖白点或等呼吸裂开 RGB 马鞍口穿环吃掉 3 颗星核',
    spacing: 36, breathAmp: 0.24, phaseOsc: 0.85,
    nodes: [{ dx: -0.20, dy: 0.00, amp: 1.35, ph: 0.0, spin: 0, ox: 0.07, oy: 0.02, sp: 0.9 },
            { dx:  0.20, dy: 0.00, amp: 1.35, ph: 0.0, spin: 0, ox: -0.07, oy: -0.02, sp: 0.9 }],
    player: { dx: -0.26, dy: 0.00 },
    stars:  [{ dx: 0.00, dy: -0.15 }, { dx: 0.24, dy: 0.00 }, { dx: 0.00, dy: 0.16 }] },
  { name: 'S2 · 莲瓣迷宫', hint: '五核对称共振莲：拖动外圈波源把闭合花瓣扯出马鞍通道，直取中心与四周星核',
    spacing: 34, breathAmp: 0.18, phaseOsc: 0.95,
    nodes: [{ dx: 0, dy: 0, amp: 1.2, ph: 0.6, spin: 0, ox: 0, oy: 0, sp: 0.7 },
            { dx: 0.25, dy: 0, amp: 1.0, ph: 0, spin: 0, ox: 0.04, oy: 0.04, sp: 0.8 },
            { dx: -0.25, dy: 0, amp: 1.0, ph: 0, spin: 0, ox: -0.04, oy: -0.04, sp: 0.8 },
            { dx: 0, dy: 0.25, amp: 1.0, ph: 0.4, spin: 0, ox: -0.04, oy: 0.04, sp: 0.8 },
            { dx: 0, dy: -0.25, amp: 1.0, ph: 0.4, spin: 0, ox: 0.04, oy: -0.04, sp: 0.8 }],
    player: { dx: -0.34, dy: 0.00 },
    stars:  [{ dx: 0.00, dy: -0.28 }, { dx: 0.30, dy: 0.00 }, { dx: 0.00, dy: 0.28 }, { dx: 0.00, dy: 0.00 }] },
  { name: 'S3 · 双星潮汐', hint: '双星环绕产生 8 字洛希瓣潮汐：看准中央 L1 鞍点裂口穿梭双星轨道，收集 4 颗星核',
    spacing: 34, breathAmp: 0.28, phaseOsc: 0.75,
    nodes: [{ dx: -0.18, dy: 0.00, amp: 1.45, ph: 0, spin: 0, orbit: 0.18, a0: Math.PI, sp: 0.42 },
            { dx:  0.22, dy: 0.00, amp: 1.20, ph: 0, spin: 0, orbit: 0.22, a0: 0, sp: 0.42 },
            { dx:  0.00, dy: -0.30, amp: 0.75, ph: 1.1, spin: 0, ox: 0.05, oy: 0, sp: 0.8 }],
    player: { dx: -0.32, dy: 0.16 },
    stars:  [{ dx: -0.18, dy: -0.14 }, { dx: 0.22, dy: -0.14 }, { dx: 0.22, dy: 0.18 }, { dx: -0.02, dy: 0.24 }] },
  { name: 'S4 · 藤原双旋', hint: '两枚反向螺旋涡旋（±1）：顺着宽阔弯曲的黑色螺旋通道切入双风眼并收齐星核',
    spacing: 34, breathAmp: 0.22, phaseOsc: 0.80,
    nodes: [{ dx: -0.20, dy: -0.04, amp: 1.45, ph: 0.0,  spin:  1.0, orbit: 0.20, a0: Math.PI + 0.15, sp: 0.28 },
            { dx:  0.20, dy:  0.04, amp: 1.18, ph: 1.25, spin: -1.0, orbit: 0.20, a0: 0.15, sp: 0.28 }],
    player: { dx: -0.34, dy: -0.20 },
    stars:  [{ dx: -0.16, dy: 0.16 }, { dx: 0.00, dy: 0.00 }, { dx: 0.18, dy: -0.16 }, { dx: 0.30, dy: 0.18 }] }
];

// Mode 2: 4 Progressive Stages of 'Mitosis Trap' (捏核围捕 — drag wave nodes to MERGE chambers & SNAP red motes isolated!)
const TRAP_LEVELS = [
  { name: 'T1 · 融腔渡光', hint: '拖动左侧白色波源靠近右侧，把两个闭合细胞融成 8 字通道，将 2 颗青色光点渡送进金色归位环！',
    spacing: 46,
    nodes: [{ dx: -0.24, dy: 0.00, amp: 1.45, ph: 0, spin: 0 },
            { dx:  0.24, dy: 0.00, amp: 1.45, ph: 0, spin: 0 }],
    goal:  { dx: 0.24, dy: 0.00, r: 0.072 },
    cyans: [{ dx: -0.24, dy: -0.012 }, { dx: -0.232, dy: 0.012 }],
    reds:  [] },
  { name: 'T2 · 捏腰封红', hint: '红点碰青点或归位环会震散！把左下红点波源拉远「啪」地封进孤立环，再把左上青点波源拖去融合归位环',
    spacing: 44,
    nodes: [{ dx: -0.22, dy: -0.15, amp: 1.40, ph: 0, spin: 0 },
            { dx: -0.18, dy:  0.17, amp: 1.35, ph: 0, spin: 0 },
            { dx:  0.25, dy:  0.00, amp: 1.45, ph: 0, spin: 0 }],
    goal:  { dx: 0.25, dy: 0.00, r: 0.072 },
    cyans: [{ dx: -0.22, dy: -0.16 }, { dx: -0.212, dy: -0.142 }],
    reds:  [{ dx: -0.18, dy:  0.17 }] },
  { name: 'T3 · 三核分流', hint: '3 颗青点 + 2 颗红点：拖拽 4 颗波源灵活上演「细胞融合渡人 + 有丝分裂封红」',
    spacing: 42,
    nodes: [{ dx: -0.28, dy: -0.16, amp: 1.35, ph: 0, spin: 0 },
            { dx: -0.28, dy:  0.18, amp: 1.35, ph: 0, spin: 0 },
            { dx:  0.02, dy:  0.00, amp: 1.25, ph: 0, spin: 0 },
            { dx:  0.30, dy:  0.00, amp: 1.45, ph: 0, spin: 0 }],
    goal:  { dx: 0.30, dy: 0.00, r: 0.072 },
    cyans: [{ dx: -0.28, dy: -0.168 }, { dx: -0.272, dy: -0.152 }, { dx: 0.02, dy: -0.012 }],
    reds:  [{ dx: -0.28, dy:  0.18 }, { dx: 0.02, dy:  0.085 }] },
  { name: 'T4 · 莲环囚笼', hint: '终极拓扑围捕：5 核莲环内 4 青 2 红，拉开红核隔离全部红点并融合汇聚 4 颗青点入中心环',
    spacing: 40,
    nodes: [{ dx: 0.00, dy: 0.00, amp: 1.40, ph: 0.0, spin: 0 },
            { dx: -0.27, dy: -0.16, amp: 1.30, ph: 0, spin: 0 },
            { dx: -0.27, dy:  0.16, amp: 1.30, ph: 0, spin: 0 },
            { dx:  0.27, dy: -0.16, amp: 1.30, ph: 0, spin: 0 },
            { dx:  0.27, dy:  0.16, amp: 1.30, ph: 0, spin: 0 }],
    goal:  { dx: 0.00, dy: 0.00, r: 0.076 },
    cyans: [{ dx: -0.27, dy: -0.16 }, { dx: -0.27, dy: 0.16 }, { dx: 0.27, dy: -0.16 }, { dx: 0.27, dy: 0.16 }],
    reds:  [{ dx: -0.14, dy: 0.00 }, { dx: 0.14, dy: 0.00 }] }
];

class SaddlePlayApp {
  constructor(canvas, overlay, onStateChange) {
    this.canvas = canvas;
    this.overlay = overlay;
    this.oCtx = overlay ? overlay.getContext('2d') : null;
    this.onStateChange = onStateChange || (() => {});
    const q = new URLSearchParams(location.search);
    this.testClock = q.get('testClock') === '1';

    this.params = { ...SADDLE_DEFAULTS };
    this.mode = 'slip';     // 'slip' (Mode 1) | 'trap' (Mode 2)
    this.levelIdx = 0;
    this.state = 'play';    // 'play' | 'clear' | 'over'
    this.paused = false;
    this.phase = 0; this.elapsed = 0; this.flash = 0;
    this.lastNow = performance.now();
    this.fps = 60; this.frameCount = 0; this.fpsAccum = 0;

    this.nodes = [];        // live wave nodes (x, y in CSS px relative to center via dx/dy * minDim)
    this.player = null;     // Mode 1 player spark
    this.stars = [];        // Mode 1 star cores
    this.goal = null;       // Mode 2 sanctuary goal
    this.motes = [];        // Mode 2 wandering cyan & red motes
    this.sparks = [];       // crisp RGB impact/capture sparks

    this.dragIdx = -1; this.hoverIdx = -1;
    this.ptr = { x: 0, y: 0, inside: false, holdEmpty: false };
    this.keys = {};

    this.initGL();
    this.resize();
    this.loadStage('slip', 0);
    this.bindEvents();
    this.exposeHooks();
    this.render();

    if (!this.testClock) {
      const loop = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastNow) / 1000));
        this.lastNow = now;
        this.frameCount++; this.fpsAccum += dt;
        if (this.fpsAccum >= 0.4) {
          this.fps = Math.round(this.frameCount / this.fpsAccum);
          this.frameCount = 0; this.fpsAccum = 0;
          this.onStateChange('fps', this.fps);
        }
        if (!this.paused) this.update(dt);
        this.render();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  initGL() {
    const opts = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true };
    const gl = this.canvas.getContext('webgl2', opts) || this.canvas.getContext('webgl', opts) || this.canvas.getContext('experimental-webgl', opts);
    if (!gl) throw new Error('WebGL unavailable');
    this.gl = gl;
    const comp = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, comp(gl.VERTEX_SHADER, VS_SP));
    gl.attachShader(prog, comp(gl.FRAGMENT_SHADER, FS_SP));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    this.prog = prog; gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.u = {};
    ['uRes','uPhase','uWaveK','uReach','uLineW','uRgbLag','uPaper','uContrast','uFlash','uCount','uNodes','uNodeAux']
      .forEach(n => { this.u[n] = gl.getUniformLocation(prog, n); });
  }

  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    this.cssW = Math.max(320, Math.floor(r.width));
    this.cssH = Math.max(320, Math.floor(r.height));
    this.minDim = Math.min(this.cssW, this.cssH);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.cssW * this.dpr);
    this.canvas.height = Math.floor(this.cssH * this.dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    if (this.overlay) {
      this.overlay.width = Math.floor(this.cssW * this.dpr);
      this.overlay.height = Math.floor(this.cssH * this.dpr);
      this.oCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
  }

  toScreen(dx, dy) { return { x: this.cssW * 0.5 + dx * this.minDim, y: this.cssH * 0.5 + dy * this.minDim }; }

  syncNodePositions() {
    const t = this.elapsed * this.params.breathSpeed;
    const isSlip = this.mode === 'slip';
    const bAmp = isSlip ? (SLIP_LEVELS[this.levelIdx]?.breathAmp || 0.2) : 0.04;
    for (const n of this.nodes) {
      let dx = n.dx, dy = n.dy;
      if (isSlip && !n.pinned) {
        if (n.orbit) {
          const a = n.a0 + t * (n.sp || 0.35);
          dx = Math.cos(a) * n.orbit; dy = Math.sin(a) * n.orbit * 0.76;
        } else if (n.ox || n.oy) {
          dx = n.dx + Math.sin(t * (n.sp || 0.8)) * (n.ox || 0);
          dy = n.dy + Math.cos(t * (n.sp || 0.8)) * (n.oy || 0);
        }
      }
      n.sx = this.cssW * 0.5 + dx * this.minDim;
      n.sy = this.cssH * 0.5 + dy * this.minDim;
    }
    // In Mode 1, gentle oscillating phase opens & closes RGB saddle bridges rhythmically!
    // In Mode 2, phase stays super calm so YOUR dragging controls every fusion & mitosis pinch!
    if (isSlip) {
      const osc = SLIP_LEVELS[this.levelIdx]?.phaseOsc || 0.85;
      this.phase = Math.sin(t * 0.95) * osc + t * 0.16;
    } else {
      this.phase = Math.sin(t * 0.65) * 0.18;
    }
  }

  // Exact CPU mirror of GPU FS_SP -> guarantees 1px white visual lines ARE the exact physical walls!
  evalW(px, py) {
    const k = Math.PI / Math.max(14, this.params.spacingPx);
    let fRe = 0, fIm = 0, gReX = 0, gReY = 0, gImX = 0, gImY = 0, wSum = 0.0001;
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (Math.abs(n.amp) < 0.005) continue;
      const dx = px - n.sx, dy = py - n.sy;
      const d = Math.hypot(dx, dy) + 0.001;
      const dirX = dx / d, dirY = dy / d;
      const att = n.amp / (1 + 0.0024 * d);
      const sp = n.spin || 0;
      const ang = k * d + n.ph + (Math.abs(sp) > 0.01 ? sp * Math.atan2(dy, dx) : 0);
      const c = Math.cos(ang), s = Math.sin(ang);
      const invD = Math.abs(sp) > 0.01 ? sp / Math.max(12, d) : 0;
      const gAx = k * dirX - dirY * invD, gAy = k * dirY + dirX * invD;
      fRe += att * c; fIm += att * s;
      gReX += (-att * s) * gAx; gReY += (-att * s) * gAy;
      gImX += ( att * c) * gAx; gImY += ( att * c) * gAy;
      wSum += Math.abs(n.amp);
    }
    const invN = 1 / Math.max(0.85, Math.sqrt(wSum));
    const cp = Math.cos(this.phase), sp = Math.sin(this.phase);
    const w = (fRe * cp + fIm * sp) * invN;
    const gx = (gReX * cp + gImX * sp) * invN;
    const gy = (gReY * cp + gImY * sp) * invN;
    const gLen = Math.max(0.015, Math.hypot(gx, gy));
    return { w, gx, gy, gLen, dist: Math.abs(w) / gLen };
  }

  nudgeIntoChamber(pt, minClr = 9) {
    for (let k = 0; k < 10; k++) {
      const f = this.evalW(pt.x, pt.y);
      if (f.dist >= minClr) break;
      const s = f.w >= 0 ? 1 : -1;
      pt.x += (f.gx / f.gLen) * s * (minClr - f.dist + 2);
      pt.y += (f.gy / f.gLen) * s * (minClr - f.dist + 2);
    }
    return this.evalW(pt.x, pt.y).w >= 0 ? 1 : -1;
  }

  loadStage(mode, idx) {
    this.mode = mode;
    this.params.mode = mode;
    const list = mode === 'slip' ? SLIP_LEVELS : TRAP_LEVELS;
    this.levelIdx = ((idx % list.length) + list.length) % list.length;
    const lv = list[this.levelIdx];
    this.params.spacingPx = lv.spacing;
    this.state = 'play'; this.elapsed = 0; this.flash = 0.45; this.dragIdx = -1;
    this.nodes = lv.nodes.map(n => ({ ...n, tx: n.dx, ty: n.dy, pinned: false, sx: 0, sy: 0 }));
    this.sparks = [];
    this.syncNodePositions();

    if (mode === 'slip') {
      const pp = this.toScreen(lv.player.dx, lv.player.dy);
      const sgn = this.nudgeIntoChamber(pp, 11);
      this.player = { x: pp.x, y: pp.y, vx: 0, vy: 0, sign: sgn, hp: 3, maxHp: 3, inv: 0, trail: [] };
      this.stars = lv.stars.map(s => { const p = this.toScreen(s.dx, s.dy); this.nudgeIntoChamber(p, 9); return { x: p.x, y: p.y, taken: false, pulse: Math.random() * 6 }; });
      this.goal = null; this.motes = [];
    } else {
      const gp = this.toScreen(lv.goal.dx, lv.goal.dy);
      this.goal = { x: gp.x, y: gp.y, r: lv.goal.r * this.minDim, pulse: 0 };
      this.motes = [];
      const addMote = (arr, kind) => arr.forEach((m, i) => {
        const p = this.toScreen(m.dx, m.dy);
        const sgn = this.nudgeIntoChamber(p, 10);
        const a = 0.7 + i * 2.1;
        this.motes.push({ x: p.x, y: p.y, sx0: p.x, sy0: p.y, vx: Math.cos(a) * 68, vy: Math.sin(a) * 68, kind, sign: sgn, saved: false, trail: [] });
      });
      addMote(lv.cyans, 'cyan');
      addMote(lv.reds, 'red');
      this.player = null; this.stars = [];
    }
    this.onStateChange('stage', { mode, idx: this.levelIdx, name: lv.name, hint: lv.hint, total: list.length });
    this.render();
  }

  addSparks(x, y, col, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4, spd = 55 + Math.random() * 110;
      this.sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.42, maxLife: 0.42, col });
    }
  }

  pickNode(px, py) {
    let best = -1, bestD = 26;
    for (let i = 0; i < this.nodes.length; i++) {
      const d = Math.hypot(px - this.nodes[i].sx, py - this.nodes[i].sy);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  hasClearContourPath(ax, ay, bx, by, sign) {
    for (let s = 1; s <= 10; s++) {
      const u = s / 11;
      const f = this.evalW(Core.lerp(ax, bx, u), Core.lerp(ay, by, u));
      if (f.w * sign <= 0.015) return false;
    }
    return true;
  }

  bindEvents() {
    window.addEventListener('resize', () => { this.resize(); this.syncNodePositions(); this.render(); });
    const getXY = (e) => { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('pointermove', (e) => {
      const { x, y } = getXY(e); this.ptr.x = x; this.ptr.y = y; this.ptr.inside = true;
      if (this.dragIdx >= 0 && this.nodes[this.dragIdx]) {
        this.nodes[this.dragIdx].tx = Core.clamp((x - this.cssW * 0.5) / this.minDim, -0.46 * (this.cssW / this.minDim), 0.46 * (this.cssW / this.minDim));
        this.nodes[this.dragIdx].ty = Core.clamp((y - this.cssH * 0.5) / this.minDim, -0.44 * (this.cssH / this.minDim), 0.44 * (this.cssH / this.minDim));
        this.nodes[this.dragIdx].pinned = true;
        this.flash = Math.max(this.flash, 0.25);
        return;
      }
      this.hoverIdx = this.pickNode(x, y);
      this.canvas.style.cursor = this.hoverIdx >= 0 ? 'grab' : (this.state !== 'play' ? 'pointer' : (this.mode === 'slip' ? 'crosshair' : 'default'));
    });
    this.canvas.addEventListener('pointerleave', () => { this.ptr.inside = false; this.ptr.holdEmpty = false; });
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const { x, y } = getXY(e); this.ptr.x = x; this.ptr.y = y; this.ptr.inside = true;
      if (this.state === 'clear') { this.loadStage(this.mode, this.levelIdx + 1); return; }
      if (this.state === 'over') { this.loadStage(this.mode, this.levelIdx); return; }
      const hit = this.pickNode(x, y);
      if (hit >= 0) {
        this.dragIdx = hit; this.nodes[hit].pinned = true; this.canvas.style.cursor = 'grabbing';
      } else if (this.mode === 'slip') {
        this.ptr.holdEmpty = true;
      }
    });
    window.addEventListener('pointerup', () => { this.dragIdx = -1; this.ptr.holdEmpty = false; });
    window.addEventListener('keydown', (e) => {
      const tg = (e.target && e.target.tagName) || '';
      if (tg === 'INPUT' || tg === 'TEXTAREA') return;
      const k = e.key.toLowerCase(); this.keys[k] = true;
      if (k === 'r') this.loadStage(this.mode, this.levelIdx);
      else if (k === 'enter' && this.state === 'clear') this.loadStage(this.mode, this.levelIdx + 1);
      else if (k === ' ' && this.state !== 'play') { e.preventDefault(); this.loadStage(this.mode, this.state === 'clear' ? this.levelIdx + 1 : this.levelIdx); }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
  }

  update(dt) {
    dt = Math.min(0.05, Math.max(0, dt));
    this.elapsed += dt;
    this.flash = Math.max(0, this.flash - dt * 2.2);
    this.syncNodePositions();

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.94; s.vy *= 0.94; s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
    if (this.state !== 'play') return;

    if (this.mode === 'slip' && this.player) {
      const p = this.player;
      p.inv = Math.max(0, p.inv - dt);
      let ix = (this.keys['d'] || this.keys['arrowright'] ? 1 : 0) - (this.keys['a'] || this.keys['arrowleft'] ? 1 : 0);
      let iy = (this.keys['s'] || this.keys['arrowdown'] ? 1 : 0) - (this.keys['w'] || this.keys['arrowup'] ? 1 : 0);
      if (!ix && !iy && this.ptr.holdEmpty && this.ptr.inside) {
        const dx = this.ptr.x - p.x, dy = this.ptr.y - p.y, d = Math.hypot(dx, dy);
        if (d > 8) { ix = dx / d; iy = dy / d; }
      }
      if (ix || iy) { const l = Math.hypot(ix, iy) || 1; p.vx = Core.lerp(p.vx, (ix/l) * 195, Math.min(1, dt*12)); p.vy = Core.lerp(p.vy, (iy/l) * 195, Math.min(1, dt*12)); }
      else { p.vx *= Math.pow(0.002, dt); p.vy *= Math.pow(0.002, dt); }

      const sub = 4, hdt = dt / sub, rad = 5.5;
      for (let s = 0; s < sub; s++) {
        let moved = false;
        for (const n of this.nodes) {
          if (n.pinned && (Math.abs(n.tx - n.dx) > 1e-4 || Math.abs(n.ty - n.dy) > 1e-4)) {
            n.dx = Core.lerp(n.dx, n.tx, 0.28); n.dy = Core.lerp(n.dy, n.ty, 0.28); moved = true;
          }
        }
        if (moved) this.syncNodePositions();
        p.x = Core.clamp(p.x + p.vx * hdt, 14, this.cssW - 14);
        p.y = Core.clamp(p.y + p.vy * hdt, 14, this.cssH - 14);
        const f = this.evalW(p.x, p.y);
        const sd = (p.sign * f.w) / f.gLen;
        if (sd < rad) {
          const nx = (f.gx / f.gLen) * p.sign, ny = (f.gy / f.gLen) * p.sign;
          if (sd < -6.5) { p.sign = f.w >= 0 ? 1 : -1; }
          else {
            const vn = p.vx * nx + p.vy * ny;
            p.x += nx * (rad - sd + 0.6); p.y += ny * (rad - sd + 0.6);
            if (vn < 0) {
              p.vx -= 1.65 * vn * nx; p.vy -= 1.65 * vn * ny;
              if (p.inv <= 0 && -vn > 42) {
                p.hp--; p.inv = 0.90; this.flash = 1.0;
                this.addSparks(p.x, p.y, '#FF2A4B', 14);
                if (p.hp <= 0) { this.state = 'over'; this.onStateChange('state', 'over'); return; }
              }
            }
          }
        }
      }
      p.trail.push([p.x, p.y]); if (p.trail.length > 14) p.trail.shift();

      let rem = 0;
      for (const st of this.stars) {
        if (st.taken) continue;
        st.pulse += dt * 3.0;
        if (Math.hypot(p.x - st.x, p.y - st.y) < 18) {
          st.taken = true; this.flash = 0.85; this.addSparks(st.x, st.y, '#76EFEA', 16);
        } else rem++;
      }
      if (rem === 0) { this.state = 'clear'; this.flash = 1.0; this.onStateChange('state', 'clear'); }
    }

    if (this.mode === 'trap' && this.goal) {
      this.goal.pulse = Math.max(0, this.goal.pulse - dt * 2.5);
      const sub = 6, hdt = dt / sub, rad = 6.0, maxStep = 3.6 / this.minDim;
      for (let s = 0; s < sub; s++) {
        // Finite-speed continuous node glide + soap-bubble inner-cell carry so dragged cells scoop motes cleanly!
        let moved = false;
        for (const n of this.nodes) {
          if (!n.pinned) continue;
          const ddx = n.tx - n.dx, ddy = n.ty - n.dy, dd = Math.hypot(ddx, ddy);
          if (dd > 1e-4) {
            const step = Math.min(dd, maxStep), sx0 = n.sx, sy0 = n.sy;
            const nSign = this.evalW(sx0, sy0).w >= 0 ? 1 : -1;
            n.dx += (ddx / dd) * step; n.dy += (ddy / dd) * step; moved = true;
            const advX = (ddx / dd) * step * this.minDim, advY = (ddy / dd) * step * this.minDim;
            const cellR = this.params.spacingPx * 0.72;
            for (const m of this.motes) {
              if (!m.saved && m.sign === nSign && Math.hypot(m.x - sx0, m.y - sy0) < cellR) {
                m.x = Core.clamp(m.x + advX * 0.88, 16, this.cssW - 16);
                m.y = Core.clamp(m.y + advY * 0.88, 16, this.cssH - 16);
              }
            }
          }
        }
        if (moved) this.syncNodePositions();
        for (const m of this.motes) {
          if (m.saved) continue;
          if (s === 0) {
            if (m.kind === 'cyan') {
              const dx = this.goal.x - m.x, dy = this.goal.y - m.y, d = Math.hypot(dx, dy) || 1;
              if (this.hasClearContourPath(m.x, m.y, this.goal.x, this.goal.y, m.sign)) {
                m.vx += (dx / d) * 260 * dt; m.vy += (dy / d) * 260 * dt;
              } else {
                m.vx += (dx / d) * 32 * dt; m.vy += (dy / d) * 32 * dt;
              }
            }
            const sp = Math.hypot(m.vx, m.vy) || 1;
            const targetSpd = m.kind === 'red' ? 92 : 88;
            const kSpd = Core.lerp(sp, targetSpd, Math.min(1, dt * 2.4)) / sp;
            m.vx *= kSpd; m.vy *= kSpd;
          }
          m.x = Core.clamp(m.x + m.vx * hdt, 16, this.cssW - 16);
          m.y = Core.clamp(m.y + m.vy * hdt, 16, this.cssH - 16);
          const f = this.evalW(m.x, m.y);
          const sd = (m.sign * f.w) / f.gLen;
          if (sd < rad) {
            const nx = (f.gx / f.gLen) * m.sign, ny = (f.gy / f.gLen) * m.sign;
            if (sd < -16.0) { m.sign = f.w >= 0 ? 1 : -1; }
            else {
              m.x += nx * (rad - sd + 0.5); m.y += ny * (rad - sd + 0.5);
              const vn = m.vx * nx + m.vy * ny;
              if (vn < 0) { m.vx -= 1.85 * vn * nx; m.vy -= 1.85 * vn * ny; }
            }
          }
        }
      }
      for (const m of this.motes) {
        if (m.saved) continue;
        m.trail.push([m.x, m.y]); if (m.trail.length > 10) m.trail.shift();
        if (m.kind === 'cyan' && Math.hypot(m.x - this.goal.x, m.y - this.goal.y) < this.goal.r) {
          m.saved = true; this.goal.pulse = 1.0; this.flash = 0.75;
          this.addSparks(m.x, m.y, '#76EFEA', 14);
        }
      }

      // Red Rogue Motes disrupt any unsaved Cyan Mote or Sanctuary they reach!
      for (const r of this.motes) {
        if (r.kind !== 'red') continue;
        for (const c of this.motes) {
          if (c.kind !== 'cyan' || c.saved) continue;
          if (Math.hypot(r.x - c.x, r.y - c.y) < 15) {
            this.addSparks(c.x, c.y, '#FF2A4B', 14); this.flash = 0.9;
            c.x = c.sx0; c.y = c.sy0; c.sign = this.nudgeIntoChamber(c, 10); c.trail = [];
          }
        }
        if (Math.hypot(r.x - this.goal.x, r.y - this.goal.y) < this.goal.r * 0.85) {
          const savedOne = this.motes.find(c => c.kind === 'cyan' && c.saved);
          if (savedOne) {
            savedOne.saved = false; savedOne.x = savedOne.sx0; savedOne.y = savedOne.sy0;
            savedOne.sign = this.nudgeIntoChamber(savedOne, 10); savedOne.trail = [];
            this.addSparks(this.goal.x, this.goal.y, '#FF2A4B', 16); this.flash = 1.0;
          }
        }
      }
      const cyans = this.motes.filter(m => m.kind === 'cyan');
      if (cyans.length && cyans.every(c => c.saved)) {
        this.state = 'clear'; this.flash = 1.0; this.onStateChange('state', 'clear');
      }
    }
  }

  render() {
    this.syncNodePositions();
    const gl = this.gl, u = this.u, p = this.params;
    gl.useProgram(this.prog);
    const nArr = new Float32Array(40), aArr = new Float32Array(40), cnt = Math.min(10, this.nodes.length);
    for (let i = 0; i < cnt; i++) {
      const n = this.nodes[i];
      nArr[i*4] = n.sx; nArr[i*4+1] = n.sy; nArr[i*4+2] = n.amp; nArr[i*4+3] = n.ph;
      aArr[i*4] = n.spin || 0;
    }
    gl.uniform2f(u.uRes, this.cssW, this.cssH);
    gl.uniform1f(u.uPhase, this.phase); gl.uniform1f(u.uWaveK, Math.PI / Math.max(14, p.spacingPx));
    gl.uniform1f(u.uReach, p.reachPx * (this.minDim / 680));
    gl.uniform1f(u.uLineW, p.lineWidth); gl.uniform1f(u.uRgbLag, p.rgbLag);
    gl.uniform1f(u.uPaper, p.paperMode ? 1.0 : 0.0); gl.uniform1f(u.uContrast, p.contrast);
    gl.uniform1f(u.uFlash, this.flash); gl.uniform1i(u.uCount, cnt);
    gl.uniform4fv(u.uNodes, nArr); gl.uniform4fv(u.uNodeAux, aArr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!this.oCtx) return;
    const o = this.oCtx, lit = p.paperMode;
    o.clearRect(0, 0, this.cssW, this.cssH);
    const cyan = lit ? '#1458A8' : '#72F4EE', red = lit ? '#C82828' : '#FF4D6A', gold = lit ? '#A86E0C' : '#F6CA64';
    const ink = lit ? '#141416' : '#F4F1EA';

    // 1. Subtle Draggable Wave Nodes
    for (let i = 0; i < cnt; i++) {
      const n = this.nodes[i], act = i === this.hoverIdx || i === this.dragIdx;
      o.fillStyle = act ? ink : (lit ? 'rgba(20,20,22,0.52)' : 'rgba(244,241,234,0.48)');
      o.beginPath(); o.arc(n.sx, n.sy, act ? 3.8 : 2.3, 0, Math.PI * 2); o.fill();
      o.save(); o.setLineDash([3, 3]); o.strokeStyle = act ? gold : (lit ? 'rgba(20,20,22,0.28)' : 'rgba(244,241,234,0.24)');
      o.lineWidth = act ? 1.4 : 1; o.beginPath(); o.arc(n.sx, n.sy, act ? 13 : 9, 0, Math.PI * 2); o.stroke(); o.restore();
    }

    // 2. Mode 1 Entities: Star Cores + Player Spark + Minimal Shield Pips
    if (this.mode === 'slip') {
      for (const st of this.stars) {
        if (st.taken) continue;
        const r = 8.5 + Math.sin(st.pulse) * 1.6;
        o.save(); o.translate(st.x, st.y); o.rotate(this.elapsed * 0.9);
        o.strokeStyle = gold; o.lineWidth = 1.6; o.beginPath();
        o.moveTo(0, -r); o.lineTo(r*0.36, -r*0.36); o.lineTo(r, 0); o.lineTo(r*0.36, r*0.36);
        o.lineTo(0, r); o.lineTo(-r*0.36, r*0.36); o.lineTo(-r, 0); o.lineTo(-r*0.36, -r*0.36); o.closePath();
        o.stroke(); o.fillStyle = gold; o.beginPath(); o.arc(0, 0, 2.2, 0, Math.PI * 2); o.fill(); o.restore();
      }
      if (this.player) {
        const pl = this.player;
        if (pl.trail.length > 1) {
          o.strokeStyle = cyan; o.lineWidth = 1.8; o.globalAlpha = 0.45; o.beginPath();
          pl.trail.forEach((pt, idx) => idx === 0 ? o.moveTo(pt[0], pt[1]) : o.lineTo(pt[0], pt[1])); o.stroke(); o.globalAlpha = 1;
        }
        const hurtPulse = pl.inv > 0 && Math.floor(this.elapsed * 16) % 2 === 1;
        o.fillStyle = cyan; o.globalAlpha = hurtPulse ? 0.55 : 1.0;
        o.beginPath(); o.arc(pl.x, pl.y, 5.4, 0, Math.PI * 2); o.fill();
        o.strokeStyle = hurtPulse ? red : ink; o.lineWidth = 1.3;
        o.beginPath(); o.arc(pl.x, pl.y, 8.6, 0, Math.PI * 2); o.stroke();
        o.globalAlpha = 1;
        for (let i = 0; i < pl.maxHp; i++) {
          o.fillStyle = i < pl.hp ? cyan : (lit ? 'rgba(20,20,22,0.20)' : 'rgba(255,255,255,0.18)');
          o.beginPath(); o.arc(24 + i * 14, 24, 3.6, 0, Math.PI * 2); o.fill();
        }
      }
    }

    // 3. Mode 2 Entities: Sanctuary Goal Ring + Cyan & Red Wandering Motes
    if (this.mode === 'trap' && this.goal) {
      const glp = this.goal, cyans = this.motes.filter(m => m.kind === 'cyan'), savedCnt = cyans.filter(c => c.saved).length;
      o.save(); o.strokeStyle = gold; o.lineWidth = 1.6 + glp.pulse * 1.4; o.setLineDash([6, 4]);
      o.beginPath(); o.arc(glp.x, glp.y, glp.r, 0, Math.PI * 2); o.stroke(); o.setLineDash([]);
      for (let i = 0; i < cyans.length; i++) {
        const a = -Math.PI/2 + (i / cyans.length) * Math.PI * 2;
        const rx = glp.x + Math.cos(a) * (glp.r + 8), ry = glp.y + Math.sin(a) * (glp.r + 8);
        o.fillStyle = i < savedCnt ? cyan : (lit ? 'rgba(20,20,22,0.22)' : 'rgba(255,255,255,0.22)');
        o.beginPath(); o.arc(rx, ry, 3.2, 0, Math.PI * 2); o.fill();
      }
      o.restore();
      for (const m of this.motes) {
        if (m.saved) continue;
        const col = m.kind === 'red' ? red : cyan;
        if (m.trail.length > 1) {
          o.strokeStyle = col; o.lineWidth = 1.5; o.globalAlpha = 0.38; o.beginPath();
          m.trail.forEach((pt, idx) => idx === 0 ? o.moveTo(pt[0], pt[1]) : o.lineTo(pt[0], pt[1])); o.stroke(); o.globalAlpha = 1;
        }
        o.fillStyle = col;
        if (m.kind === 'red') {
          o.save(); o.translate(m.x, m.y); o.rotate(this.elapsed * 2.2);
          o.beginPath(); o.moveTo(0,-6.5); o.lineTo(6.5,0); o.lineTo(0,6.5); o.lineTo(-6.5,0); o.closePath(); o.fill(); o.restore();
        } else {
          o.beginPath(); o.arc(m.x, m.y, 5.2, 0, Math.PI * 2); o.fill();
        }
      }
    }

    // 4. Crisp Sparks & Subtle Center State Banner (clear / over)
    for (const s of this.sparks) {
      o.globalAlpha = s.life / s.maxLife; o.fillStyle = s.col;
      o.beginPath(); o.arc(s.x, s.y, 2.0, 0, Math.PI * 2); o.fill();
    }
    o.globalAlpha = 1;
    if (this.state !== 'play') {
      o.save(); o.textAlign = 'center'; o.textBaseline = 'middle';
      o.fillStyle = lit ? 'rgba(241,236,229,0.78)' : 'rgba(15,15,17,0.72)';
      o.fillRect(this.cssW*0.5 - 170, this.cssH*0.5 - 48, 340, 96);
      o.strokeStyle = this.state === 'clear' ? gold : red; o.lineWidth = 1;
      o.strokeRect(this.cssW*0.5 - 170, this.cssH*0.5 - 48, 340, 96);
      o.fillStyle = ink; o.font = '600 22px "PingFang SC", sans-serif';
      o.fillText(this.state === 'clear' ? '拓 扑 破 局 完 成' : '等 势 壁 击 碎', this.cssW*0.5, this.cssH*0.5 - 12);
      o.fillStyle = this.state === 'clear' ? gold : red; o.font = '500 12.5px "PingFang SC", sans-serif';
      o.fillText(this.state === 'clear' ? '点击画布或按 Space 进入下一关' : '点击画布或按 R 立即重试本关', this.cssW*0.5, this.cssH*0.5 + 22);
      o.restore();
    }
  }

  exportPNG() {
    this.render();
    const out = document.createElement('canvas'); out.width = this.canvas.width; out.height = this.canvas.height;
    const c = out.getContext('2d'); c.drawImage(this.canvas, 0, 0); if (this.overlay) c.drawImage(this.overlay, 0, 0);
    const a = document.createElement('a'); a.href = out.toDataURL('image/png'); a.download = `mpy-saddle-${this.mode}-${Date.now()}.png`; a.click();
  }

  exposeHooks() {
    window.__saddlePlay = this;
    if (this.testClock) window.__clock = { step: (ms) => { const n = Math.max(1, Math.round(ms/16.6667)); for (let i=0;i<n;i++) this.update((ms/n)/1000); this.render(); } };
  }
}

window.SADDLE_DEFAULTS = SADDLE_DEFAULTS;
window.SLIP_LEVELS = SLIP_LEVELS;
window.TRAP_LEVELS = TRAP_LEVELS;
window.SaddlePlayApp = SaddlePlayApp;