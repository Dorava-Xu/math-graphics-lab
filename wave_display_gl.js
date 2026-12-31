// M:PY v12 Dual-Pass GPU WebGL True-3D Raymarched + SDF Spatial-Morphing Wave Display ('真 3D 可旋转波纹显示器')
const WAVE_DISPLAY_PRESETS = {
  verticalDeep: {
    name: '竖丝深弯 (默认)',
    algo: 'hologram', waveK: 0.40, phaseBeta: 18.0, waveAngle: -2, lineWidth: 0.65,
    crestGain: 1.80, bgLum: 0.20, reliefContrast: 1.00, crossMix: 0.00, flowSpeed: 1.00,
    rgbLag: 2.40, morphDur: 0.95, morphDelay: 0.90,
    cursorHoverAmp: 0.38, cursorHoldAmp: 1.60, cursorRadius: 0.17
  },
  diagCarve: {
    name: '斜纹字雕 (-37°)',
    algo: 'hologram', waveK: 0.54, phaseBeta: 11.0, waveAngle: -37, lineWidth: 0.85,
    crestGain: 1.80, bgLum: 0.20, reliefContrast: 1.00, crossMix: 0.00, flowSpeed: 0.80,
    rgbLag: 2.50, morphDur: 1.55, morphDelay: 0.94,
    cursorHoverAmp: 0.14, cursorHoldAmp: 0.58, cursorRadius: 0.11
  }
};
const WAVE_DISPLAY_DEFAULTS = (({ name, ...rest }) => rest)(WAVE_DISPLAY_PRESETS.verticalDeep);

const INDEX_SPECS = [
  { id: 'bust',     zh: '胸像', u: 0.28, v: 0.24, wFrac: 0.35, hFrac: 0.195, hero: true,  action: 'scene' },
  { id: 'knot',     zh: '三叶', u: 0.72, v: 0.24, wFrac: 0.35, hFrac: 0.195, hero: true,  action: 'scene' },
  { id: 'nautilus', zh: '螺壳', u: 0.28, v: 0.51, wFrac: 0.35, hFrac: 0.195, hero: true,  action: 'scene' },
  { id: 'sphere',   zh: '石球', u: 0.72, v: 0.51, wFrac: 0.35, hFrac: 0.195, hero: true,  action: 'scene' },
  { id: 'poem',     zh: '波光', u: 0.22, v: 0.79, wFrac: 0.25, hFrac: 0.145, hero: false, action: 'scene' },
  { id: 'upload',   zh: '传图', u: 0.51, v: 0.79, wFrac: 0.25, hFrac: 0.145, hero: false, action: 'upload' },
  { id: 'flow',     zh: '流静', u: 0.80, v: 0.79, wFrac: 0.25, hFrac: 0.145, hero: false, action: 'toggleFlow' }
];

const NAV_SPECS = [
  { id: 'back',     zh: '目录', u: 0.15, v: 0.11, wFrac: 0.21, hFrac: 0.12, hero: false, action: 'index' },
  { id: 'wavemode', zh: '交织', u: 0.15, v: 0.89, wFrac: 0.21, hFrac: 0.12, hero: false, action: 'toggleCross' },
  { id: 'next',     zh: '下个', u: 0.85, v: 0.89, wFrac: 0.21, hFrac: 0.12, hero: false, action: 'nextScene' }
];

const SCENE_CYCLE = ['bust', 'knot', 'nautilus', 'sphere', 'poem'];
const POEM_CHARS = ['波', '光', '形', '静'];

const VS_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FS_PART1 = `
precision highp float;
varying vec2 vUv;

uniform vec2 uRes;
uniform float uPhase;
uniform float uBeta;
uniform vec2 uK1;
uniform vec2 uK2;
uniform float uCrossMix;
uniform int uAlgo;
uniform float uLineW;
uniform float uCrestGain;
uniform float uBgLum;
uniform float uContrast;
uniform float uRgbLag;
uniform float uBaseFlowLag;

// Unified RGBA SDF Scene Textures: R=height, G=SDF (0.5=edge), B=inwardGradX, A=inwardGradY
uniform sampler2D uTexFrom;
uniform sampler2D uTexTo;
uniform sampler2D uAtlas;
uniform float uHasFrom;
uniform float uHasTo;
uniform float uFromFull;
uniform float uToFull;
uniform float uMorphT;
uniform float uMorphDelay;
uniform vec2 uMorphOrigin;
uniform float uLiveBtnMask;

uniform int uBtnCount;
uniform vec4 uBtnRect[10];   // (cx, cy, halfW, halfH) in UV [0..1]
uniform vec4 uBtnAtlas[10];  // (u0, v0, du, dv) in atlas
uniform vec4 uBtnState[10];  // (lift, hoverT, pressT, vis)
uniform float uBtnVel[10];
uniform vec4 uCursor;        // (ptrU, ptrV, amp, radiusNorm) localized Gaussian interference
uniform float uRotVel;       // 3D orbital angular speed -> kinetic RGB prism glint on turning edges!
`;

