// M:PY Silent Wave 3D ('静默波纹 · 三维回声潜行') — 2D Sonar <-> 3D Elevation <-> Time-Echo Slice + Standing-Wave Phantom
// Dimensions:
//   1. '2d'   (2D 声呐平面)   — Crisp top-down continuous wave stealth, wide sonar scanning, quiet normal glide.
//   2. '3d'   (3D 浮雕升维)   — Real 3D perspective camera tilt + analytical ray-box terraced wave relief!
//                               Climb over Low Ridges (teal), slip UNDER Floating Arches (gold), hide in 3D shadow valleys!
//   3. 'echo' (时间回声切片)  — Time slows to 14%, revealing 3.5s Minkowski spacetime ghost ribbons + future patrol vectors!
//                               Press F / Right-Click to deploy a Standing-Wave Phantom replaying your past 2.5s path!

const SILENT_PALETTES = {
  abyssSonar: { name: '深海冷月', light: false, bgHex: '#0A1018', oceanHex: '#6E9AC8', playerHex: '#76EFEA', enemyHex: '#F27A66', accentHex: '#F6C868' },
  v4Obsidian: { name: '宽波暗夜', light: false, bgHex: '#0F0F11', oceanHex: '#D2CEC6', playerHex: '#72F4EE', enemyHex: '#FF4D6A', accentHex: '#F6CA64' },
  paperInk:   { name: '宣纸版画', light: true,  bgHex: '#EFEAE1', oceanHex: '#7E766B', playerHex: '#1458A8', enemyHex: '#C23B2B', accentHex: '#B57816' },
  jadeDepth:  { name: '青瓷深渊', light: false, bgHex: '#0B1514', oceanHex: '#60A094', playerHex: '#8AF5C8', enemyHex: '#EF8965', accentHex: '#F0D97B' }
};

const SILENT_DEFAULTS = {
  palette: 'abyssSonar', lightMode: false,
  bgHex: '#0A1018', oceanHex: '#6E9AC8', playerHex: '#76EFEA', enemyHex: '#F27A66', accentHex: '#F6C868',
  spacingPx: 26,      // breathable medium-wide wave spacing (16..46 px)
  waveAngle: 0,       // horizontal base wave flow (0 deg) so left-to-right glide stays naturally calm!
  sonarRange: 1.05,   // sonar reach multiplier
  revealDur: 4.00,    // generous echo reveal memory seconds
  lineWidth: 1.10,    // razor-sharp analytical contour stroke px
  bgLum: 0.42,        // crisp ambient base wave visibility
  rgbLag: 0.65,       // electric RGB prism dispersion on turbulence & 3D edges
  flowSpeed: 0.72,    // gentle calm wave drift
  contrast: 1.08
};

// 4 Handcrafted Multi-Dimensional Stealth Sectors (World: W=1.60, H=1.00, Architectural Telephoto Z=0..0.40)
// Box kinds: 0='pillar' (z=0..0.34), 1='ridge' (climbable low hill z=0..0.14), 2='arch' (floating bridge z=0.17..0.28, slip underneath!)
const SILENT_SECTORS = [
  { name: 'S1 · 初识回声',
    hint: '柔和教学关：WASD 静步不惊怪 · 按 2/Q 切「3D浮雕」翻青色矮脊或钻金色悬桥 · 按 3/E 切「回声维」看轨迹并按 F/右键放替身！',
    spawn: { x: 0.14, y: 0.50 }, gate: { x: 1.46, y: 0.50, z: 0.0 },
    boxes: [
      { x: 0.52, y: 0.50, w: 0.16, h: 0.42, zMin: 0.00, zMax: 0.14, kind: 1 }, // Low Ridge: walk around in 2D OR climb straight over in 3D!
      { x: 0.96, y: 0.34, w: 0.28, h: 0.18, zMin: 0.17, zMax: 0.28, kind: 2 }, // Floating Arch: slip cleanly underneath!
      { x: 1.04, y: 0.75, w: 0.14, h: 0.22, zMin: 0.00, zMax: 0.34, kind: 0 }  // Solid Pillar cover
    ],
    cores: [{ x: 0.52, y: 0.50, z: 0.16 }, { x: 0.96, y: 0.34, z: 0.03 }],
    hunters: [
      { wp: [[1.22, 0.22], [1.22, 0.78]], z: 0.03, speed: 0.105, air: false }
    ] },
  { name: 'S2 · 立体穿桥',
    hint: '切到「3D 浮雕升维 (2/Q)」看清悬桥缝隙：从金色高桥下方钻过躲避桥顶空中巡逻机，再翻青色矮脊取高台星核！',
    spawn: { x: 0.12, y: 0.50 }, gate: { x: 1.48, y: 0.50, z: 0.0 },
    boxes: [
      { x: 0.48, y: 0.50, w: 0.22, h: 0.56, zMin: 0.17, zMax: 0.28, kind: 2 }, // Wide central overpass Arch!
      { x: 0.88, y: 0.26, w: 0.20, h: 0.22, zMin: 0.00, zMax: 0.14, kind: 1 }, // North Low Ridge
      { x: 0.88, y: 0.74, w: 0.20, h: 0.22, zMin: 0.00, zMax: 0.14, kind: 1 }, // South Low Ridge
      { x: 1.18, y: 0.50, w: 0.12, h: 0.30, zMin: 0.00, zMax: 0.34, kind: 0 }  // East Monolith
    ],
    cores: [{ x: 0.48, y: 0.50, z: 0.03 }, { x: 0.88, y: 0.26, z: 0.16 }, { x: 0.88, y: 0.74, z: 0.16 }],
    hunters: [
      { wp: [[0.48, 0.20], [0.48, 0.80]], z: 0.32, speed: 0.13, air: true },
      { wp: [[1.06, 0.20], [1.06, 0.80]], z: 0.03, speed: 0.125, air: false }
    ] },
  { name: 'S3 · 驻波调虎',
    hint: '双猎手守门：按 3/E 进「时间回声维」放慢时间看过去 3.5 秒轨迹，按 F 或右键留下「驻波替身」引开猎手！',
    spawn: { x: 0.12, y: 0.50 }, gate: { x: 1.48, y: 0.50, z: 0.0 },
    boxes: [
      { x: 0.44, y: 0.27, w: 0.13, h: 0.26, zMin: 0.00, zMax: 0.34, kind: 0 },
      { x: 0.44, y: 0.74, w: 0.13, h: 0.25, zMin: 0.00, zMax: 0.34, kind: 0 },
      { x: 0.82, y: 0.50, w: 0.17, h: 0.32, zMin: 0.00, zMax: 0.14, kind: 1 },
      { x: 1.15, y: 0.34, w: 0.24, h: 0.18, zMin: 0.17, zMax: 0.28, kind: 2 },
      { x: 1.15, y: 0.72, w: 0.13, h: 0.22, zMin: 0.00, zMax: 0.34, kind: 0 }
    ],
    cores: [{ x: 0.64, y: 0.20, z: 0.03 }, { x: 0.82, y: 0.50, z: 0.16 }, { x: 1.15, y: 0.34, z: 0.03 }],
    hunters: [
      { wp: [[0.62, 0.22], [0.62, 0.80]], z: 0.03, speed: 0.135, air: false },
      { wp: [[1.00, 0.78], [1.30, 0.24]], z: 0.03, speed: 0.135, air: false }
    ] },
  { name: 'S4 · 三维共振',
    hint: '终极三维度潜行：结合 2D 声呐探路、3D 穿桥翻脊、时间回声切片与驻波替身，集齐 4 颗星核撤离！',
    spawn: { x: 0.11, y: 0.50 }, gate: { x: 1.49, y: 0.50, z: 0.0 },
    boxes: [
      { x: 0.40, y: 0.30, w: 0.18, h: 0.20, zMin: 0.00, zMax: 0.14, kind: 1 },
      { x: 0.40, y: 0.72, w: 0.22, h: 0.20, zMin: 0.17, zMax: 0.28, kind: 2 },
      { x: 0.78, y: 0.50, w: 0.14, h: 0.40, zMin: 0.00, zMax: 0.35, kind: 0 },
      { x: 1.12, y: 0.28, w: 0.22, h: 0.18, zMin: 0.17, zMax: 0.28, kind: 2 },
      { x: 1.12, y: 0.72, w: 0.18, h: 0.20, zMin: 0.00, zMax: 0.14, kind: 1 }
    ],
    cores: [{ x: 0.40, y: 0.30, z: 0.16 }, { x: 0.40, y: 0.72, z: 0.03 }, { x: 1.12, y: 0.28, z: 0.03 }, { x: 1.12, y: 0.72, z: 0.16 }],
    hunters: [
      { wp: [[0.58, 0.18], [0.58, 0.82]], z: 0.03, speed: 0.14, air: false },
      { wp: [[1.12, 0.18], [1.12, 0.82]], z: 0.32, speed: 0.14, air: true },
      { wp: [[0.96, 0.82], [1.34, 0.50]], z: 0.03, speed: 0.14, air: false }
    ] }
];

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

