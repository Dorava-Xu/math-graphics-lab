// M:PY Contour Flow ('塑波') — Real-Time 3D Topographic Wave-Sculpting Puzzle & Sandbox
// Mathematical-Physical Unity (Literally impossible outside a continuous wave-line renderer!):
//   - A single Float32 terrain heightfield H(x,y) in [-1, +1] simultaneously:
//       (1) Bends the continuous GPU wave field W(p) = cos(dot(p, uK1) - ph + beta * H(p)) = 0
//           with directional topographic relief shading (peaks pop out warm, valleys sink cool!), AND
//       (2) Drives real 2D analytical-gradient marble physics F = -g * grad(H(x,y)) for flowing Phase Pearls!
//   - Left-Drag raises ridges (+H), Right-Drag carves channels/wells (-H), Middle/Shift flattens (H->0), Ctrl+Z undoes!
//   - Impacts & Well Resonances trigger 1A zero-overlay localized turbulent wave scrambling; 2A unified wave typography; zero audio!

const SCULPT_PALETTES = {
  moonSculpt:    { name: '冷月雕版', light: false, bgHex: '#0B111A', oceanHex: '#58749C', playerHex: '#76EFEA', enemyHex: '#F27A66', accentHex: '#F6C868' },
  celadonRelief: { name: '青瓷浮雕', light: false, bgHex: '#0C1614', oceanHex: '#4D7D72', playerHex: '#8BF5C7', enemyHex: '#EE8864', accentHex: '#F2DA7B' },
  paperWoodcut:  { name: '宣纸木刻', light: true,  bgHex: '#EFEAE1', oceanHex: '#A39A8C', playerHex: '#184F8A', enemyHex: '#C23B2B', accentHex: '#B57816' },
  obsidianMono:  { name: '墨玉极简', light: false, bgHex: '#121316', oceanHex: '#8F8C86', playerHex: '#F3F0EA', enemyHex: '#D8D3C9', accentHex: '#FAF7F0' }
};

const SCULPT_DEFAULTS = {
  palette: 'moonSculpt', lightMode: false, showHud: true,
  bgHex: '#0B111A', oceanHex: '#58749C', playerHex: '#76EFEA', enemyHex: '#F27A66', accentHex: '#F6C868',
  phaseBeta: 22.0,     // wave topographic relief depth β (8..40) — bends lines into unmistakable 3D hills/valleys!
  gravity: 1.15,       // pearl rolling gravity strength along -grad(H) (0.4..2.4)
  brushSize: 0.088,    // sculpting brush radius in normalized screen height (0.04..0.18)
  brushPower: 1.10,    // sculpting speed (0.4..2.2)
  disruptAmp: 1.25,    // localized 1A turbulent scramble on hazard shatter / well chime (0..2.2)
  waveK: 0.44,         // continuous wave contour density rad/px (0.24..0.72)
  waveAngle: -18,      // base wave angle deg (-90..90)
  lineWidth: 1.00,     // exact uniform analytical contour line width px
  bgLum: 0.25,         // calm flat-plain wave visibility
  contrast: 1.08,      // global contrast gamma
  flowSpeed: 0.65,     // calm wave flow speed rad/s
  rgbLag: 0.30         // subtle RGB prism shimmer on kinetic pearls & turbulence
};