const FS_PART2 = `
vec4 sampleSc(sampler2D tex, vec2 uv, float isFull) {
  vec2 sUv = uv;
  if (isFull < 0.5) {
    float side = min(uRes.x, uRes.y) * 0.88;
    sUv = (uv * uRes - (uRes - vec2(side)) * 0.5) / side;
  }
  if (sUv.x < 0.0 || sUv.x > 1.0 || sUv.y < 0.0 || sUv.y > 1.0) return vec4(0.0, 0.0, 0.5, 0.5);
  return texture2D(tex, sUv);
}

// Returns vec3(phaseHeight H, crestLuminance L, kineticVel V) at screen pixel coordinate pPx
vec3 evalField(vec2 pPx) {
  vec2 uv = pPx / uRes;
  float h = 0.0, l = 0.0, v = 0.0;

  if (uMorphT < 0.999 && uHasFrom > 0.5 && uHasTo > 0.5) {
    float dNorm = clamp(length(uv - uMorphOrigin) / 0.90, 0.0, 1.0);
    float dSpan = uMorphDelay * 0.42;
    float rawM = clamp((uMorphT - dNorm * dSpan) / max(0.08, 1.0 - dSpan), 0.0, 1.0);
    float m = rawM * rawM * rawM * (rawM * (rawM * 6.0 - 15.0) + 10.0);
    float dm = 30.0 * rawM * rawM * (1.0 - rawM) * (1.0 - rawM);
    float warpEnv = sin(m * 3.14159265);

    vec4 tA0 = sampleSc(uTexFrom, uv, uFromFull);
    vec4 tB0 = sampleSc(uTexTo,   uv, uToFull);
    vec2 gA = tA0.ba * 2.0 - 1.0;
    vec2 gB = tB0.ba * 2.0 - 1.0;

    // 1A Laminar bidirectional UV advection: Shape A strokes glide toward B, Shape B emerges smoothly from A!
    vec2 uvA = clamp(uv - gB * (0.095 * m), 0.0, 1.0);
    vec2 uvB = clamp(uv - gA * (0.095 * (1.0 - m)), 0.0, 1.0);
    vec4 sA = sampleSc(uTexFrom, uvA, uFromFull);
    vec4 sB = sampleSc(uTexTo,   uvB, uToFull);

    // Topological SDF contour bridge eliminates ghost cross-fade -> liquid wave reshaping!
    float hA = (uFromFull > 0.5) ? sA.r * 0.24 : sA.r;
    float hB = (uToFull   > 0.5) ? sB.r * 0.24 : sB.r;
    float sdfM = mix(sA.g, sB.g, m);
    float topo = smoothstep(0.455, 0.545, sdfM);
    float hBlend = mix(hA, hB, m);
    float lBlend = mix(sA.r, sB.r, m);
    float hTopo = topo * (0.35 + 0.65 * max(hA, hB));
    float lTopo = topo * (0.42 + 0.58 * max(sA.r, sB.r));
    h = mix(hBlend, mix(hBlend, hTopo, 0.76), warpEnv);
    l = mix(lBlend, mix(lBlend, lTopo, 0.76), warpEnv);
    // When morphing to 'index', smoothly yield final 12% to live interactive atlas buttons
    float scWeight = (uToFull > 0.5) ? (1.0 - uLiveBtnMask) : 1.0;
    h *= scWeight;
    l *= scWeight;
    v = dm * (abs(sB.r - sA.r) * 0.45 + warpEnv * topo * 0.40) * scWeight;
  } else if (uHasTo > 0.5 && uToFull < 0.5) {
    vec4 s = sampleSc(uTexTo, uv, 0.0);
    h = s.r; l = s.r;
    v = max(v, clamp(uRotVel * 0.45, 0.0, 0.90) * s.r);
  }

  // Option A anti-blur scale: keeps typography crisp even when user pushes β=18..30 for deep sculpture/photo bending!
  float btnBetaScale = min(1.0, 10.5 / max(10.5, uBeta));
  // Interactive Wave-Text Buttons + 3A Pure Wave-Sculpted Hover Underline (injected directly into H,L!)
  for (int i = 0; i < 10; i++) {
    if (i >= uBtnCount) break;
    vec4 st = uBtnState[i];
    if (st.w < 0.01) continue;
    vec4 rc = uBtnRect[i];
    vec2 d = (uv - rc.xy) / rc.zw;
    if (abs(d.x) <= 1.0 && abs(d.y) <= 1.0) {
      vec2 buv = d * 0.5 + 0.5;
      vec4 at = uBtnAtlas[i];
      vec2 g = texture2D(uAtlas, at.xy + buv * at.zw).rg;
      h += (g.r * 0.70 + g.g * 0.30) * st.x * st.w * btnBetaScale;
      float lb = (g.g * (0.82 + st.y * 0.18 - st.z * 0.10) + g.r * (0.18 + st.y * 0.16)) * st.w;
      l = max(l, clamp(lb, 0.0, 1.0));
      v = max(v, (uBtnVel[i] * 0.14 + st.z * 0.32) * g.r * st.w);
    }
    // 3A Wave-Sculpted Underline: carved purely by the screen's tilted continuous waves!
    if (st.y > 0.015) {
      float eY = 1.0 - pow(1.0 - st.y, 3.0);
      float barHW = rc.z * 0.78 * eY;
      float barCY = rc.y + rc.w * 0.88;
      float dxB = max(0.0, abs(uv.x - rc.x) - barHW);
      float dyB = abs(uv.y - barCY);
      float fade = st.y * st.w * (1.0 - st.z * 0.65);
      float barCore = (1.0 - smoothstep(0.003, 0.0085, dyB)) * (1.0 - smoothstep(0.0, 0.012, dxB)) * fade;
      float barBev  = (1.0 - smoothstep(0.002, 0.022,  dyB)) * (1.0 - smoothstep(0.0, 0.024, dxB)) * fade;
      h += barBev * 0.22 * btnBetaScale;
      l = max(l, barCore * 0.94 + barBev * 0.20);
      v = max(v, barBev * 0.24);
    }
  }

  // Refined Localized Gaussian Cursor Interference (subtle hover bend + held local patch depression; ZERO rings!)
  if (uCursor.z > 0.001 && uCursor.w > 0.002) {
    float minS = min(uRes.x, uRes.y);
    vec2 cd = (uv - uCursor.xy) * (uRes / minS);
    float r2 = dot(cd, cd) / (uCursor.w * uCursor.w);
    if (r2 < 5.2) {
      float g = exp(-r2 * 1.45);
      h -= g * uCursor.z * (1.0 - 0.30 * r2);
      l = max(l, g * min(0.30, uCursor.z * 0.36));
      v = max(v, g * min(0.55, uCursor.z * 0.65));
    }
  }
  return vec3(h, l, v);
}
`;