const FS_SILENT = `
precision highp float;
varying vec2 vUv;

uniform vec2 uRes;
uniform float uAspect, uFov, uPhase, uWaveK, uLineW, uBgLum, uRgbLag, uLightMode, uContrast, uEchoMix, uPitch;
uniform vec3 uCamPos, uCamR, uCamU, uCamF;
uniform vec3 uBgCol, uOceanCol, uPlayerCol, uEnemyCol, uAccentCol;
uniform int uBoxCount;
uniform vec4 uBoxMin[8];   // (minX, minY, zMin, kind: 0=pillar,1=ridge,2=arch)
uniform vec4 uBoxMax[8];   // (maxX, maxY, zMax, reveal)
uniform vec4 uPings[4];    // (wx, wy, radW, amp)
uniform vec4 uScrams[8];   // (wx, wy, radW, amp)
uniform vec4 uScramMeta[8];// (seedA, seedB, isAlert, 0)

float boxDistXY(vec2 p, vec2 bMin, vec2 bMax) {
  vec2 c = 0.5 * (bMin + bMax), h = 0.5 * (bMax - bMin);
  vec2 q = abs(p - c) - h;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

float evalGroundW(vec2 wp, float ph, out float outPing, out float outHeat, out float outAlert, out float outShadow) {
  vec2 warp = vec2(0.0);
  float hTerr = 0.0, turb = 0.0, chaosS = 0.0, chaosW = 0.0;
  outPing = 0.0; outHeat = 0.0; outAlert = 0.0; outShadow = 0.0;

  // Obstacle topographic relief bending on ground waves + subtle shadow under floating arches
  for (int i = 0; i < 8; i++) {
    if (i >= uBoxCount) break;
    float dxy = boxDistXY(wp, uBoxMin[i].xy, uBoxMax[i].xy);
    float kind = uBoxMin[i].w;
    float rev = uBoxMax[i].w;
    if (kind < 1.5) {
      float fall = exp(-max(0.0, dxy) * 20.0);
      hTerr += fall * (uBoxMax[i].z * 2.8) * (0.35 + 0.65 * rev);
    } else {
      // Floating arch casts soft translucent wave shadow on the ocean floor underneath!
      float sh = smoothstep(0.04, -0.015, dxy);
      outShadow = max(outShadow, sh * (0.40 + 0.45 * rev));
    }
  }

  // Expanding Sonar Wavefronts (phase-lift + gentle radial wave ripple)
  for (int i = 0; i < 4; i++) {
    vec4 pg = uPings[i];
    if (pg.w < 0.004) continue;
    vec2 r = wp - pg.xy;
    float d = length(r) + 0.0005;
    float band = d - pg.z;
    if (abs(band) < 0.14) {
      float env = exp(-(band * band) / 0.0022) * pg.w;
      warp += (r / d) * (0.018 * sin(band * 56.0)) * env;
      outPing = max(outPing, env);
    }
  }

  // Zero-Overlay Localized Turbulent Scrambling (Standing-Wave Phantom / Sprint Wake / Hunter Alert)
  float kW = uWaveK;
  for (int i = 0; i < 8; i++) {
    vec4 sc = uScrams[i];
    if (sc.w < 0.004) continue;
    vec2 r = wp - sc.xy;
    float R = max(0.05, sc.z);
    float d2 = dot(r, r);
    if (d2 > R * R * 5.0) continue;
    float d = sqrt(d2) + 0.0005;
    vec4 sm = uScramMeta[i];
    float e = clamp(exp(-d2 / (R * R * 1.1)) * sc.w, 0.0, 1.3);
    vec2 dir = r / d, tanv = vec2(-dir.y, dir.x);
    warp += (tanv * 0.028 * sin(d * 34.0 - ph * 1.4 + sm.x) + dir * 0.018 * cos(d * 28.0 - ph + sm.y)) * e;
    float c2 = cos(length(wp - sc.xy - vec2(cos(sm.x), sin(sm.x)) * R * 0.35) * kW * 1.05 - ph * 1.3)
             + cos(length(wp - sc.xy + vec2(cos(sm.y), sin(sm.y)) * R * 0.35) * kW * 0.95 - ph * 1.1);
    chaosS += (c2 * 0.52) * e; chaosW += e;
    turb = max(turb, clamp(e * 0.9, 0.0, 0.94));
    outHeat = max(outHeat, clamp(e * 0.92, 0.0, 1.0));
    outAlert = max(outAlert, clamp(e * sm.z, 0.0, 1.0));
  }

  vec2 p2 = wp + warp;
  float swell = 0.48 * sin(p2.x * 5.2 - ph * 0.45) + 0.26 * cos(p2.x * 9.5 + p2.y * 4.2 + ph * 0.3);
  float baseW = cos(p2.y * kW - ph + hTerr * 1.45 + swell);
  if (chaosW < 0.001) return baseW;
  return mix(baseW, clamp(chaosS / chaosW, -1.3, 1.3) + 0.25 * baseW, smoothstep(0.04, 0.85, turb));
}
`;

