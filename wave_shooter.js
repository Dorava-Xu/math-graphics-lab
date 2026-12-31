// M:PY v16 Orderly-Base + Zero-Overlay Localized Turbulent Disruption + Unified Same-Field Wave Typography
//   - 1A: Calm areas stay clean, orderly flowing continuous waves; hits/explosions NEVER paint an extra ring layer —
//         instead they locally twist, tear & scramble the EXISTING nearby base wave lines into wild multi-focal turbulence,
//         which seamlessly reconnects back into calm orderly lines outside the disturbance pocket!
//   - 2A: Zero split DOM fonts, zero pasted scanline strips, zero heavy strokeText outlines —
//         ALL title/button/HUD typography is sculpted organically by the EXACT SAME continuous wave lines!
//   - Full Custom 5-Color Pickers + Contrast/Brightness/Saturation/Turbulence Sliders + Copy/Paste JSON + 100% Fullscreen + Zero Audio!

const SHOOTER_PALETTES = {
  moonAmber:  { name: '冷月琥珀', light: false, bgHex: '#0E131B', oceanHex: '#6E88AE', playerHex: '#7CE8E6', enemyHex: '#F28B6D', accentHex: '#F6C667' },
  pineScope:  { name: '松烟示波', light: false, bgHex: '#0E1613', oceanHex: '#628F7A', playerHex: '#8CF0BE', enemyHex: '#EE8E68', accentHex: '#F0D57A' },
  paperPrint: { name: '宣纸版画', light: true,  bgHex: '#EFEAE1', oceanHex: '#A69D8F', playerHex: '#1A4F8B', enemyHex: '#C23B2B', accentHex: '#B57816' },
  mono:       { name: '柔白极简', light: false, bgHex: '#141416', oceanHex: '#9E9A94', playerHex: '#F2EFE9', enemyHex: '#DED9D0', accentHex: '#FAF7F0' }
};

const SHOOTER_DEFAULTS = {
  palette: 'moonAmber', lightMode: false, showHud: true,
  bgHex: '#0E131B', oceanHex: '#6E88AE', playerHex: '#7CE8E6', enemyHex: '#F28B6D', accentHex: '#F6C667',
  disruptAmp: 1.35,      // intensity of localized turbulent wave scrambling (0..2.4)
  disruptChaos: 1.15,    // chaotic multi-focal tangling density inside hit zones (0.2..2.2)
  muzzleGain: 1.00,      // firing recoil squash + muzzle local wave distortion
  waveK: 0.44,           // orderly base contour density rad/px (0.20..0.75)
  waveAngle: -20,        // orderly base carrier angle deg (-90..90)
  phaseBeta: 14.5,       // relief phase bend depth β on ships/enemies (0.5..30)
  lineWidth: 1.00,       // uniform exact analytical contour thickness px
  crestGain: 1.55,       // stroke boost on ships/enemies/active impacts
  bgLum: 0.25,           // calm ocean base wave brightness
  contrast: 1.08,        // global contrast gamma (0.60..1.80)
  brightness: 1.06,      // global wave brightness gain (0.50..1.60)
  saturation: 1.02,      // global color saturation (0.00..1.80)
  flowSpeed: 0.95,       // wave propagation speed rad/s
  rgbLag: 0.34           // delicate optical RGB prism dispersion (0..3.6)
};