const FS_PART3 = `
float evalWaveScalar(vec2 px, float h, float ph) {
  float c1 = cos(dot(px, uK1) - ph + uBeta * h);
  if (uAlgo == 2) {
    float s1 = cos(dot(px, uK1) - ph);
    float s2 = cos(dot(px, uK2) - ph);
    return 0.66 * s1 + 0.34 * s2 + 1.48 * (h - 0.36);
  }
  float cm = (uAlgo == 1) ? max(0.48, uCrossMix) : uCrossMix;
  if (cm > 0.005) {
    float c2 = cos(dot(px, uK2) - ph + uBeta * 0.62 * h);
    return (c1 + cm * c2) / (1.0 + cm);
  }
  return c1;
}

float evalChannel(vec2 pPx, vec3 f0, float hX, float hY, float ph) {
  float w0 = evalWaveScalar(pPx, f0.x, ph);
  float wX = evalWaveScalar(pPx + vec2(1.0, 0.0), hX, ph);
  float wY = evalWaveScalar(pPx + vec2(0.0, 1.0), hY, ph);
  float grad = max(0.001, length(vec2(wX - w0, wY - w0)));
  float distPx = abs(w0) / grad;
  float cAmt = clamp(f0.y * uContrast, 0.0, 1.0);
  float hw = (uLineW * (0.92 + cAmt * uCrestGain)) * 0.5;
  float cov = 1.0 - smoothstep(max(0.0, hw - 0.52), hw + 0.52, distPx);
  float lum = mix(uBgLum, 0.98, cAmt);
  return cov * lum;
}

void main() {
  vec2 pPx = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec3 f0 = evalField(pPx);
  float hX = evalField(pPx + vec2(1.0, 0.0)).x;
  float hY = evalField(pPx + vec2(0.0, 1.0)).x;

  float dPhi = min(0.58, (uBaseFlowLag + f0.z * 0.42) * uRgbLag);
  vec3 col;
  if (dPhi < 0.012) {
    col = vec3(evalChannel(pPx, f0, hX, hY, uPhase));
  } else {
    float r = evalChannel(pPx, f0, hX, hY, uPhase);
    float g = evalChannel(pPx, f0, hX, hY, uPhase - dPhi);
    float b = evalChannel(pPx, f0, hX, hY, uPhase - dPhi * 2.0);
    col = vec3(r, g, b);
  }
  vec3 bg = vec3(0.0745, 0.0745, 0.0824);
  gl_FragColor = vec4(clamp(bg + col, 0.0, 1.0), 1.0);
}
`;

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

// Exact O(N) 1D squared Euclidean distance transform (Felzenszwalb & Huttenlocher)
function edt1d(f, n, out, v, z) {
  let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const dq = q - v[k];
    out[q] = dq * dq + f[v[k]];
  }
}

function edt2d(mask, N, wantInside) {
  const INF = 1e12, grid = new Float32Array(N * N), tmp = new Float32Array(N * N);
  const f = new Float32Array(N), o = new Float32Array(N), v = new Int32Array(N), z = new Float32Array(N + 1);
  for (let i = 0; i < N * N; i++) grid[i] = (mask[i] > 0.14) === wantInside ? INF : 0;
  for (let y = 0; y < N; y++) {
    const ro = y * N;
    for (let x = 0; x < N; x++) f[x] = grid[ro + x];
    edt1d(f, N, o, v, z);
    for (let x = 0; x < N; x++) tmp[ro + x] = o[x];
  }
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) f[y] = tmp[y * N + x];
    edt1d(f, N, o, v, z);
    for (let y = 0; y < N; y++) grid[y * N + x] = Math.sqrt(o[y]);
  }
  return grid;
}

// Pack (R=smoothHeight, G=SDF 0.5=edge, B=inwardGradX, A=inwardGradY) for true 1A spatial topological morphing!
function packSceneSDF(src, N) {
  const sm = separableBlur(src, N, N, 1);
  const dOut = edt2d(sm, N, false);
  const dIn  = edt2d(sm, N, true);
  const sdRaw = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) sdRaw[i] = dIn[i] - dOut[i];
  const sd = separableBlur(sdRaw, N, N, 2);
  const sdFlow = separableBlur(sd, N, N, 5);
  const maxD = N * 0.28;
  const rgba = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) {
    const ym = Math.max(0, y - 1), yp = Math.min(N - 1, y + 1);
    for (let x = 0; x < N; x++) {
      const xm = Math.max(0, x - 1), xp = Math.min(N - 1, x + 1);
      const i = y * N + x;
      const gx = (sdFlow[y * N + xp] - sdFlow[y * N + xm]) * 0.5;
      const gy = (sdFlow[yp * N + x] - sdFlow[ym * N + x]) * 0.5;
      const len = Math.hypot(gx, gy);
      const s = len > 0.001 ? len / (len + 0.08) / len : 0;
      rgba[i * 4]     = Math.round(Core.clamp(sm[i], 0, 1) * 255);
      rgba[i * 4 + 1] = Math.round(Core.clamp(0.5 + sd[i] / maxD, 0, 1) * 255);
      rgba[i * 4 + 2] = Math.round(Core.clamp(0.5 + gx * s * 0.5, 0, 1) * 255);
      rgba[i * 4 + 3] = Math.round(Core.clamp(0.5 + gy * s * 0.5, 0, 1) * 255);
    }
  }
  return rgba;
}