const FS_SILENT_2 = `
float groundLine(vec2 wp, float pxW, float ph, float hwPx, out float oP, out float oH, out float oA, out float oS) {
  float d1, d2, d3, d4, e1, e2, e3, e4;
  float w0 = evalGroundW(wp, ph, oP, oH, oA, oS);
  float wX = evalGroundW(wp + vec2(pxW, 0.0), ph, d1, d2, d3, d4);
  float wY = evalGroundW(wp + vec2(0.0, pxW), ph, e1, e2, e3, e4);
  float g = max(0.025, length(vec2(wX - w0, wY - w0)));
  return 1.0 - smoothstep(max(0.0, hwPx - 0.52), hwPx + 0.52, abs(w0) / g);
}

void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 rd = normalize(uCamF + uCamR * (ndc.x * uAspect / uFov) + uCamU * (ndc.y / uFov));
  vec3 ro = uCamPos;
  vec3 safeRd = vec3(abs(rd.x) < 1e-6 ? 1e-6 : rd.x, abs(rd.y) < 1e-6 ? 1e-6 : rd.y, abs(rd.z) < 1e-6 ? -1e-6 : rd.z);
  vec3 invD = 1.0 / safeRd;

  // 1. Intersect ground wave plane z = 0
  float tG = (rd.z < -0.001) ? (-ro.z / rd.z) : 50.0;
  vec2 wp = (ro + rd * tG).xy;
  float pxW = max(0.0008, tG * (2.0 / (uFov * uRes.y)));
  float inArena = smoothstep(0.06, 0.0, max(abs(wp.x - 0.80) - 0.82, abs(wp.y - 0.50) - 0.52));
  float gP, gH, gA, gS, a1, a2, a3, a4, b1, b2, b3, b4;
  float hw = (uLineW * (0.95 + 0.45 * uEchoMix)) * 0.5;
  float cR = groundLine(wp, pxW, uPhase, hw, gP, gH, gA, gS);
  float alpha = clamp((uBgLum * (0.55 + 0.45 * inArena) + gP * 0.62 + gH * 0.68) * (1.0 - gS * 0.35), 0.0, 0.96);
  float dPhi = min(0.55, (0.10 + gH * 0.42 + gP * 0.25 + uEchoMix * 0.24) * uRgbLag);
  vec3 cov = (dPhi < 0.012) ? vec3(cR) : vec3(cR,
    groundLine(wp, pxW, uPhase - dPhi, hw, a1, a2, a3, a4),
    groundLine(wp, pxW, uPhase - dPhi * 2.0, hw, b1, b2, b3, b4));
  cov *= alpha;

  vec3 gInk = mix(uOceanCol, uPlayerCol, clamp(gP * 0.78, 0.0, 0.85));
  gInk = mix(gInk, mix(uAccentCol, uEnemyCol, gA), clamp(gH * 0.85, 0.0, 0.92));
  if (uEchoMix > 0.01) gInk = mix(gInk, mix(uPlayerCol, uAccentCol, 0.55), uEchoMix * 0.22);
  vec3 bgBase = uEchoMix > 0.01 ? mix(uBgCol, uLightMode > 0.5 ? vec3(0.92,0.90,0.85) : vec3(0.05,0.07,0.12), uEchoMix * 0.45) : uBgCol;
  vec3 col = (uLightMode > 0.5) ? mix(bgBase, gInk, clamp(cov, 0.0, 1.0)) : clamp(bgBase + gInk * cov, 0.0, 1.0);

  // Subtle arena boundary frame on ground
  float bDist = abs(max(abs(wp.x - 0.80) - 0.795, abs(wp.y - 0.50) - 0.495));
  float bLine = 1.0 - smoothstep(pxW * 0.6, pxW * 1.8, bDist);
  col = mix(col, mix(uOceanCol, uPlayerCol, 0.35), bLine * 0.32);

  // 2. Exact Analytical 3D Ray-Box Intersection (Smoothly extrudes up from flat 2D footprints as uPitch rises!)
  float hScale = smoothstep(0.02, 0.26, uPitch);
  float bestT = tG;
  int hitIdx = -1;
  vec3 hitN = vec3(0.0, 0.0, 1.0);
  vec4 hMin = vec4(0.0), hMax = vec4(0.0);

  for (int i = 0; i < 8; i++) {
    if (i >= uBoxCount) break;
    vec3 bMin = vec3(uBoxMin[i].xy, uBoxMin[i].z * hScale);
    vec3 bMax = vec3(uBoxMax[i].xy, max(0.006, uBoxMax[i].z * hScale));
    vec3 t1 = (bMin - ro) * invD, t2 = (bMax - ro) * invD;
    vec3 tSm = min(t1, t2), tLg = max(t1, t2);
    float tN = max(max(tSm.x, tSm.y), tSm.z);
    float tF = min(min(tLg.x, tLg.y), tLg.z);
    if (tF > max(0.002, tN) && tN < bestT) {
      bestT = tN; hitIdx = i; hMin = vec4(bMin, uBoxMin[i].w); hMax = vec4(bMax, uBoxMax[i].w);
      hitN = (tN == tSm.z) ? vec3(0.0, 0.0, rd.z > 0.0 ? -1.0 : 1.0)
           : (tN == tSm.x) ? vec3(rd.x > 0.0 ? -1.0 : 1.0, 0.0, 0.0)
                           : vec3(0.0, rd.y > 0.0 ? -1.0 : 1.0, 0.0);
    }
  }

  if (hitIdx >= 0) {
    vec3 hp = ro + rd * bestT;
    float pxB = max(0.0008, bestT * (2.0 / (uFov * uRes.y)));
    float kind = hMin.w; // 0=pillar, 1=ridge (climbable), 2=arch (floating bridge)
    float rev = mix(0.42 + 0.34 * hScale, 1.0, hMax.w);
    vec3 tint = (kind < 0.5) ? mix(uOceanCol, vec3(0.94,0.92,0.89), 0.55)
              : (kind < 1.5) ? mix(uPlayerCol, vec3(0.55,0.96,0.82), 0.45)
                             : uAccentCol;
    vec3 dMin = abs(hp - hMin.xyz), dMax = abs(hMax.xyz - hp);
    float eX = min(dMin.x, dMax.x), eY = min(dMin.y, dMax.y), eZ = min(dMin.z, dMax.z);
    float edgeD = (abs(hitN.z) > 0.5) ? min(eX, eY) : (abs(hitN.x) > 0.5 ? min(eY, eZ) : min(eX, eZ));
    float edgeCov = 1.0 - smoothstep(pxB * 0.65, pxB * 1.9, edgeD);

    float isTop = step(0.5, abs(hitN.z));
    float graz = smoothstep(0.08, 0.32, abs(dot(rd, hitN)));
    float waveV = mix(cos(hp.z * 145.0 - uPhase * 0.6 + (hp.x + hp.y) * 3.0),
                      cos((hp.y + hp.x * 0.25) * uWaveK * 1.05 - uPhase * 0.75 + hp.z * 16.0), isTop);
    float gMag = mix(145.0 / max(0.35, abs(dot(rd, hitN))), uWaveK * 1.12, isTop) * pxB;
    float lineCov = (1.0 - smoothstep(0.2, 1.35, abs(waveV) / max(0.04, gMag))) * mix(graz, 1.0, isTop);
    float shade = (isTop > 0.5) ? 0.96 : (abs(hitN.y) > 0.5 ? 0.76 : 0.62);
    float fillA = (kind > 1.5) ? mix(0.42, 0.88, hScale) : 0.92;
    vec3 bodyCol = (uLightMode > 0.5) ? mix(bgBase, tint, 0.12) : mix(bgBase, tint, 0.09 * rev);
    vec3 strokeCol = (uLightMode > 0.5) ? mix(bodyCol, tint * 0.58, clamp(max(lineCov * 0.72, edgeCov) * rev, 0.0, 1.0))
                                        : clamp(bodyCol + tint * (lineCov * 0.62 + edgeCov * 0.95) * shade * rev, 0.0, 1.0);
    col = mix(col, strokeCol, fillA);
  }

  gl_FragColor = vec4(clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0), 1.0);
}
`;

// Exact 3D Segment-AABB Line-of-Sight (handles Pillar walls, Ridge 3D shadows & Arch roof cover!)
function hasLOS3D(ax, ay, az, bx, by, bz, boxes) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  for (const b of boxes) {
    const x1 = b.x - b.w * 0.5, x2 = b.x + b.w * 0.5;
    const y1 = b.y - b.h * 0.5, y2 = b.y + b.h * 0.5;
    let tMin = 0.01, tMax = 0.99;
    const slab = (o, d, lo, hi) => {
      if (Math.abs(d) < 1e-7) return o >= lo && o <= hi;
      let a = (lo - o) / d, c = (hi - o) / d;
      if (a > c) { const tmp = a; a = c; c = tmp; }
      tMin = Math.max(tMin, a); tMax = Math.min(tMax, c);
      return tMin <= tMax;
    };
    if (slab(ax, dx, x1, x2) && slab(ay, dy, y1, y2) && slab(az, dz, b.zMin, b.zMax)) return false;
  }
  return true;
}

function insideBoxXY(px, py, b, pad = 0) {
  return Math.abs(px - b.x) < b.w * 0.5 + pad && Math.abs(py - b.y) < b.h * 0.5 + pad;
}

