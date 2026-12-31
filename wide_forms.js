// M:PY Wide-Wave Forms ('宽波造形') — Faithful v4 Wide-Spaced Coherent Zero-Contour & Electric RGB Saddle Gallery
// Preserves the exact beloved v4 DNA:
//   - Generous wide spacing (default 28px between crisp 1.05px white contour lines!) on deep gallery obsidian #0F0F11
//   - Smooth C-infinity Gaussian negative-space envelope fading outer echo rings organically into darkness (or archival paper)
//   - Pure linear-conserving orthogonal RGB phase dispersion (#FF0000 / #00FF00 / #0000FF) flashing electric prism fringes at curves & saddle pinch-points!
//   - 8 Iconic Sculptural Forms with smooth live morphing + Direct Node Dragging + Double-Click Add / Right-Click Remove!
//   - Pure Visual Zero Audio, 180 FPS Analytical WebGL!

const WIDE_DEFAULTS = {
  form: 'jellyfish',
  paperMode: false,
  showNodes: true,
  spacingPx: 28,      // generous wide spacing between zero-contours in px (16..52) -> k = PI / spacingPx
  reachPx: 220,       // outer Gaussian negative-space fade reach in px (90..440)
  levels: 1,          // 1 = pure v4 single zero-contour W=0; 2 or 3 = nested harmonics
  lineWidth: 1.05,    // crisp 1px uniform contour stroke
  rgbLag: 1.05,       // electric RGB phase dispersion on curves & saddles (0..2.8)
  flowSpeed: 1.10,    // coherent phase propagation speed rad/s
  breathAmp: 0.85,    // live organic breathing / orbital motion amplitude
  contrast: 1.05      // subtle contrast boost
};

const VS_WF = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FS_WF_1 = `
precision highp float;
varying vec2 vUv;

uniform vec2 uRes, uPlaneK;
uniform float uPhase, uWaveK, uReach, uLineW, uRgbLag, uPaper, uLevels, uPlaneMix, uContrast;
uniform int uCount;
uniform vec4 uNodes[14];    // (xPx, yPx, amp, phaseOffset)
uniform vec4 uNodeAux[14];  // (vortexCharge m, attScale, envWeight, 0)

// Evaluate v4-faithful coherent wave superposition phasor Z=(re,im) + EXACT analytical screen gradients (gRe,gIm)
// plus C-infinity smooth distance envelope (soft-min Gaussian -> floating organic contour sculpture in negative space!).
void evalCoherent(vec2 pPx, out vec2 Z, out vec2 gRe, out vec2 gIm, out float envAlpha) {
  float fRe = 0.0, fIm = 0.0, wSum = 0.0001;
  vec2 fgRe = vec2(0.0), fgIm = vec2(0.0);
  float dMin2 = 1e12;
  float inv2Sig2 = 0.5 / max(1800.0, uReach * uReach * 0.38);
  float envAccum = 0.0;

  for (int i = 0; i < 14; i++) {
    if (i >= uCount) break;
    vec4 nd = uNodes[i];
    if (abs(nd.z) < 0.005) continue;
    vec4 ax = uNodeAux[i];
    vec2 dv = pPx - nd.xy;
    float d2 = dot(dv, dv);
    float d = sqrt(d2) + 0.001;
    if (ax.z > 0.1) {
      dMin2 = min(dMin2, d2 / max(0.25, ax.z * ax.z));
      envAccum = max(envAccum, exp(-d2 * inv2Sig2 / max(0.25, ax.z * ax.z)));
    }
    vec2 dir = dv / d;
    vec2 tanv = vec2(-dir.y, dir.x);
    float att = nd.z / (1.0 + (0.0032 * ax.y) * d);
    float spin = ax.x;
    float ang = uWaveK * d + nd.w + (abs(spin) > 0.01 ? spin * atan(dv.y, dv.x) : 0.0);
    float c = cos(ang), s = sin(ang);
    vec2 gAng = uWaveK * dir + (abs(spin) > 0.01 ? (spin / max(10.0, d)) * tanv : vec2(0.0));
    fRe += att * c;
    fIm += att * s;
    fgRe += (-att * s) * gAng;
    fgIm += ( att * c) * gAng;
    wSum += abs(nd.z);
  }
  float invN = 1.0 / max(0.85, sqrt(wSum));
  Z = vec2(fRe, fIm) * invN;
  gRe = fgRe * invN;
  gIm = fgIm * invN;

  // Optional gentle background ocean swell (used for Volcanic Islands cartographic mode!)
  if (uPlaneMix > 0.005) {
    float pa = dot(pPx, uPlaneK);
    float pc = cos(pa), ps = sin(pa);
    Z = mix(Z, vec2(pc, ps), uPlaneMix);
    gRe = mix(gRe, -ps * uPlaneK, uPlaneMix);
    gIm = mix(gIm,  pc * uPlaneK, uPlaneMix);
    envAccum = max(envAccum, uPlaneMix * 0.72);
  }
  // Smooth multi-strata v4 fade: bright luminous interior fading gracefully into pure gallery obsidian!
  envAlpha = clamp(pow(envAccum, 0.72) * 1.12, 0.0, 1.0);
}
`;