// Bake exact 7-word Index Wall heightfield at N x N so Index <-> Sculpture morphs seamlessly via 1A SDF flow!
function buildIndexWallField(N) {
  const c = document.createElement('canvas');
  c.width = N; c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
  g.fillStyle = '#FFF'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const sp of INDEX_SPECS) {
    const bw = sp.wFrac * N, bh = sp.hFrac * N;
    const cx = sp.u * N, cy = sp.v * N;
    const fSz = Math.round(bh * (sp.hero ? 0.65 : 0.60));
    g.font = `900 ${fSz}px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif`;
    const chars = [...sp.zh];
    const dx = Math.min(bw * 0.25, fSz * 0.56);
    if (chars.length === 2) { g.fillText(chars[0], cx - dx, cy); g.fillText(chars[1], cx + dx, cy); }
    else g.fillText(sp.zh, cx, cy);
  }
  const px = g.getImageData(0, 0, N, N).data;
  const out = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) out[i] = px[i * 4] / 255;
  return separableBlur(out, N, N, 1);
}

// Pack all 10 wave-text words into ONE crisp power-of-two 1024x512 dual-channel GPU atlas (R=bevel, G=core)
function buildButtonAtlas(allSpecs) {
  const cols = 4, cw = 256, ch = 160, W = 1024, H = 512;
  const rgba = new Uint8Array(W * H * 4), boxes = [];
  const tmp = document.createElement('canvas');
  tmp.width = cw; tmp.height = ch;
  const g = tmp.getContext('2d');
  allSpecs.forEach((sp, idx) => {
    const gx = (idx % cols) * cw, gy = Math.floor(idx / cols) * ch;
    g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#FFF'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const fontSz = sp.hero ? 104 : 96;
    g.font = `900 ${fontSz}px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif`;
    const chars = [...sp.zh];
    if (chars.length === 2) {
      const dx = fontSz * 0.56;
      g.fillText(chars[0], cw * 0.5 - dx, ch * 0.51);
      g.fillText(chars[1], cw * 0.5 + dx, ch * 0.51);
    } else g.fillText(sp.zh, cw * 0.5, ch * 0.51);
    const px = g.getImageData(0, 0, cw, ch).data;
    const raw = new Float32Array(cw * ch);
    for (let i = 0; i < cw * ch; i++) raw[i] = px[i * 4] / 255;
    const core = separableBlur(raw, cw, ch, 1);
    const bev = separableBlur(separableBlur(raw, cw, ch, 5), cw, ch, 6);
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const si = y * cw + x, di = ((gy + y) * W + (gx + x)) * 4;
        rgba[di] = Math.round(Core.clamp(bev[si] * 1.15, 0, 1) * 255);
        rgba[di + 1] = Math.round(Core.clamp(core[si], 0, 1) * 255);
        rgba[di + 2] = 0; rgba[di + 3] = 255;
      }
    }
    boxes.push({ u0: gx / W, v0: gy / H, du: cw / W, dv: ch / H });
  });
  return { rgba, w: W, h: H, boxes };
}

class WaveButtonNode {
  constructor(spec, atlasBox, isIndex) {
    this.spec = spec; this.atlasBox = atlasBox; this.isIndex = isIndex;
    this.hover = false; this.pressed = false;
    this.hoverT = 0; this.pressT = 0; this.scale = 1.0; this.lift = 0.16; this.vel = 0;
    this.vis = isIndex ? 1.0 : 0.0;
  }
  hitTest(u, v) {
    if (this.vis < 0.45) return false;
    return Math.abs(u - this.spec.u) <= this.spec.wFrac * 0.5 && Math.abs(v - this.spec.v) <= this.spec.hFrac * 0.5;
  }
  update(dt, targetVis) {
    const prevLift = this.lift;
    this.vis = Core.lerp(this.vis, targetVis, Math.min(1, dt * 8.5));
    const hGoal = (this.hover && targetVis > 0.5) ? 1 : 0;
    const pGoal = (this.pressed && targetVis > 0.5) ? 1 : 0;
    this.hoverT = Core.lerp(this.hoverT, hGoal, Math.min(1, dt * 11));
    this.pressT = Core.lerp(this.pressT, pGoal, Math.min(1, dt * 22));
    this.scale = Core.lerp(this.scale, 1.0 + this.hoverT * 0.15 - this.pressT * 0.21, Math.min(1, dt * 15));
    this.lift = Core.lerp(this.lift, 0.16 + this.hoverT * 0.24 - this.pressT * 0.78, Math.min(1, dt * 17));
    this.vel = Math.abs(this.lift - prevLift) / Math.max(0.008, dt);
  }
}