function hexToRgb01(hex) {
  const s = String(hex || '#888888').replace('#', '');
  const n = parseInt(s.length === 3 ? s.replace(/(.)/g, '$1$1') : s, 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const VS_CF = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FS_CF_1 = `
precision highp float;
varying vec2 vUv;

uniform vec2 uRes, uK1;
uniform float uPhase, uWaveK, uBeta, uDisrupt, uLineW, uBgLum;
uniform float uContrast, uRgbLag, uLightMode, uShake;
uniform vec3 uBgCol, uOceanCol, uPlayerCol, uEnemyCol, uAccentCol;
uniform sampler2D uHeightTex; // R=(H+1)*0.5 (0.5=flat, >0.5=ridge, <0.5=valley), G=fixedRockMask, B=brushGlow
uniform sampler2D uFieldTex;  // R=entity height, G=entity crest/text, B:<0.5=text feather, >0.5=velocity RGB
uniform sampler2D uTintTex;   // RGB=semantic ink color, A=tint weight
uniform vec4 uScrams[6];      // (sxPx, syPx, radPx, amp) localized zero-overlay turbulent pockets!
uniform vec4 uScramSeed[6];   // (seedA, seedB, isHazardRed, 0)

// Single-Field Zero-Overlay Continuous Wave Sculptor:
// Calm sculpted terrain bends the exact same continuous lines by uBeta * H(p);
// Impacts & well resonances locally scramble passing contours without any extra painted ring layer!
float evalWave(vec2 pPx, float hTotal, float ph, out float outHeat, out float outRed) {
  vec2 warp = vec2(0.0);
  float turb = 0.0, chaosSum = 0.0, chaosWgt = 0.0;
  outHeat = 0.0; outRed = 0.0;
  float kC = uWaveK * 1.08;

  for (int i = 0; i < 6; i++) {
    vec4 sc = uScrams[i];
    if (sc.w < 0.004) continue;
    vec2 r = pPx - sc.xy;
    float R = max(26.0, sc.z);
    float maxD = R * 2.25;
    float d2 = dot(r, r);
    if (d2 > maxD * maxD) continue;
    float d = sqrt(d2) + 0.001;
    float cf = smoothstep(0.0, 20.0, d);
    vec4 sd = uScramSeed[i];
    float ang = atan(r.y, r.x);
    float aniso = mix(1.0, 0.86 + 0.22 * sin(ang * 3.0 + sd.x) + 0.12 * cos(ang * 5.0 - sd.y), cf);
    float e = clamp(exp(-d2 / (R * R * 1.15)) * sc.w * aniso, 0.0, 1.35);
    float wAmp = e * uDisrupt;
    vec2 dir = r / d, tanv = vec2(-dir.y, dir.x);
    warp += (tanv * (22.0 * sin(d * 0.075 - ph * 1.3 + sd.x) * cos(ang * 2.0 + sd.y) * cf)
           + dir  * (18.0 * cos(d * 0.062 - ph * 1.0 - sd.y) * smoothstep(0.0, 10.0, d))) * wAmp;
    vec2 qp = pPx + warp * 0.5;
    vec2 f1 = sc.xy + vec2(cos(sd.x), sin(sd.x)) * (R * 0.38);
    vec2 f2 = sc.xy + vec2(cos(sd.x + 2.1), sin(sd.x + 2.1)) * (R * 0.42);
    vec2 f3 = sc.xy + vec2(cos(sd.x + 4.2), sin(sd.x + 4.2)) * (R * 0.36);
    float c3 = cos(length(qp - f1) * kC * 1.06 - ph * 1.3 + sd.y)
             + cos(length(qp - f2) * kC * 0.94 - ph * 1.1 - sd.x)
             + cos(length(qp - f3) * kC * 1.22 - ph * 1.5 + sd.x * 1.5)
             + 0.55 * cos(dot(qp, vec2(-uK1.y, uK1.x)) * 1.05 + ph * 0.85);
    chaosSum += (c3 * 0.42) * wAmp;
    chaosWgt += wAmp;
    turb = max(turb, clamp(wAmp * 0.90, 0.0, 0.95));
    outHeat = max(outHeat, clamp(e * min(1.3, uDisrupt) * 0.90, 0.0, 1.0));
    outRed = max(outRed, clamp(e * sd.z, 0.0, 1.0));
  }

  vec2 wp = pPx + warp;
  float baseW = cos(dot(wp, uK1) - ph + hTotal);
  if (chaosWgt < 0.001) return baseW;
  float chaosW = clamp(chaosSum / max(0.001, chaosWgt), -1.4, 1.4);
  return mix(baseW, chaosW + 0.25 * baseW, smoothstep(0.02, 0.84, turb));
}
`;

const FS_CF_2 = `
float covAt(vec2 pPx, float h0, float hX, float hY, float ph, float hw, float alpha) {
  float a1, b1, a2, b2, a3, b3;
  float w0 = evalWave(pPx, h0, ph, a1, b1);
  float wX = evalWave(pPx + vec2(1.0, 0.0), hX, ph, a2, b2);
  float wY = evalWave(pPx + vec2(0.0, 1.0), hY, ph, a3, b3);
  float grad = max(0.024, length(vec2(wX - w0, wY - w0)));
  return (1.0 - smoothstep(max(0.0, hw - 0.52), hw + 0.52, abs(w0) / grad)) * alpha;
}

void main() {
  vec2 pPx = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec2 uv = clamp(pPx / uRes, 0.0, 1.0);
  vec2 tx = 1.0 / uRes;

  vec3 hs0 = texture2D(uHeightTex, uv).rgb;
  vec3 hsX = texture2D(uHeightTex, clamp(uv + vec2(tx.x, 0.0), 0.0, 1.0)).rgb;
  vec3 hsY = texture2D(uHeightTex, clamp(uv + vec2(0.0, tx.y), 0.0, 1.0)).rgb;
  float H0 = (hs0.r - 0.5) * 2.0, HX = (hsX.r - 0.5) * 2.0, HY = (hsY.r - 0.5) * 2.0;

  // Smooth 3px slope tap for crisp directional 3D topographic relief lighting (hills pop OUT, valleys sink IN!)
  float HX3 = (texture2D(uHeightTex, clamp(uv + vec2(tx.x * 3.0, 0.0), 0.0, 1.0)).r - 0.5) * 2.0;
  float HY3 = (texture2D(uHeightTex, clamp(uv + vec2(0.0, tx.y * 3.0), 0.0, 1.0)).r - 0.5) * 2.0;
  vec2 slope = vec2(HX3 - H0, HY3 - H0);
  float steep = clamp(length(slope) * 16.0, 0.0, 1.0);
  float dirLit = clamp(dot(slope, vec2(-0.707, -0.707)) * 22.0, -0.42, 0.72);
  float ridgeAmt = smoothstep(0.03, 0.65, H0);
  float valleyAmt = smoothstep(0.03, 0.65, -H0);

  vec3 s0 = texture2D(uFieldTex, uv).rgb;
  float fX = texture2D(uFieldTex, clamp(uv + vec2(tx.x, 0.0), 0.0, 1.0)).r;
  float fY = texture2D(uFieldTex, clamp(uv + vec2(0.0, tx.y), 0.0, 1.0)).r;
  vec4 tint = texture2D(uTintTex, uv);

  float tot0 = H0 * uBeta + s0.r * 5.8;
  float totX = HX * uBeta + fX * 5.8;
  float totY = HY * uBeta + fY * 5.8;

  float heat = 0.0, isRed = 0.0, d1, d2, e1, e2;
  float w0 = evalWave(pPx, tot0, uPhase, heat, isRed);
  float wX = evalWave(pPx + vec2(1.0, 0.0), totX, uPhase, d1, d2);
  float wY = evalWave(pPx + vec2(0.0, 1.0), totY, uPhase, e1, e2);
  float gradR = max(0.024, length(vec2(wX - w0, wY - w0)));

  // Topographic elevation naturally accentuates carved ridges & riverbeds right on the continuous contours!
  float topoBoost = clamp(steep * 0.42 + max(0.0, dirLit) * 0.36 + ridgeAmt * 0.14 + valleyAmt * 0.16, 0.0, 0.68);
  float crest = max(s0.g, max(heat * 0.56, topoBoost));
  float vel = max(clamp((s0.b - 0.5) * 2.0, 0.0, 1.0), heat * 0.85);
  float moat = clamp((0.5 - s0.b) * 2.0, 0.0, 1.0);

  float hw = (uLineW * (0.90 + crest * 1.38)) * 0.5;
  float effBg = clamp(uBgLum * (1.0 - moat * 0.34) + dirLit * 0.16, 0.04, 0.92);
  float alpha = clamp(mix(effBg, 0.98, crest), 0.0, 1.0);

  float cR = (1.0 - smoothstep(max(0.0, hw - 0.52), hw + 0.52, abs(w0) / gradR)) * alpha;
  float dPhi = min(0.50, (0.08 + vel * 0.46 + uShake * 0.35) * uRgbLag);
  vec3 cov;
  if (dPhi < 0.012) cov = vec3(cR);
  else cov = vec3(cR, covAt(pPx, tot0, totX, totY, uPhase - dPhi, hw, alpha), covAt(pPx, tot0, totX, totY, uPhase - dPhi * 2.0, hw, alpha));

  // Semantic Topographic Color: calm ocean -> warm sculpted ridge / cool carved riverbed -> pearls / wells / hazards!
  vec3 topoInk = mix(uOceanCol, uAccentCol, clamp(ridgeAmt * 0.62 + max(0.0, dirLit) * 0.25, 0.0, 0.72));
  topoInk = mix(topoInk, uPlayerCol, clamp(valleyAmt * 0.65, 0.0, 0.72));
  if (hs0.g > 0.08) topoInk = mix(topoInk, mix(uOceanCol, vec3(0.85), 0.45), clamp(hs0.g * 0.75, 0.0, 0.8));
  vec3 ink = mix(topoInk, tint.rgb, clamp(tint.a, 0.0, 1.0));
  vec3 scCol = mix(uAccentCol, uEnemyCol, clamp(isRed, 0.0, 1.0));
  ink = mix(ink, scCol, clamp(heat * 0.85, 0.0, 0.92));

  vec3 raw = (uLightMode > 0.5) ? mix(uBgCol, ink, clamp(cov, 0.0, 1.0)) : clamp(uBgCol + ink * cov, 0.0, 1.0);
  gl_FragColor = vec4(clamp((raw - 0.5) * uContrast + 0.5, 0.0, 1.0), 1.0);
}
`;

// 6 Handcrafted Progressive Topographic Wave-Carving Puzzles (coordinates in normalized [0..1] screen fractions!)
const SCULPT_LEVELS = [
  { name: '01 · 引流', hint: '左键拖拽隆起山脊挡流，或右键挖出青色河谷，将光珠导进右下共鸣井',
    emitters: [{ x: 0.16, y: 0.28, vx: 0.28, vy: 0.02, rate: 0.34 }],
    wells:    [{ x: 0.80, y: 0.72, need: 14 }],
    hazards:  [], rocks: [] },
  { name: '02 · 绕礁', hint: '红色熵障会震碎光珠引发乱波！在上下两侧捏出弯道绕过障碍',
    emitters: [{ x: 0.14, y: 0.50, vx: 0.32, vy: 0.00, rate: 0.32 }],
    wells:    [{ x: 0.85, y: 0.50, need: 16 }],
    hazards:  [{ x: 0.49, y: 0.50, r: 0.068 }], rocks: [] },
  { name: '03 · 双涧分流', hint: '在光流正前方隆起一座尖峰（左键点按），把一股光流一分为二同时灌满双井！',
    emitters: [{ x: 0.14, y: 0.50, vx: 0.31, vy: 0.00, rate: 0.26 }],
    wells:    [{ x: 0.82, y: 0.25, need: 12 }, { x: 0.82, y: 0.75, need: 12 }],
    hazards:  [{ x: 0.62, y: 0.50, r: 0.056 }], rocks: [] },
  { name: '04 · 悬谷越障', hint: '穿过固定基岩与双熵障之间的 S 形峡谷，右键深挖引力滑槽加速过弯',
    emitters: [{ x: 0.14, y: 0.24, vx: 0.29, vy: 0.06, rate: 0.30 }],
    wells:    [{ x: 0.85, y: 0.76, need: 16 }],
    hazards:  [{ x: 0.40, y: 0.30, r: 0.058 }, { x: 0.62, y: 0.68, r: 0.058 }],
    rocks:    [{ x: 0.50, y: 0.50, r: 0.095, h: 0.72 }] },
  { name: '05 · 引力回旋', hint: '前方全是熵障！在右侧捏出一道圆弧大回旋碗，把光流 180° 甩回左下方共鸣井',
    emitters: [{ x: 0.24, y: 0.28, vx: 0.34, vy: 0.00, rate: 0.30 }],
    wells:    [{ x: 0.24, y: 0.76, need: 16 }],
    hazards:  [{ x: 0.78, y: 0.26, r: 0.062 }, { x: 0.50, y: 0.52, r: 0.062 }], rocks: [] },
  { name: '06 · 三泉共振', hint: '终极塑波雕塑：用山脊劈流 + 河谷引流，同时点亮三座等高线共鸣井',
    emitters: [{ x: 0.14, y: 0.50, vx: 0.30, vy: 0.00, rate: 0.22 }],
    wells:    [{ x: 0.76, y: 0.20, need: 10 }, { x: 0.86, y: 0.50, need: 10 }, { x: 0.76, y: 0.80, need: 10 }],
    hazards:  [{ x: 0.48, y: 0.33, r: 0.052 }, { x: 0.48, y: 0.67, r: 0.052 }], rocks: [] }
];

class ContourFlowApp {
  constructor(canvas, onStateChange) {
    this.canvas = canvas;
    this.onStateChange = onStateChange || (() => {});
    const q = new URLSearchParams(location.search);
    this.testClock = q.get('testClock') === '1';

    this.params = { ...SCULPT_DEFAULTS };
    this.state = 'title';   // 'title' | 'play' | 'clear'
    this.mode = 'puzzle';   // 'puzzle' | 'sandbox'
    this.tool = 'raise';    // 'raise' | 'carve' | 'smooth' (left-drag uses tool; right-drag always carves; mid/shift always smooths!)
    this.levelIdx = 0;
    this.paused = false;
    this.phase = 0; this.elapsed = 0;
    this.lastNow = performance.now();
    this.fps = 60; this.frameCount = 0; this.fpsAccum = 0;
    this.scramSeq = 1;

    this.gw = 240; this.gh = 135;
    this.userH = new Float32Array(this.gw * this.gh);
    this.fixedH = new Float32Array(this.gw * this.gh);
    this.fixedM = new Float32Array(this.gw * this.gh);
    this.hRgba = new Uint8Array(this.gw * this.gh * 4);
    this.undoStack = []; this.hDirty = true;

    this.fw = 540; this.fh = 480; this.asp = 1.6; this.sx = 1.6; this.sy = 1.0;
    this.fCan = document.createElement('canvas'); this.fCtx = this.fCan.getContext('2d');
    this.tCan = document.createElement('canvas'); this.tCtx = this.tCan.getContext('2d');

    this.emitters = []; this.wells = []; this.hazards = []; this.pearls = []; this.scrams = [];
    this.shake = 0;
    this.ptr = { x: 0.5, y: 0.5, wx: 0.8, wy: 0.5, inside: false, down: false, activeTool: 'raise', prevWx: 0, prevWy: 0 };
    this.keys = {}; this.btnHover = 0; this.sbHover = 0;

    this.initGL();
    this.resize();
    this.loadTitleSculpture();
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
    gl.attachShader(prog, comp(gl.VERTEX_SHADER, VS_CF));
    gl.attachShader(prog, comp(gl.FRAGMENT_SHADER, FS_CF_1 + FS_CF_2));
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
    ['uRes','uK1','uPhase','uWaveK','uBeta','uDisrupt','uLineW','uBgLum','uContrast','uRgbLag','uLightMode','uShake',
     'uBgCol','uOceanCol','uPlayerCol','uEnemyCol','uAccentCol','uHeightTex','uFieldTex','uTintTex','uScrams','uScramSeed']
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
    this.heightTex = mkTex(); this.fieldTex = mkTex(); this.tintTex = mkTex();
  }

  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    this.cssW = Math.max(320, Math.floor(r.width));
    this.cssH = Math.max(320, Math.floor(r.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.cssW * this.dpr);
    this.canvas.height = Math.floor(this.cssH * this.dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const oldAsp = this.asp, asp = this.cssW / this.cssH;
    this.asp = asp;
    this.sx = asp >= 1 ? asp : 1;
    this.sy = asp >= 1 ? 1 : (1 / asp);
    if (asp >= 1) { this.fh = 480; this.fw = Math.min(860, Math.round(480 * asp)); }
    else { this.fw = 480; this.fh = Math.min(860, Math.round(480 / asp)); }
    this.fCan.width = this.fw; this.fCan.height = this.fh;
    this.tCan.width = this.fw; this.tCan.height = this.fh;
    if (Math.abs(oldAsp - asp) > 0.04) {
      this.allocGrid();
      if (this.state === 'title') this.loadTitleSculpture();
      else if (this.mode === 'puzzle') this.loadLevel(this.levelIdx, true);
      else this.loadSandbox('canyon');
    }
  }

  allocGrid() {
    if (this.asp >= 1) { this.gh = 136; this.gw = Math.min(260, Math.round(136 * this.asp)); }
    else { this.gw = 136; this.gh = Math.min(260, Math.round(136 / this.asp)); }
    const n = this.gw * this.gh;
    this.userH = new Float32Array(n); this.fixedH = new Float32Array(n);
    this.fixedM = new Float32Array(n); this.hRgba = new Uint8Array(n * 4);
    this.undoStack = []; this.hDirty = true;
  }

  syncHeightTex() {
    if (!this.hDirty) return;
    this.hDirty = false;
    const n = this.gw * this.gh, uH = this.userH, fH = this.fixedH, fM = this.fixedM, out = this.hRgba;
    for (let i = 0; i < n; i++) {
      const h = Core.clamp(uH[i] + fH[i], -1, 1);
      const j = i * 4;
      out[j] = Math.round((h * 0.5 + 0.5) * 255);
      out[j + 1] = Math.round(Core.clamp(fM[i], 0, 1) * 255);
      out[j + 2] = 0; out[j + 3] = 255;
    }
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.heightTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.gw, this.gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
  }

  sampleH(wx, wy) {
    const gx = Core.clamp((wx / this.sx) * (this.gw - 1), 0, this.gw - 1.001);
    const gy = Core.clamp((wy / this.sy) * (this.gh - 1), 0, this.gh - 1.001);
    const x0 = gx | 0, y0 = gy | 0, fx = gx - x0, fy = gy - y0;
    const i00 = y0 * this.gw + x0, i10 = i00 + 1, i01 = i00 + this.gw, i11 = i01 + 1;
    const h00 = this.userH[i00] + this.fixedH[i00], h10 = this.userH[i10] + this.fixedH[i10];
    const h01 = this.userH[i01] + this.fixedH[i01], h11 = this.userH[i11] + this.fixedH[i11];
    return Core.clamp((h00*(1-fx) + h10*fx)*(1-fy) + (h01*(1-fx) + h11*fx)*fy, -1, 1);
  }

  sampleGrad(wx, wy) {
    const e = 0.012;
    return {
      gx: (this.sampleH(wx + e, wy) - this.sampleH(wx - e, wy)) / (2 * e),
      gy: (this.sampleH(wx, wy + e) - this.sampleH(wx, wy - e)) / (2 * e)
    };
  }

  pushUndo() {
    this.undoStack.push(new Float32Array(this.userH));
    if (this.undoStack.length > 20) this.undoStack.shift();
  }

  undo() {
    if (!this.undoStack.length) return;
    this.userH.set(this.undoStack.pop());
    this.hDirty = true; this.render();
  }

  clearUserTerrain() {
    this.pushUndo();
    this.userH.fill(0);
    this.hDirty = true; this.render();
  }

  sculptStamp(wx, wy, tool, strength) {
    const R = this.params.brushSize;
    const cx = (wx / this.sx) * (this.gw - 1), cy = (wy / this.sy) * (this.gh - 1);
    const rx = Math.ceil((R / this.sx) * this.gw) + 1, ry = Math.ceil((R / this.sy) * this.gh) + 1;
    const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(this.gw - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(this.gh - 1, Math.ceil(cy + ry));
    const invR2 = 1 / (R * R);
    for (let y = y0; y <= y1; y++) {
      const py = (y / (this.gh - 1)) * this.sy, dy = py - wy;
      const row = y * this.gw;
      for (let x = x0; x <= x1; x++) {
        const px = (x / (this.gw - 1)) * this.sx, dx = px - wx;
        const q = (dx * dx + dy * dy) * invR2;
        if (q >= 1) continue;
        const fall = Math.pow(1 - q, 2.0);
        const idx = row + x;
        const lock = 1.0 - this.fixedM[idx];
        if (lock <= 0.05) continue;
        if (tool === 'smooth') this.userH[idx] *= (1 - Math.min(0.85, fall * strength * 2.2));
        else {
          const sign = tool === 'carve' ? -1 : 1;
          this.userH[idx] = Core.clamp(this.userH[idx] + sign * fall * strength * lock, -0.92, 0.92);
        }
      }
    }
    this.hDirty = true;
  }

  sculptStroke(ax, ay, bx, by, tool, dt) {
    const dist = Math.hypot(bx - ax, by - ay);
    const step = Math.max(0.008, this.params.brushSize * 0.22);
    const n = Math.max(1, Math.min(16, Math.ceil(dist / step)));
    const str = (0.048 * this.params.brushPower) * Math.min(2.2, Math.max(0.45, dt * 60)) / Math.sqrt(n);
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      this.sculptStamp(Core.lerp(ax, bx, u), Core.lerp(ay, by, u), tool, str);
    }
  }

  bakeFixedStamp(wx, wy, rad, hVal, isRock = false) {
    const invR2 = 1 / (rad * rad);
    for (let y = 0; y < this.gh; y++) {
      const py = (y / (this.gh - 1)) * this.sy, dy = py - wy, row = y * this.gw;
      for (let x = 0; x < this.gw; x++) {
        const px = (x / (this.gw - 1)) * this.sx, dx = px - wx, q = (dx * dx + dy * dy) * invR2;
        if (q >= 1) continue;
        const fall = Math.pow(1 - q, 2.0), idx = row + x;
        this.fixedH[idx] = Core.clamp(this.fixedH[idx] + hVal * fall, -0.92, 0.92);
        if (isRock) this.fixedM[idx] = Math.max(this.fixedM[idx], Math.min(1, fall * 1.4));
      }
    }
    this.hDirty = true;
  }

  loadTitleSculpture() {
    this.state = 'title'; this.mode = 'sandbox';
    this.userH.fill(0); this.fixedH.fill(0); this.fixedM.fill(0);
    this.wells = []; this.hazards = []; this.pearls = []; this.scrams = [];
    // Sculpt a live sinuous 3D topographic mountain-and-valley relief on the Title screen!
    for (let i = 0; i <= 26; i++) {
      const u = i / 26;
      const wx = this.sx * (0.08 + u * 0.84), wy = this.sy * (0.76 + Math.sin(u * Math.PI * 2.0) * 0.10);
      this.sculptStamp(wx, wy, 'carve', 0.24);
      this.sculptStamp(wx, wy - this.sy * 0.15, 'raise', 0.22);
    }
    this.emitters = [{ x: this.sx * 0.08, y: this.sy * 0.76, vx: 0.34, vy: 0.04, rate: 0.32, cd: 0.05 }];
    for (let k = 0; k < 14; k++) this.pearls.push({ x: this.sx * (0.12 + k * 0.055), y: this.sy * (0.76 + Math.sin(k * 0.45) * 0.08), vx: 0.26, vy: 0, age: k * 0.2, trail: [] });
    this.hDirty = true;
  }

  loadLevel(idx, keepUser = false) {
    this.levelIdx = ((idx % SCULPT_LEVELS.length) + SCULPT_LEVELS.length) % SCULPT_LEVELS.length;
    const lv = SCULPT_LEVELS[this.levelIdx];
    this.mode = 'puzzle'; this.state = 'play'; this.paused = false;
    if (!keepUser) { this.userH.fill(0); this.undoStack = []; }
    this.fixedH.fill(0); this.fixedM.fill(0);
    this.pearls = []; this.scrams = [];
    this.emitters = lv.emitters.map(e => ({ x: e.x * this.sx, y: e.y * this.sy, vx: e.vx, vy: e.vy, rate: e.rate, cd: 0.15 }));
    this.wells = lv.wells.map(w => ({ x: w.x * this.sx, y: w.y * this.sy, need: w.need, fill: 0, rad: 0.062, pulse: 0 }));
    this.hazards = lv.hazards.map(h => ({ x: h.x * this.sx, y: h.y * this.sy, r: h.r, spin: 0 }));
    for (const rk of lv.rocks) this.bakeFixedStamp(rk.x * this.sx, rk.y * this.sy, rk.r, rk.h, true);
    for (const w of this.wells) this.bakeFixedStamp(w.x, w.y, 0.095, -0.18, false);
    this.hDirty = true;
    this.onStateChange('level', { idx: this.levelIdx, name: lv.name, hint: lv.hint, mode: 'puzzle' });
  }

  loadSandbox(preset = 'canyon') {
    this.mode = 'sandbox'; this.state = 'play'; this.paused = false;
    this.userH.fill(0); this.fixedH.fill(0); this.fixedM.fill(0); this.undoStack = [];
    this.wells = []; this.hazards = []; this.pearls = []; this.scrams = [];
    this.emitters = [{ x: this.sx * 0.12, y: this.sy * 0.34, vx: 0.30, vy: 0.04, rate: 0.24, cd: 0.05 }];
    this.applySandboxPreset(preset);
    this.spawnPearlBurst(16);
    this.onStateChange('level', { idx: -1, name: '自由塑波', hint: '左键隆起山脊 · 右键挖出河谷 · 中键/Shift 抚平 · Space 撒一批光珠', mode: 'sandbox' });
  }

  applySandboxPreset(preset) {
    this.pushUndo();
    this.userH.fill(0);
    const cx = this.sx * 0.5, cy = this.sy * 0.5;
    for (let y = 0; y < this.gh; y++) {
      const py = (y / (this.gh - 1)) * this.sy, row = y * this.gw;
      for (let x = 0; x < this.gw; x++) {
        const px = (x / (this.gw - 1)) * this.sx;
        const nx = (px - cx) / (this.sx * 0.44), ny = (py - cy) / (this.sy * 0.44);
        let h = 0;
        if (preset === 'saddle') h = Core.clamp((nx * nx - ny * ny) * 0.46, -0.78, 0.78) * Math.exp(-(nx*nx + ny*ny) * 0.32);
        else if (preset === 'canyon') {
          const river = Math.sin(nx * 2.6) * 0.34 - ny;
          h = 0.58 * Math.exp(-Math.pow(river - 0.48, 2) * 5.2) + 0.58 * Math.exp(-Math.pow(river + 0.48, 2) * 5.2) - 0.62 * Math.exp(-river * river * 8.5);
        } else if (preset === 'vortex') {
          const r = Math.hypot(nx, ny), a = Math.atan2(ny, nx), sm = Math.min(1, r * 3.2);
          h = (-0.68 * Math.exp(-r * r * 1.4) + 0.34 * sm * Math.sin(r * 6.2 - a * 2.0) * Math.exp(-r * 0.85));
        }
        this.userH[row + x] = Core.clamp(h, -0.88, 0.88);
      }
    }
    this.hDirty = true; this.render();
  }

  spawnPearlBurst(count = 14) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const rx = this.ptr.inside ? this.ptr.wx : this.sx * 0.25;
      const ry = this.ptr.inside ? this.ptr.wy : this.sy * 0.35;
      this.pearls.push({ x: Core.clamp(rx + Math.cos(a) * 0.03, 0.04, this.sx - 0.04), y: Core.clamp(ry + Math.sin(a) * 0.03, 0.05, this.sy - 0.05), vx: Math.cos(a) * 0.14 + 0.10, vy: Math.sin(a) * 0.14, age: 0, trail: [] });
    }
    if (this.pearls.length > 75) this.pearls.splice(0, this.pearls.length - 75);
  }

  addScram(x, y, amp = 1.0, r = 0.045, speed = 0.22, decay = 1.35, isRed = 0) {
    const seq = this.scramSeq++;
    this.scrams.push({ x, y, r, a: amp, speed, decay, s1: (seq * 2.39996) % 6.283, s2: (seq * 1.61803) % 6.283, isRed });
    if (this.scrams.length > 6) this.scrams.shift();
  }

  hitBtn(u, v) {
    if (this.state === 'play') return null;
    if (this.state === 'clear') {
      const hw = this.asp >= 1 ? (0.16 / this.asp) : 0.24;
      return (Math.abs(u - 0.5) <= hw && Math.abs(v - 0.58) <= 0.08) ? 'next' : null;
    }
    const offU = this.asp >= 1 ? 0.19 : 0.24, bw = this.asp >= 1 ? 0.12 : 0.20;
    if (Math.abs(v - 0.55) <= 0.08) {
      if (Math.abs(u - (0.5 - offU)) <= bw) return 'puzzle';
      if (Math.abs(u - (0.5 + offU)) <= bw) return 'sandbox';
    }
    return null;
  }

  bindEvents() {
    window.addEventListener('resize', () => { this.resize(); this.render(); });
    const getPos = (e) => {
      const r = this.canvas.getBoundingClientRect();
      const u = Core.clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
      const v = Core.clamp((e.clientY - r.top) / Math.max(1, r.height), 0, 1);
      return { u, v, wx: u * this.sx, wy: v * this.sy };
    };
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('pointermove', (e) => {
      const pos = getPos(e);
      this.ptr.x = pos.u; this.ptr.y = pos.v; this.ptr.wx = pos.wx; this.ptr.wy = pos.wy; this.ptr.inside = true;
      if (this.state !== 'play') {
        this.canvas.style.cursor = this.hitBtn(pos.u, pos.v) ? 'pointer' : 'default';
      } else {
        this.canvas.style.cursor = 'crosshair';
        if (this.ptr.down) {
          this.sculptStroke(this.ptr.prevWx, this.ptr.prevWy, pos.wx, pos.wy, this.ptr.activeTool, 0.016);
          this.ptr.prevWx = pos.wx; this.ptr.prevWy = pos.wy;
        }
      }
    });
    this.canvas.addEventListener('pointerleave', () => { this.ptr.inside = false; this.ptr.down = false; });
    this.canvas.addEventListener('pointerdown', (e) => {
      const pos = getPos(e);
      this.ptr.x = pos.u; this.ptr.y = pos.v; this.ptr.wx = pos.wx; this.ptr.wy = pos.wy; this.ptr.inside = true;
      if (this.state !== 'play') {
        if (e.button === 0) {
          const hit = this.hitBtn(pos.u, pos.v);
          if (hit === 'puzzle') this.loadLevel(0);
          else if (hit === 'sandbox') this.loadSandbox('canyon');
          else if (hit === 'next') this.loadLevel(this.levelIdx + 1);
        }
        return;
      }
      let t = this.tool;
      if (e.button === 2) t = 'carve';
      else if (e.button === 1 || e.shiftKey) t = 'smooth';
      this.pushUndo();
      this.ptr.down = true; this.ptr.activeTool = t; this.ptr.prevWx = pos.wx; this.ptr.prevWy = pos.wy;
      this.sculptStamp(pos.wx, pos.wy, t, 0.055 * this.params.brushPower);
    });
    window.addEventListener('pointerup', () => { this.ptr.down = false; });
    this.canvas.addEventListener('wheel', (e) => {
      if (this.state !== 'play') return;
      e.preventDefault();
      this.params.brushSize = Core.clamp(this.params.brushSize * (e.deltaY > 0 ? 0.90 : 1.11), 0.04, 0.18);
      this.onStateChange('brush', this.params.brushSize);
    }, { passive: false });
    window.addEventListener('keydown', (e) => {
      const tg = (e.target && e.target.tagName) || '';
      if (tg === 'INPUT' || tg === 'TEXTAREA') return;
      const k = e.key.toLowerCase(); this.keys[k] = true;
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); this.undo(); }
      else if (k === 'c' && this.state === 'play') this.clearUserTerrain();
      else if (k === ' ' && this.state === 'play') { e.preventDefault(); this.spawnPearlBurst(12); }
      else if (k === 'enter' && this.state !== 'play') { e.preventDefault(); if (this.state === 'clear') this.loadLevel(this.levelIdx + 1); else this.loadLevel(0); }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
  }

  update(dt) {
    dt = Math.min(0.05, Math.max(0, dt));
    this.elapsed += dt;
    this.phase += dt * this.params.flowSpeed;
    this.shake = Math.max(0, this.shake - dt * 2.8);

    const hBtn = (this.state !== 'play' && this.ptr.inside) ? this.hitBtn(this.ptr.x, this.ptr.y) : null;
    this.btnHover = Core.lerp(this.btnHover, (hBtn === 'puzzle' || hBtn === 'next') ? 1 : 0, Math.min(1, dt * 11));
    this.sbHover  = Core.lerp(this.sbHover,  hBtn === 'sandbox' ? 1 : 0, Math.min(1, dt * 11));

    // Continuous sculpting while holding mouse still (lets you build tall peaks or deep bowls effortlessly!)
    if (this.state === 'play' && this.ptr.down && this.ptr.inside) {
      this.sculptStamp(this.ptr.wx, this.ptr.wy, this.ptr.activeTool, 0.72 * this.params.brushPower * dt);
    }

    for (let i = this.scrams.length - 1; i >= 0; i--) {
      const s = this.scrams[i]; s.r += dt * s.speed; s.a = Math.max(0, s.a - dt * s.decay);
      if (s.a <= 0.01) this.scrams.splice(i, 1);
    }
    for (const h of this.hazards) h.spin += dt * 1.4;
    for (const w of this.wells) w.pulse = Math.max(0, w.pulse - dt * 2.8);

    // Emit Phase Pearls continuously from Emitters
    const maxP = this.mode === 'sandbox' ? 75 : 46;
    for (const em of this.emitters) {
      em.cd -= dt;
      if (em.cd <= 0 && this.pearls.length < maxP) {
        em.cd = em.rate;
        const jit = (Math.random() - 0.5) * 0.014;
        this.pearls.push({ x: em.x, y: em.y + jit, vx: em.vx, vy: em.vy + jit * 0.5, age: 0, trail: [] });
      }
    }

    // Sub-stepped Real Gradient Physics: F = -g * grad(H(x,y))!
    const sub = 3, hdt = dt / sub, grav = 0.24 * this.params.gravity, drag = Math.pow(0.84, hdt);
    const maxSpd = 0.72;
    for (let i = this.pearls.length - 1; i >= 0; i--) {
      const p = this.pearls[i];
      p.age += dt;
      let dead = false;
      for (let s = 0; s < sub; s++) {
        const g = this.sampleGrad(p.x, p.y);
        p.vx = (p.vx - g.gx * grav * hdt) * drag;
        p.vy = (p.vy - g.gy * grav * hdt) * drag;
        const sp = Math.hypot(p.vx, p.vy);
        if (sp > maxSpd) { p.vx = (p.vx / sp) * maxSpd; p.vy = (p.vy / sp) * maxSpd; }
        p.x += p.vx * hdt; p.y += p.vy * hdt;

        if (this.mode === 'sandbox') {
          if (p.x < 0.03) { p.x = 0.03; p.vx = Math.abs(p.vx) * 0.75; }
          if (p.x > this.sx - 0.03) { p.x = this.sx - 0.03; p.vx = -Math.abs(p.vx) * 0.75; }
          if (p.y < 0.04) { p.y = 0.04; p.vy = Math.abs(p.vy) * 0.75; }
          if (p.y > this.sy - 0.04) { p.y = this.sy - 0.04; p.vy = -Math.abs(p.vy) * 0.75; }
        } else if (p.x < -0.04 || p.x > this.sx + 0.04 || p.y < -0.04 || p.y > this.sy + 0.04 || p.age > 16) {
          dead = true; break;
        }

        // Check Entropy Hazards -> shatter pearl into wild localized 1A red wave turbulence!
        for (const hz of this.hazards) {
          if (Math.hypot(p.x - hz.x, p.y - hz.y) < hz.r + 0.014) {
            this.addScram(p.x, p.y, 1.15, 0.045, 0.24, 1.5, 1);
            this.shake = Math.min(1, this.shake + 0.25);
            dead = true; break;
          }
        }
        if (dead) break;

        // Check Resonance Wells -> capture pearl, bloom warm cyan/gold resonance scramble & fill well!
        for (const wl of this.wells) {
          const dw = Math.hypot(p.x - wl.x, p.y - wl.y);
          if (dw < wl.rad) {
            wl.fill = Math.min(wl.need, wl.fill + 1);
            wl.pulse = 1.0;
            this.addScram(wl.x, wl.y, 0.85, 0.04, 0.20, 1.8, 0);
            dead = true; break;
          }
        }
        if (dead) break;
      }
      if (dead) { this.pearls.splice(i, 1); continue; }
      p.trail.push([p.x, p.y]);
      if (p.trail.length > 9) p.trail.shift();
    }

    // Gentle pearl-to-pearl separation so streams fan gracefully in Sandbox & Multi-Well puzzles
    for (let i = 0; i < this.pearls.length; i++) {
      for (let j = i + 1; j < this.pearls.length; j++) {
        const a = this.pearls[i], b = this.pearls[j];
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 > 1e-6 && d2 < 0.00055) {
          const d = Math.sqrt(d2), f = (0.0235 - d) * 4.5 * dt;
          const nx = dx / d, ny = dy / d;
          a.vx -= nx * f; a.vy -= ny * f; b.vx += nx * f; b.vy += ny * f;
        }
      }
    }

    // Check Puzzle Clear (all wells filled!)
    if (this.state === 'play' && this.mode === 'puzzle' && this.wells.length && this.wells.every(w => w.fill >= w.need)) {
      this.state = 'clear';
      for (const w of this.wells) this.addScram(w.x, w.y, 1.30, 0.06, 0.26, 0.85, 0);
      this.onStateChange('state', this.state);
    }
  }

  paintField() {
    const g = this.fCtx, t = this.tCtx, W = this.fw, H = this.fh, scX = W / this.sx, scY = H / this.sy, scU = Math.min(W, H) / 360;
    const pCol = this.params.playerHex, eCol = this.params.enemyHex, aCol = this.params.accentHex;
    const hudCol = this.params.lightMode ? '#1C1B19' : '#ECE8DF';

    g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0; g.globalAlpha = 1;
    g.fillStyle = 'rgb(0,0,128)'; g.fillRect(0, 0, W, H);
    t.clearRect(0, 0, W, H); t.shadowBlur = 6 * scU; t.globalAlpha = 1;

    const polyPath = (ctx, cx, cy, r, sides, rot) => {
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = rot + (i / sides) * Math.PI * 2;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    };

    // 1. Emitters (geometric diamond aperture + flow direction arrow)
    for (const em of this.emitters) {
      const ex = em.x * scX, ey = em.y * scY, ea = Math.atan2(em.vy, em.vx);
      [g, t].forEach((ctx, idx) => {
        ctx.save(); ctx.translate(ex, ey); ctx.rotate(ea);
        ctx.strokeStyle = idx === 0 ? 'rgb(160,245,165)' : pCol; ctx.lineWidth = (idx === 0 ? 3.2 : 3.6) * scU;
        ctx.shadowBlur = 6 * scU; ctx.shadowColor = idx === 0 ? 'rgb(120,210,160)' : pCol;
        polyPath(ctx, 0, 0, 12 * scU, 4, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(14 * scU, -5 * scU); ctx.lineTo(22 * scU, 0); ctx.lineTo(14 * scU, 5 * scU); ctx.stroke();
        ctx.restore();
      });
    }

    // 2. Resonance Wells (concentric wave-carved progress rings!)
    for (const wl of this.wells) {
      const wx = wl.x * scX, wy = wl.y * scY, wr = wl.rad * scX, frac = Core.clamp(wl.fill / wl.need, 0, 1);
      const col = frac >= 1 ? aCol : pCol;
      [g, t].forEach((ctx, idx) => {
        ctx.save(); ctx.shadowBlur = (6 + wl.pulse * 6) * scU; ctx.shadowColor = idx === 0 ? 'rgb(150,230,190)' : col;
        ctx.strokeStyle = idx === 0 ? 'rgb(100,155,140)' : col; ctx.globalAlpha = idx === 0 ? 1 : 0.55;
        ctx.lineWidth = 2.4 * scU; ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.stroke();
        if (frac > 0.01) {
          ctx.globalAlpha = 1; ctx.strokeStyle = idx === 0 ? 'rgb(200,255,195)' : aCol; ctx.lineWidth = 5.0 * scU;
          ctx.beginPath(); ctx.arc(wx, wy, wr, -Math.PI * 0.5, -Math.PI * 0.5 + frac * Math.PI * 2); ctx.stroke();
        }
        ctx.globalAlpha = 0.85; ctx.fillStyle = idx === 0 ? `rgb(${Math.round(140+wl.pulse*90)},240,175)` : col;
        polyPath(ctx, wx, wy, (6.5 + wl.pulse * 3.5) * scU, 4, this.elapsed * 1.4); ctx.fill();
        ctx.restore();
      });
    }

    // 3. Entropy Hazards (rotating jagged coral-red obstacle rings!)
    for (const hz of this.hazards) {
      const hx = hz.x * scX, hy = hz.y * scY, hr = hz.r * scX;
      [g, t].forEach((ctx, idx) => {
        ctx.save(); ctx.shadowBlur = 8 * scU; ctx.shadowColor = idx === 0 ? 'rgb(210,230,220)' : eCol;
        ctx.fillStyle = idx === 0 ? 'rgb(225,220,210)' : eCol;
        polyPath(ctx, hx, hy, hr * 0.72, 6, hz.spin); ctx.fill();
        ctx.strokeStyle = idx === 0 ? 'rgb(255,255,235)' : eCol; ctx.lineWidth = 3.0 * scU;
        polyPath(ctx, hx, hy, hr, 6, -hz.spin * 0.7); ctx.stroke();
        ctx.restore();
      });
    }

    // 4. Rolling Phase Pearls + Silky Gradient Trails
    for (const p of this.pearls) {
      const px = p.x * scX, py = p.y * scY;
      if (p.trail.length > 1) {
        [g, t].forEach((ctx, idx) => {
          ctx.save(); ctx.beginPath();
          for (let k = 0; k < p.trail.length; k++) {
            const tx = p.trail[k][0] * scX, ty = p.trail[k][1] * scY;
            if (k === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
          }
          ctx.strokeStyle = idx === 0 ? 'rgb(140,195,185)' : pCol; ctx.globalAlpha = idx === 0 ? 1 : 0.72;
          ctx.lineWidth = 3.2 * scU; ctx.lineCap = 'round'; ctx.shadowBlur = 4 * scU; ctx.stroke(); ctx.restore();
        });
      }
      g.shadowBlur = 7 * scU; g.shadowColor = 'rgb(220,255,215)'; g.fillStyle = 'rgb(240,255,220)';
      g.beginPath(); g.arc(px, py, 6.2 * scU, 0, Math.PI * 2); g.fill();
      t.save(); t.fillStyle = pCol; t.shadowColor = pCol; t.shadowBlur = 8 * scU;
      t.beginPath(); t.arc(px, py, 6.8 * scU, 0, Math.PI * 2); t.fill(); t.restore();
    }

    // 5. Subtle Sculpting Brush Ring Preview (shows exact radius & raise/carve/smooth mode!)
    if (this.state === 'play' && this.ptr.inside) {
      const bx = this.ptr.wx * scX, by = this.ptr.wy * scY, br = this.params.brushSize * scX;
      const curT = this.ptr.down ? this.ptr.activeTool : (this.keys['shift'] ? 'smooth' : this.tool);
      const bCol = curT === 'carve' ? pCol : (curT === 'smooth' ? hudCol : aCol);
      [g, t].forEach((ctx, idx) => {
        ctx.save(); ctx.setLineDash([5 * scU, 5 * scU]);
        ctx.strokeStyle = idx === 0 ? 'rgb(40,165,135)' : bCol; ctx.globalAlpha = idx === 0 ? 1 : 0.65;
        ctx.lineWidth = 1.8 * scU; ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      });
    }

    // 6. 2A Unified Same-Field Continuous Wave Typography (ZERO split DOM, ZERO heavy strokeText!)
    const drawWaveText = (str, x, y, sz, weight, tintCol, align = 'center', baseline = 'middle', isMono = false, reliefR = 16) => {
      const fam = isMono ? 'ui-monospace, "SF Mono", Consolas, "PingFang SC", sans-serif' : '"PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif';
      const font = `${weight} ${Math.round(sz * scU)}px ${fam}`;
      g.font = font; g.textAlign = align; g.textBaseline = baseline;
      t.font = font; t.textAlign = align; t.textBaseline = baseline;
      g.shadowColor = 'rgb(0,0,86)'; g.shadowBlur = 3.0 * scU; g.fillStyle = `rgb(${reliefR},255,128)`; g.fillText(str, x, y);
      t.shadowColor = tintCol; t.shadowBlur = 2.6 * scU; t.fillStyle = tintCol; t.fillText(str, x, y);
    };

    if (this.params.showHud && this.state === 'play') {
      const lbl = this.mode === 'puzzle' ? `L${String(this.levelIdx + 1).padStart(2, '0')}/${SCULPT_LEVELS.length}` : 'SANDBOX';
      drawWaveText(lbl, 18 * scU, 14 * scU, 24, 700, hudCol, 'left', 'top', true, 10);
      if (this.mode === 'puzzle') {
        const tot = this.wells.reduce((s, w) => s + w.fill, 0), need = this.wells.reduce((s, w) => s + w.need, 0);
        drawWaveText(`${tot}/${need}`, W - 18 * scU, 14 * scU, 24, 700, aCol, 'right', 'top', true, 10);
      } else {
        drawWaveText(`${this.pearls.length}P`, W - 18 * scU, 14 * scU, 24, 700, pCol, 'right', 'top', true, 10);
      }
    }

    if (this.state !== 'play') {
      if (this.state === 'title') {
        drawWaveText('塑   波', W * 0.5, H * 0.30, 56, 600, hudCol, 'center', 'middle', false, 20);
        const off = W * (this.asp >= 1 ? 0.19 : 0.24);
        const drawTitleBtn = (txt, bx, hov, col) => {
          const sc = 1 + hov * 0.10, by = H * 0.55 - hov * 3 * scU;
          g.save(); t.save(); g.translate(bx, by); t.translate(bx, by); g.scale(sc, sc); t.scale(sc, sc);
          drawWaveText(txt, 0, 0, this.asp >= 1 ? 28 : 24, 600, hov > 0.2 ? col : hudCol, 'center', 'middle', false, 16);
          if (hov > 0.02) { const uw = 52 * scU * hov; g.fillStyle = 'rgb(24,255,142)'; g.fillRect(-uw, 22 * scU, uw * 2, 2.8 * scU); t.fillStyle = col; t.fillRect(-uw, 22 * scU, uw * 2, 2.8 * scU); }
          g.restore(); t.restore();
        };
        drawTitleBtn('开始解谜', W * 0.5 - off, this.btnHover, aCol);
        drawTitleBtn('自由塑波', W * 0.5 + off, this.sbHover, pCol);
      } else {
        drawWaveText(`L${String(this.levelIdx + 1).padStart(2, '0')} 共 鸣 完 成`, W * 0.5, H * 0.36, 46, 600, aCol, 'center', 'middle', false, 20);
        const sc = 1 + this.btnHover * 0.10, by = H * 0.58 - this.btnHover * 3 * scU;
        g.save(); t.save(); g.translate(W * 0.5, by); t.translate(W * 0.5, by); g.scale(sc, sc); t.scale(sc, sc);
        drawWaveText(this.levelIdx + 1 < SCULPT_LEVELS.length ? '下 一 关' : '再 玩 一 轮', 0, 0, 32, 600, this.btnHover > 0.2 ? pCol : hudCol, 'center', 'middle', false, 18);
        if (this.btnHover > 0.02) { const uw = 54 * scU * this.btnHover; g.fillStyle = 'rgb(24,255,142)'; g.fillRect(-uw, 24 * scU, uw * 2, 2.8 * scU); t.fillStyle = pCol; t.fillRect(-uw, 24 * scU, uw * 2, 2.8 * scU); }
        g.restore(); t.restore();
      }
    }
  }

  render() {
    this.syncHeightTex();
    this.paintField();
    const gl = this.gl, u = this.u, p = this.params;
    gl.useProgram(this.prog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fieldTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.fCan); gl.uniform1i(u.uFieldTex, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tintTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.tCan); gl.uniform1i(u.uTintTex, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.heightTex); gl.uniform1i(u.uHeightTex, 2);

    const a1 = (p.waveAngle * Math.PI) / 180;
    gl.uniform2f(u.uRes, this.cssW, this.cssH);
    gl.uniform2f(u.uK1, Math.cos(a1) * p.waveK, Math.sin(a1) * p.waveK);
    gl.uniform1f(u.uPhase, this.phase); gl.uniform1f(u.uWaveK, p.waveK); gl.uniform1f(u.uBeta, p.phaseBeta);
    gl.uniform1f(u.uDisrupt, p.disruptAmp); gl.uniform1f(u.uLineW, p.lineWidth); gl.uniform1f(u.uBgLum, p.bgLum);
    gl.uniform1f(u.uContrast, p.contrast); gl.uniform1f(u.uRgbLag, p.rgbLag);
    gl.uniform1f(u.uLightMode, p.lightMode ? 1.0 : 0.0); gl.uniform1f(u.uShake, this.shake);
    gl.uniform3fv(u.uBgCol, hexToRgb01(p.bgHex)); gl.uniform3fv(u.uOceanCol, hexToRgb01(p.oceanHex));
    gl.uniform3fv(u.uPlayerCol, hexToRgb01(p.playerHex)); gl.uniform3fv(u.uEnemyCol, hexToRgb01(p.enemyHex));
    gl.uniform3fv(u.uAccentCol, hexToRgb01(p.accentHex));

    const pxScale = Math.min(this.cssW, this.cssH);
    const scArr = new Float32Array(24), sdArr = new Float32Array(24);
    for (let i = 0; i < 6; i++) {
      const sc = this.scrams[i];
      if (sc) { scArr[i*4] = sc.x * pxScale; scArr[i*4+1] = sc.y * pxScale; scArr[i*4+2] = sc.r * pxScale; scArr[i*4+3] = sc.a; sdArr[i*4] = sc.s1; sdArr[i*4+1] = sc.s2; sdArr[i*4+2] = sc.isRed || 0; }
    }
    gl.uniform4fv(u.uScrams, scArr); gl.uniform4fv(u.uScramSeed, sdArr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  exportPNG() {
    this.render();
    const a = document.createElement('a'); a.href = this.canvas.toDataURL('image/png');
    a.download = `mpy-contour-flow-${this.mode}-${Date.now()}.png`; a.click();
  }

  exposeHooks() {
    window.__contourFlow = this;
    if (this.testClock) window.__clock = { step: (ms) => { const n = Math.max(1, Math.round(ms/16.6667)); for (let i=0;i<n;i++) this.update((ms/n)/1000); this.render(); } };
  }
}

window.SCULPT_PALETTES = SCULPT_PALETTES;
window.SCULPT_DEFAULTS = SCULPT_DEFAULTS;
window.SCULPT_LEVELS = SCULPT_LEVELS;
window.ContourFlowApp = ContourFlowApp;