const FS_WF_2 = `
float evalIso(vec2 Z, vec2 gRe, vec2 gIm, float ph, float hw, float lv) {
  float cp = cos(ph), sp = sin(ph);
  float w = Z.x * cp + Z.y * sp - lv;
  float grad = max(0.016, length(gRe * cp + gIm * sp));
  float distPx = abs(w) / grad;
  return 1.0 - smoothstep(max(0.0, hw - 0.55), hw + 0.55, distPx);
}

float evalChannel(vec2 Z, vec2 gRe, vec2 gIm, float ph, float hw) {
  if (uLevels < 1.5) return evalIso(Z, gRe, gIm, ph, hw, 0.0);
  if (uLevels < 2.5) return max(evalIso(Z, gRe, gIm, ph, hw, -0.22), evalIso(Z, gRe, gIm, ph, hw, 0.22));
  return max(evalIso(Z, gRe, gIm, ph, hw, 0.0), max(evalIso(Z, gRe, gIm, ph, hw, -0.28), evalIso(Z, gRe, gIm, ph, hw, 0.28)));
}

void main() {
  vec2 pPx = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec2 Z, gRe, gIm;
  float envAlpha;
  evalCoherent(pPx, Z, gRe, gIm, envAlpha);

  // Subtle v4 multi-strata luminance & stroke weight tapering into negative space
  float hw = (uLineW * (0.78 + 0.28 * envAlpha)) * 0.5;
  float alpha = envAlpha * 0.96;
  float dPhi = min(0.46, 0.145 * uRgbLag);

  vec3 cov;
  if (dPhi < 0.008) {
    cov = vec3(evalChannel(Z, gRe, gIm, uPhase, hw) * alpha);
  } else {
    cov = vec3(
      evalChannel(Z, gRe, gIm, uPhase, hw),
      evalChannel(Z, gRe, gIm, uPhase - dPhi, hw),
      evalChannel(Z, gRe, gIm, uPhase - dPhi * 2.0, hw)
    ) * alpha;
  }

  vec3 col;
  if (uPaper > 0.5) {
    // Warm archival paper #F1ECE5 with crisp risograph/silkscreen RGB-ink prism (overlaps -> deep charcoal ink!)
    vec3 paper = vec3(0.945, 0.925, 0.898);
    vec3 inkR = vec3(0.08, 0.72, 0.78); // subtracts -> crisp vermilion red fringe!
    vec3 inkG = vec3(0.76, 0.12, 0.58); // subtracts -> crisp emerald green fringe!
    vec3 inkB = vec3(0.78, 0.58, 0.05); // subtracts -> crisp cobalt blue fringe!
    vec3 sub = cov.r * inkR + cov.g * inkG + cov.b * inkB;
    col = clamp(paper - sub * 0.62, vec3(0.07), paper);
  } else {
    // Exact v4 deep obsidian #0F0F11 + linear-conserving orthogonal additive RGB (overlaps -> razor pure white!)
    vec3 bg = vec3(0.059, 0.059, 0.067);
    col = clamp(bg + cov * 0.96, 0.0, 1.0);
  }
  gl_FragColor = vec4(clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0), 1.0);
}
`;