class WaveDisplayApp {
  constructor(canvas, fileInput, onStateChange) {
    this.canvas = canvas;
    this.fileInput = fileInput;
    this.onStateChange = onStateChange || (() => {});
    const q = new URLSearchParams(location.search);
    this.testClock = q.get('testClock') === '1';

    this.params = { ...WAVE_DISPLAY_DEFAULTS };
    this.scene = q.get('scene') || 'index';
    this.poemIdx = 0;
    this.toKey = this.scene === 'poem' ? 'poem_0' : this.scene;
    this.fromKey = this.toKey;
    this.flowing = true;
    this.uploadedImg = null;
    this.phase = 0;
    this.lastNow = performance.now();
    this.fps = 60; this.frameCount = 0; this.fpsAccum = 0;

    this.morph = { active: false, t: 1.0, ox: 0.5, oy: 0.5 };
    this.cur = { u: 0.5, v: 0.5, inside: false, hold: false, insideT: 0, holdT: 0 };
    this.orbit = { yaw: 0, pitch: 0, zoom: 1.0, tYaw: 0, tPitch: 0, tZoom: 1.0, vel: 0, dragging: false, dragDist: 0, lastX: 0, lastY: 0, lastTap: 0 };
    this.pressedBtn = null;

    const allSpecs = [...INDEX_SPECS, ...NAV_SPECS];
    const atlas = buildButtonAtlas(allSpecs);
    this.indexBtns = INDEX_SPECS.map((s, i) => new WaveButtonNode(s, atlas.boxes[i], true));
    this.navBtns = NAV_SPECS.map((s, i) => new WaveButtonNode(s, atlas.boxes[INDEX_SPECS.length + i], false));
    this.allBtns = [...this.indexBtns, ...this.navBtns];
    for (const b of this.indexBtns) b.vis = this.scene === 'index' ? 1 : 0;
    for (const b of this.navBtns) b.vis = this.scene === 'index' ? 0 : 1;

    this.gl = null; this.prog = null; this.u = {};
    this.sceneTexCache = {}; this.blankTex = null; this.atlasTex = null;

    this.initGL(atlas);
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
        this.update(dt);
        this.render();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  initGL(atlas) {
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
    gl.attachShader(prog, comp(gl.VERTEX_SHADER, VS_SRC));
    gl.attachShader(prog, comp(gl.FRAGMENT_SHADER, FS_PART1 + FS_PART2 + FS_PART3));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    this.prog = prog; gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const names = [
      'uRes','uPhase','uBeta','uK1','uK2','uCrossMix','uAlgo','uLineW','uCrestGain','uBgLum','uContrast',
      'uRgbLag','uBaseFlowLag','uTexFrom','uTexTo','uAtlas','uHasFrom','uHasTo','uFromFull','uToFull',
      'uMorphT','uMorphDelay','uMorphOrigin','uLiveBtnMask','uBtnCount','uBtnRect','uBtnAtlas','uBtnState','uBtnVel','uCursor','uRotVel'
    ];
    for (const n of names) this.u[n] = gl.getUniformLocation(prog, n);
    this.blankTex = this.createTex(new Uint8Array([0, 0, 128, 128]), 1, 1);
    this.atlasTex = this.createTex(atlas.rgba, atlas.w, atlas.h);

    // Pass-1 GPU 3D Volumetric SDF Raymarcher Program + Dual 384x384 FBOs
    const S3 = window.Wave3DShaders;
    if (S3) {
      const p3 = gl.createProgram();
      gl.attachShader(p3, comp(gl.VERTEX_SHADER, S3.VS_3D));
      gl.attachShader(p3, comp(gl.FRAGMENT_SHADER, S3.FS_3D));
      gl.linkProgram(p3);
      if (!gl.getProgramParameter(p3, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p3));
      this.prog3D = p3;
      this.u3D = {
        uModel: gl.getUniformLocation(p3, 'uModel'),
        uRot: gl.getUniformLocation(p3, 'uRot'),
        uZoom: gl.getUniformLocation(p3, 'uZoom'),
        uReliefTex: gl.getUniformLocation(p3, 'uReliefTex')
      };
      this.fboSize = 384;
      this.fboFrom = this.createFBO(this.fboSize);
      this.fboTo   = this.createFBO(this.fboSize);
      this.fromIsFBO = false;
      this.fboDirty = true;
    }
  }

  createFBO(sz) {
    const gl = this.gl;
    const tex = this.createTex(null, sz, sz);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fb, tex, sz };
  }

  get3DModelId(key) {
    if (key === 'bust') return 0;
    if (key === 'knot') return 1;
    if (key === 'nautilus') return 2;
    if (key === 'sphere') return 3;
    const tilted = Math.abs(this.orbit.yaw) > 0.008 || Math.abs(this.orbit.pitch) > 0.008 || Math.abs(this.orbit.zoom - 1.0) > 0.008;
    if (tilted && key && key.startsWith('poem_')) return 4;
    if (tilted && key === 'upload' && this.uploadedImg) return 5;
    return -1;
  }

