// M:PY Silent Wave ('静默波纹') — Single-Field Continuous Wave Sonar Stealth Game
// Core Mechanics Born Directly from Wave Physics:
//   - Hidden in Calm Waves: Obstacles, Beacons & Patrolling Hunters fade silently into orderly flowing base waves.
//   - Sonar Pulse (Left-Click / Space): Expanding wave-front sweeps outward with real 2D ray-cast shadows, revealing hidden geometry & echoing back!
//   - Directional Wave Stealth: Gliding slowly or parallel to waveAngle stays silent; sprinting (Shift) or cutting across waves tears a bright turbulent wake!
//   - Decoy Pebble (Right-Click / E): Toss a resonant pebble to scramble waves at a remote spot and lure Hunters away!
//   - Zero-Overlay Localized Turbulent Scrambling (1A) + Unified Same-Field Continuous Wave Typography (2A) + Zero Audio!

const SILENT_PALETTES = {
  abyssSonar: { name: '深海冷月', light: false, bgHex: '#0A1018', oceanHex: '#4E6D96', playerHex: '#76EFEA', enemyHex: '#F27A66', accentHex: '#F6C868' },
  jadeDepth:  { name: '青瓷深渊', light: false, bgHex: '#0B1514', oceanHex: '#4B7E74', playerHex: '#8AF5C8', enemyHex: '#EF8965', accentHex: '#F0D97B' },
  paperInk:   { name: '宣纸拓印', light: true,  bgHex: '#EFEAE1', oceanHex: '#A39A8C', playerHex: '#184F8A', enemyHex: '#C23B2B', accentHex: '#B57816' },
  monoEcho:   { name: '极简声波', light: false, bgHex: '#111215', oceanHex: '#8E8B85', playerHex: '#F3F0EA', enemyHex: '#D8D3C9', accentHex: '#FAF7F0' }
};

const SILENT_DEFAULTS = {
  palette: 'abyssSonar', lightMode: false, showHud: true,
  bgHex: '#0A1018', oceanHex: '#4E6D96', playerHex: '#76EFEA', enemyHex: '#F27A66', accentHex: '#F6C868',
  sonarRange: 1.00,     // sonar sweep reach multiplier (0.6..1.6)
  revealDur: 2.80,      // echo memory duration sec (1.2..5.5)
  disruptAmp: 1.30,     // localized turbulent scramble intensity (0..2.2)
  disruptChaos: 1.15,   // multi-focal tangling chaos inside wakes/decoys (0.3..2.2)
  waveK: 0.42,          // calm base wave contour density rad/px (0.22..0.72)
  waveAngle: -20,       // base wave flow angle deg (-90..90) — glide parallel to stay stealthy!
  lineWidth: 1.00,      // uniform exact analytical contour width px
  bgLum: 0.22,          // calm ocean wave visibility
  contrast: 1.08,       // global contrast gamma
  brightness: 1.06,     // global wave brightness gain
  flowSpeed: 0.78,      // calm wave drift speed rad/s
  rgbLag: 0.30          // delicate optical RGB prism dispersion on turbulence
};