// 8 Iconic Wide-Spaced Coherent Wave Forms — every node is normalized relative to center (dx, dy) in minDim units!
// Node schema: { dx, dy, amp, ph, spin, att, env, anim(t, b, idx) -> {dx, dy, ph} }
const WIDE_FORMS = {
  jellyfish: {
    name: '01 深海发光水母', en: 'Bioluminescent Jellyfish',
    desc: '呼吸伞盖与垂落触手之间持续拉出宽距液态细腰并捏断重连，拖动任意节点可拨动水母形态。',
    spacing: 28, reach: 158, planeMix: 0,
    build() {
      const nodes = [
        // Arching umbrella bell (5 coherent dome emitters)
        { dx:  0.00, dy: -0.22, amp: 1.25, ph: 0.0, spin: 0, att: 1.0, env: 1.15, role: 'bell', k: 0 },
        { dx: -0.14, dy: -0.17, amp: 1.05, ph: 0.2, spin: 0, att: 1.0, env: 1.05, role: 'bell', k: -1 },
        { dx:  0.14, dy: -0.17, amp: 1.05, ph: 0.2, spin: 0, att: 1.0, env: 1.05, role: 'bell', k:  1 },
        { dx: -0.24, dy: -0.07, amp: 0.95, ph: 0.4, spin: 0, att: 1.0, env: 0.95, role: 'rim',  k: -2 },
        { dx:  0.24, dy: -0.07, amp: 0.95, ph: 0.4, spin: 0, att: 1.0, env: 0.95, role: 'rim',  k:  2 },
        // 3 graceful undulating trailing tentacles (2 nodes each)
        { dx: -0.11, dy:  0.10, amp: 0.72, ph: 1.1, spin: 0, att: 1.3, env: 0.72, role: 'tent', k: -1, j: 1 },
        { dx: -0.15, dy:  0.26, amp: 0.62, ph: 2.0, spin: 0, att: 1.4, env: 0.64, role: 'tent', k: -1, j: 2 },
        { dx:  0.00, dy:  0.12, amp: 0.78, ph: 0.9, spin: 0, att: 1.3, env: 0.74, role: 'tent', k:  0, j: 1 },
        { dx:  0.00, dy:  0.30, amp: 0.66, ph: 1.9, spin: 0, att: 1.4, env: 0.66, role: 'tent', k:  0, j: 2 },
        { dx:  0.11, dy:  0.10, amp: 0.72, ph: 1.1, spin: 0, att: 1.3, env: 0.72, role: 'tent', k:  1, j: 1 },
        { dx:  0.15, dy:  0.26, amp: 0.62, ph: 2.0, spin: 0, att: 1.4, env: 0.64, role: 'tent', k:  1, j: 2 }
      ];
      return nodes;
    },
    anim(n, t, b) {
      const pulse = Math.sin(t * 1.45) * b;
      if (n.role === 'bell') return { dx: n.dx * (1 + pulse * 0.14), dy: n.dy - pulse * 0.025, ph: n.ph };
      if (n.role === 'rim')  return { dx: n.dx * (1 + pulse * 0.22), dy: n.dy + pulse * 0.032, ph: n.ph };
      const sway = Math.sin(t * 1.8 - n.j * 1.1 + n.k * 0.7) * 0.038 * n.j * b;
      return { dx: n.dx + sway, dy: n.dy + Math.cos(t * 1.45 - n.j * 0.6) * 0.018 * b, ph: n.ph };
    }
  },

  mitosis: {
    name: '02 细胞有丝分裂', en: 'Cellular Mitosis',
    desc: '两颗主核周期性拉扯靠近与分离，外圈等值线拉出花生细腰并在马鞍点「啪」地分裂成双细胞。',
    spacing: 30, reach: 245, planeMix: 0,
    build() {
      return [
        { dx: -0.17, dy:  0.00, amp: 1.45, ph: 0.0, spin: 0, att: 0.9, env: 1.20, s: -1 },
        { dx:  0.17, dy:  0.00, amp: 1.45, ph: 0.0, spin: 0, att: 0.9, env: 1.20, s:  1 },
        { dx: -0.34, dy: -0.08, amp: 0.52, ph: 1.2, spin: 0, att: 1.4, env: 0.65, s: -2 },
        { dx:  0.34, dy:  0.08, amp: 0.52, ph: 1.2, spin: 0, att: 1.4, env: 0.65, s:  2 }
      ];
    },
    anim(n, t, b) {
      const sep = 1.0 + Math.sin(t * 0.85) * 0.36 * b;
      const wob = Math.cos(t * 1.15) * 0.024 * b * Math.sign(n.s);
      return { dx: n.dx * sep, dy: n.dy + wob, ph: n.ph };
    }
  },

  chladni: {
    name: '03 克拉尼共振莲', en: 'Chladni Sacred Lotus',
    desc: '六重对称相干波源在中心共振，宽间距零节线在菱形、六瓣莲花与曼陀罗图腾间持续拓扑蜕变。',
    spacing: 28, reach: 270, planeMix: 0,
    build() {
      const arr = [{ dx: 0, dy: 0, amp: 1.15, ph: Math.PI * 0.5, spin: 0, att: 0.9, env: 1.25, c: 1 }];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        arr.push({ dx: Math.cos(a) * 0.25, dy: Math.sin(a) * 0.25, amp: 1.0, ph: (i % 2) * 0.65, spin: 0, att: 1.0, env: 1.05, a });
      }
      return arr;
    },
    anim(n, t, b) {
      if (n.c) return { dx: 0, dy: 0, ph: n.ph + Math.sin(t * 0.7) * 0.55 * b };
      const rad = 0.25 * (1 + Math.sin(t * 0.9) * 0.16 * b);
      const ang = n.a + t * 0.14 * b;
      return { dx: Math.cos(ang) * rad, dy: Math.sin(ang) * rad, ph: n.ph };
    }
  },

  roche: {
    name: '04 双星洛希瓣', en: 'Binary Roche Lobe',
    desc: '主星与伴星环绕共转，中间精准捏出 8 字形拉格朗日 L1 引力鞍点与宽阔椭圆等势环。',
    spacing: 30, reach: 225, planeMix: 0,
    build() {
      return [
        { dx: -0.17, dy:  0.00, amp: 1.40, ph: 0.0, spin: 0, att: 2.1, env: 1.15, r: 0.17, a0: Math.PI },
        { dx:  0.20, dy:  0.00, amp: 1.25, ph: 0.0, spin: 0, att: 2.1, env: 1.05, r: 0.20, a0: 0.0 }
      ];
    },
    anim(n, t, b) {
      const a = n.a0 + t * 0.34 * b;
      return { dx: Math.cos(a) * n.r, dy: Math.sin(a) * n.r * 0.72, ph: n.ph };
    }
  },

  typhoon: {
    name: '05 双台风藤原舞', en: 'Fujiwhara Twin Vortices',
    desc: '两枚携带拓扑涡旋荷（±2）的螺旋波眼相互牵引共舞，大间距螺旋臂在中央鞍部编织交错。',
    spacing: 30, reach: 275, planeMix: 0,
    build() {
      return [
        { dx: -0.20, dy: -0.04, amp: 1.35, ph: 0.0, spin:  2.0, att: 0.85, env: 1.25, r: 0.20, a0: Math.PI + 0.18 },
        { dx:  0.20, dy:  0.04, amp: 1.35, ph: 0.6, spin: -2.0, att: 0.85, env: 1.25, r: 0.20, a0: 0.18 }
      ];
    },
    anim(n, t, b) {
      const a = n.a0 + t * 0.26 * b;
      return { dx: Math.cos(a) * n.r, dy: Math.sin(a) * n.r * 0.78, ph: n.ph };
    }
  },

  lemniscate: {
    name: '06 无限莫比乌斯 ∞', en: 'Lemniscate Infinity Ribbon',
    desc: '10 颗相干波源沿伯努利双纽线 ∞ 排布并传递行波相位，外圈包出丝带等高线、中央生成 RGB 鞍结。',
    spacing: 26, reach: 162, planeMix: 0,
    build() {
      const arr = [];
      for (let i = 0; i < 10; i++) {
        const u = (i / 10) * Math.PI * 2;
        const den = 1 + Math.sin(u) * Math.sin(u);
        const dx = (0.37 * Math.cos(u)) / den;
        const dy = (0.37 * Math.sin(u) * Math.cos(u)) / den;
        arr.push({ dx, dy, amp: 1.0, ph: u * 1.0, spin: 0, att: 1.15, env: 0.92, u });
      }
      return arr;
    },
    anim(n, t, b) {
      const u = n.u + t * 0.22 * b;
      const den = 1 + Math.sin(u) * Math.sin(u);
      return { dx: (0.37 * Math.cos(u)) / den, dy: (0.37 * Math.sin(u) * Math.cos(u)) / den, ph: n.ph };
    }
  },

  vase: {
    name: '07 极简雕塑花瓶', en: 'Minimalist Ceramic Vessel',
    desc: '仅用 10~14 圈宽间距对称嵌套等高线勾勒收口瓶颈、饱满瓶腹与底座，呈现野口勇式极简雕塑体积。',
    spacing: 26, reach: 158, planeMix: 0,
    build() {
      return [
        { dx: -0.07, dy: -0.33, amp: 0.85, ph: 0.2, spin: 0, att: 1.25, env: 0.72, part: 'rim' },
        { dx:  0.07, dy: -0.33, amp: 0.85, ph: 0.2, spin: 0, att: 1.25, env: 0.72, part: 'rim' },
        { dx:  0.00, dy: -0.20, amp: 0.80, ph: 1.2, spin: 0, att: 1.30, env: 0.68, part: 'neck' },
        { dx: -0.14, dy:  0.04, amp: 1.35, ph: 0.0, spin: 0, att: 0.95, env: 1.18, part: 'belly' },
        { dx:  0.14, dy:  0.04, amp: 1.35, ph: 0.0, spin: 0, att: 0.95, env: 1.18, part: 'belly' },
        { dx:  0.00, dy:  0.06, amp: 1.20, ph: 0.0, spin: 0, att: 0.95, env: 1.12, part: 'belly' },
        { dx: -0.09, dy:  0.29, amp: 0.95, ph: 0.5, spin: 0, att: 1.20, env: 0.82, part: 'foot' },
        { dx:  0.09, dy:  0.29, amp: 0.95, ph: 0.5, spin: 0, att: 1.20, env: 0.82, part: 'foot' }
      ];
    },
    anim(n, t, b) {
      const br = Math.sin(t * 0.95) * 0.025 * b;
      const mul = n.part === 'belly' ? (1 + br * 2.2) : (n.part === 'rim' ? (1 - br * 1.4) : 1);
      return { dx: n.dx * mul, dy: n.dy, ph: n.ph };
    }
  },

  islands: {
    name: '08 火山孤岛等高', en: 'Volcanic Archipelago',
    desc: '三座大间距火山孤峰嵌在平缓流动的洋流等高线之中，呈现出古典瑞士等高线版画的呼吸留白。',
    spacing: 32, reach: 300, planeMix: 0.34,
    build() {
      return [
        { dx: -0.26, dy:  0.08, amp: 1.55, ph: 0.0, spin: 0, att: 0.85, env: 1.35, k: 0 },
        { dx:  0.14, dy: -0.14, amp: 1.30, ph: 1.1, spin: 0, att: 0.90, env: 1.25, k: 1 },
        { dx:  0.28, dy:  0.18, amp: 1.05, ph: 2.3, spin: 0, att: 1.00, env: 1.10, k: 2 }
      ];
    },
    anim(n, t, b) {
      return { dx: n.dx + Math.sin(t * 0.45 + n.k * 2.1) * 0.015 * b, dy: n.dy + Math.cos(t * 0.38 + n.k * 1.7) * 0.012 * b, ph: n.ph };
    }
  }
};