  render3DToFBO(fbo, key) {
    const mid = this.get3DModelId(key);
    if (mid < 0 || !this.prog3D) return null;
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.fb);
    gl.viewport(0, 0, fbo.sz, fbo.sz);
    gl.useProgram(this.prog3D);
    const cy = Math.cos(this.orbit.yaw), sy = Math.sin(this.orbit.yaw);
    const cp = Math.cos(this.orbit.pitch), sp = Math.sin(this.orbit.pitch);
    // Column-major mat3 = Ry(yaw) * Rx(pitch)
    const rotMat = new Float32Array([
      cy, 0, -sy,
      sy * sp, cp, cy * sp,
      sy * cp, -sp, cy * cp
    ]);
    gl.uniform1i(this.u3D.uModel, mid);
    gl.uniformMatrix3fv(this.u3D.uRot, false, rotMat);
    gl.uniform1f(this.u3D.uZoom, this.orbit.zoom);
    gl.activeTexture(gl.TEXTURE0);
    const rTex = (mid >= 4) ? (this.getSceneTex(key) || this.blankTex) : this.blankTex;
    gl.bindTexture(gl.TEXTURE_2D, rTex);
    gl.uniform1i(this.u3D.uReliefTex, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    return fbo.tex;
  }

  resetView() {
    this.orbit.tYaw = 0; this.orbit.tPitch = 0; this.orbit.tZoom = 1.0;
    this.fboDirty = true;
  }

  createTex(rgba, w, h) {
    const gl = this.gl, tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    return tex;
  }