function hexToRgb01(hex) {
  const s = String(hex || '#888888').replace('#', '');
  const n = parseInt(s.length === 3 ? s.replace(/(.)/g, '$1$1') : s, 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const VS_SHMUP = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FS_SHMUP_1 = `
precision highp float;
varying vec2 vUv;

uniform vec2 uRes, uK1;
uniform float uPhase, uWaveK, uBeta, uDisrupt, uChaos, uLineW, uCrestGain, uBgLum;
uniform float uContrast, uBright, uSat, uRgbLag, uBaseFlowLag, uShake, uLightMode;
uniform vec3 uBgCol, uOceanCol, uAccentCol;
uniform sampler2D uFieldTex; // R=relief height H, G=crest L, B: <0.5=gentle text contrast, >0.5=kinetic RGB boost
uniform sampler2D uTintTex;  // RGB=semantic ink color, A=tint weight
uniform vec4 uBooms[6];      // (bxPx, byPx, radPx, amp) localized turbulent scramble pockets (ZERO overlay ring!)
uniform vec4 uBoomSeed[6];   // (seedAngle, spinPhase, 0, 0) per-hit chaotic multi-focal anchor offsets
uniform vec4 uMuzzle;        // (mxPx, myPx, amp, seed)

// 1A Single-Field Wave Evaluator:
// Calm regions -> clean, orderly flowing wave cos(dot(p, uK1) - ph + h*beta).
// Inside hit/explosion pockets -> ZERO extra overlay ring! Directly warps sample space & locally morphs the
// SAME scalar field into wild, tangled multi-focal chaotic contours that smoothly reconnect back to calm lines!
float evalSingleField(vec2 pPx, float h, float ph, out float outTurb, out float outHeat) {
  vec2 warp = vec2(0.0);
  float turb = 0.0;
  float heat = 0.0;
  float chaosSum = 0.0;
  float chaosWgt = 0.0;
  float kC = uWaveK * (0.72 + 0.36 * uChaos);

  for (int i = 0; i < 6; i++) {
    vec4 bm = uBooms[i];
    if (bm.w < 0.004) continue;
    vec2 r = pPx - bm.xy;
    float R = max(34.0, bm.z);
    float maxD = R * 2.35;
    float d2 = dot(r, r);
    if (d2 > maxD * maxD) continue;
    float d = sqrt(d2) + 0.001;
    // Smooth organic blast pocket (fills disturbed area cleanly, NO hollow bullseye target ring!)
    float pocket = exp(-d2 / (R * R * 1.18)) * bm.w;
    // Gentle non-circular anisotropic wake modulation (smoothstep avoids any center pinch singularity!)
    vec4 sd = uBoomSeed[i];
    float ang = atan(r.y, r.x);
    float cFade = smoothstep(0.0, 26.0, d);
    float aniso = mix(1.0, 0.86 + 0.22 * sin(ang * 3.0 + sd.x) + 0.12 * cos(ang * 5.0 - sd.y), cFade);
    float e = clamp(pocket * aniso, 0.0, 1.35);
    float wAmp = e * uDisrupt;

    // 1) Asymmetric curl + multi-frequency domain distortion bends & folds the existing base wave lines!
    vec2 dir = r / d;
    vec2 tanv = vec2(-dir.y, dir.x);
    float swirl = sin(d * 0.072 * uChaos - ph * 1.35 + sd.x) * cos(ang * 2.0 + sd.y) * cFade;
    float push  = cos(d * 0.060 * uChaos - ph * 1.05 - sd.y) * smoothstep(0.0, 12.0, d);
    warp += (tanv * (26.0 * swirl) + dir * (22.0 * push)) * wAmp;

    // 2) Local multi-focal chaotic wave interference anchored at 3 shifted sub-foci inside the blast!
    //    Replaces base carrier locally (via mix, NEVER additive overlay!) -> real saddles, forks & wild eddies!
    vec2 f1 = bm.xy + vec2(cos(sd.x), sin(sd.x)) * (R * 0.42);
    vec2 f2 = bm.xy + vec2(cos(sd.x + 2.1), sin(sd.x + 2.1)) * (R * 0.46);
    vec2 f3 = bm.xy + vec2(cos(sd.x + 4.2), sin(sd.x + 4.2)) * (R * 0.38);
    vec2 qp = pPx + warp * 0.55;
    float c3 = cos(length(qp - f1) * kC * 1.08 - ph * 1.35 + sd.y)
             + cos(length(qp - f2) * kC * 0.94 - ph * 1.15 - sd.x)
             + cos(length(qp - f3) * kC * 1.24 - ph * 1.55 + sd.x * 1.7)
             + 0.65 * cos(dot(qp, vec2(-uK1.y, uK1.x)) * (0.85 + 0.3 * uChaos) + ph * 0.9);
    chaosSum += (c3 * 0.42) * wAmp;
    chaosWgt += wAmp;
    turb = max(turb, clamp(wAmp * 0.92, 0.0, 0.96));
    heat = max(heat, clamp(e * min(1.3, uDisrupt) * 0.88, 0.0, 1.0));
  }
`;

const FS_SHMUP_2 = `
  if (uMuzzle.z > 0.01) {
    vec2 r = pPx - uMuzzle.xy;
    float d2 = dot(r, r);
    if (d2 < 85.0 * 85.0) {
      float d = sqrt(d2) + 0.001;
      float e = exp(-d2 / 1450.0) * uMuzzle.z * uDisrupt;
      vec2 dir = r / d;
      vec2 tanv = vec2(-dir.y, dir.x);
      warp += (dir * (15.0 * cos(d * 0.16 - ph * 1.5)) + tanv * (12.0 * sin(d * 0.14 + uMuzzle.w))) * e;
      float cm = cos(length(r + warp * 0.4) * kC * 1.15 - ph * 1.6) + 0.7 * cos(dot(r, vec2(-uK1.y, uK1.x)) * 1.1);
      chaosSum += (cm * 0.55) * e;
      chaosWgt += e;
      turb = max(turb, clamp(e * 0.78, 0.0, 0.85));
      heat = max(heat, clamp(e * 0.72, 0.0, 0.90));
    }
  }

  vec2 wp = pPx + warp;
  float hBeta = h * uBeta * 0.52;
  float baseW = cos(dot(wp, uK1) - ph + hBeta);
  outTurb = turb;
  outHeat = heat;
  if (chaosWgt < 0.001) return baseW;

  // Single unified scalar wave field: base orderly lines smoothly metamorphose into local chaotic multi-focal waves!
  float chaosW = clamp(chaosSum / max(0.001, chaosWgt), -1.4, 1.4);
  float mixT = smoothstep(0.02, 0.85, turb);
  return mix(baseW, chaosW + 0.28 * cos(dot(wp, uK1) - ph + hBeta), mixT);
}

float contourCov(vec2 pPx, float h0, float hX, float hY, float ph, float hw, float alpha, out float turbOut, out float heatOut) {
  float t1, c1, t2, c2;
  float w0 = evalSingleField(pPx, h0, ph, turbOut, heatOut);
  float wX = evalSingleField(pPx + vec2(1.0, 0.0), hX, ph, t1, c1);
  float wY = evalSingleField(pPx + vec2(0.0, 1.0), hY, ph, t2, c2);
  float grad = max(0.024, length(vec2(wX - w0, wY - w0)));
  float distPx = abs(w0) / grad;
  float cov = 1.0 - smoothstep(max(0.0, hw - 0.52), hw + 0.52, distPx);
  return cov * alpha;
}

vec3 gradeColor(vec3 c) {
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 sat = mix(vec3(luma), c, uSat);
  return clamp((sat - 0.5) * uContrast + 0.5, 0.0, 1.0);
}

void main() {
  vec2 pPx = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec2 uv = clamp(pPx / uRes, 0.0, 1.0);
  vec2 texel = 1.0 / uRes;
  vec3 s0 = texture2D(uFieldTex, uv).rgb;
  float hScale = min(1.0, 11.5 / max(11.5, uBeta));
  float h0 = s0.r * hScale;
  float hX = texture2D(uFieldTex, clamp(uv + vec2(texel.x, 0.0), 0.0, 1.0)).r * hScale;
  float hY = texture2D(uFieldTex, clamp(uv + vec2(0.0, texel.y), 0.0, 1.0)).r * hScale;
  vec4 tint = texture2D(uTintTex, uv);

  // Single-pass R evaluation gives exact w0, grad, turb & heat with zero redundant pre-pass!
  float turb = 0.0, heat = 0.0, t1 = 0.0, c1 = 0.0, t2 = 0.0, c2 = 0.0;
  float w0 = evalSingleField(pPx, h0, uPhase, turb, heat);
  float wX = evalSingleField(pPx + vec2(1.0, 0.0), hX, uPhase, t1, c1);
  float wY = evalSingleField(pPx + vec2(0.0, 1.0), hY, uPhase, t2, c2);
  float gradR = max(0.024, length(vec2(wX - w0, wY - w0)));

  float crest = max(s0.g, heat * 0.50);
  float vel   = max(clamp((s0.b - 0.5) * 2.0, 0.0, 1.0), heat * 0.85);
  float moat  = clamp((0.5 - s0.b) * 2.0, 0.0, 1.0);

  // 2A Unified Wave Typography: gentle soft contrast without thick black borders or split vector overlays!
  float hw = (uLineW * (0.92 + crest * uCrestGain)) * 0.5;
  float effBg = uBgLum * (1.0 - moat * 0.34);
  float alpha = clamp(mix(effBg, 0.96, crest) * uBright, 0.0, 1.0);

  float cR = (1.0 - smoothstep(max(0.0, hw - 0.52), hw + 0.52, abs(w0) / gradR)) * alpha;
  float dPhi = min(0.55, (uBaseFlowLag + vel * 0.48 + uShake * 0.38) * uRgbLag);
  vec3 cov;
  if (dPhi < 0.012) {
    cov = vec3(cR);
  } else {
    float cG = contourCov(pPx, h0, hX, hY, uPhase - dPhi, hw, alpha, t1, c1);
    float cB = contourCov(pPx, h0, hX, hY, uPhase - dPhi * 2.0, hw, alpha, t2, c2);
    cov = vec3(cR, cG, cB);
  }

  vec3 ink = mix(uOceanCol, tint.rgb, clamp(tint.a, 0.0, 1.0));
  ink = mix(ink, uAccentCol, clamp(heat * 0.82, 0.0, 0.90));
  vec3 raw = (uLightMode > 0.5) ? mix(uBgCol, ink, clamp(cov, 0.0, 1.0)) : clamp(uBgCol + ink * cov, 0.0, 1.0);
  gl_FragColor = vec4(gradeColor(raw), 1.0);
}
`;

class WaveShooterApp {
  constructor(canvas, onStateChange) {
    this.canvas = canvas;
    this.onStateChange = onStateChange || (() => {});
    const q = new URLSearchParams(location.search);
    this.testClock = q.get('testClock') === '1';

    this.params = { ...SHOOTER_DEFAULTS };
    this.state = 'title';
    this.paused = false;
    this.autoFire = true;
    this.phase = 0; this.elapsed = 0;
    this.lastNow = performance.now();
    this.fps = 60; this.frameCount = 0; this.fpsAccum = 0;
    this.boomSeq = 1;

    this.fw = 540; this.fh = 480; this.asp = 1.2;
    this.fCan = document.createElement('canvas'); this.fCtx = this.fCan.getContext('2d');
    this.tCan = document.createElement('canvas'); this.tCtx = this.tCan.getContext('2d');

    this.score = 0; this.hiScore = 0; this.waveNum = 1; this.nextBossScore = 900;
    try { this.hiScore = Number(localStorage.getItem('mpy_wave_shooter_hi') || '0') || 0; } catch (e) {}

    this.player = { x: 0.5, y: 0.80, vx: 0, hp: 3, maxHp: 3, lv: 1, inv: 0, fireCd: 0, muzzle: 0, recoil: 0 };
    this.bullets = []; this.eBullets = []; this.enemies = []; this.pickups = []; this.booms = []; this.sparks = [];
    this.boss = null; this.spawnCd = 0.5; this.shake = 0;
    this.ptr = { x: 0.5, y: 0.80, inside: false, hold: false };
    this.keys = {}; this.btnHover = 0;

    this.initGL();
    this.resize();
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
    gl.attachShader(prog, comp(gl.VERTEX_SHADER, VS_SHMUP));
    gl.attachShader(prog, comp(gl.FRAGMENT_SHADER, FS_SHMUP_1 + FS_SHMUP_2));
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
    ['uRes','uK1','uPhase','uWaveK','uBeta','uDisrupt','uChaos','uLineW','uCrestGain','uBgLum',
     'uContrast','uBright','uSat','uRgbLag','uBaseFlowLag','uShake','uLightMode',
     'uBgCol','uOceanCol','uAccentCol','uFieldTex','uTintTex','uBooms','uBoomSeed','uMuzzle']
      .forEach(n => { this.u[n] = gl.getUniformLocation(prog, n); });

    const mkTex = () => {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tex;
    };
    this.fieldTex = mkTex(); this.tintTex = mkTex();
  }

  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    this.cssW = Math.max(320, Math.floor(r.width));
    this.cssH = Math.max(320, Math.floor(r.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.cssW * this.dpr);
    this.canvas.height = Math.floor(this.cssH * this.dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const asp = this.cssW / this.cssH;
    if (asp >= 1) { this.fh = 480; this.fw = Math.min(860, Math.round(480 * asp)); }
    else { this.fw = 480; this.fh = Math.min(860, Math.round(480 / asp)); }
    this.fCan.width = this.fw; this.fCan.height = this.fh;
    this.tCan.width = this.fw; this.tCan.height = this.fh;
    this.asp = asp;
  }

  distNorm(ax, ay, bx, by) {
    const sx = this.asp >= 1 ? this.asp : 1, sy = this.asp >= 1 ? 1 : (1 / this.asp);
    return Math.hypot((ax - bx) * sx, (ay - by) * sy);
  }

  startGame() {
    this.state = 'play'; this.paused = false;
    this.score = 0; this.waveNum = 1; this.nextBossScore = 900;
    this.player = { x: 0.5, y: 0.84, vx: 0, hp: 3, maxHp: 3, lv: 1, inv: 0, fireCd: 0.08, muzzle: 0, recoil: 0 };
    this.bullets = []; this.eBullets = []; this.enemies = []; this.pickups = []; this.sparks = [];
    this.boss = null; this.spawnCd = 0.45; this.shake = 0;
    this.addBoom(0.5, 0.56, 0.85, 0.42, 1.5);
    this.onStateChange('state', this.state);
  }

  addBoom(x, y, amp = 1.0, speed = 0.34, decay = 1.20) {
    const seq = this.boomSeq++;
    this.booms.push({ x, y, r: 0.045, a: amp, speed, decay, s1: (seq * 2.39996) % 6.283, s2: (seq * 1.61803) % 6.283 });
    if (this.booms.length > 6) this.booms.shift();
  }

  addSparks(x, y, count = 7, spd = 0.30) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5, v = spd * (0.55 + Math.random() * 0.75);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.36, maxLife: 0.36 });
    }
  }

  hitStartBtn(u, v) {
    if (this.state === 'play') return false;
    const hw = this.asp >= 1 ? (0.16 / this.asp) : 0.22;
    return Math.abs(u - 0.5) <= hw && Math.abs(v - 0.56) <= 0.08;
  }

  bindEvents() {
    window.addEventListener('resize', () => { this.resize(); this.render(); });
    const getUv = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return { u: Core.clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1), v: Core.clamp((e.clientY - r.top) / Math.max(1, r.height), 0, 1) };
    };
    this.canvas.addEventListener('pointermove', (e) => {
      const { u, v } = getUv(e); this.ptr.x = u; this.ptr.y = v; this.ptr.inside = true;
      this.canvas.style.cursor = this.state === 'play' ? 'crosshair' : (this.hitStartBtn(u, v) ? 'pointer' : 'default');
    });
    this.canvas.addEventListener('pointerleave', () => { this.ptr.inside = false; this.ptr.hold = false; });
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const { u, v } = getUv(e); this.ptr.x = u; this.ptr.y = v; this.ptr.inside = true; this.ptr.hold = true;
      if (this.state !== 'play' && this.hitStartBtn(u, v)) this.startGame();
    });
    window.addEventListener('pointerup', () => { this.ptr.hold = false; });
    window.addEventListener('keydown', (e) => {
      const tg = (e.target && e.target.tagName) || '';
      if (tg === 'INPUT' || tg === 'TEXTAREA') return;
      const k = e.key.toLowerCase(); this.keys[k] = true;
      if (k === ' ' || k === 'enter') { if (this.state !== 'play') { e.preventDefault(); this.startGame(); } else if (k === ' ') e.preventDefault(); }
      else if (k === 'r' && this.state === 'over') this.startGame();
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
  }

  firePlayer() {
    const p = this.player; p.muzzle = 1.0; p.recoil = 1.0;
    const spd = -1.35, offX = 0.026 / Math.max(1, this.asp);
    if (p.lv === 1) this.bullets.push({ x: p.x, y: p.y - 0.055, vx: 0, vy: spd, age: 0 });
    else if (p.lv === 2) {
      this.bullets.push({ x: p.x - offX, y: p.y - 0.042, vx: -0.03, vy: spd, age: 0 });
      this.bullets.push({ x: p.x + offX, y: p.y - 0.042, vx:  0.03, vy: spd, age: 0 });
    } else {
      this.bullets.push({ x: p.x, y: p.y - 0.060, vx: 0, vy: spd * 1.04, age: 0 });
      this.bullets.push({ x: p.x - offX * 1.2, y: p.y - 0.038, vx: -0.18 / Math.max(1, this.asp * 0.7), vy: spd * 0.96, age: 0 });
      this.bullets.push({ x: p.x + offX * 1.2, y: p.y - 0.038, vx:  0.18 / Math.max(1, this.asp * 0.7), vy: spd * 0.96, age: 0 });
    }
    p.fireCd = p.lv >= 3 ? 0.13 : 0.15;
  }

  addScore(pts) {
    this.score += pts;
    if (this.score > this.hiScore) { this.hiScore = this.score; try { localStorage.setItem('mpy_wave_shooter_hi', String(this.hiScore)); } catch (e) {} }
    this.waveNum = 1 + Math.floor(this.score / 500);
    if (!this.boss && this.score >= this.nextBossScore) { this.spawnBoss(); this.nextBossScore += 1100; }
  }

  spawnEnemy() {
    const r = Math.random(), x = 0.09 + Math.random() * 0.82, spdMul = 1 + Math.min(0.65, (this.waveNum - 1) * 0.11);
    if (r < 0.48) this.enemies.push({ kind: 'scout', x, y: -0.06, vx: (Math.random() - 0.5) * 0.18, vy: 0.25 * spdMul, hp: 1, maxHp: 1, rad: 0.044, age: 0, fireCd: 9, hit: 0, spin: 0 });
    else if (r < 0.80) this.enemies.push({ kind: 'delta', x, y: -0.07, vx: 0, vy: 0.18 * spdMul, hp: 2, maxHp: 2, rad: 0.052, age: 0, fireCd: 0.9 + Math.random() * 0.6, hit: 0, spin: 0 });
    else this.enemies.push({ kind: 'heavy', x, y: -0.09, vx: 0, vy: 0.12 * spdMul, hp: 4, maxHp: 4, rad: 0.066, age: 0, fireCd: 1.35, hit: 0, spin: 0 });
  }

  spawnBoss() {
    const hp = 26 + this.waveNum * 8;
    this.boss = { x: 0.5, y: -0.14, ty: 0.24, hp, maxHp: hp, rad: 0.122, age: 0, fireCd: 1.0, hit: 0, spin: 0 };
    this.addBoom(0.5, 0.24, 1.15, 0.36, 1.05);
  }

  damagePlayer() {
    const p = this.player; if (p.inv > 0 || this.state !== 'play') return;
    p.hp--; p.inv = 1.6; p.lv = Math.max(1, p.lv - 1); this.shake = 1.0;
    this.addBoom(p.x, p.y, 1.20, 0.45, 1.25); this.addSparks(p.x, p.y, 12, 0.45);
    if (p.hp <= 0) { this.state = 'over'; this.onStateChange('state', this.state); }
  }

  update(dt) {
    dt = Math.min(0.05, Math.max(0, dt));
    this.elapsed += dt;
    this.phase += dt * this.params.flowSpeed;
    this.shake = Math.max(0, this.shake - dt * 2.8);

    const hoverGoal = (this.state !== 'play' && this.ptr.inside && this.hitStartBtn(this.ptr.x, this.ptr.y)) ? 1 : 0;
    this.btnHover = Core.lerp(this.btnHover, hoverGoal, Math.min(1, dt * 11));

    for (let i = this.booms.length - 1; i >= 0; i--) {
      const b = this.booms[i]; b.r += dt * b.speed; b.a = Math.max(0, b.a - dt * (b.decay || 1.20));
      if (b.a <= 0.01) this.booms.splice(i, 1);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }

    if (this.state !== 'play') {
      this.player.x = 0.5 + Math.sin(this.elapsed * 1.25) * (0.14 / Math.max(1, this.asp * 0.7));
      this.player.y = 0.80 + Math.cos(this.elapsed * 1.9) * 0.016;
      this.player.vx = Math.cos(this.elapsed * 1.25) * 0.22;
      this.player.muzzle = 0; this.player.recoil = 0;
      return;
    }

    const p = this.player, prevX = p.x;
    let kx = (this.keys['d'] || this.keys['arrowright'] ? 1 : 0) - (this.keys['a'] || this.keys['arrowleft'] ? 1 : 0);
    let ky = (this.keys['s'] || this.keys['arrowdown'] ? 1 : 0) - (this.keys['w'] || this.keys['arrowup'] ? 1 : 0);
    if (kx || ky) {
      const l = Math.hypot(kx, ky) || 1;
      p.x = Core.clamp(p.x + (kx / l) * (0.68 / Math.max(1, this.asp * 0.65)) * dt, 0.04, 0.96);
      p.y = Core.clamp(p.y + (ky / l) * 0.68 * dt, 0.14, 0.93);
    } else if (this.ptr.inside) {
      p.x = Core.lerp(p.x, Core.clamp(this.ptr.x, 0.04, 0.96), Math.min(1, dt * 18));
      p.y = Core.lerp(p.y, Core.clamp(this.ptr.y, 0.14, 0.93), Math.min(1, dt * 18));
    }
    p.vx = Core.lerp(p.vx, (p.x - prevX) / Math.max(0.008, dt), Math.min(1, dt * 14));
    p.inv = Math.max(0, p.inv - dt);
    p.muzzle = Math.max(0, p.muzzle - dt * 12);
    p.recoil = Math.max(0, p.recoil - dt * 14);
    p.fireCd = Math.max(0, p.fireCd - dt);
    if ((this.autoFire || this.ptr.hold || this.keys[' ']) && p.fireCd <= 0) this.firePlayer();

    this.spawnCd -= dt;
    if (this.spawnCd <= 0) {
      if (!this.boss) { this.spawnEnemy(); this.spawnCd = Math.max(0.32, 0.86 - (this.waveNum - 1) * 0.06); }
      else { if (this.enemies.length < 2) this.spawnEnemy(); this.spawnCd = 1.9; }
    }

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i]; b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -0.05 || b.x < -0.05 || b.x > 1.05) { this.bullets.splice(i, 1); continue; }
      let hitAny = false;
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (this.distNorm(b.x, b.y, e.x, e.y) < e.rad + 0.022) {
          e.hp--; e.hit = 1.0; hitAny = true;
          this.addSparks(b.x, b.y, 4, 0.25);
          if (e.hp <= 0) {
            this.addBoom(e.x, e.y, e.kind === 'heavy' ? 1.25 : 1.00, e.kind === 'heavy' ? 0.30 : 0.36, 1.15);
            this.addSparks(e.x, e.y, e.kind === 'heavy' ? 11 : 7, 0.36);
            this.addScore(e.kind === 'heavy' ? 120 : e.kind === 'delta' ? 60 : 30);
            if (e.kind === 'heavy' || Math.random() < 0.14) {
              this.pickups.push({ kind: (p.hp < p.maxHp && Math.random() < 0.30) ? 'hp' : 'lv', x: e.x, y: e.y, vy: 0.16, age: 0 });
            }
            this.enemies.splice(j, 1);
          } else {
            this.addBoom(b.x, b.y, 0.78, 0.38, 2.3); // sharp localized wave scramble on hit!
          }
          break;
        }
      }
      if (!hitAny && this.boss && this.distNorm(b.x, b.y, this.boss.x, this.boss.y) < this.boss.rad + 0.018) {
        this.boss.hp--; this.boss.hit = 1.0; hitAny = true;
        this.addSparks(b.x, b.y, 5, 0.28);
        if (this.boss.hp <= 0) {
          this.addBoom(this.boss.x, this.boss.y, 1.45, 0.28, 0.95);
          this.addSparks(this.boss.x, this.boss.y, 18, 0.52);
          this.pickups.push({ kind: 'lv', x: this.boss.x, y: this.boss.y, vy: 0.14, age: 0 });
          this.boss = null; this.addScore(400);
        } else {
          this.addBoom(b.x, b.y, 0.68, 0.40, 2.4);
        }
      }
      if (hitAny) this.bullets.splice(i, 1);
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.age += dt; e.hit = Math.max(0, e.hit - dt * 6.5); e.spin += dt * (e.kind === 'heavy' ? 1.4 : 0);
      if (e.kind === 'scout') e.x = Core.clamp(e.x + Math.sin(e.age * 4.2) * (0.20 / Math.max(1, this.asp * 0.7)) * dt, 0.05, 0.95);
      else e.x = Core.clamp(e.x + e.vx * dt, 0.06, 0.94);
      e.y += e.vy * dt; e.fireCd -= dt;
      if (e.fireCd <= 0 && e.y > 0.06 && e.y < 0.72) {
        const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
        this.eBullets.push({ x: e.x, y: e.y + 0.02, vx: (dx / d) * 0.40, vy: (dy / d) * 0.40, r: 0.016 });
        e.fireCd = e.kind === 'heavy' ? 1.55 : 1.85;
      }
      if (this.distNorm(e.x, e.y, p.x, p.y) < e.rad + 0.032) { this.damagePlayer(); this.addBoom(e.x, e.y, 1.05, 0.36); this.enemies.splice(i, 1); continue; }
      if (e.y > 1.09) this.enemies.splice(i, 1);
    }

    if (this.boss) {
      const bs = this.boss; bs.age += dt; bs.hit = Math.max(0, bs.hit - dt * 6.5); bs.spin += dt * 0.85;
      bs.y = Core.lerp(bs.y, bs.ty, Math.min(1, dt * 2.5)); bs.x = 0.5 + Math.sin(bs.age * 0.95) * 0.24;
      bs.fireCd -= dt;
      if (bs.fireCd <= 0 && bs.y > 0.16) {
        for (let k = 0; k < 7; k++) {
          const a = bs.spin + (k / 7) * Math.PI * 2;
          this.eBullets.push({ x: bs.x, y: bs.y, vx: Math.cos(a) * (0.34 / Math.max(1, this.asp * 0.7)), vy: Math.sin(a) * 0.34 + 0.08, r: 0.016 });
        }
        bs.fireCd = 1.08;
      }
      if (this.distNorm(bs.x, bs.y, p.x, p.y) < bs.rad + 0.032) this.damagePlayer();
    }

    for (let i = this.eBullets.length - 1; i >= 0; i--) {
      const eb = this.eBullets[i]; eb.x += eb.vx * dt; eb.y += eb.vy * dt;
      if (this.distNorm(eb.x, eb.y, p.x, p.y) < eb.r + 0.025) { this.damagePlayer(); this.eBullets.splice(i, 1); continue; }
      if (eb.y > 1.06 || eb.y < -0.06 || eb.x < -0.06 || eb.x > 1.06) this.eBullets.splice(i, 1);
    }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i]; pk.age += dt; pk.y += pk.vy * dt;
      if (this.distNorm(pk.x, pk.y, p.x, p.y) < 0.056) {
        if (pk.kind === 'hp') p.hp = Math.min(p.maxHp, p.hp + 1); else p.lv = Math.min(3, p.lv + 1);
        this.addBoom(pk.x, pk.y, 0.85, 0.42); this.addScore(50); this.pickups.splice(i, 1); continue;
      }
      if (pk.y > 1.06) this.pickups.splice(i, 1);
    }
  }

  paintField() {
    const g = this.fCtx, t = this.tCtx, W = this.fw, H = this.fh, U = Math.min(W, H), scU = U / 360;
    const pCol = this.params.playerHex, eCol = this.params.enemyHex, aCol = this.params.accentHex;
    const hudCol = this.params.lightMode ? '#1C1B19' : '#ECE8DF';

    g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0;
    g.fillStyle = 'rgb(0,0,128)'; g.fillRect(0, 0, W, H);
    t.clearRect(0, 0, W, H); t.shadowBlur = 8 * scU;

    const polyPath = (ctx, cx, cy, r, sides, rot) => {
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = rot + (i / sides) * Math.PI * 2;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    };
    const both = (tintCol, fStyle, fBlur, drawFn) => {
      g.shadowColor = 'rgb(215,0,175)'; g.shadowBlur = fBlur * scU; g.fillStyle = fStyle; drawFn(g);
      t.shadowColor = tintCol; t.shadowBlur = (fBlur + 2) * scU; t.fillStyle = tintCol; drawFn(t);
    };

    // 1. Player Delta Fighter (firing recoil squash + diamond muzzle flash)
    const p = this.player, mzG = this.params.muzzleGain;
    if (this.state !== 'over' && (p.inv <= 0 || Math.floor(this.elapsed * 18) % 2 === 0)) {
      const px = p.x * W, py = p.y * H, bank = Core.clamp(p.vx * 0.16, -0.22, 0.22);
      const sx = (1 - Math.abs(bank) * 0.24) * (1 + p.recoil * 0.16 * mzG), sy = 1 - p.recoil * 0.18 * mzG;
      const drawShip = (ctx) => {
        ctx.save(); ctx.translate(px, py + p.recoil * 3.5 * scU * mzG); ctx.scale(sx * scU, sy * scU); ctx.rotate(bank);
        ctx.beginPath();
        ctx.moveTo(0, -21); ctx.lineTo(19, 14); ctx.lineTo(6.5, 9.5); ctx.lineTo(0, 16); ctx.lineTo(-6.5, 9.5); ctx.lineTo(-19, 14);
        ctx.closePath(); ctx.fill(); ctx.restore();
      };
      const fl = (11 + Math.sin(this.elapsed * 44) * 4 + p.muzzle * 7 * mzG) * scU;
      both(pCol, 'rgb(175,165,215)', 7, (ctx) => {
        ctx.beginPath(); ctx.moveTo(px - 4.5*scU, py + 13*scU); ctx.lineTo(px, py + 14*scU + fl); ctx.lineTo(px + 4.5*scU, py + 13*scU); ctx.closePath(); ctx.fill();
      });
      both(p.muzzle > 0.45 && mzG > 0.2 ? aCol : pCol, `rgb(255,255,${Math.round(150 + p.muzzle * 105)})`, 9, drawShip);
      if (p.muzzle * mzG > 0.08) {
        const mr = (11 + p.muzzle * 10) * scU * Math.min(1.5, mzG);
        both(aCol, `rgb(255,${Math.round(255 * p.muzzle)},255)`, 8, (ctx) => {
          ctx.beginPath();
          ctx.moveTo(px, py - 22*scU - mr*1.1); ctx.lineTo(px + mr*0.72, py - 22*scU);
          ctx.lineTo(px, py - 22*scU + mr*0.45); ctx.lineTo(px - mr*0.72, py - 22*scU); ctx.closePath(); ctx.fill();
        });
      }
    }

    // 2. Wake-Bending Laser Bolts
    for (const b of this.bullets) {
      const bx = b.x * W, by = b.y * H, flk = 0.80 + 0.20 * Math.sin(this.elapsed * 55 + b.age * 40);
      both(pCol, `rgb(235,${Math.round(255 * flk)},245)`, 8, (ctx) => {
        ctx.beginPath(); ctx.moveTo(bx, by - 12*scU); ctx.lineTo(bx + 4.0*scU, by + 4*scU);
        ctx.lineTo(bx, by + 16*scU); ctx.lineTo(bx - 4.0*scU, by + 4*scU); ctx.closePath(); ctx.fill();
      });
    }

    // 3. Geometric Enemies with Hit Squash-Stretch + Flash
    for (const e of this.enemies) {
      const ex = e.x * W, ey = e.y * H, er = e.rad * U, esx = 1 + e.hit * 0.24, esy = 1 - e.hit * 0.20;
      both(e.hit > 0.25 ? aCol : eCol, `rgb(255,${e.hit > 0.15 ? 255 : 235},${Math.round(150 + e.hit * 105)})`, 9, (ctx) => {
        ctx.save(); ctx.translate(ex, ey); ctx.scale(esx, esy);
        if (e.kind === 'scout') { polyPath(ctx, 0, 0, er, 4, 0); ctx.fill(); }
        else if (e.kind === 'delta') {
          ctx.beginPath(); ctx.moveTo(0, er*1.15); ctx.lineTo(-er*1.05, -er*0.85);
          ctx.lineTo(0, -er*0.35); ctx.lineTo(er*1.05, -er*0.85); ctx.closePath(); ctx.fill();
        } else { polyPath(ctx, 0, 0, er, 6, e.spin); ctx.fill(); }
        ctx.restore();
      });
      if (e.kind === 'heavy') {
        g.shadowBlur = 0; g.fillStyle = 'rgb(20,12,128)';
        g.save(); g.translate(ex, ey); g.scale(esx, esy); polyPath(g, 0, 0, er * 0.48, 6, -e.spin); g.fill(); g.restore();
      }
    }

    // 4. Concentric Rotating Octagon Boss + Subtle Centered HP Bar
    if (this.boss) {
      const bs = this.boss, bx = bs.x * W, by = bs.y * H, br = bs.rad * U, bsx = 1 + bs.hit * 0.12, bsy = 1 - bs.hit * 0.10;
      both(bs.hit > 0.2 ? aCol : eCol, `rgb(255,245,${Math.round(160 + bs.hit * 95)})`, 11, (ctx) => {
        ctx.save(); ctx.translate(bx, by); ctx.scale(bsx, bsy); polyPath(ctx, 0, 0, br, 8, bs.spin); ctx.fill(); ctx.restore();
      });
      g.shadowBlur = 0; g.fillStyle = 'rgb(16,10,128)';
      g.save(); g.translate(bx, by); g.scale(bsx, bsy); polyPath(g, 0, 0, br * 0.68, 8, -bs.spin * 1.2); g.fill(); g.restore();
      both(aCol, `rgb(255,255,${Math.round(180 + bs.hit * 75)})`, 7, (ctx) => {
        ctx.save(); ctx.translate(bx, by); ctx.scale(bsx, bsy); polyPath(ctx, 0, 0, br * 0.40, 4, bs.spin * 2.0); ctx.fill(); ctx.restore();
      });
      const trackW = Math.min(W * 0.34, U * 0.52), tx = (W - trackW) * 0.5;
      g.shadowBlur = 0; g.fillStyle = 'rgb(44,70,128)'; g.fillRect(tx, 18 * scU, trackW, 3.6 * scU);
      both(aCol, 'rgb(65,248,142)', 2, (ctx) => { ctx.fillRect(tx, 18 * scU, trackW * Core.clamp(bs.hp / bs.maxHp, 0, 1), 3.6 * scU); });
    }

    // 5. Enemy Orbs, Pickups & Sparks
    for (const eb of this.eBullets) both(eCol, 'rgb(235,245,215)', 6, (ctx) => { ctx.beginPath(); ctx.arc(eb.x * W, eb.y * H, eb.r * U, 0, Math.PI * 2); ctx.fill(); });
    for (const pk of this.pickups) {
      const px = pk.x * W, py = pk.y * H, s = (8.5 + Math.sin(pk.age * 8) * 1.5) * scU;
      both(aCol, 'rgb(255,255,235)', 8, (ctx) => {
        if (pk.kind === 'hp') { ctx.fillRect(px - s, py - 2.6*scU, s*2, 5.2*scU); ctx.fillRect(px - 2.6*scU, py - s, 5.2*scU, s*2); }
        else { polyPath(ctx, px, py, s, 4, pk.age * 3); ctx.fill(); }
      });
    }
    g.shadowBlur = 4 * scU; t.shadowBlur = 4 * scU;
    for (const sp of this.sparks) {
      const k = sp.life / sp.maxLife;
      g.strokeStyle = `rgb(${Math.round(230*k)},${Math.round(245*k)},${Math.round(128+125*k)})`; t.strokeStyle = aCol;
      g.lineWidth = 2.2 * scU; t.lineWidth = 2.8 * scU;
      [g, t].forEach(ctx => { ctx.beginPath(); ctx.moveTo(sp.x*W, sp.y*H); ctx.lineTo((sp.x-sp.vx*0.045)*W, (sp.y-sp.vy*0.045)*H); ctx.stroke(); });
    }

    // 6. 2A Unified Same-Field Continuous Wave Typography (ZERO split DOM, ZERO scanline strip, ZERO strokeText!)
    const drawWaveText = (str, x, y, sz, weight, tintCol, align = 'center', baseline = 'middle', isMono = false, reliefR = 22) => {
      const fam = isMono ? 'ui-monospace, "SF Mono", Consolas, "PingFang SC", sans-serif' : '"PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif';
      const font = `${weight} ${Math.round(sz * scU)}px ${fam}`;
      g.font = font; g.textAlign = align; g.textBaseline = baseline;
      t.font = font; t.textAlign = align; t.textBaseline = baseline;
      g.shadowColor = 'rgb(0,0,86)'; g.shadowBlur = 3.0 * scU; g.fillStyle = `rgb(${reliefR},255,128)`;
      g.fillText(str, x, y);
      t.shadowColor = tintCol; t.shadowBlur = 2.6 * scU; t.fillStyle = tintCol;
      t.fillText(str, x, y);
    };

    if (this.params.showHud && this.state === 'play') {
      const scStr = String(this.score).padStart(5, '0');
      drawWaveText(scStr, 18 * scU, 14 * scU, 26, 700, hudCol, 'left', 'top', true, 10);
      const sw = g.measureText(scStr).width;
      for (let i = 0; i < this.player.maxHp; i++) {
        const hx = 18 * scU + sw + (16 + i * 16) * scU, hy = 27 * scU, on = i < this.player.hp;
        both(on ? pCol : hudCol, on ? 'rgb(36,255,132)' : 'rgb(16,90,128)', 2, (ctx) => { polyPath(ctx, hx, hy, (on ? 5.2 : 3.4) * scU, 4, 0); ctx.fill(); });
      }
      drawWaveText(`W${String(this.waveNum).padStart(2, '0')} · LV${this.player.lv}`, W - 18 * scU, 15 * scU, 23, 700, hudCol, 'right', 'top', true, 10);
    }

    if (this.state !== 'play') {
      drawWaveText(this.state === 'title' ? '波 纹 战 机' : '终  局', W * 0.5, H * 0.35, 52, 600, hudCol, 'center', 'middle', false, 24);
      if (this.state === 'over') drawWaveText(`SCORE  ${String(this.score).padStart(5, '0')}`, W * 0.5, H * 0.45, 22, 700, aCol, 'center', 'middle', true, 10);
      const sc = 1 + this.btnHover * 0.10, by = H * 0.56 - this.btnHover * 3 * scU;
      g.save(); t.save(); g.translate(W * 0.5, by); t.translate(W * 0.5, by); g.scale(sc, sc); t.scale(sc, sc);
      drawWaveText(this.state === 'title' ? '开  始' : '再  来', 0, 0, 35, 600, this.btnHover > 0.2 ? pCol : hudCol, 'center', 'middle', false, 22);
      if (this.btnHover > 0.02) {
        const uw = 50 * scU * (1 - Math.pow(1 - this.btnHover, 3));
        both(pCol, 'rgb(30,255,142)', 3, (ctx) => { ctx.fillRect(-uw, 25 * scU, uw * 2, 2.8 * scU); });
      }
      g.restore(); t.restore();
    }
  }

  render() {
    this.paintField();
    const gl = this.gl, u = this.u, p = this.params;
    gl.useProgram(this.prog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fieldTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.fCan); gl.uniform1i(u.uFieldTex, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tintTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.tCan); gl.uniform1i(u.uTintTex, 1);

    const a1 = (p.waveAngle * Math.PI) / 180;
    gl.uniform2f(u.uRes, this.cssW, this.cssH);
    gl.uniform2f(u.uK1, Math.cos(a1) * p.waveK, Math.sin(a1) * p.waveK);
    gl.uniform1f(u.uPhase, this.phase); gl.uniform1f(u.uWaveK, p.waveK); gl.uniform1f(u.uBeta, p.phaseBeta);
    gl.uniform1f(u.uDisrupt, p.disruptAmp); gl.uniform1f(u.uChaos, p.disruptChaos);
    gl.uniform1f(u.uLineW, p.lineWidth); gl.uniform1f(u.uCrestGain, p.crestGain); gl.uniform1f(u.uBgLum, p.bgLum);
    gl.uniform1f(u.uContrast, p.contrast); gl.uniform1f(u.uBright, p.brightness); gl.uniform1f(u.uSat, p.saturation);
    gl.uniform1f(u.uRgbLag, p.rgbLag); gl.uniform1f(u.uBaseFlowLag, p.flowSpeed * 0.14);
    gl.uniform1f(u.uShake, this.shake); gl.uniform1f(u.uLightMode, p.lightMode ? 1.0 : 0.0);
    gl.uniform3fv(u.uBgCol, hexToRgb01(p.bgHex)); gl.uniform3fv(u.uOceanCol, hexToRgb01(p.oceanHex)); gl.uniform3fv(u.uAccentCol, hexToRgb01(p.accentHex));
    gl.uniform4f(u.uMuzzle, this.player.x * this.cssW, (this.player.y - 0.065) * this.cssH, this.player.muzzle * p.muzzleGain, this.elapsed * 3.1);

    const minS = Math.min(this.cssW, this.cssH);
    const bm = new Float32Array(24), sd = new Float32Array(24);
    for (let i = 0; i < 6; i++) {
      const b = this.booms[i];
      if (b) {
        bm[i * 4] = b.x * this.cssW; bm[i * 4 + 1] = b.y * this.cssH; bm[i * 4 + 2] = b.r * minS; bm[i * 4 + 3] = b.a;
        sd[i * 4] = b.s1 || 0; sd[i * 4 + 1] = b.s2 || 0;
      }
    }
    gl.uniform4fv(u.uBooms, bm); gl.uniform4fv(u.uBoomSeed, sd);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  exportPNG() {
    this.render();
    const a = document.createElement('a'); a.href = this.canvas.toDataURL('image/png');
    a.download = `mpy-wave-shooter-${this.score}-${Date.now()}.png`; a.click();
  }

  exposeHooks() {
    window.__waveShooter = this;
    if (this.testClock) window.__clock = { step: (ms) => { const n = Math.max(1, Math.round(ms/16.6667)); for (let i=0;i<n;i++) this.update((ms/n)/1000); this.render(); } };
  }
}

window.SHOOTER_PALETTES = SHOOTER_PALETTES;
window.SHOOTER_DEFAULTS = SHOOTER_DEFAULTS;
window.WaveShooterApp = WaveShooterApp;