function pushOutBoxXY(pos, rad, b) {
  const hw = b.w * 0.5, hh = b.h * 0.5;
  const cx = Core.clamp(pos.x, b.x - hw, b.x + hw), cy = Core.clamp(pos.y, b.y - hh, b.y + hh);
  const rx = pos.x - cx, ry = pos.y - cy, d = Math.hypot(rx, ry);
  if (d >= rad) return false;
  if (d > 1e-5) { pos.x += (rx / d) * (rad - d); pos.y += (ry / d) * (rad - d); }
  else {
    const ox = hw - Math.abs(pos.x - b.x), oy = hh - Math.abs(pos.y - b.y);
    if (ox < oy) pos.x += (pos.x >= b.x ? 1 : -1) * (ox + rad);
    else pos.y += (pos.y >= b.y ? 1 : -1) * (oy + rad);
  }
  return true;
}

class SilentWaveApp {
  constructor(canvas, overlay, onStateChange) {
    this.canvas = canvas;
    this.overlay = overlay;
    this.oCtx = overlay ? overlay.getContext('2d') : null;
    this.onStateChange = onStateChange || (() => {});
    const q = new URLSearchParams(location.search);
    this.testClock = q.get('testClock') === '1';

    this.params = { ...SILENT_DEFAULTS };
    this.dim = '2d';          // '2d' | '3d' | 'echo'
    this.prevRealDim = '2d';
    this.sectorIdx = 0;
    this.state = 'play';      // 'play' | 'clear' | 'caught'
    this.paused = false;
    this.phase = 0; this.elapsed = 0; this.flash = 0; this.scramSeq = 1;
    this.lastNow = performance.now();
    this.fps = 60; this.frameCount = 0; this.fpsAccum = 0;

    // Smooth 3D perspective camera state (matches WebGL shader 1:1)
    this.pitch = 0; this.targetPitch = 0;
    this.yaw = 0; this.targetYaw = 0; this.userYaw = 0;
    this.echoMix = 0; this.echoEnergy = 1.0;

    this.boxes = []; this.cores = []; this.hunters = [];
    this.pings = []; this.scrams = []; this.sparks = [];
    this.player = null; this.gate = null;
    this.playerHist = []; // 3.5s spacetime history for Standing-Wave Phantom replay
    this.phantom = null;  // active Standing-Wave Phantom decoy!
    this.keys = {}; this.ptr = { x: 0, y: 0, inside: false, yawDrag: false, lastX: 0 };

    this.initGL();
    this.resize();
    this.loadSector(0);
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
    gl.attachShader(prog, comp(gl.FRAGMENT_SHADER, FS_SILENT + FS_SILENT_2));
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
    ['uRes','uAspect','uFov','uPhase','uWaveK','uLineW','uBgLum','uRgbLag','uLightMode','uContrast','uEchoMix','uPitch',
     'uCamPos','uCamR','uCamU','uCamF','uBgCol','uOceanCol','uPlayerCol','uEnemyCol','uAccentCol',
     'uBoxCount','uBoxMin','uBoxMax','uPings','uScrams','uScramMeta']
      .forEach(n => { this.u[n] = gl.getUniformLocation(prog, n); });
  }

  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    this.cssW = Math.max(320, Math.floor(r.width));
    this.cssH = Math.max(320, Math.floor(r.height));
    this.aspect = this.cssW / this.cssH;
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