  getSceneTex(key) {
    if (!key) return null;
    if (this.sceneTexCache[key]) return this.sceneTexCache[key];
    const N = 256, SF = window.SculptureFields;
    let src;
    if (key === 'index') src = buildIndexWallField(N);
    else if (key === 'bust') src = SF.buildMarbleBust(N);
    else if (key === 'knot') src = SF.buildTrefoilKnot(N);
    else if (key === 'nautilus') src = SF.buildNautilus(N);
    else if (key === 'sphere') src = SF.buildFlutedSphere(N);
    else if (key.startsWith('poem_')) {
      const idx = parseInt(key.slice(5), 10) || 0;
      src = SF.buildTextField(POEM_CHARS[idx % POEM_CHARS.length], N);
    } else if (key === 'upload' && this.uploadedImg) src = SF.extractImageField(this.uploadedImg, N);
    else return null;

    const rgba = packSceneSDF(src, N);
    const tex = this.createTex(rgba, N, N);
    this.sceneTexCache[key] = tex;
    return tex;
  }

  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    this.cssW = Math.max(320, Math.floor(r.width));
    this.cssH = Math.max(320, Math.floor(r.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.cssW * this.dpr);
    this.canvas.height = Math.floor(this.cssH * this.dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  switchScene(nextScene, oxUv = 0.5, oyUv = 0.5) {
    const nextKey = nextScene === 'poem' ? `poem_${this.poemIdx}` : nextScene;
    // Snapshot live rotated 3D FBO into fboFrom by swapping handles so ANY rotated 3D angle morphs seamlessly!
    if (this.fboTo && this.get3DModelId(this.toKey) >= 0) {
      this.render3DToFBO(this.fboTo, this.toKey);
      const tmp = this.fboFrom; this.fboFrom = this.fboTo; this.fboTo = tmp;
      this.fromIsFBO = true;
    } else {
      this.fromIsFBO = false;
    }
    this.fromKey = this.toKey;
    this.toKey = nextKey;
    this.scene = nextScene;
    this.fboDirty = true;
    if (!this.fromIsFBO) this.getSceneTex(this.fromKey);
    if (this.get3DModelId(this.toKey) < 0) this.getSceneTex(this.toKey);
    if (this.fromKey === 'index' && this.toKey !== 'index') {
      for (const b of this.indexBtns) { b.vis = 0; b.hover = false; b.pressed = false; b.hoverT = 0; b.pressT = 0; }
    }
    this.morph = { active: true, t: 0.0, ox: oxUv, oy: oyUv };
    this.onStateChange('scene', this.scene);
  }

  handleAction(btn, u, v) {
    const a = btn.spec.action;
    if (a === 'scene') this.switchScene(btn.spec.id, u, v);
    else if (a === 'index') this.switchScene('index', u, v);
    else if (a === 'nextScene') {
      if (this.scene === 'poem') {
        this.poemIdx = (this.poemIdx + 1) % POEM_CHARS.length;
        this.switchScene('poem', u, v);
      } else {
        const i = SCENE_CYCLE.indexOf(this.scene);
        this.switchScene(SCENE_CYCLE[(i + 1) % SCENE_CYCLE.length], u, v);
      }
    } else if (a === 'toggleFlow') {
      this.flowing = !this.flowing;
      this.onStateChange('flow', this.flowing);
    } else if (a === 'toggleCross') {
      this.params.crossMix = this.params.crossMix > 0.2 ? 0.0 : 0.58;
      this.onStateChange('params', this.params);
    } else if (a === 'upload' && this.fileInput) {
      this.fileInput.click();
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => { this.resize(); this.render(); });
    const getUv = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return { u: Core.clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1), v: Core.clamp((e.clientY - r.top) / Math.max(1, r.height), 0, 1) };
    };
    const activeBtns = () => this.scene === 'index' ? this.indexBtns : this.navBtns;

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('auxclick', (e) => { if (e.button === 1) e.preventDefault(); });
    this.canvas.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });
    this.canvas.addEventListener('wheel', (e) => {
      if (this.scene === 'index') return;
      e.preventDefault();
      this.orbit.tZoom = Core.clamp(this.orbit.tZoom * Math.exp(-e.deltaY * 0.0011), 0.72, 1.48);
      this.fboDirty = true;
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      const tg = (e.target && e.target.tagName) || '';
      if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
      if (e.key.toLowerCase() === 'r') this.resetView();
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.orbit.dragging) return;
      const dx = e.clientX - this.orbit.lastX, dy = e.clientY - this.orbit.lastY;
      this.orbit.dragDist += Math.hypot(dx, dy);
      this.orbit.lastX = e.clientX; this.orbit.lastY = e.clientY;
      this.orbit.tYaw -= dx * 0.0088;
      this.orbit.tPitch = Core.clamp(this.orbit.tPitch + dy * 0.0072, -1.18, 1.18);
      this.fboDirty = true;
      this.canvas.style.cursor = 'grabbing';
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.orbit.dragging) return;
      const { u, v } = getUv(e);
      this.cur.u = u; this.cur.v = v; this.cur.inside = true;
      let anyH = false;
      for (const b of this.allBtns) {
        const hit = b.hitTest(u, v);
        b.hover = hit;
        if (hit) anyH = true;
      }
      this.canvas.style.cursor = anyH ? 'pointer' : 'default';
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.cur.inside = false;
      for (const b of this.allBtns) { b.hover = false; b.pressed = false; }
      this.pressedBtn = null;
    });

    let downPt = null;
    this.canvas.addEventListener('pointerdown', (e) => {
      // Middle-Mouse (1) or Right-Mouse (2): real-time 360° 3D sculpture orbit! (Zero conflict with Left-Click!)
      if ((e.button === 1 || e.button === 2) && this.scene !== 'index') {
        e.preventDefault();
        this.orbit.dragging = true;
        this.orbit.dragDist = 0;
        this.orbit.lastX = e.clientX; this.orbit.lastY = e.clientY;
        this.canvas.style.cursor = 'grabbing';
        return;
      }
      if (e.button !== 0) return;
      const { u, v } = getUv(e);
      this.cur.u = u; this.cur.v = v; this.cur.inside = true; this.cur.hold = true;
      downPt = { u, v, t: performance.now() };
      const hit = activeBtns().find(b => b.hitTest(u, v));
      if (hit) { hit.pressed = true; this.pressedBtn = hit; }
    });

    window.addEventListener('pointerup', (e) => {
      if (this.orbit.dragging) {
        this.orbit.dragging = false;
        this.canvas.style.cursor = 'default';
        if (this.orbit.dragDist < 5) {
          const now = performance.now();
          if (now - this.orbit.lastTap < 320) { this.resetView(); this.orbit.lastTap = 0; }
          else this.orbit.lastTap = now;
        } else {
          this.orbit.lastTap = 0;
        }
        return;
      }
      this.cur.hold = false;
      const { u, v } = getUv(e);
      if (this.pressedBtn) {
        const b = this.pressedBtn; this.pressedBtn = null; b.pressed = false;
        if (b.hitTest(u, v)) this.handleAction(b, u, v);
      } else if (downPt && this.scene === 'poem' && Math.hypot(u - downPt.u, v - downPt.v) < 0.025 && (performance.now() - downPt.t) < 280) {
        this.poemIdx = (this.poemIdx + 1) % POEM_CHARS.length;
        this.switchScene('poem', u, v);
      }
      downPt = null;
    });

    const loadImgFile = (f) => {
      if (!f || !f.type.startsWith('image/')) return;
      const rd = new FileReader();
      rd.onload = () => {
        const im = new Image();
        im.onload = () => {
          this.uploadedImg = im;
          if (this.sceneTexCache.upload) { this.gl.deleteTexture(this.sceneTexCache.upload); delete this.sceneTexCache.upload; }
          this.switchScene('upload', 0.5, 0.5);
        };
        im.src = rd.result;
      };
      rd.readAsDataURL(f);
    };
    if (this.fileInput) this.fileInput.addEventListener('change', () => { loadImgFile(this.fileInput.files?.[0]); this.fileInput.value = ''; });
    this.canvas.addEventListener('dragover', (e) => e.preventDefault());
    this.canvas.addEventListener('drop', (e) => { e.preventDefault(); loadImgFile(e.dataTransfer.files?.[0]); });
  }

  update(dt) {
    dt = Math.min(0.05, Math.max(0, dt));
    if (this.flowing) this.phase += dt * this.params.flowSpeed;
    if (this.morph.active) {
      this.morph.t = Math.min(1, this.morph.t + dt / Math.max(0.15, this.params.morphDur));
      if (this.morph.t >= 1) this.morph.active = false;
    }
    this.cur.insideT = Core.lerp(this.cur.insideT, this.cur.inside ? 1 : 0, Math.min(1, dt * 8));
    this.cur.holdT   = Core.lerp(this.cur.holdT,   this.cur.hold ? 1 : 0,   Math.min(1, dt * 14));

    // 3D Orbital Camera Damped Spring Inertia
    const o = this.orbit;
    const pYaw = o.yaw, pPitch = o.pitch, pZoom = o.zoom;
    o.yaw   = Core.lerp(o.yaw,   o.tYaw,   Math.min(1, dt * 12));
    o.pitch = Core.lerp(o.pitch, o.tPitch, Math.min(1, dt * 12));
    o.zoom  = Core.lerp(o.zoom,  o.tZoom,  Math.min(1, dt * 12));
    const moved = Math.hypot(o.yaw - pYaw, o.pitch - pPitch, o.zoom - pZoom);
    o.vel = moved / Math.max(0.008, dt);
    if (moved > 0.00025) this.fboDirty = true;

    // During Index <-> Sculpture SDF morph, hand off index buttons smoothly so all 7 words physically flow via SDF!
    const indexTarget = (this.scene === 'index' && (!this.morph.active || this.morph.t > 0.88)) ? 1 : 0;
    const navTarget   = (this.scene !== 'index' && (this.fromKey !== 'index' || !this.morph.active || this.morph.t > 0.45)) ? 1 : 0;
    for (const b of this.indexBtns) b.update(dt, indexTarget);
    for (const b of this.navBtns)   b.update(dt, navTarget);
  }

  render() {
    const gl = this.gl, u = this.u, p = this.params;
    // Pass 1: Live GPU 3D Volumetric Raymarcher -> 384x384 FBO (only re-runs when camera or 3D scene updates!)
    const is3DTo = this.fboTo && this.get3DModelId(this.toKey) >= 0;
    if (is3DTo && this.fboDirty) {
      this.render3DToFBO(this.fboTo, this.toKey);
      this.fboDirty = false;
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.prog);
    const a1 = (p.waveAngle * Math.PI) / 180, a2 = a1 + (68 * Math.PI) / 180;
    gl.uniform2f(u.uRes, this.cssW, this.cssH);
    gl.uniform1f(u.uPhase, this.phase);
    gl.uniform1f(u.uBeta, p.phaseBeta);
    gl.uniform2f(u.uK1, Math.cos(a1) * p.waveK, Math.sin(a1) * p.waveK);
    gl.uniform2f(u.uK2, Math.cos(a2) * p.waveK, Math.sin(a2) * p.waveK);
    gl.uniform1f(u.uCrossMix, p.crossMix);
    gl.uniform1i(u.uAlgo, p.algo === 'crossed' ? 1 : p.algo === 'halftone' ? 2 : 0);
    gl.uniform1f(u.uLineW, p.lineWidth);
    gl.uniform1f(u.uCrestGain, p.crestGain);
    gl.uniform1f(u.uBgLum, p.bgLum);
    gl.uniform1f(u.uContrast, p.reliefContrast);
    gl.uniform1f(u.uRgbLag, p.rgbLag);
    gl.uniform1f(u.uBaseFlowLag, this.flowing ? p.flowSpeed * 0.14 : 0.0);

    const tFrom = this.morph.active ? (this.fromIsFBO ? this.fboFrom.tex : this.getSceneTex(this.fromKey)) : null;
    const tTo = is3DTo ? this.fboTo.tex : this.getSceneTex(this.toKey);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tFrom || this.blankTex); gl.uniform1i(u.uTexFrom, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tTo || this.blankTex);   gl.uniform1i(u.uTexTo, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);          gl.uniform1i(u.uAtlas, 2);
    gl.uniform1f(u.uHasFrom, tFrom ? 1.0 : 0.0);
    gl.uniform1f(u.uHasTo, tTo ? 1.0 : 0.0);
    gl.uniform1f(u.uFromFull, this.fromKey === 'index' ? 1.0 : 0.0);
    gl.uniform1f(u.uToFull, this.toKey === 'index' ? 1.0 : 0.0);
    gl.uniform1f(u.uMorphT, this.morph.active ? this.morph.t : 1.0);
    gl.uniform1f(u.uMorphDelay, p.morphDelay);
    gl.uniform2f(u.uMorphOrigin, this.morph.ox, this.morph.oy);
    const liveMask = this.indexBtns[0] ? this.indexBtns[0].vis : 0;
    gl.uniform1f(u.uLiveBtnMask, liveMask);
    gl.uniform1f(u.uRotVel, this.orbit.vel);

    const rects = new Float32Array(40), atl = new Float32Array(40), sts = new Float32Array(40), vels = new Float32Array(10);
    this.allBtns.forEach((b, i) => {
      const cy = b.spec.v - b.hoverT * 0.008 + b.pressT * 0.009;
      rects[i * 4] = b.spec.u; rects[i * 4 + 1] = cy;
      rects[i * 4 + 2] = b.spec.wFrac * 0.5 * b.scale; rects[i * 4 + 3] = b.spec.hFrac * 0.5 * b.scale;
      atl[i * 4] = b.atlasBox.u0; atl[i * 4 + 1] = b.atlasBox.v0; atl[i * 4 + 2] = b.atlasBox.du; atl[i * 4 + 3] = b.atlasBox.dv;
      sts[i * 4] = b.lift; sts[i * 4 + 1] = b.hoverT; sts[i * 4 + 2] = b.pressT; sts[i * 4 + 3] = b.vis;
      vels[i] = b.vel;
    });
    gl.uniform1i(u.uBtnCount, this.allBtns.length);
    gl.uniform4fv(u.uBtnRect, rects); gl.uniform4fv(u.uBtnAtlas, atl);
    gl.uniform4fv(u.uBtnState, sts);  gl.uniform1fv(u.uBtnVel, vels);

    const curAmp = this.cur.insideT * (p.cursorHoverAmp + this.cur.holdT * p.cursorHoldAmp);
    const curRad = p.cursorRadius * (0.65 + this.cur.holdT * 0.65);
    gl.uniform4f(u.uCursor, this.cur.u, this.cur.v, curAmp, curRad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  exportPNG() {
    this.render();
    const a = document.createElement('a');
    a.href = this.canvas.toDataURL('image/png');
    a.download = `mpy-wave-display-${this.toKey}-${Date.now()}.png`;
    a.click();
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

window.WAVE_DISPLAY_PRESETS = WAVE_DISPLAY_PRESETS;
window.WAVE_DISPLAY_DEFAULTS = WAVE_DISPLAY_DEFAULTS;
window.WaveDisplayApp = WaveDisplayApp;