class WideFormsApp {
  constructor(canvas, overlay, onStateChange) {
    this.canvas = canvas;
    this.overlay = overlay;
    this.oCtx = overlay ? overlay.getContext('2d') : null;
    this.onStateChange = onStateChange || (() => {});
    const q = new URLSearchParams(location.search);
    this.testClock = q.get('testClock') === '1';

    this.params = { ...WIDE_DEFAULTS };
    this.paused = false;
    this.phase = 0; this.elapsed = 0;
    this.lastNow = performance.now();
    this.fps = 60; this.frameCount = 0; this.fpsAccum = 0;

    this.nodes = [];         // live nodes: { dx, dy, amp, ph, spin, att, env, pinned, ... }
    this.fromSnap = null;    // for smooth 0.85s morphing between forms!
    this.morphT = 1.0;
    this.planeMix = 0; this.fromPlaneMix = 0; this.targetPlaneMix = 0;
    this.dragIdx = -1; this.hoverIdx = -1;

    this.initGL();
    this.resize();
    this.setForm(this.params.form, false);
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
    gl.attachShader(prog, comp(gl.VERTEX_SHADER, VS_WF));
    gl.attachShader(prog, comp(gl.FRAGMENT_SHADER, FS_WF_1 + FS_WF_2));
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
    ['uRes','uPlaneK','uPhase','uWaveK','uReach','uLineW','uRgbLag','uPaper','uLevels','uPlaneMix','uContrast','uCount','uNodes','uNodeAux']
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

  evalLiveNodes() {
    const fObj = WIDE_FORMS[this.params.form];
    const b = this.params.breathAmp, t = this.elapsed;
    return this.nodes.map(n => {
      if (n.pinned || !fObj || !fObj.anim) return { ...n, curDx: n.dx, curDy: n.dy, curPh: n.ph };
      const st = fObj.anim(n, t, b);
      return { ...n, curDx: st.dx, curDy: st.dy, curPh: st.ph };
    });
  }

  setForm(key, morph = true) {
    const fObj = WIDE_FORMS[key]; if (!fObj) return;
    if (morph && this.nodes.length) {
      this.fromSnap = this.evalLiveNodes();
      this.fromPlaneMix = this.planeMix;
      this.morphT = 0.0;
    } else {
      this.fromSnap = null;
      this.morphT = 1.0;
      this.planeMix = fObj.planeMix || 0;
    }
    this.params.form = key;
    this.params.spacingPx = fObj.spacing;
    this.params.reachPx = fObj.reach;
    this.targetPlaneMix = fObj.planeMix || 0;
    this.nodes = fObj.build().map(n => ({ ...n, pinned: false }));
    this.dragIdx = -1;
    this.onStateChange('form', { key, ...fObj });
    this.render();
  }

  getBlendedNodes() {
    const cur = this.evalLiveNodes();
    if (!this.fromSnap || this.morphT >= 1.0) return cur;
    const u = this.morphT, e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const nMax = Math.min(14, Math.max(this.fromSnap.length, cur.length));
    const out = [];
    for (let i = 0; i < nMax; i++) {
      const a = this.fromSnap[i], b = cur[i];
      if (a && b) {
        out.push({ curDx: Core.lerp(a.curDx, b.curDx, e), curDy: Core.lerp(a.curDy, b.curDy, e), amp: Core.lerp(a.amp, b.amp, e), curPh: Core.lerp(a.curPh, b.curPh, e), spin: Core.lerp(a.spin, b.spin, e), att: Core.lerp(a.att, b.att, e), env: Core.lerp(a.env, b.env, e) });
      } else if (b) {
        out.push({ curDx: b.curDx, curDy: b.curDy, amp: b.amp * e, curPh: b.curPh, spin: b.spin, att: b.att, env: b.env * Math.max(0.25, e) });
      } else if (a) {
        out.push({ curDx: a.curDx, curDy: a.curDy, amp: a.amp * (1 - e), curPh: a.curPh, spin: a.spin, att: a.att, env: a.env * Math.max(0.25, 1 - e) });
      }
    }
    return out;
  }

  nodeScreenPos(nd) {
    return { x: this.cssW * 0.5 + nd.curDx * this.minDim, y: this.cssH * 0.5 + nd.curDy * this.minDim };
  }

  pickNode(px, py) {
    const live = this.evalLiveNodes();
    let best = -1, bestD = 26;
    for (let i = 0; i < live.length; i++) {
      const sp = this.nodeScreenPos(live[i]), d = Math.hypot(px - sp.x, py - sp.y);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  bindEvents() {
    window.addEventListener('resize', () => { this.resize(); this.render(); });
    const getXY = (e) => { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('pointermove', (e) => {
      const { x, y } = getXY(e);
      if (this.dragIdx >= 0 && this.nodes[this.dragIdx]) {
        this.nodes[this.dragIdx].dx = (x - this.cssW * 0.5) / this.minDim;
        this.nodes[this.dragIdx].dy = (y - this.cssH * 0.5) / this.minDim;
        this.nodes[this.dragIdx].pinned = true;
        this.render();
        return;
      }
      this.hoverIdx = this.pickNode(x, y);
      this.canvas.style.cursor = this.hoverIdx >= 0 ? 'grab' : 'default';
    });
    this.canvas.addEventListener('pointerdown', (e) => {
      const { x, y } = getXY(e);
      const hit = this.pickNode(x, y);
      if (e.button === 2 && hit >= 0 && this.nodes.length > 1) {
        this.nodes.splice(hit, 1); this.hoverIdx = -1; this.render(); return;
      }
      if (e.button === 0 && hit >= 0) {
        this.morphT = 1.0; this.fromSnap = null;
        this.dragIdx = hit; this.nodes[hit].pinned = true;
        this.canvas.style.cursor = 'grabbing';
      }
    });
    window.addEventListener('pointerup', () => { if (this.dragIdx >= 0) { this.dragIdx = -1; this.canvas.style.cursor = 'default'; } });
    this.canvas.addEventListener('dblclick', (e) => {
      if (this.nodes.length >= 14) return;
      const { x, y } = getXY(e);
      this.morphT = 1.0; this.fromSnap = null;
      this.nodes.push({ dx: (x - this.cssW * 0.5) / this.minDim, dy: (y - this.cssH * 0.5) / this.minDim, amp: 1.15, ph: 0, spin: 0, att: 1.0, env: 1.05, pinned: true });
      this.render();
    });
  }

  update(dt) {
    dt = Math.min(0.05, Math.max(0, dt));
    this.elapsed += dt;
    this.phase += dt * this.params.flowSpeed;
    if (this.morphT < 1.0) {
      this.morphT = Math.min(1.0, this.morphT + dt / 0.85);
      const e = this.morphT < 0.5 ? 4 * Math.pow(this.morphT, 3) : 1 - Math.pow(-2 * this.morphT + 2, 3) / 2;
      this.planeMix = Core.lerp(this.fromPlaneMix, this.targetPlaneMix, e);
      if (this.morphT >= 1.0) this.fromSnap = null;
    }
  }

  render() {
    const gl = this.gl, u = this.u, p = this.params;
    gl.useProgram(this.prog);
    const list = this.getBlendedNodes();
    const nArr = new Float32Array(56), aArr = new Float32Array(56);
    const cnt = Math.min(14, list.length);
    for (let i = 0; i < cnt; i++) {
      const nd = list[i], sp = this.nodeScreenPos(nd);
      nArr[i*4] = sp.x; nArr[i*4+1] = sp.y; nArr[i*4+2] = nd.amp; nArr[i*4+3] = nd.curPh;
      aArr[i*4] = nd.spin || 0; aArr[i*4+1] = nd.att || 1; aArr[i*4+2] = nd.env || 1;
    }
    const k = Math.PI / Math.max(10, p.spacingPx);
    const pAng = -14 * Math.PI / 180;
    gl.uniform2f(u.uRes, this.cssW, this.cssH);
    gl.uniform2f(u.uPlaneK, Math.cos(pAng) * k * 0.88, Math.sin(pAng) * k * 0.88);
    gl.uniform1f(u.uPhase, this.phase); gl.uniform1f(u.uWaveK, k);
    gl.uniform1f(u.uReach, p.reachPx * (this.minDim / 680));
    gl.uniform1f(u.uLineW, p.lineWidth); gl.uniform1f(u.uRgbLag, p.rgbLag);
    gl.uniform1f(u.uPaper, p.paperMode ? 1.0 : 0.0); gl.uniform1f(u.uLevels, p.levels);
    gl.uniform1f(u.uPlaneMix, this.planeMix); gl.uniform1f(u.uContrast, p.contrast);
    gl.uniform1i(u.uCount, cnt); gl.uniform4fv(u.uNodes, nArr); gl.uniform4fv(u.uNodeAux, aArr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (this.oCtx) {
      const o = this.oCtx; o.clearRect(0, 0, this.cssW, this.cssH);
      if (p.showNodes) {
        for (let i = 0; i < cnt; i++) {
          const sp = this.nodeScreenPos(list[i]);
          const active = i === this.hoverIdx || i === this.dragIdx;
          o.fillStyle = p.paperMode ? (active ? '#111111' : 'rgba(24,24,27,0.48)') : (active ? '#FFFFFF' : 'rgba(240,238,232,0.44)');
          o.beginPath(); o.arc(sp.x, sp.y, active ? 3.2 : 1.9, 0, Math.PI * 2); o.fill();
          if (active) {
            o.strokeStyle = p.paperMode ? 'rgba(24,24,27,0.55)' : 'rgba(255,255,255,0.60)';
            o.lineWidth = 1; o.beginPath(); o.arc(sp.x, sp.y, 9, 0, Math.PI * 2); o.stroke();
          }
        }
      }
    }
  }

  exportPNG() {
    this.render();
    const a = document.createElement('a'); a.href = this.canvas.toDataURL('image/png');
    a.download = `mpy-wide-wave-${this.params.form}-${Date.now()}.png`; a.click();
  }

  exposeHooks() {
    window.__wideForms = this;
    if (this.testClock) window.__clock = { step: (ms) => { const n = Math.max(1, Math.round(ms/16.6667)); for (let i=0;i<n;i++) this.update((ms/n)/1000); this.render(); } };
  }
}

window.WIDE_DEFAULTS = WIDE_DEFAULTS;
window.WIDE_FORMS = WIDE_FORMS;
window.WideFormsApp = WideFormsApp;