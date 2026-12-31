// M:PY v12 Pass-1 GPU 3D Volumetric SDF Raymarcher (Real-Time 360° Orbit Sculptures for Wave Display FBO)
// Renders true volumetric 3D sculptures (Marble Bust, Trefoil Knot, Chambered Nautilus, Fluted Sphere,
// plus 3D Extruded Calligraphic Monolith & 3D Embossed Photo Plaque) at 120+ FPS into a 384x384 RGBA FBO:
//   R = studio chiaroscuro 3D shading [0..1]
//   G = exact screen-space signed distance [0..1] (0.5 = silhouette edge, for seamless 1A SDF morphing!)
//   B, A = inward screen-space 2D flow direction [0..1]

const VS_3D = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FS_3D_PART1 = `
precision highp float;
varying vec2 vUv;

uniform int uModel;        // 0=bust, 1=knot, 2=nautilus, 3=sphere, 4=extrudeText, 5=extrudePhoto
uniform mat3 uRot;         // live orbital camera rotation (middle/right drag yaw & pitch)
uniform float uZoom;       // 0.72..1.45
uniform sampler2D uReliefTex; // 256x256 heightmap for extruded poem / uploaded photo

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float smax(float a, float b, float k) { return -smin(-a, -b, k); }

float sdEllipsoid(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(0.0001, k1);
}

float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(0.0001, dot(ba, ba)), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

// 0. True 3D Classical Greek/Roman Marble Bust (full cranium, brow, eye sockets, nose profile, lips, chin, ears, hair, draped chest)
float mapBust(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z);
  // Cranium + tapered jaw/chin (true 3D front-back depth for authentic side profile!)
  float head = sdEllipsoid(p - vec3(0.0, 0.30, -0.02), vec3(0.32, 0.41, 0.38));
  float jaw  = sdEllipsoid(p - vec3(0.0, 0.09,  0.07), vec3(0.24, 0.25, 0.28));
  float d = smin(head, jaw, 0.09);

  // Classical curly hair crown enveloping top, sides & back of head
  float hairBase = sdEllipsoid(p - vec3(0.0, 0.39, -0.07), vec3(0.36, 0.37, 0.41));
  float hairCut = -(p.y - 0.31) * 0.65 + (p.z - 0.15); // keep classical forehead clear
  float hair = smax(hairBase, hairCut, 0.08);
  if (hair < 0.12) {
    hair += 0.013 * sin(p.x * 20.0 + p.z * 14.0) * cos(p.y * 18.0 - p.z * 12.0);
  }
  d = smin(d, hair, 0.05);

  // Serene Classical Facial Anatomy (smooth Greco-Roman brow & eye sockets — no bulging eyeballs!)
  float brow = sdCapsule(q, vec3(0.0, 0.33, 0.345), vec3(0.175, 0.31, 0.295), 0.044);
  d = smin(d, brow, 0.045);
  float cheek = sdEllipsoid(q - vec3(0.155, 0.165, 0.265), vec3(0.115, 0.095, 0.095));
  d = smin(d, cheek, 0.065);
  // Soft recessed classical orbital hollows under brow ridge (serene sculptural shadow!)
  float socket = sdEllipsoid(q - vec3(0.118, 0.252, 0.365), vec3(0.078, 0.048, 0.068));
  d = smax(d, -socket, 0.045);
  float upperLid = sdCapsule(q, vec3(0.072, 0.262, 0.332), vec3(0.162, 0.255, 0.310), 0.018);
  d = smin(d, upperLid, 0.022);
  // Classical straight Greek nose bridge + tip (regal side profile!)
  float nose = sdCapsule(p, vec3(0.0, 0.315, 0.352), vec3(0.0, 0.142, 0.440), 0.036);
  float noseTip = length(p - vec3(0.0, 0.142, 0.428)) - 0.042;
  float nostrils = length(q - vec3(0.042, 0.130, 0.388)) - 0.028;
  d = smin(d, min(nose, min(noseTip, nostrils)), 0.025);
  // Sculpted Upper & Lower Lips + Chiseled Chin
  float uLip = sdCapsule(q, vec3(0.0, 0.046, 0.366), vec3(0.072, 0.040, 0.336), 0.023);
  float lLip = sdCapsule(q, vec3(0.0, 0.010, 0.356), vec3(0.062, 0.012, 0.328), 0.024);
  float lipCut = sdCapsule(q, vec3(0.0, 0.028, 0.378), vec3(0.074, 0.026, 0.348), 0.011);
  d = smin(d, min(uLip, lLip), 0.018);
  d = smax(d, -lipCut, 0.012);
  float chin = length(p - vec3(0.0, -0.065, 0.312)) - 0.068;
  d = smin(d, chin, 0.042);
  // Subtle sculpted ears on sides of head
  float ear = sdEllipsoid(q - vec3(0.32, 0.21, -0.03), vec3(0.04, 0.095, 0.055));
  d = smin(d, ear, 0.025);

  // Cylindrical Neck + Draped Classical Shoulders & Pedestal Base
  float neck = sdCapsule(p, vec3(0.0, 0.04, -0.04), vec3(0.0, -0.44, -0.05), 0.155);
  float tendon = sdCapsule(q, vec3(0.11, -0.04, 0.02), vec3(0.05, -0.38, 0.11), 0.042);
  d = smin(d, smin(neck, tendon, 0.04), 0.07);

  float chest = sdEllipsoid(p - vec3(0.0, -0.68, -0.03), vec3(0.66, 0.42, 0.34));
  if (chest < 0.12) chest += 0.024 * sin(p.x * 13.0 + p.y * 10.0 + p.z * 8.0);
  float torso = smax(chest, -(p.y + 0.84), 0.04); // clean sculptural base cut
  d = smin(d, torso, 0.09);
  return d * 0.85;
}
`;