  getCam() {
    const fov = 3.60, asp = this.aspect || 1.6;
    const p = this.pitch, y = this.yaw;
    const baseDist = fov * 0.5 * Math.max(1.18, 1.82 / Math.max(0.55, asp));
    const dist = baseDist * (1.0 + 0.10 * Math.sin(p));
    const tx = 0.80, ty = 0.50, tz = 0.08 * Math.sin(p);
    const cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p);
    const rotZ = (vx, vy, vz) => [vx * cy - vy * sy, vx * sy + vy * cy, vz];
    const off = rotZ(0, sp * dist, cp * dist);
    const pos = [tx + off[0], ty + off[1], tz + off[2]];
    const F = rotZ(0, -sp, -cp);
    const R = rotZ(1, 0, 0);
    const U = rotZ(0, -cp, sp);
    return { pos, F, R, U, fov, asp };
  }

  project(wx, wy, wz, cam) {
    const rx = wx - cam.pos[0], ry = wy - cam.pos[1], rz = wz - cam.pos[2];
    const cz = rx * cam.F[0] + ry * cam.F[1] + rz * cam.F[2];
    if (cz < 0.05) return null;
    const cx = rx * cam.R[0] + ry * cam.R[1] + rz * cam.R[2];
    const cy = rx * cam.U[0] + ry * cam.U[1] + rz * cam.U[2];
    const ndcX = (cx * cam.fov) / (cz * cam.asp), ndcY = (cy * cam.fov) / cz;
    const sc = (cam.fov * this.cssH * 0.5) / cz;
    return { x: (ndcX * 0.5 + 0.5) * this.cssW, y: (0.5 - ndcY * 0.5) * this.cssH, cz, sc };
  }

  loadSector(idx) {
    this.sectorIdx = ((idx % SILENT_SECTORS.length) + SILENT_SECTORS.length) % SILENT_SECTORS.length;
    const sec = SILENT_SECTORS[this.sectorIdx];
    this.state = 'play'; this.elapsed = 0; this.flash = 0.35; this.echoEnergy = 1.0;
    this.boxes = sec.boxes.map(b => ({ ...b, reveal: this.sectorIdx === 0 ? 0.55 : 0.32 }));
    this.cores = sec.cores.map((c, i) => ({ ...c, taken: false, reveal: 0.65, pulse: i * 1.5 }));
    this.gate = { ...sec.gate, open: false, reveal: 0.45 };
    this.player = { x: sec.spawn.x, y: sec.spawn.y, z: 0.03, vx: 0, vy: 0, ang: 0, hp: 3, maxHp: 3, inv: 0, noise: 0, pingCd: 0, wakeCd: 0, histCd: 0 };
    this.hunters = sec.hunters.map(h => ({
      x: h.wp[0][0], y: h.wp[0][1], z: h.z, vx: 0, vy: 0, ang: 0, air: !!h.air,
      wp: h.wp, wpIdx: 1, mode: 'patrol', tx: h.wp[1][0], ty: h.wp[1][1],
      speed: h.speed, alertT: 0, reveal: 0.55, hist: [], histCd: 0, wakeCd: 0
    }));
    this.pings = []; this.scrams = []; this.sparks = []; this.playerHist = []; this.phantom = null;
    this.emitPing(this.player.x, this.player.y, 0.92 * this.params.sonarRange, false);
    this.onStateChange('sector', { idx: this.sectorIdx, name: sec.name, hint: sec.hint });
    this.render();
  }

  setDim(dim) {
    if (dim !== '2d' && dim !== '3d' && dim !== 'echo') return;
    if (dim === 'echo' && this.echoEnergy < 0.08) return;
    if (dim !== 'echo') this.prevRealDim = dim;
    this.dim = dim;
    this.targetPitch = dim === '2d' ? 0.0 : (dim === '3d' ? 0.80 : 0.48);
    this.targetYaw = dim === '2d' ? 0.0 : (dim === '3d' ? (-0.15 + this.userYaw) : (-0.08 + this.userYaw * 0.5));
    this.flash = Math.max(this.flash, 0.35);
    this.onStateChange('dim', dim);
    this.render();
  }

  emitPing(x, y, maxR, canAlert = true) {
    this.pings.push({ x, y, r: 0.015, maxR: Math.max(0.35, maxR), a: 1.0, speed: 0.82 });
    if (this.pings.length > 4) this.pings.shift();
    // Balanced Sonar: NEVER alerts hunters through walls, and only within short close range!
    if (canAlert) this.alertHunters(x, y, 0.06, 0.25, 0.75, false);
  }

  addScram(x, y, amp = 1.0, r = 0.06, speed = 0.16, decay = 1.2, isAlert = 0) {
    const seq = this.scramSeq++;
    this.scrams.push({ x, y, r, a: amp, speed, decay, s1: (seq * 2.399) % 6.283, s2: (seq * 1.618) % 6.283, isAlert });
    if (this.scrams.length > 8) this.scrams.shift();
  }

  addSparks(x, y, z, col, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4, sp = 0.14 + Math.random() * 0.24;
      this.sparks.push({ x, y, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 0.08 + Math.random() * 0.18, life: 0.45, maxLife: 0.45, col });
    }
  }

  deployPhantom() {
    if (this.state !== 'play' || !this.player) return;
    const p = this.player;
    let pts = this.playerHist.slice(-38).map(pt => ({ x: pt.x, y: pt.y, z: pt.z }));
    if (pts.length < 4) {
      pts = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        pts.push({ x: Core.clamp(p.x + Math.cos(a) * 0.05, 0.05, 1.55), y: Core.clamp(p.y + Math.sin(a) * 0.05, 0.05, 0.95), z: p.z });
      }
    }
    this.phantom = { pts, idx: 0, x: pts[0].x, y: pts[0].y, z: pts[0].z, life: 6.5, maxLife: 6.5, pingCd: 0 };
    this.addScram(p.x, p.y, 1.15, 0.07, 0.18, 0.8, 0);
    this.addSparks(p.x, p.y, p.z, this.params.accentHex, 14);
    this.alertHunters(p.x, p.y, p.z, 0.78, 1.6, true);
  }

  alertHunters(x, y, z, radius, strength = 1.0, throughWalls = false) {
    for (const h of this.hunters) {
      const d = Math.hypot(h.x - x, h.y - y);
      if (d > radius) continue;
      if (!throughWalls && !hasLOS3D(h.x, h.y, h.z, x, y, z, this.boxes)) continue;
      h.tx = x; h.ty = y; h.alertT = Math.max(h.alertT, 2.8 + strength * 1.4);
      if (h.mode !== 'hunt') h.mode = 'alert';
      h.reveal = Math.max(h.reveal, 0.90);
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => { this.resize(); this.render(); });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 1 || (e.button === 0 && e.altKey)) {
        this.ptr.yawDrag = true; this.ptr.lastX = e.clientX; this.canvas.style.cursor = 'ew-resize'; return;
      }
      if (this.state !== 'play') {
        if (e.button === 0) this.loadSector(this.state === 'clear' ? this.sectorIdx + 1 : this.sectorIdx);
        return;
      }
      if (e.button === 0 && this.player.pingCd <= 0) {
        this.player.pingCd = 0.50;
        this.emitPing(this.player.x, this.player.y, 0.95 * this.params.sonarRange, true);
      } else if (e.button === 2) {
        this.deployPhantom();
      }
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.ptr.yawDrag) return;
      this.userYaw = Core.clamp(this.userYaw + (e.clientX - this.ptr.lastX) * 0.005, -0.45, 0.45);
      this.ptr.lastX = e.clientX;
      if (this.dim === '3d') this.targetYaw = -0.15 + this.userYaw;
      else if (this.dim === 'echo') this.targetYaw = -0.08 + this.userYaw * 0.5;
    });
    window.addEventListener('pointerup', () => { this.ptr.yawDrag = false; this.canvas.style.cursor = 'crosshair'; });
    window.addEventListener('keydown', (e) => {
      const tg = (e.target && e.target.tagName) || '';
      if (tg === 'INPUT' || tg === 'TEXTAREA') return;
      const k = e.key.toLowerCase(); this.keys[k] = true;
      if (k === '1') this.setDim('2d');
      else if (k === '2') this.setDim('3d');
      else if (k === '3') this.setDim('echo');
      else if (k === 'q') this.setDim(this.dim === '3d' ? '2d' : '3d');
      else if (k === 'e') this.setDim(this.dim === 'echo' ? this.prevRealDim : 'echo');
      else if (k === 'f') this.deployPhantom();
      else if (k === 'r') this.loadSector(this.sectorIdx);
      else if (k === ' ') {
        e.preventDefault();
        if (this.state !== 'play') this.loadSector(this.state === 'clear' ? this.sectorIdx + 1 : this.sectorIdx);
        else if (this.player.pingCd <= 0) { this.player.pingCd = 0.50; this.emitPing(this.player.x, this.player.y, 0.95 * this.params.sonarRange, true); }
      }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
  }

  update(dt) {
    dt = Math.min(0.05, Math.max(0, dt));
    this.pitch = Core.lerp(this.pitch, this.targetPitch, Math.min(1, dt * 7.5));
    this.yaw = Core.lerp(this.yaw, this.targetYaw, Math.min(1, dt * 7.5));
    this.echoMix = Core.lerp(this.echoMix, this.dim === 'echo' ? 1 : 0, Math.min(1, dt * 8.0));
    this.flash = Math.max(0, this.flash - dt * 2.2);

    if (this.dim === 'echo') {
      this.echoEnergy = Math.max(0, this.echoEnergy - dt * 0.14);
      if (this.echoEnergy <= 0.01) this.setDim(this.prevRealDim);
    } else {
      this.echoEnergy = Math.min(1, this.echoEnergy + dt * 0.22);
    }
    const wDt = this.dim === 'echo' ? dt * 0.15 : dt;
    const pDt = this.dim === 'echo' ? dt * 0.55 : dt;
    this.elapsed += wDt;
    this.phase += wDt * this.params.flowSpeed;

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.z = Math.max(0, s.z + s.vz * dt); s.vz -= 0.45 * dt; s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
    const decay = 1 / Math.max(1.2, this.params.revealDur);
    for (let i = this.pings.length - 1; i >= 0; i--) {
      const pg = this.pings[i], prevR = pg.r; pg.r += dt * pg.speed; pg.a = Core.clamp(1 - (pg.r / pg.maxR) * 0.9, 0, 1);
      for (const b of this.boxes) { const d = Math.hypot(b.x - pg.x, b.y - pg.y); if (d >= prevR - 0.16 && d <= pg.r + 0.16) b.reveal = Math.max(b.reveal, Math.max(0.55, pg.a)); }
      for (const c of this.cores) { const d = Math.hypot(c.x - pg.x, c.y - pg.y); if (!c.taken && d >= prevR - 0.06 && d <= pg.r + 0.06) c.reveal = 1.0; }
      for (const h of this.hunters) { const d = Math.hypot(h.x - pg.x, h.y - pg.y); if (d >= prevR - 0.07 && d <= pg.r + 0.07) h.reveal = 1.0; }
      if (pg.r >= pg.maxR || pg.a <= 0.01) this.pings.splice(i, 1);
    }
    for (let i = this.scrams.length - 1; i >= 0; i--) {
      const s = this.scrams[i]; s.r += wDt * s.speed; s.a = Math.max(0, s.a - wDt * s.decay);
      if (s.a <= 0.01) this.scrams.splice(i, 1);
    }
    if (this.state !== 'play' || !this.player) return;

    const minRev = this.sectorIdx === 0 ? 0.36 : 0.22;
    for (const b of this.boxes) b.reveal = Math.max(minRev, b.reveal - wDt * decay * 0.55);
    for (const c of this.cores) c.reveal = Math.max(0.32, c.reveal - wDt * decay * 0.35);

    // Player Movement + True 3D Elevation (Climb Ridges in 3D, Slip UNDER Floating Arches!)
    const p = this.player;
    p.inv = Math.max(0, p.inv - dt); p.pingCd = Math.max(0, p.pingCd - dt); p.wakeCd = Math.max(0, p.wakeCd - dt);
    let ix = (this.keys['d'] || this.keys['arrowright'] ? 1 : 0) - (this.keys['a'] || this.keys['arrowleft'] ? 1 : 0);
    let iy = (this.keys['s'] || this.keys['arrowdown'] ? 1 : 0) - (this.keys['w'] || this.keys['arrowup'] ? 1 : 0);
    const sprint = !!this.keys['shift'], spdMax = sprint ? 0.36 : 0.23;
    if (ix || iy) { const l = Math.hypot(ix, iy) || 1; p.vx = Core.lerp(p.vx, (ix/l) * spdMax, Math.min(1, pDt * 13)); p.vy = Core.lerp(p.vy, (iy/l) * spdMax, Math.min(1, pDt * 13)); p.ang = Math.atan2(p.vy, p.vx); }
    else { p.vx = Core.lerp(p.vx, 0, Math.min(1, pDt * 14)); p.vy = Core.lerp(p.vy, 0, Math.min(1, pDt * 14)); }
    p.x = Core.clamp(p.x + p.vx * pDt, 0.04, 1.56); p.y = Core.clamp(p.y + p.vy * pDt, 0.05, 0.95);

    let onRidge = false;
    for (const b of this.boxes) {
      if (b.kind === 0) pushOutBoxXY(p, 0.028, b); // Pillar always blocks
      else if (b.kind === 1) {
        if (this.dim === '3d' || p.z > 0.11) { if (insideBoxXY(p.x, p.y, b, 0.015)) onRidge = true; }
        else pushOutBoxXY(p, 0.028, b); // Low Ridge blocks flat 2D movement -> ascend to 3D to climb!
      }
      // kind === 2 (Floating Arch z=0.17..0.28): player slips cleanly underneath at z=0.03!
    }
    p.z = Core.lerp(p.z, onRidge ? 0.16 : 0.03, Math.min(1, dt * 11));

    // Fair Stealth Noise: Normal walking NEVER triggers alert (<=0.20); ONLY Shift-sprinting tears loud wakes!
    const spd = Math.hypot(p.vx, p.vy);
    p.noise = Core.lerp(p.noise, spd < 0.02 ? 0 : (sprint ? 0.85 : 0.18), Math.min(1, dt * 8));
    if (p.noise > 0.40 && p.wakeCd <= 0) {
      p.wakeCd = 0.22;
      this.addScram(p.x, p.y, 0.88, 0.05, 0.15, 1.4, 0);
      this.alertHunters(p.x, p.y, p.z, 0.42, 0.9, false);
    }
    p.histCd -= wDt;
    if (p.histCd <= 0) { p.histCd = 0.075; this.playerHist.push({ x: p.x, y: p.y, z: p.z }); if (this.playerHist.length > 48) this.playerHist.shift(); }

    // Active Standing-Wave Phantom loops past path & lures nearby Hunters away!
    if (this.phantom) {
      const ph = this.phantom; ph.life -= wDt; ph.pingCd -= wDt;
      ph.idx = (ph.idx + wDt * 13) % ph.pts.length;
      const cur = ph.pts[Math.floor(ph.idx)]; ph.x = cur.x; ph.y = cur.y; ph.z = cur.z;
      if (ph.pingCd <= 0) {
        ph.pingCd = 0.42;
        this.addScram(ph.x, ph.y, 0.92, 0.055, 0.15, 1.15, 0);
        this.alertHunters(ph.x, ph.y, ph.z, 0.72, 1.2, true);
      }
      if (ph.life <= 0) this.phantom = null;
    }

    // Collect 3D Resonance Cores (requires matching elevation: climb Ridge in 3D or slip under Arch!)
    let rem = 0;
    for (const c of this.cores) {
      if (c.taken) continue;
      c.pulse += dt * 3.0;
      if (Math.hypot(p.x - c.x, p.y - c.y) < 0.062 && Math.abs(p.z - c.z) < 0.10) {
        c.taken = true; this.addSparks(c.x, c.y, c.z, this.params.playerHex, 16);
        this.emitPing(c.x, c.y, 0.65, false);
      } else rem++;
    }
    if (rem === 0 && !this.gate.open) { this.gate.open = true; this.gate.reveal = 1.0; this.emitPing(this.gate.x, this.gate.y, 0.85, false); }
    if (this.gate.open && Math.hypot(p.x - this.gate.x, p.y - this.gate.y) < 0.075) {
      this.state = 'clear'; this.onStateChange('state', 'clear'); return;
    }

    // Hunter 3D AI + Spacetime History Buffer + Forgiving 3-Shield Collision
    for (const h of this.hunters) {
      h.reveal = Math.max(h.mode === 'patrol' ? 0.34 : 0.85, h.reveal - wDt * decay * 0.45);
      h.wakeCd -= wDt; h.histCd -= wDt;
      if (h.histCd <= 0) { h.histCd = 0.08; h.hist.push({ x: h.x, y: h.y, z: h.z }); if (h.hist.length > 44) h.hist.shift(); }

      const dp = Math.hypot(p.x - h.x, p.y - h.y);
      const canSee = hasLOS3D(h.x, h.y, h.z, p.x, p.y, p.z, this.boxes);
      const senseR = h.air ? 0.21 : (0.14 + p.noise * 0.28);
      // Phantom overrides detection if closer to Hunter than quiet Player!
      const phantomDist = this.phantom ? Math.hypot(this.phantom.x - h.x, this.phantom.y - h.y) : 99;
      if (canSee && dp < senseR && (dp < phantomDist * 0.85 || p.noise > 0.4)) {
        h.mode = 'hunt'; h.tx = p.x; h.ty = p.y; h.alertT = 2.4; h.reveal = 1.0;
      } else if (h.mode === 'hunt' && (!canSee || dp > 0.30)) {
        h.alertT -= wDt * 1.4; if (h.alertT <= 0) h.mode = 'alert';
      }
      if (h.mode === 'alert') {
        h.alertT -= wDt;
        if (h.alertT <= 0 || Math.hypot(h.tx - h.x, h.ty - h.y) < 0.045) { h.mode = 'patrol'; const wp = h.wp[h.wpIdx]; h.tx = wp[0]; h.ty = wp[1]; }
      } else if (h.mode === 'patrol') {
        const wp = h.wp[h.wpIdx];
        if (Math.hypot(wp[0] - h.x, wp[1] - h.y) < 0.04) h.wpIdx = (h.wpIdx + 1) % h.wp.length;
        h.tx = h.wp[h.wpIdx][0]; h.ty = h.wp[h.wpIdx][1];
      }
      const dx = h.tx - h.x, dy = h.ty - h.y, dl = Math.hypot(dx, dy) || 1;
      const spdH = h.speed * (h.mode === 'hunt' ? 1.38 : h.mode === 'alert' ? 1.12 : 0.85);
      h.vx = Core.lerp(h.vx, (dx / dl) * spdH, Math.min(1, wDt * 6)); h.vy = Core.lerp(h.vy, (dy / dl) * spdH, Math.min(1, wDt * 6));
      h.x = Core.clamp(h.x + h.vx * wDt, 0.05, 1.55); h.y = Core.clamp(h.y + h.vy * wDt, 0.06, 0.94);
      if (!h.air) for (const b of this.boxes) if (b.kind !== 2) pushOutBoxXY(h, 0.030, b);
      if (Math.hypot(h.vx, h.vy) > 0.008) h.ang = Math.atan2(h.vy, h.vx);
      if (h.mode !== 'patrol' && h.wakeCd <= 0) { h.wakeCd = 0.36; this.addScram(h.x, h.y, 0.72, 0.045, 0.14, 1.4, 1); }

      // 3D Tag check: Overhead Air Scanner CANNOT tag a player safely hiding underneath an Arch!
      if (canSee && dp < 0.055 && (h.air ? dp < 0.052 : Math.abs(p.z - h.z) < 0.11) && p.inv <= 0) {
        p.hp--; p.inv = 1.45; this.flash = 1.0; this.addSparks(p.x, p.y, p.z, this.params.enemyHex, 18);
        this.addScram(p.x, p.y, 1.25, 0.08, 0.25, 1.2, 1);
        h.mode = 'alert'; h.alertT = 0.6;
        if (p.hp <= 0) { this.state = 'caught'; this.onStateChange('state', 'caught'); return; }
      }
    }
  }

  render() {
    const gl = this.gl, u = this.u, p = this.params, cam = this.getCam();
    gl.useProgram(this.prog);
    const waveK = (Math.PI / Math.max(14, p.spacingPx)) * (this.cssH * 0.85);
    const bMin = new Float32Array(32), bMax = new Float32Array(32), bCnt = Math.min(8, this.boxes.length);
    for (let i = 0; i < bCnt; i++) {
      const b = this.boxes[i];
      bMin[i*4] = b.x - b.w*0.5; bMin[i*4+1] = b.y - b.h*0.5; bMin[i*4+2] = b.zMin; bMin[i*4+3] = b.kind;
      bMax[i*4] = b.x + b.w*0.5; bMax[i*4+1] = b.y + b.h*0.5; bMax[i*4+2] = b.zMax; bMax[i*4+3] = b.reveal;
    }
    const pArr = new Float32Array(16), sArr = new Float32Array(32), mArr = new Float32Array(32);
    for (let i = 0; i < Math.min(4, this.pings.length); i++) { const g = this.pings[i]; pArr[i*4]=g.x; pArr[i*4+1]=g.y; pArr[i*4+2]=g.r; pArr[i*4+3]=g.a; }
    for (let i = 0; i < Math.min(8, this.scrams.length); i++) { const s = this.scrams[i]; sArr[i*4]=s.x; sArr[i*4+1]=s.y; sArr[i*4+2]=s.r; sArr[i*4+3]=s.a; mArr[i*4]=s.s1; mArr[i*4+1]=s.s2; mArr[i*4+2]=s.isAlert; }

    gl.uniform2f(u.uRes, this.cssW, this.cssH); gl.uniform1f(u.uAspect, cam.asp); gl.uniform1f(u.uFov, cam.fov);
    gl.uniform1f(u.uPhase, this.phase); gl.uniform1f(u.uWaveK, waveK); gl.uniform1f(u.uLineW, p.lineWidth);
    gl.uniform1f(u.uBgLum, p.bgLum); gl.uniform1f(u.uRgbLag, p.rgbLag + this.flash * 0.8);
    gl.uniform1f(u.uLightMode, p.lightMode ? 1 : 0); gl.uniform1f(u.uContrast, p.contrast);
    gl.uniform1f(u.uEchoMix, this.echoMix); gl.uniform1f(u.uPitch, this.pitch);
    gl.uniform3fv(u.uCamPos, cam.pos); gl.uniform3fv(u.uCamR, cam.R); gl.uniform3fv(u.uCamU, cam.U); gl.uniform3fv(u.uCamF, cam.F);
    gl.uniform3fv(u.uBgCol, hexToRgb01(p.bgHex)); gl.uniform3fv(u.uOceanCol, hexToRgb01(p.oceanHex));
    gl.uniform3fv(u.uPlayerCol, hexToRgb01(p.playerHex)); gl.uniform3fv(u.uEnemyCol, hexToRgb01(p.enemyHex)); gl.uniform3fv(u.uAccentCol, hexToRgb01(p.accentHex));
    gl.uniform1i(u.uBoxCount, bCnt); gl.uniform4fv(u.uBoxMin, bMin); gl.uniform4fv(u.uBoxMax, bMax);
    gl.uniform4fv(u.uPings, pArr); gl.uniform4fv(u.uScrams, sArr); gl.uniform4fv(u.uScramMeta, mArr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!this.oCtx) return;
    const o = this.oCtx, lit = p.lightMode, pr = (x, y, z) => this.project(x, y, z, cam);
    o.clearRect(0, 0, this.cssW, this.cssH);
    const ink = lit ? '#141416' : '#F4F1EA', cyan = p.playerHex, red = p.enemyHex, gold = p.accentHex;
    const drawStem = (x, y, z, col) => {
      if (this.pitch < 0.06 || z < 0.05) return;
      const g0 = pr(x, y, 0.005), g1 = pr(x, y, z); if (!g0 || !g1) return;
      o.save(); o.strokeStyle = col; o.globalAlpha = 0.45; o.setLineDash([3, 3]); o.lineWidth = 1.1;
      o.beginPath(); o.moveTo(g0.x, g0.y); o.lineTo(g1.x, g1.y); o.stroke(); o.setLineDash([]);
      o.beginPath(); o.arc(g0.x, g0.y, 3.0, 0, Math.PI * 2); o.stroke(); o.restore();
    };

    // 0. Floating Arch ground shadow footprint & suspension corner drop-stems (makes open underside unmistakable in 3D!)
    if (this.pitch > 0.08) {
      const hSc = Core.clamp((this.pitch - 0.02) / 0.24, 0, 1);
      o.save(); o.strokeStyle = gold; o.lineWidth = 1.0;
      for (const b of this.boxes) {
        if (b.kind !== 2) continue;
        const corners = [[b.x-b.w*0.5, b.y-b.h*0.5],[b.x+b.w*0.5, b.y-b.h*0.5],[b.x+b.w*0.5, b.y+b.h*0.5],[b.x-b.w*0.5, b.y+b.h*0.5]];
        const fp = corners.map(([cx, cy]) => pr(cx, cy, 0.002));
        const up = corners.map(([cx, cy]) => pr(cx, cy, b.zMin * hSc));
        o.globalAlpha = 0.26 * hSc; o.setLineDash([4, 4]); o.beginPath();
        fp.forEach((pt, i) => pt && (i === 0 ? o.moveTo(pt.x, pt.y) : o.lineTo(pt.x, pt.y)));
        o.closePath(); o.stroke();
        o.globalAlpha = 0.34 * hSc; o.setLineDash([2, 3]);
        for (let i = 0; i < 4; i++) if (fp[i] && up[i]) { o.beginPath(); o.moveTo(fp[i].x, fp[i].y); o.lineTo(up[i].x, up[i].y); o.stroke(); }
      }
      o.restore();
    }

    // 1. Time-Echo Minkowski Spacetime Ribbons (visible in 'echo' dimension!)
    if (this.echoMix > 0.04) {
      o.save();
      for (const h of this.hunters) {
        if (h.hist.length > 1) {
          o.strokeStyle = red; o.lineWidth = 1.8; o.globalAlpha = 0.78 * this.echoMix; o.beginPath();
          h.hist.forEach((pt, i) => {
            const age = (h.hist.length - 1 - i) / Math.max(1, h.hist.length);
            const sp = pr(pt.x, pt.y, pt.z + age * 0.16);
            if (sp) (i === 0 ? o.moveTo(sp.x, sp.y) : o.lineTo(sp.x, sp.y));
          }); o.stroke();
          for (let i = 0; i < h.hist.length; i += 7) {
            const pt = h.hist[i], age = (h.hist.length - 1 - i) / Math.max(1, h.hist.length);
            const sp = pr(pt.x, pt.y, pt.z + age * 0.16); if (!sp) continue;
            o.globalAlpha = (1 - age * 0.55) * 0.60 * this.echoMix;
            o.beginPath(); o.arc(sp.x, sp.y, 6 + age * 5, 0, Math.PI * 2); o.stroke();
          }
        }
        // Projected future patrol vector
        const h0 = pr(h.x, h.y, h.z), ht = pr(h.tx, h.ty, h.z);
        if (h0 && ht) {
          o.setLineDash([5, 4]); o.strokeStyle = gold; o.lineWidth = 1.5; o.globalAlpha = 0.85 * this.echoMix;
          o.beginPath(); o.moveTo(h0.x, h0.y); o.lineTo(ht.x, ht.y); o.stroke(); o.setLineDash([]);
        }
      }
      if (this.playerHist.length > 2) {
        o.strokeStyle = cyan; o.lineWidth = 1.6; o.globalAlpha = 0.68 * this.echoMix; o.beginPath();
        this.playerHist.forEach((pt, i) => {
          const age = (this.playerHist.length - 1 - i) / Math.max(1, this.playerHist.length);
          const sp = pr(pt.x, pt.y, pt.z + age * 0.10);
          if (sp) (i === 0 ? o.moveTo(sp.x, sp.y) : o.lineTo(sp.x, sp.y));
        }); o.stroke();
      }
      o.restore();
    }

    // 2. Standing-Wave Phantom Decoy (Looping Wave Ghost)
    if (this.phantom) {
      const ph = this.phantom, sp = pr(ph.x, ph.y, ph.z);
      if (sp) {
        drawStem(ph.x, ph.y, ph.z, gold);
        o.save(); o.strokeStyle = gold; o.lineWidth = 1.6; o.setLineDash([4, 3]);
        o.beginPath(); o.arc(sp.x, sp.y, 12 + Math.sin(this.elapsed * 8) * 3, 0, Math.PI * 2); o.stroke();
        o.setLineDash([]); o.fillStyle = gold; o.globalAlpha = 0.85; o.beginPath(); o.arc(sp.x, sp.y, 4.5, 0, Math.PI * 2); o.fill(); o.restore();
      }
    }

    // 3. Extraction Gate & 3D Resonance Cores
    if (this.gate) {
      const gp = pr(this.gate.x, this.gate.y, 0.04);
      if (gp) {
        o.save(); o.strokeStyle = this.gate.open ? cyan : gold; o.lineWidth = this.gate.open ? 2.2 : 1.3;
        o.setLineDash(this.gate.open ? [] : [5, 5]);
        o.beginPath(); o.arc(gp.x, gp.y, 17, 0, Math.PI * 2); o.stroke();
        if (this.gate.open) { o.beginPath(); o.arc(gp.x, gp.y, 10 + Math.sin(this.elapsed * 5) * 2, 0, Math.PI * 2); o.stroke(); }
        o.restore();
      }
    }
    for (const c of this.cores) {
      if (c.taken) continue;
      drawStem(c.x, c.y, c.z, gold);
      const sp = pr(c.x, c.y, c.z); if (!sp) continue;
      const r = 8.5 + Math.sin(c.pulse) * 1.6;
      o.save(); o.translate(sp.x, sp.y); o.rotate(this.elapsed * 1.1); o.strokeStyle = gold; o.lineWidth = 1.6;
      o.beginPath(); o.moveTo(0,-r); o.lineTo(r*0.36,-r*0.36); o.lineTo(r,0); o.lineTo(r*0.36,r*0.36);
      o.lineTo(0,r); o.lineTo(-r*0.36,r*0.36); o.lineTo(-r,0); o.lineTo(-r*0.36,-r*0.36); o.closePath();
      o.stroke(); o.fillStyle = gold; o.beginPath(); o.arc(0, 0, 2.3, 0, Math.PI * 2); o.fill(); o.restore();
    }

    // 4. Hunters (Ground Stalkers + Elevated Arch Drones) & Player + Minimal Top-Left Shields/Echo Gauge
    for (const h of this.hunters) {
      drawStem(h.x, h.y, h.z, red);
      const sp = pr(h.x, h.y, h.z); if (!sp) continue;
      o.save(); o.globalAlpha = Core.clamp(0.45 + h.reveal * 0.55, 0, 1);
      o.strokeStyle = red; o.lineWidth = h.mode === 'hunt' ? 2.0 : 1.3;
      o.beginPath(); o.arc(sp.x, sp.y, h.air ? 15 : 12, 0, Math.PI * 2); o.stroke();
      o.translate(sp.x, sp.y); o.rotate(h.ang); o.fillStyle = red;
      o.beginPath(); o.moveTo(8, 0); o.lineTo(-5.5, -5); o.lineTo(-2.5, 0); o.lineTo(-5.5, 5); o.closePath(); o.fill(); o.restore();
    }
    if (this.player) {
      const pl = this.player; drawStem(pl.x, pl.y, pl.z, cyan);
      const sp = pr(pl.x, pl.y, pl.z);
      if (sp) {
        const hurt = pl.inv > 0 && Math.floor(this.elapsed * 16) % 2 === 1;
        o.save(); o.fillStyle = cyan; o.globalAlpha = hurt ? 0.5 : 1; o.beginPath(); o.arc(sp.x, sp.y, 5.4, 0, Math.PI * 2); o.fill();
        o.strokeStyle = hurt ? red : ink; o.lineWidth = 1.3; o.beginPath(); o.arc(sp.x, sp.y, 8.6, 0, Math.PI * 2); o.stroke();
        // Compact diegetic Echo Energy arc right around the player when in Echo or recharging
        if (this.echoEnergy < 0.99 || this.dim === 'echo') {
          o.strokeStyle = gold; o.lineWidth = 1.8; o.beginPath();
          o.arc(sp.x, sp.y, 13.5, -Math.PI/2, -Math.PI/2 + Math.PI * 2 * this.echoEnergy); o.stroke();
        }
        o.restore();
      }
      for (let i = 0; i < pl.maxHp; i++) {
        o.fillStyle = i < pl.hp ? cyan : (lit ? 'rgba(20,20,22,0.20)' : 'rgba(255,255,255,0.18)');
        o.beginPath(); o.arc(24 + i * 14, 24, 3.6, 0, Math.PI * 2); o.fill();
      }
    }
    for (const s of this.sparks) { const sp = pr(s.x, s.y, s.z); if (!sp) continue; o.globalAlpha = s.life/s.maxLife; o.fillStyle = s.col; o.beginPath(); o.arc(sp.x, sp.y, 2.1, 0, Math.PI*2); o.fill(); }
    o.globalAlpha = 1;
    if (this.state !== 'play') {
      o.save(); o.textAlign = 'center'; o.textBaseline = 'middle';
      o.fillStyle = lit ? 'rgba(241,236,229,0.82)' : 'rgba(10,16,24,0.78)'; o.fillRect(this.cssW*0.5-170, this.cssH*0.5-46, 340, 92);
      o.strokeStyle = this.state === 'clear' ? cyan : red; o.lineWidth = 1; o.strokeRect(this.cssW*0.5-170, this.cssH*0.5-46, 340, 92);
      o.fillStyle = ink; o.font = '600 21px "PingFang SC", sans-serif';
      o.fillText(this.state === 'clear' ? '声 波 撤 离 完 成' : '护 盾 击 破', this.cssW*0.5, this.cssH*0.5-12);
      o.fillStyle = this.state === 'clear' ? cyan : red; o.font = '500 12.5px "PingFang SC", sans-serif';
      o.fillText(this.state === 'clear' ? '点击画布或按 Space 进入下一扇区' : '点击画布或按 R 立即重试本扇区', this.cssW*0.5, this.cssH*0.5+20);
      o.restore();
    }
  }

  exportPNG() {
    this.render();
    const out = document.createElement('canvas'); out.width = this.canvas.width; out.height = this.canvas.height;
    const c = out.getContext('2d'); c.drawImage(this.canvas, 0, 0); if (this.overlay) c.drawImage(this.overlay, 0, 0);
    const a = document.createElement('a'); a.href = out.toDataURL('image/png'); a.download = `mpy-silent3d-${this.dim}-${Date.now()}.png`; a.click();
  }

  exposeHooks() {
    window.__silentWave = this;
    if (this.testClock) window.__clock = { step: (ms) => { const n = Math.max(1, Math.round(ms/16.6667)); for (let i=0;i<n;i++) this.update((ms/n)/1000); this.render(); } };
  }
}

window.SILENT_PALETTES = SILENT_PALETTES;
window.SILENT_DEFAULTS = SILENT_DEFAULTS;
window.SILENT_SECTORS = SILENT_SECTORS;
window.SilentWaveApp = SilentWaveApp;