function hexToRgb01(hex) {
  const s = String(hex || '#888888').replace('#', '');
  const n = parseInt(s.length === 3 ? s.replace(/(.)/g, '$1$1') : s, 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const VS_SILENT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FS_SILENT_1 = `
precision highp float;
varying vec2 vUv;

uniform vec2 uRes, uK1;
uniform float uPhase, uWaveK, uDisrupt, uChaos, uLineW, uBgLum;
uniform float uContrast, uBright, uRgbLag, uLightMode, uShake;
uniform vec3 uBgCol, uOceanCol, uAccentCol;
uniform sampler2D uFieldTex; // R=relief height H, G=crest visibility L, B: <0.5=text contrast, >0.5=kinetic velocity
uniform sampler2D uTintTex;  // RGB=semantic ink color, A=tint weight
uniform vec4 uPings[4];      // (pxPx, pyPx, radPx, amp) active expanding sonar wavefronts (bend existing lines!)
uniform vec4 uScrams[8];     // (sxPx, syPx, radPx, amp) localized zero-overlay turbulent wake/decoy/alert pockets!
uniform vec4 uScramSeed[8];  // (seedA, seedB, isAlertColor, 0)

// Single-Field Zero-Overlay Continuous Wave Evaluator:
// - Calm ocean -> clean orderly parallel wave lines cos(dot(p, uK1) - ph + h*beta).
// - Expanding Sonar Ping -> gently bends & brightens the existing wave lines as the wavefront sweeps through (NO painted ring!).
// - Turbulent Wakes / Decoys / Hunter Strikes -> locally scrambles existing wave lines into wild multi-focal eddies!
float evalField(vec2 pPx, float h, float ph, out float outHeat, out float outPing, out float outAlert) {
  vec2 warp = vec2(0.0);
  float turb = 0.0, chaosSum = 0.0, chaosWgt = 0.0;
  outHeat = 0.0; outPing = 0.0; outAlert = 0.0;

  // 1. Expanding Sonar Wavefronts (phase-lift + subtle radial ripple on existing base contours)
  for (int i = 0; i < 4; i++) {
    vec4 pg = uPings[i];
    if (pg.w < 0.004) continue;
    vec2 r = pPx - pg.xy;
    float d = length(r) + 0.001;
    float band = d - pg.z;
    if (abs(band) < 62.0) {
      float env = exp(-(band * band) / 520.0) * pg.w;
      vec2 dir = r / d;
      warp += dir * (13.0 * sin(band * 0.14)) * env;
      outPing = max(outPing, env * 0.92);
    }
  }

  // 2. Zero-Overlay Localized Turbulent Scrambling (Wake / Decoy Pebble / Hunter Lunge / Caught)
  float kC = uWaveK * (0.76 + 0.34 * uChaos);
  for (int i = 0; i < 8; i++) {
    vec4 sc = uScrams[i];
    if (sc.w < 0.004) continue;
    vec2 r = pPx - sc.xy;
    float R = max(24.0, sc.z);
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
    warp += (tanv * (24.0 * sin(d * 0.075 * uChaos - ph * 1.3 + sd.x) * cos(ang * 2.0 + sd.y) * cf)
           + dir  * (18.0 * cos(d * 0.062 * uChaos - ph * 1.0 - sd.y) * smoothstep(0.0, 10.0, d))) * wAmp;
    vec2 qp = pPx + warp * 0.50;
    vec2 f1 = sc.xy + vec2(cos(sd.x), sin(sd.x)) * (R * 0.40);
    vec2 f2 = sc.xy + vec2(cos(sd.x + 2.1), sin(sd.x + 2.1)) * (R * 0.44);
    vec2 f3 = sc.xy + vec2(cos(sd.x + 4.2), sin(sd.x + 4.2)) * (R * 0.36);
    float c3 = cos(length(qp - f1) * kC * 1.06 - ph * 1.3 + sd.y)
             + cos(length(qp - f2) * kC * 0.94 - ph * 1.1 - sd.x)
             + cos(length(qp - f3) * kC * 1.22 - ph * 1.5 + sd.x * 1.5)
             + 0.60 * cos(dot(qp, vec2(-uK1.y, uK1.x)) * (0.85 + 0.25 * uChaos) + ph * 0.85);
    chaosSum += (c3 * 0.42) * wAmp;
    chaosWgt += wAmp;
    turb = max(turb, clamp(wAmp * 0.92, 0.0, 0.96));
    outHeat = max(outHeat, clamp(e * min(1.3, uDisrupt) * 0.92, 0.0, 1.0));
    outAlert = max(outAlert, clamp(e * sd.z, 0.0, 1.0));
  }
`;

const FS_SILENT_2 = `
  vec2 wp = pPx + warp;
  float hBeta = h * 7.2;
  float baseW = cos(dot(wp, uK1) - ph + hBeta);
  if (chaosWgt < 0.001) return baseW;
  float chaosW = clamp(chaosSum / max(0.001, chaosWgt), -1.4, 1.4);
  return mix(baseW, chaosW + 0.26 * baseW, smoothstep(0.02, 0.84, turb));
}

uniform vec3 uEnemyCol, uPlayerCol;

float contourCov(vec2 pPx, float h0, float hX, float hY, float ph, float hw, float alpha) {
  float a1, b1, c1, a2, b2, c2, a3, b3, c3;
  float w0 = evalField(pPx, h0, ph, a1, b1, c1);
  float wX = evalField(pPx + vec2(1.0, 0.0), hX, ph, a2, b2, c2);
  float wY = evalField(pPx + vec2(0.0, 1.0), hY, ph, a3, b3, c3);
  float grad = max(0.024, length(vec2(wX - w0, wY - w0)));
  return (1.0 - smoothstep(max(0.0, hw - 0.52), hw + 0.52, abs(w0) / grad)) * alpha;
}

void main() {
  vec2 pPx = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec2 uv = clamp(pPx / uRes, 0.0, 1.0);
  vec2 texel = 1.0 / uRes;
  vec3 s0 = texture2D(uFieldTex, uv).rgb;
  float h0 = s0.r;
  float hX = texture2D(uFieldTex, clamp(uv + vec2(texel.x, 0.0), 0.0, 1.0)).r;
  float hY = texture2D(uFieldTex, clamp(uv + vec2(0.0, texel.y), 0.0, 1.0)).r;
  vec4 tint = texture2D(uTintTex, uv);

  float heat = 0.0, ping = 0.0, alert = 0.0, d1, d2, d3, e1, e2, e3;
  float w0 = evalField(pPx, h0, uPhase, heat, ping, alert);
  float wX = evalField(pPx + vec2(1.0, 0.0), hX, uPhase, d1, d2, d3);
  float wY = evalField(pPx + vec2(0.0, 1.0), hY, uPhase, e1, e2, e3);
  float gradR = max(0.024, length(vec2(wX - w0, wY - w0)));

  float crest = max(s0.g, max(heat * 0.55, ping * 0.52));
  float vel   = max(clamp((s0.b - 0.5) * 2.0, 0.0, 1.0), max(heat * 0.85, ping * 0.35));
  float moat  = clamp((0.5 - s0.b) * 2.0, 0.0, 1.0);

  float hw = (uLineW * (0.90 + crest * 1.48)) * 0.5;
  float effBg = uBgLum * (1.0 - moat * 0.34);
  float alpha = clamp(mix(effBg, 0.96, crest) * uBright, 0.0, 1.0);

  float cR = (1.0 - smoothstep(max(0.0, hw - 0.52), hw + 0.52, abs(w0) / gradR)) * alpha;
  float dPhi = min(0.52, (0.09 + vel * 0.46 + uShake * 0.36) * uRgbLag);
  vec3 cov;
  if (dPhi < 0.012) {
    cov = vec3(cR);
  } else {
    cov = vec3(cR,
      contourCov(pPx, h0, hX, hY, uPhase - dPhi, hw, alpha),
      contourCov(pPx, h0, hX, hY, uPhase - dPhi * 2.0, hw, alpha));
  }

  vec3 ink = mix(uOceanCol, tint.rgb, clamp(tint.a, 0.0, 1.0));
  ink = mix(ink, uPlayerCol, clamp(ping * 0.72 * (1.0 - tint.a * 0.65), 0.0, 0.80));
  vec3 scramTint = mix(uAccentCol, uEnemyCol, clamp(alert, 0.0, 1.0));
  ink = mix(ink, scramTint, clamp(heat * 0.84, 0.0, 0.92));
  vec3 raw = (uLightMode > 0.5) ? mix(uBgCol, ink, clamp(cov, 0.0, 1.0)) : clamp(uBgCol + ink * cov, 0.0, 1.0);
  gl_FragColor = vec4(clamp((raw - 0.5) * uContrast + 0.5, 0.0, 1.0), 1.0);
}
`;

// 2D Oriented-Box / Segment Geometry Helpers for Real Sonar Ray-Cast Shadows & Smooth Wall Sliding
function raySegT(ox, oy, dx, dy, x1, y1, x2, y2) {
  const sx = x2 - x1, sy = y2 - y1;
  const den = dx * sy - dy * sx;
  if (Math.abs(den) < 1e-7) return Infinity;
  const t = ((x1 - ox) * sy - (y1 - oy) * sx) / den;
  const u = ((x1 - ox) * dy - (y1 - oy) * dx) / den;
  return (t >= 0 && u >= 0 && u <= 1) ? t : Infinity;
}

function wallEdges(w) {
  const c = Math.cos(w.rot), s = Math.sin(w.rot), hw = w.w * 0.5, hh = w.h * 0.5;
  const pts = [[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([lx, ly]) => [w.x + lx*c - ly*s, w.y + lx*s + ly*c]);
  return [[pts[0],pts[1]],[pts[1],pts[2]],[pts[2],pts[3]],[pts[3],pts[0]]];
}

function hasLineOfSight(ax, ay, bx, by, walls) {
  const dx = bx - ax, dy = by - ay;
  for (const w of walls) {
    for (const [p1, p2] of wallEdges(w)) {
      const t = raySegT(ax, ay, dx, dy, p1[0], p1[1], p2[0], p2[1]);
      if (t > 0.01 && t < 0.99) return false;
    }
  }
  return true;
}

function pushOutWall(pos, rad, w) {
  const dx = pos.x - w.x, dy = pos.y - w.y, c = Math.cos(-w.rot), s = Math.sin(-w.rot);
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  const hw = w.w * 0.5, hh = w.h * 0.5;
  const cx = Math.max(-hw, Math.min(hw, lx)), cy = Math.max(-hh, Math.min(hh, ly));
  const rx = lx - cx, ry = ly - cy, d = Math.hypot(rx, ry);
  if (d >= rad) return false;
  let nx = 0, ny = 0, pen = 0;
  if (d > 1e-5) { nx = rx / d; ny = ry / d; pen = rad - d; }
  else {
    const ox = hw - Math.abs(lx), oy = hh - Math.abs(ly);
    if (ox < oy) { nx = lx >= 0 ? 1 : -1; pen = ox + rad; }
    else { ny = ly >= 0 ? 1 : -1; pen = oy + rad; }
  }
  const c2 = Math.cos(w.rot), s2 = Math.sin(w.rot);
  pos.x += (nx * c2 - ny * s2) * pen;
  pos.y += (nx * s2 + ny * c2) * pen;
  return true;
}

class SilentWaveApp {
  constructor(canvas, onStateChange) {
    this.canvas = canvas;
    this.onStateChange = onStateChange || (() => {});
    const q = new URLSearchParams(location.search);
    this.testClock = q.get('testClock') === '1';

    this.params = { ...SILENT_DEFAULTS };
    this.state = 'title'; // 'title' | 'play' | 'clear' | 'caught'
    this.paused = false;
    this.phase = 0; this.elapsed = 0; this.stateTimer = 0;
    this.lastNow = performance.now();
    this.fps = 60; this.frameCount = 0; this.fpsAccum = 0;
    this.scramSeq = 1;

    this.fw = 540; this.fh = 480; this.asp = 1.6; this.sx = 1.6; this.sy = 1.0;
    this.fCan = document.createElement('canvas'); this.fCtx = this.fCan.getContext('2d');
    this.tCan = document.createElement('canvas'); this.tCtx = this.tCan.getContext('2d');

    this.sector = 1; this.bestSector = 1; this.collected = 0; this.totalCores = 3;
    try { this.bestSector = Math.max(1, Number(localStorage.getItem('mpy_silent_wave_best') || '1') || 1); } catch (e) {}

    this.player = { x: 0.2, y: 0.5, vx: 0, vy: 0, ang: 0, noise: 0, pingCd: 0, decoyCd: 0, wakeCd: 0, aligned: 1 };
    this.walls = []; this.cores = []; this.hunters = []; this.pings = []; this.scrams = []; this.decoys = [];
    this.gate = { x: 1.4, y: 0.5, open: false, reveal: 0 };
    this.shake = 0; this.ptr = { x: 0.5, y: 0.5, inside: false }; this.keys = {}; this.btnHover = 0;

    this.initGL();
    this.resize();
    this.buildSector(1, true);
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
    gl.attachShader(prog, comp(gl.VERTEX_SHADER, VS_SILENT));
    gl.attachShader(prog, comp(gl.FRAGMENT_SHADER, FS_SILENT_1 + FS_SILENT_2));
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
    ['uRes','uK1','uPhase','uWaveK','uDisrupt','uChaos','uLineW','uBgLum','uContrast','uBright',
     'uRgbLag','uLightMode','uShake','uBgCol','uOceanCol','uAccentCol','uEnemyCol','uPlayerCol',
     'uFieldTex','uTintTex','uPings','uScrams','uScramSeed']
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
    const oldSx = this.sx, oldSy = this.sy;
    const asp = this.cssW / this.cssH;
    this.asp = asp;
    this.sx = asp >= 1 ? asp : 1;
    this.sy = asp >= 1 ? 1 : (1 / asp);
    if (asp >= 1) { this.fh = 480; this.fw = Math.min(860, Math.round(480 * asp)); }
    else { this.fw = 480; this.fh = Math.min(860, Math.round(480 / asp)); }
    this.fCan.width = this.fw; this.fCan.height = this.fh;
    this.tCan.width = this.fw; this.tCan.height = this.fh;
    if (oldSx > 0 && oldSy > 0 && (Math.abs(oldSx - this.sx) > 0.02 || Math.abs(oldSy - this.sy) > 0.02) && this.walls.length) {
      this.buildSector(this.sector, this.state !== 'play');
    }
  }

  buildSector(secNum, isPreview = false) {
    this.sector = secNum;
    const W = this.sx, H = this.sy;
    const seed = (secNum * 9301 + 49297) % 233280;
    let rng = seed;
    const rand = () => { rng = (rng * 9301 + 49297) % 233280; return rng / 233280; };

    this.walls = [];
    const layout = (secNum - 1) % 3;
    if (layout === 0) {
      this.walls.push(
        { x: W*0.30, y: H*0.34, w: W*0.14, h: H*0.08, rot: -0.34, reveal: isPreview ? 0.55 : 0 },
        { x: W*0.56, y: H*0.64, w: W*0.16, h: H*0.08, rot:  0.28, reveal: isPreview ? 0.55 : 0 },
        { x: W*0.68, y: H*0.28, w: W*0.13, h: H*0.09, rot: -0.22, reveal: isPreview ? 0.55 : 0 },
        { x: W*0.32, y: H*0.74, w: W*0.12, h: H*0.07, rot:  0.42, reveal: isPreview ? 0.55 : 0 }
      );
    } else if (layout === 1) {
      this.walls.push(
        { x: W*0.28, y: H*0.50, w: W*0.06, h: H*0.30, rot: -0.18, reveal: 0 },
        { x: W*0.52, y: H*0.30, w: W*0.18, h: H*0.07, rot:  0.14, reveal: 0 },
        { x: W*0.54, y: H*0.72, w: W*0.18, h: H*0.07, rot: -0.14, reveal: 0 },
        { x: W*0.74, y: H*0.50, w: W*0.06, h: H*0.28, rot:  0.20, reveal: 0 }
      );
    } else {
      for (let i = 0; i < 5; i++) {
        this.walls.push({
          x: W * (0.24 + (i % 3) * 0.25 + (rand() - 0.5) * 0.06),
          y: H * (i < 3 ? 0.30 : 0.70) + (rand() - 0.5) * H * 0.08,
          w: W * (0.11 + rand() * 0.06), h: H * (0.065 + rand() * 0.03),
          rot: (rand() - 0.5) * 0.9, reveal: 0
        });
      }
    }

    const safePos = (ux, uy, rad) => {
      const p = { x: W * ux, y: H * uy };
      for (let k = 0; k < 4; k++) for (const w of this.walls) pushOutWall(p, rad, w);
      p.x = Core.clamp(p.x, 0.07, W - 0.07); p.y = Core.clamp(p.y, 0.11, H - 0.09);
      return p;
    };

    const sp = safePos(0.11, 0.50, 0.055);
    this.player = { x: sp.x, y: sp.y, vx: 0, vy: 0, ang: 0, noise: 0, pingCd: 0, decoyCd: 0, wakeCd: 0, aligned: 1 };
    const gp = safePos(0.90, 0.50, 0.065);
    this.gate = { x: gp.x, y: gp.y, open: false, reveal: isPreview ? 0.5 : 0 };

    const coreSpots = [[0.38, 0.20], [0.54, 0.48], [0.76, 0.78], [0.78, 0.18], [0.38, 0.82]];
    this.totalCores = Math.min(5, 3 + Math.floor((secNum - 1) / 2));
    this.collected = 0;
    this.cores = [];
    for (let i = 0; i < this.totalCores; i++) {
      const cp = safePos(coreSpots[i][0], coreSpots[i][1], 0.055);
      this.cores.push({ x: cp.x, y: cp.y, taken: false, reveal: isPreview ? 0.65 : 0.22, pulse: i * 1.4 });
    }

    const nH = Math.min(5, 2 + Math.floor(secNum * 0.7));
    this.hunters = [];
    const patrolSets = [
      [[0.44, 0.28], [0.44, 0.76]], [[0.72, 0.74], [0.72, 0.22]],
      [[0.34, 0.54], [0.74, 0.54]], [[0.58, 0.20], [0.84, 0.48]], [[0.28, 0.80], [0.64, 0.80]]
    ];
    for (let i = 0; i < nH; i++) {
      const wp = patrolSets[i % patrolSets.length].map(([ux, uy]) => safePos(ux, uy, 0.055));
      this.hunters.push({
        x: wp[0].x, y: wp[0].y, vx: 0, vy: 0, ang: 0, wp, wpIdx: 1,
        mode: 'patrol', tx: wp[1].x, ty: wp[1].y, alertT: 0, reveal: isPreview ? 0.6 : 0.08,
        speed: 0.145 + Math.min(0.08, (secNum - 1) * 0.015), wakeCd: 0
      });
    }
    this.pings = []; this.scrams = []; this.decoys = []; this.shake = 0;
  }

  startGame(secNum = 1) {
    this.state = 'play'; this.paused = false; this.stateTimer = 0;
    this.buildSector(secNum, false);
    this.emitPing(this.player.x, this.player.y, 0.78 * this.params.sonarRange, false);
    this.onStateChange('state', this.state);
  }

  emitPing(x, y, maxR, alertNearby = true) {
    this.pings.push({ x, y, r: 0.015, maxR: Math.max(0.25, maxR), a: 1.0, speed: 0.72, alerted: false });
    if (this.pings.length > 4) this.pings.shift();
    if (alertNearby) this.alertHunters(x, y, maxR * 0.56, 0.75);
  }

  addScram(x, y, amp = 1.0, r = 0.055, speed = 0.22, decay = 1.15, isAlert = 0) {
    const seq = this.scramSeq++;
    this.scrams.push({ x, y, r, a: amp, speed, decay, s1: (seq * 2.39996) % 6.283, s2: (seq * 1.61803) % 6.283, isAlert });
    if (this.scrams.length > 8) this.scrams.shift();
  }

  throwDecoy(wx, wy) {
    const p = this.player;
    if (p.decoyCd > 0 || this.state !== 'play') return;
    p.decoyCd = 2.2;
    const dx = wx - p.x, dy = wy - p.y, d = Math.hypot(dx, dy) || 1;
    const dist = Math.min(0.62, Math.max(0.14, d));
    const tx = Core.clamp(p.x + (dx / d) * dist, 0.06, this.sx - 0.06);
    const ty = Core.clamp(p.y + (dy / d) * dist, 0.08, this.sy - 0.08);
    this.decoys.push({ x: p.x, y: p.y, sx: p.x, sy: p.y, tx, ty, t: 0, dur: 0.34, landed: false });
  }

  alertHunters(x, y, radius, strength = 1.0) {
    for (const h of this.hunters) {
      const d = Math.hypot(h.x - x, h.y - y);
      if (d > radius) continue;
      const los = hasLineOfSight(h.x, h.y, x, y, this.walls);
      if (!los && d > radius * 0.62) continue;
      h.tx = x; h.ty = y;
      h.alertT = Math.max(h.alertT, 2.8 + strength * 1.8);
      if (h.mode !== 'hunt') h.mode = 'alert';
      h.reveal = Math.max(h.reveal, 0.85);
    }
  }

  hitStartBtn(u, v) {
    if (this.state === 'play') return false;
    const hw = this.asp >= 1 ? (0.16 / this.asp) : 0.22;
    return Math.abs(u - 0.5) <= hw && Math.abs(v - 0.58) <= 0.08;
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
      const pos = getPos(e); this.ptr.x = pos.u; this.ptr.y = pos.v; this.ptr.inside = true;
      this.canvas.style.cursor = this.state === 'play' ? 'crosshair' : (this.hitStartBtn(pos.u, pos.v) ? 'pointer' : 'default');
    });
    this.canvas.addEventListener('pointerleave', () => { this.ptr.inside = false; });
    this.canvas.addEventListener('pointerdown', (e) => {
      const pos = getPos(e); this.ptr.x = pos.u; this.ptr.y = pos.v; this.ptr.inside = true;
      if (this.state !== 'play') {
        if (e.button === 0 && this.hitStartBtn(pos.u, pos.v)) this.startGame(this.state === 'clear' ? this.sector + 1 : (this.state === 'caught' ? this.sector : 1));
        return;
      }
      if (e.button === 0 && this.player.pingCd <= 0) {
        this.player.pingCd = 0.55;
        this.emitPing(this.player.x, this.player.y, 0.72 * this.params.sonarRange, true);
      } else if (e.button === 2) {
        this.throwDecoy(pos.wx, pos.wy);
      }
    });
    window.addEventListener('keydown', (e) => {
      const tg = (e.target && e.target.tagName) || '';
      if (tg === 'INPUT' || tg === 'TEXTAREA') return;
      const k = e.key.toLowerCase(); this.keys[k] = true;
      if (k === ' ' || k === 'enter') {
        e.preventDefault();
        if (this.state !== 'play') this.startGame(this.state === 'clear' ? this.sector + 1 : (this.state === 'caught' ? this.sector : 1));
        else if (k === ' ' && this.player.pingCd <= 0) { this.player.pingCd = 0.55; this.emitPing(this.player.x, this.player.y, 0.72 * this.params.sonarRange, true); }
      } else if (k === 'e' && this.state === 'play') {
        this.throwDecoy(this.ptr.x * this.sx, this.ptr.y * this.sy);
      } else if (k === 'r' && this.state !== 'title') {
        this.startGame(this.state === 'clear' ? this.sector + 1 : this.sector);
      }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
  }

  update(dt) {
    dt = Math.min(0.05, Math.max(0, dt));
    this.elapsed += dt;
    this.phase += dt * this.params.flowSpeed;
    this.shake = Math.max(0, this.shake - dt * 2.5);

    const hoverGoal = (this.state !== 'play' && this.ptr.inside && this.hitStartBtn(this.ptr.x, this.ptr.y)) ? 1 : 0;
    this.btnHover = Core.lerp(this.btnHover, hoverGoal, Math.min(1, dt * 11));

    // Update active sonar wavefronts & ray-occluded echo revelation!
    const decayRate = 1.0 / Math.max(0.8, this.params.revealDur);
    for (let i = this.pings.length - 1; i >= 0; i--) {
      const pg = this.pings[i];
      const prevR = pg.r;
      pg.r += dt * pg.speed;
      pg.a = Core.clamp(1.0 - (pg.r / pg.maxR) * 0.92, 0, 1);
      // Sweep walls, cores, gate & hunters cleanly as wavefront crosses them
      const checkSweep = (obj, rad = 0.04, alwaysVisible = false) => {
        const d = Math.hypot(obj.x - pg.x, obj.y - pg.y);
        if (d >= prevR - rad && d <= pg.r + rad && (alwaysVisible || hasLineOfSight(pg.x, pg.y, obj.x, obj.y, this.walls))) {
          obj.reveal = Math.max(obj.reveal || 0, Math.max(0.45, pg.a * 1.15));
        }
      };
      for (const w of this.walls) checkSweep(w, Math.hypot(w.w, w.h) * 0.45, true);
      for (const c of this.cores) if (!c.taken) checkSweep(c, 0.045, false);
      checkSweep(this.gate, 0.06, false);
      for (const h of this.hunters) checkSweep(h, 0.05, false);
      if (pg.r >= pg.maxR || pg.a <= 0.01) this.pings.splice(i, 1);
    }

    for (let i = this.scrams.length - 1; i >= 0; i--) {
      const s = this.scrams[i];
      s.r += dt * s.speed; s.a = Math.max(0, s.a - dt * s.decay);
      if (s.a <= 0.01) this.scrams.splice(i, 1);
    }

    if (this.state !== 'play') {
      if (this.state === 'title' && Math.floor((this.elapsed - dt) * 0.38) !== Math.floor(this.elapsed * 0.38)) {
        this.emitPing(this.sx * 0.5, this.sy * 0.5, 0.72, false);
      }
      return;
    }

    // Fade echo memory back into the calm silent wave ocean
    for (const w of this.walls) w.reveal = Math.max(0.05, w.reveal - dt * decayRate * 0.85);
    for (const c of this.cores) c.reveal = Math.max(0.14, c.reveal - dt * decayRate * 0.55);
    this.gate.reveal = Math.max(this.gate.open ? 0.65 : 0.08, this.gate.reveal - dt * decayRate * 0.65);

    // Decoy Pebble flight + wall stop + loud localized wave scramble!
    for (let i = this.decoys.length - 1; i >= 0; i--) {
      const dc = this.decoys[i];
      dc.t += dt / dc.dur;
      const u = Math.min(1, dc.t);
      const nx = Core.lerp(dc.sx, dc.tx, u), ny = Core.lerp(dc.sy, dc.ty, u);
      const hitWall = !hasLineOfSight(dc.x, dc.y, nx, ny, this.walls);
      if (!hitWall) { dc.x = nx; dc.y = ny; }
      if (u >= 1 || hitWall) {
        this.addScram(dc.x, dc.y, 1.32, 0.065, 0.24, 0.62, 0);
        this.emitPing(dc.x, dc.y, 0.42, false);
        this.alertHunters(dc.x, dc.y, 0.78, 1.4);
        this.decoys.splice(i, 1);
      }
    }

    // Player movement & Directional Wave-Line Stealth Physics!
    const p = this.player;
    p.pingCd = Math.max(0, p.pingCd - dt);
    p.decoyCd = Math.max(0, p.decoyCd - dt);
    p.wakeCd = Math.max(0, p.wakeCd - dt);

    let ix = (this.keys['d'] || this.keys['arrowright'] ? 1 : 0) - (this.keys['a'] || this.keys['arrowleft'] ? 1 : 0);
    let iy = (this.keys['s'] || this.keys['arrowdown'] ? 1 : 0) - (this.keys['w'] || this.keys['arrowup'] ? 1 : 0);
    const sprint = !!this.keys['shift'];
    const maxSpd = sprint ? 0.34 : 0.19;
    if (ix || iy) {
      const l = Math.hypot(ix, iy) || 1; ix /= l; iy /= l;
      p.vx = Core.lerp(p.vx, ix * maxSpd, Math.min(1, dt * 11));
      p.vy = Core.lerp(p.vy, iy * maxSpd, Math.min(1, dt * 11));
      p.ang = Math.atan2(p.vy, p.vx);
    } else {
      p.vx = Core.lerp(p.vx, 0, Math.min(1, dt * 12));
      p.vy = Core.lerp(p.vy, 0, Math.min(1, dt * 12));
    }
    p.x = Core.clamp(p.x + p.vx * dt, 0.04, this.sx - 0.04);
    p.y = Core.clamp(p.y + p.vy * dt, 0.06, this.sy - 0.06);
    for (const w of this.walls) pushOutWall(p, 0.028, w);

    // Directional Stealth: moving PARALLEL to wave lines stays quiet; cutting PERPENDICULAR tears turbulent wake!
    const spd = Math.hypot(p.vx, p.vy);
    const waveRad = (this.params.waveAngle * Math.PI) / 180;
    const kDirX = Math.cos(waveRad), kDirY = Math.sin(waveRad); // perpendicular to crest lines!
    const cross = spd > 0.01 ? Math.abs((p.vx / spd) * kDirX + (p.vy / spd) * kDirY) : 0;
    p.aligned = 1.0 - cross;
    const targetNoise = spd < 0.015 ? 0 : Core.clamp((spd / 0.24) * (0.24 + cross * 0.88) * (sprint ? 1.45 : 0.88), 0, 1.3);
    p.noise = Core.lerp(p.noise, targetNoise, Math.min(1, dt * 7));

    if (p.noise > 0.36 && p.wakeCd <= 0) {
      p.wakeCd = sprint ? 0.14 : 0.24;
      this.addScram(p.x - p.vx * 0.08, p.y - p.vy * 0.08, Math.min(1.15, p.noise * 0.92), 0.036, 0.16, 1.45, 0);
      this.alertHunters(p.x, p.y, 0.24 + p.noise * 0.34, p.noise);
    }

    // Collect Resonance Cores
    for (const c of this.cores) {
      if (c.taken) continue;
      c.pulse += dt * 2.6;
      if (Math.hypot(p.x - c.x, p.y - c.y) < 0.056) {
        c.taken = true; this.collected++;
        this.emitPing(c.x, c.y, 0.44 * this.params.sonarRange, false);
        this.addScram(c.x, c.y, 0.72, 0.04, 0.22, 1.5, 0);
        if (this.collected >= this.totalCores) {
          this.gate.open = true; this.gate.reveal = 1.0;
          this.emitPing(this.gate.x, this.gate.y, 0.65, false);
        }
      }
    }

    // Extraction Gate clear
    if (this.gate.open && Math.hypot(p.x - this.gate.x, p.y - this.gate.y) < 0.068) {
      this.state = 'clear';
      if (this.sector + 1 > this.bestSector) {
        this.bestSector = this.sector + 1;
        try { localStorage.setItem('mpy_silent_wave_best', String(this.bestSector)); } catch (e) {}
      }
      this.emitPing(this.gate.x, this.gate.y, 1.15, false);
      this.onStateChange('state', this.state);
      return;
    }

    // Acoustic Hunter AI: Patrol -> Alert (investigate wave disturbance) -> Hunt (chase live loud wake!)
    for (const h of this.hunters) {
      h.reveal = Math.max(h.mode === 'patrol' ? 0.07 : 0.78, h.reveal - dt * decayRate * 0.75);
      h.wakeCd = Math.max(0, h.wakeCd - dt);
      const dp = Math.hypot(p.x - h.x, p.y - h.y);
      const canSee = hasLineOfSight(h.x, h.y, p.x, p.y, this.walls);
      const senseR = 0.10 + p.noise * 0.40;
      if (canSee && dp < senseR) {
        h.mode = 'hunt'; h.tx = p.x; h.ty = p.y; h.alertT = 3.2; h.reveal = 1.0;
      } else if (h.mode === 'hunt' && (!canSee || (p.noise < 0.14 && dp > 0.24))) {
        h.alertT -= dt * 1.3;
        if (h.alertT <= 0) h.mode = 'alert';
      }

      if (h.mode === 'alert') {
        h.alertT -= dt;
        if (h.alertT <= 0 || Math.hypot(h.tx - h.x, h.ty - h.y) < 0.045) {
          h.mode = 'patrol';
          const wp = h.wp[h.wpIdx]; h.tx = wp.x; h.ty = wp.y;
        }
      } else if (h.mode === 'patrol') {
        const wp = h.wp[h.wpIdx];
        if (Math.hypot(wp.x - h.x, wp.y - h.y) < 0.04) { h.wpIdx = (h.wpIdx + 1) % h.wp.length; }
        h.tx = h.wp[h.wpIdx].x; h.ty = h.wp[h.wpIdx].y;
      }

      const dx = h.tx - h.x, dy = h.ty - h.y, dl = Math.hypot(dx, dy) || 1;
      const spdH = h.speed * (h.mode === 'hunt' ? 1.52 : h.mode === 'alert' ? 1.18 : 0.72);
      h.vx = Core.lerp(h.vx, (dx / dl) * spdH, Math.min(1, dt * 6));
      h.vy = Core.lerp(h.vy, (dy / dl) * spdH, Math.min(1, dt * 6));
      h.x = Core.clamp(h.x + h.vx * dt, 0.05, this.sx - 0.05);
      h.y = Core.clamp(h.y + h.vy * dt, 0.07, this.sy - 0.07);
      for (const w of this.walls) pushOutWall(h, 0.032, w);
      if (Math.hypot(h.vx, h.vy) > 0.01) h.ang = Math.atan2(h.vy, h.vx);

      if (h.mode !== 'patrol' && h.wakeCd <= 0) {
        h.wakeCd = h.mode === 'hunt' ? 0.24 : 0.48;
        this.addScram(h.x, h.y, h.mode === 'hunt' ? 0.95 : 0.55, 0.034, 0.14, 1.4, h.mode === 'hunt' ? 1 : 0);
      }

      if (dp < 0.052) {
        this.state = 'caught'; this.shake = 1.0; h.reveal = 1.0;
        this.addScram(p.x, p.y, 1.45, 0.07, 0.34, 0.65, 1);
        this.onStateChange('state', this.state);
        return;
      }
    }
  }

  paintField() {
    const g = this.fCtx, t = this.tCtx, W = this.fw, H = this.fh, scX = W / this.sx, scY = H / this.sy, scU = Math.min(W, H) / 360;
    const pCol = this.params.playerHex, eCol = this.params.enemyHex, aCol = this.params.accentHex;
    const hudCol = this.params.lightMode ? '#1C1B19' : '#ECE8DF';
    const wallCol = this.params.lightMode ? '#4A463E' : '#B8CBE0';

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

    // 1. Real 2D Ray-Cast Acoustic Shadows for Active Sonar Wavefronts!
    const allEdges = [];
    for (const w of this.walls) for (const seg of wallEdges(w)) allEdges.push(seg);
    for (const pg of this.pings) {
      if (pg.a < 0.04) continue;
      const ox = pg.x, oy = pg.y, R = pg.r;
      const N = 96;
      const drawRayClip = (ctx) => {
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
          let best = R + 0.025;
          for (const [p1, p2] of allEdges) {
            const hit = raySegT(ox, oy, dx, dy, p1[0], p1[1], p2[0], p2[1]);
            if (hit < best) best = hit;
          }
          const px = (ox + dx * best) * scX, py = (oy + dy * best) * scY;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
      };
      const ringA = pg.a * 0.85;
      [g, t].forEach((ctx, idx) => {
        ctx.save(); drawRayClip(ctx); ctx.clip();
        ctx.beginPath(); ctx.arc(ox * scX, oy * scY, R * scX, 0, Math.PI * 2);
        ctx.lineWidth = (7 + 6 * pg.a) * scU;
        ctx.strokeStyle = idx === 0 ? `rgba(140,${Math.round(230*ringA)},190,${ringA})` : pCol;
        ctx.globalAlpha = idx === 0 ? 1 : ringA * 0.85;
        ctx.shadowBlur = 8 * scU; ctx.shadowColor = idx === 0 ? 'rgb(90,180,170)' : pCol;
        ctx.stroke(); ctx.restore();
      });
    }

    // 2. Monolith Reef Walls (hidden in calm ocean -> crisp illuminated borders when swept by sonar!)
    for (const w of this.walls) {
      const rv = Core.clamp(w.reveal * (this.state === 'title' ? 0.38 : 1.0), 0, 1);
      if (rv < 0.03) continue;
      const drawW = (ctx, strokeOnly) => {
        ctx.save(); ctx.translate(w.x * scX, w.y * scY); ctx.rotate(w.rot);
        if (strokeOnly) ctx.strokeRect(-w.w*0.5*scX, -w.h*0.5*scY, w.w*scX, w.h*scY);
        else ctx.fillRect(-w.w*0.5*scX, -w.h*0.5*scY, w.w*scX, w.h*scY);
        ctx.restore();
      };
      g.shadowBlur = 4 * scU; g.shadowColor = `rgba(110,${Math.round(140*rv)},128,${rv})`;
      g.fillStyle = `rgba(${Math.round(165*rv)},${Math.round(78*rv)},128,${Math.min(1, rv * 1.1)})`;
      drawW(g, false);
      g.strokeStyle = `rgba(${Math.round(210*rv)},${Math.round(248*rv)},150,${Math.min(1, rv * 1.2)})`;
      g.lineWidth = 2.8 * scU; drawW(g, true);
      t.save(); t.globalAlpha = Math.min(1, rv * 0.95); t.fillStyle = wallCol; t.strokeStyle = wallCol;
      t.lineWidth = 3.2 * scU; t.shadowColor = wallCol; t.shadowBlur = 5 * scU;
      drawW(t, false); drawW(t, true); t.restore();
    }

    // 3. Resonance Cores (hidden beacons -> luminous concentric harmonic diamonds!)
    for (const c of this.cores) {
      if (c.taken) continue;
      const rv = Math.max(c.reveal, 0.16 + 0.12 * Math.sin(c.pulse));
      const cx = c.x * scX, cy = c.y * scY, r = (9.5 + Math.sin(c.pulse) * 1.6) * scU;
      g.shadowBlur = 7 * scU; g.shadowColor = `rgb(180,${Math.round(240*rv)},180)`;
      g.fillStyle = `rgba(210,${Math.round(255*rv)},175,${rv})`; polyPath(g, cx, cy, r, 4, this.elapsed * 1.2); g.fill();
      t.save(); t.globalAlpha = rv; t.fillStyle = aCol; t.shadowColor = aCol; t.shadowBlur = 8 * scU;
      polyPath(t, cx, cy, r, 4, this.elapsed * 1.2); t.fill(); t.restore();
    }

    // 4. Extraction Gate (unlocks as luminous concentric octagon portal when all cores collected!)
    const grv = Math.max(this.gate.reveal, this.gate.open ? 0.85 : 0.08);
    if (grv > 0.05) {
      const gx = this.gate.x * scX, gy = this.gate.y * scY, gr = (this.gate.open ? 22 : 16) * scU;
      const gCol = this.gate.open ? pCol : wallCol;
      g.shadowBlur = 7 * scU; g.strokeStyle = `rgba(210,${Math.round(255*grv)},180,${grv})`; g.lineWidth = (this.gate.open ? 4.0 : 2.2) * scU;
      polyPath(g, gx, gy, gr, 8, this.elapsed * (this.gate.open ? 1.1 : 0.2)); g.stroke();
      if (this.gate.open) { polyPath(g, gx, gy, gr * 0.55, 8, -this.elapsed * 1.5); g.stroke(); }
      t.save(); t.globalAlpha = grv; t.strokeStyle = gCol; t.lineWidth = (this.gate.open ? 4.5 : 2.5) * scU; t.shadowColor = gCol;
      polyPath(t, gx, gy, gr, 8, this.elapsed * (this.gate.open ? 1.1 : 0.2)); t.stroke();
      if (this.gate.open) { polyPath(t, gx, gy, gr * 0.55, 8, -this.elapsed * 1.5); t.stroke(); }
      t.restore();
    }

    // 5. Acoustic Hunters (faint calm ghost in patrol -> bright amber/crimson wave hunter when pinged/alerted!)
    for (const h of this.hunters) {
      const rv = Core.clamp(h.reveal, 0, 1);
      if (rv < 0.04) continue;
      const hx = h.x * scX, hy = h.y * scY;
      const hCol = h.mode === 'hunt' ? eCol : (h.mode === 'alert' ? aCol : eCol);
      const drawH = (ctx) => {
        ctx.save(); ctx.translate(hx, hy); ctx.rotate(h.ang);
        ctx.beginPath();
        ctx.moveTo(18 * scU, 0); ctx.lineTo(-12 * scU, 12 * scU); ctx.lineTo(-6 * scU, 0); ctx.lineTo(-12 * scU, -12 * scU);
        ctx.closePath(); ctx.fill(); ctx.restore();
      };
      g.shadowBlur = 9 * scU; g.shadowColor = `rgba(220,${Math.round(240*rv)},210,${rv})`;
      g.fillStyle = `rgba(${Math.round(245*rv)},${Math.round(255*rv)},${Math.round(140 + (h.mode === 'hunt' ? 115 : 40)*rv)},${rv})`;
      drawH(g);
      t.save(); t.globalAlpha = rv; t.fillStyle = hCol; t.shadowColor = hCol; t.shadowBlur = 10 * scU; drawH(t);
      if (h.mode !== 'patrol') {
        const sr = (22 + Math.sin(this.elapsed * (h.mode === 'hunt' ? 18 : 8)) * 4) * scU;
        g.strokeStyle = `rgba(180,${Math.round(240*rv)},220,${rv * 0.7})`; g.lineWidth = 2.2 * scU;
        g.beginPath(); g.arc(hx, hy, sr, 0, Math.PI * 2); g.stroke();
        t.strokeStyle = hCol; t.lineWidth = 2.6 * scU; t.beginPath(); t.arc(hx, hy, sr, 0, Math.PI * 2); t.stroke();
      }
      t.restore();
    }

    // 6. Flying Decoy Pebble & Sleek Stealth Player Glider (dims smoothly when quiet, glows bright when noisy!)
    for (const dc of this.decoys) {
      g.fillStyle = 'rgb(200,255,210)'; g.beginPath(); g.arc(dc.x * scX, dc.y * scY, 5.5 * scU, 0, Math.PI * 2); g.fill();
      t.fillStyle = aCol; t.beginPath(); t.arc(dc.x * scX, dc.y * scY, 6 * scU, 0, Math.PI * 2); t.fill();
    }
    const p = this.player;
    if (this.state !== 'caught') {
      const px = p.x * scX, py = p.y * scY, vis = this.state === 'play' ? (0.62 + Math.min(0.38, p.noise * 0.45)) : 0.85;
      const drawP = (ctx) => {
        ctx.save(); ctx.translate(px, py); ctx.rotate(p.ang);
        ctx.beginPath(); ctx.moveTo(15 * scU, 0); ctx.lineTo(-11 * scU, 9.5 * scU); ctx.lineTo(-6.5 * scU, 0); ctx.lineTo(-11 * scU, -9.5 * scU);
        ctx.closePath(); ctx.fill(); ctx.restore();
      };
      g.shadowBlur = 8 * scU; g.shadowColor = 'rgb(190,220,180)';
      g.fillStyle = `rgba(${Math.round(235*vis)},${Math.round(255*vis)},${Math.round(135 + p.noise * 95)},1)`;
      drawP(g);
      t.save(); t.globalAlpha = vis; t.fillStyle = p.noise > 0.55 ? aCol : pCol; t.shadowColor = p.noise > 0.55 ? aCol : pCol;
      t.shadowBlur = 9 * scU; drawP(t); t.restore();
    }

    // 7. 2A Unified Same-Field Continuous Wave Typography (ZERO split DOM, ZERO scanline strip, ZERO strokeText!)
    const drawWaveText = (str, x, y, sz, weight, tintCol, align = 'center', baseline = 'middle', isMono = false, reliefR = 20) => {
      const fam = isMono ? 'ui-monospace, "SF Mono", Consolas, "PingFang SC", sans-serif' : '"PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif';
      const font = `${weight} ${Math.round(sz * scU)}px ${fam}`;
      g.font = font; g.textAlign = align; g.textBaseline = baseline;
      t.font = font; t.textAlign = align; t.textBaseline = baseline;
      g.shadowColor = 'rgb(0,0,86)'; g.shadowBlur = 3.0 * scU; g.fillStyle = `rgb(${reliefR},255,128)`; g.fillText(str, x, y);
      t.shadowColor = tintCol; t.shadowBlur = 2.6 * scU; t.fillStyle = tintCol; t.fillText(str, x, y);
    };

    if (this.params.showHud && this.state === 'play') {
      drawWaveText(`S${String(this.sector).padStart(2, '0')} · ${this.collected}/${this.totalCores}`, 18 * scU, 14 * scU, 25, 700, hudCol, 'left', 'top', true, 10);
      // Pure wave-sculpted 5-bar Acoustic Noise Meter + Decoy Stone Ready Diamond (100% same-field continuous wave!)
      const nCol = p.noise > 0.55 ? eCol : (p.noise > 0.25 ? aCol : pCol);
      const bars = 5, lit = Math.min(bars, Math.max(p.noise > 0.06 ? 1 : 0, Math.round(p.noise * 5.2)));
      const bx0 = W - 110 * scU, byBase = 34 * scU;
      for (let i = 0; i < bars; i++) {
        const bh = (8 + i * 3.2) * scU, bx = bx0 + i * 11.5 * scU, on = i < lit;
        const bc = on ? (i >= 3 ? eCol : (i >= 2 ? aCol : pCol)) : hudCol;
        g.shadowBlur = 2 * scU; g.fillStyle = on ? 'rgb(30,255,140)' : 'rgb(12,88,128)';
        g.fillRect(bx, byBase - bh, 6.8 * scU, bh);
        t.save(); t.globalAlpha = on ? 1 : 0.35; t.fillStyle = bc; t.shadowColor = bc; t.shadowBlur = 3 * scU;
        t.fillRect(bx, byBase - bh, 6.8 * scU, bh); t.restore();
      }
      const dReady = p.decoyCd <= 0, dx = W - 26 * scU, dy = 24 * scU;
      g.shadowBlur = 3 * scU;
      if (dReady) {
        g.fillStyle = 'rgb(36,255,145)'; polyPath(g, dx, dy, 8.2 * scU, 4, 0); g.fill();
        t.save(); t.fillStyle = aCol; t.shadowColor = aCol; t.shadowBlur = 5 * scU; polyPath(t, dx, dy, 8.5 * scU, 4, 0); t.fill(); t.restore();
      } else {
        g.strokeStyle = 'rgb(20,145,128)'; g.lineWidth = 2.0 * scU; polyPath(g, dx, dy, 7.2 * scU, 4, 0); g.stroke();
        t.save(); t.globalAlpha = 0.5; t.strokeStyle = hudCol; t.lineWidth = 2.2 * scU; polyPath(t, dx, dy, 7.2 * scU, 4, 0); t.stroke(); t.restore();
      }
    }

    if (this.state !== 'play') {
      const mainStr = this.state === 'title' ? '静 默 波 纹' : (this.state === 'clear' ? `第 ${this.sector} 区 归 位` : '声 纹 暴 露');
      const btnStr  = this.state === 'title' ? '潜  入' : (this.state === 'clear' ? '下 一 区' : '重  潜');
      drawWaveText(mainStr, W * 0.5, H * 0.36, 50, 600, this.state === 'caught' ? eCol : hudCol, 'center', 'middle', false, 22);
      const sc = 1 + this.btnHover * 0.10, by = H * 0.58 - this.btnHover * 3 * scU;
      g.save(); t.save(); g.translate(W * 0.5, by); t.translate(W * 0.5, by); g.scale(sc, sc); t.scale(sc, sc);
      drawWaveText(btnStr, 0, 0, 34, 600, this.btnHover > 0.2 ? pCol : hudCol, 'center', 'middle', false, 20);
      if (this.btnHover > 0.02) {
        const uw = 52 * scU * (1 - Math.pow(1 - this.btnHover, 3));
        g.fillStyle = 'rgb(28,255,142)'; g.fillRect(-uw, 25 * scU, uw * 2, 2.8 * scU);
        t.fillStyle = pCol; t.fillRect(-uw, 25 * scU, uw * 2, 2.8 * scU);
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
    gl.uniform1f(u.uPhase, this.phase); gl.uniform1f(u.uWaveK, p.waveK);
    gl.uniform1f(u.uDisrupt, p.disruptAmp); gl.uniform1f(u.uChaos, p.disruptChaos);
    gl.uniform1f(u.uLineW, p.lineWidth); gl.uniform1f(u.uBgLum, p.bgLum);
    gl.uniform1f(u.uContrast, p.contrast); gl.uniform1f(u.uBright, p.brightness);
    gl.uniform1f(u.uRgbLag, p.rgbLag); gl.uniform1f(u.uLightMode, p.lightMode ? 1.0 : 0.0);
    gl.uniform1f(u.uShake, this.shake);
    gl.uniform3fv(u.uBgCol, hexToRgb01(p.bgHex)); gl.uniform3fv(u.uOceanCol, hexToRgb01(p.oceanHex));
    gl.uniform3fv(u.uAccentCol, hexToRgb01(p.accentHex)); gl.uniform3fv(u.uEnemyCol, hexToRgb01(p.enemyHex));
    gl.uniform3fv(u.uPlayerCol, hexToRgb01(p.playerHex));

    const pxScaleX = this.cssW / this.sx, pxScaleY = this.cssH / this.sy, minS = Math.min(this.cssW, this.cssH);
    const pgArr = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
      const pg = this.pings[i];
      if (pg) { pgArr[i*4] = pg.x * pxScaleX; pgArr[i*4+1] = pg.y * pxScaleY; pgArr[i*4+2] = pg.r * pxScaleX; pgArr[i*4+3] = pg.a * 0.48; }
    }
    gl.uniform4fv(u.uPings, pgArr);
    const scArr = new Float32Array(32), sdArr = new Float32Array(32);
    for (let i = 0; i < 8; i++) {
      const sc = this.scrams[i];
      if (sc) {
        scArr[i*4] = sc.x * pxScaleX; scArr[i*4+1] = sc.y * pxScaleY; scArr[i*4+2] = sc.r * minS; scArr[i*4+3] = sc.a;
        sdArr[i*4] = sc.s1; sdArr[i*4+1] = sc.s2; sdArr[i*4+2] = sc.isAlert || 0;
      }
    }
    gl.uniform4fv(u.uScrams, scArr); gl.uniform4fv(u.uScramSeed, sdArr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  exportPNG() {
    this.render();
    const a = document.createElement('a'); a.href = this.canvas.toDataURL('image/png');
    a.download = `mpy-silent-wave-s${this.sector}-${Date.now()}.png`; a.click();
  }

  exposeHooks() {
    window.__silentWave = this;
    if (this.testClock) window.__clock = { step: (ms) => { const n = Math.max(1, Math.round(ms/16.6667)); for (let i=0;i<n;i++) this.update((ms/n)/1000); this.render(); } };
  }
}

window.SILENT_PALETTES = SILENT_PALETTES;
window.SILENT_DEFAULTS = SILENT_DEFAULTS;
window.SilentWaveApp = SilentWaveApp;