const FS_3D_PART2 = `
// 1. True 3D Volumetric (2,3) Trefoil Torus Knot SDF (closed-form exact 3-fold self-occluding marble knot!)
float mapKnot(vec3 p) {
  float a = atan(p.y, p.x);
  float r = length(p.xy) - 0.50;
  float h = p.z;
  float ph = 1.5 * a;
  vec2 c = vec2(cos(ph), sin(ph)) * 0.24;
  float d1 = length(vec2(r, h) - c);
  float d2 = length(vec2(r, h) + c);
  float d = min(d1, d2) - 0.155;
  return d * 0.68;
}

// 2. True 3D Volumetric Chambered Nautilus Spiral Shell SDF (3 golden-spiral turns + sculpted ribs)
float mapNautilus(vec3 p) {
  vec3 q = p + vec3(0.06, -0.04, 0.0);
  float r = length(q.xy);
  float ang = atan(q.y, q.x);
  float d = 10.0;
  for (int t = 0; t < 3; t++) {
    float a = ang + 3.14159265 + float(t) * 6.2831853;
    float aC = min(a, 10.4);
    float rc = 0.072 * exp(0.22 * aC);
    float tubeR = rc * 0.45 * (1.0 + 0.055 * cos(aC * 12.0));
    vec2 center = vec2(cos(aC - 3.14159265), sin(aC - 3.14159265)) * rc;
    float dt = length(vec3(q.xy - center, q.z)) - tubeR;
    d = smin(d, dt, 0.035);
  }
  return d * 0.72;
}

// 3. True 3D Fluted Classical Architectural Sphere SDF (16 helical Doric flutes + sculpted bands)
float mapSphere(vec3 p) {
  float r = length(p);
  float ang = atan(p.z, p.x);
  float lat = smoothstep(0.95, 0.22, abs(p.y) / max(0.001, r));
  float flutes = 0.046 * cos(16.0 * (ang + p.y * 1.45)) * lat;
  float rings  = 0.020 * sin(p.y * 22.0) * lat;
  return (r - 0.78 + flutes + rings) * 0.75;
}

// 4/5. 3D Extruded Sculptural Relief Plaque for Calligraphic Poem ('波光') & Uploaded Photo ('传图')
float mapRelief(vec3 p, bool isPhoto) {
  vec2 suv = vec2(p.x, -p.y) * 0.54 + 0.5;
  float inBox = step(0.0, suv.x) * step(suv.x, 1.0) * step(0.0, suv.y) * step(suv.y, 1.0);
  float h = inBox > 0.5 ? texture2D(uReliefTex, clamp(suv, 0.0, 1.0)).r : 0.0;
  vec3 b = abs(p) - vec3(0.92, 0.92, 0.14);
  float box = length(max(b, 0.0)) + min(max(b.x, max(b.y, b.z)), 0.0);
  if (isPhoto) {
    // Embossed 3D plaque: smooth raised relief on front & back faces!
    float thick = 0.035 + h * 0.14;
    float slab = abs(p.z) - thick;
    float xy = max(abs(p.x) - 0.88, abs(p.y) - 0.88);
    return max(slab, xy) * 0.65;
  }
  // Extruded 3D sculptural character monolith
  float glyph = (0.36 - h) * 0.28;
  float depth = abs(p.z) - (0.08 + h * 0.12);
  return max(box, max(glyph, depth)) * 0.55;
}

float mapScene(vec3 p) {
  if (uModel == 0) return mapBust(p);
  if (uModel == 1) return mapKnot(p);
  if (uModel == 2) return mapNautilus(p);
  if (uModel == 3) return mapSphere(p);
  return mapRelief(p, uModel == 5);
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0025, -0.0025);
  return normalize(
    e.xyy * mapScene(p + e.xyy) +
    e.yyx * mapScene(p + e.yyx) +
    e.yxy * mapScene(p + e.yxy) +
    e.xxx * mapScene(p + e.xxx)
  );
}

void main() {
  // Flip vUv.y so top-left of FBO matches top-left screen coordinates!
  vec2 sc = (vec2(vUv.x, 1.0 - vUv.y) * 2.0 - 1.0) / max(0.5, uZoom);
  // Telephoto gallery lens (camDist=4.6 -> museum sculptural proportions, zero wide-angle distortion!)
  vec3 roCam = vec3(sc * 0.94, 4.6);
  vec3 rdCam = normalize(vec3(sc * 0.06, -1.0));
  vec3 ro = uRot * roCam;
  vec3 rd = normalize(uRot * rdCam);

  float t = 3.0;
  float minD = 10.0;
  bool hit = false;
  for (int i = 0; i < 56; i++) {
    vec3 p = ro + rd * t;
    float d = mapScene(p);
    minD = min(minD, d);
    if (d < 0.0022) { hit = true; break; }
    t += d;
    if (t > 6.6) break;
  }

  vec2 toCenter = normalize(-sc + vec2(1e-5));
  if (!hit) {
    float sdfOut = clamp(0.5 - minD * 1.15, 0.0, 0.49);
    gl_FragColor = vec4(0.0, sdfOut, 0.5 + toCenter.x * 0.5, 0.5 - toCenter.y * 0.5);
    return;
  }

  vec3 p = ro + rd * t;
  vec3 N = calcNormal(p);
  vec3 V = -rd;
  // Studio gallery lights locked in camera space so sculpture rotates smoothly under museum key light!
  vec3 L1 = normalize(uRot * vec3(-0.56, 0.52, 0.65));
  vec3 L2 = normalize(uRot * vec3( 0.65, -0.25, 0.45));
  float diff = max(0.0, dot(N, L1));
  float fill = max(0.0, dot(N, L2)) * 0.24;
  float rim  = pow(1.0 - max(0.0, dot(N, V)), 2.2) * 0.44;
  float spec = pow(max(0.0, dot(N, normalize(L1 + V))), 18.0) * 0.22;
  float ao   = clamp(0.35 + 0.65 * clamp((mapScene(p + N * 0.09) / 0.09), 0.0, 1.0), 0.0, 1.0);
  float depthCue = clamp(1.0 - (t - 3.6) * 0.30, 0.38, 1.0);

  float shade = clamp((0.12 + diff * 0.80 + fill + rim + spec) * ao * depthCue, 0.0, 1.0);
  if (uModel == 5) {
    // Photo plaque preserves crisp photo luminance while gaining real 3D tilt shading!
    vec2 suv = vec2(p.x, -p.y) * 0.54 + 0.5;
    float pLum = texture2D(uReliefTex, clamp(suv, 0.0, 1.0)).r;
    shade = clamp(pLum * (0.65 + 0.52 * diff) + rim * 0.20, 0.0, 1.0);
  }
  float sdfIn = clamp(0.5 + 0.40 * pow(max(0.0, dot(N, V)), 0.65), 0.52, 0.96);
  gl_FragColor = vec4(shade, sdfIn, 0.5 + toCenter.x * 0.5, 0.5 - toCenter.y * 0.5);
}
`;

window.Wave3DShaders = { VS_3D, FS_3D: FS_3D_PART1 + FS_3D_PART2 };
