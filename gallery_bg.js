// Interactive GPU Orderly-Base + Localized Turbulent Scramble Wave Backdrop for Math Graphics Lab Portal
(function () {
  const VS = `attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos*0.5+0.5; gl_Position = vec4(aPos,0.0,1.0); }`;
  const FS = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes, uK1, uPtr;
uniform float uPhase, uWaveK, uPtrAmp, uLight;
uniform vec3 uBg, uLine, uAccent;
uniform vec4 uHits[5]; // (x, y, rad, amp)

float evalF(vec2 p, float ph, out float heat) {
  vec2 warp = vec2(0.0);
  float turb = 0.0, chaos = 0.0, cw = 0.0;
  heat = 0.0;
  if (uPtrAmp > 0.01) {
    vec2 r = p - uPtr;
    float d2 = dot(r, r);
    if (d2 < 240.0 * 240.0) {
      float d = sqrt(d2) + 0.001;
      float e = exp(-d2 / 14500.0) * uPtrAmp;
      vec2 dir = r / d, tanv = vec2(-dir.y, dir.x);
      warp += (tanv * 14.0 * sin(d * 0.055 - ph) + dir * 10.0 * cos(d * 0.048)) * e * smoothstep(0.0, 18.0, d);
      turb = max(turb, e * 0.42);
      heat = max(heat, e * 0.45);
    }
  }
  for (int i = 0; i < 5; i++) {
    vec4 h = uHits[i];
    if (h.w < 0.005) continue;
    vec2 r = p - h.xy;
    float R = max(44.0, h.z);
    float d2 = dot(r, r);
    if (d2 > (R * 2.3) * (R * 2.3)) continue;
    float d = sqrt(d2) + 0.001;
    float cf = smoothstep(0.0, 24.0, d);
    float ang = atan(r.y, r.x);
    float e = exp(-d2 / (R * R * 1.2)) * h.w * mix(1.0, 0.88 + 0.20 * sin(ang * 3.0 + float(i) * 1.7), cf);
    vec2 dir = r / d, tanv = vec2(-dir.y, dir.x);
    warp += (tanv * 24.0 * sin(d * 0.068 - ph * 1.3) * cos(ang * 2.0) * cf + dir * 20.0 * cos(d * 0.055 - ph)) * e;
    float kC = uWaveK * 1.05;
    vec2 qp = p + warp * 0.5;
    float c3 = cos(length(qp - (h.xy + vec2(R*0.36, 0.0))) * kC - ph * 1.2)
             + cos(length(qp - (h.xy + vec2(-R*0.24, R*0.32))) * kC * 0.92 - ph)
             + cos(length(qp - (h.xy + vec2(-R*0.20, -R*0.34))) * kC * 1.18 - ph * 1.4);
    chaos += (c3 * 0.45) * e;
    cw += e;
    turb = max(turb, clamp(e * 0.92, 0.0, 0.94));
    heat = max(heat, clamp(e * 0.90, 0.0, 1.0));
  }
  vec2 wp = p + warp;
  float baseW = cos(dot(wp, uK1) - ph);
  if (cw < 0.001) return baseW;
  return mix(baseW, clamp(chaos / cw, -1.4, 1.4) + 0.25 * baseW, smoothstep(0.02, 0.85, turb));
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  float h0, h1, h2;
  float w0 = evalF(p, uPhase, h0);
  float wX = evalF(p + vec2(1.0, 0.0), uPhase, h1);
  float wY = evalF(p + vec2(0.0, 1.0), uPhase, h2);
  float g = max(0.024, length(vec2(wX - w0, wY - w0)));
  float cov = (1.0 - smoothstep(0.0, 1.05, abs(w0) / g)) * (0.28 + h0 * 0.58);
  vec3 ink = mix(uLine, uAccent, clamp(h0 * 0.85, 0.0, 0.9));
  vec3 col = (uLight > 0.5) ? mix(uBg, ink, clamp(cov, 0.0, 1.0)) : clamp(uBg + ink * cov, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
}`;

  window.initGalleryWaveBg = function (canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false }) || canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) return { setTheme() {} };
    const comp = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
    const prog = gl.createProgram();
    gl.attachShader(prog, comp(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, comp(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ['uRes','uK1','uPtr','uPhase','uWaveK','uPtrAmp','uLight','uBg','uLine','uAccent','uHits'].forEach(n => { U[n] = gl.getUniformLocation(prog, n); });

    let cssW = window.innerWidth, cssH = window.innerHeight, light = false, phase = 0, last = performance.now();
    const ptr = { x: cssW * 0.5, y: cssH * 0.4, amp: 0, target: 0 };
    const hits = [];
    const resize = () => {
      cssW = window.innerWidth; cssH = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(cssW * dpr); canvas.height = Math.floor(cssH * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    window.addEventListener('resize', resize); resize();
    window.addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.target = 0.85; });
    window.addEventListener('pointerleave', () => { ptr.target = 0; });
    window.addEventListener('pointerdown', e => {
      if (e.target.closest('a, button')) return;
      hits.push({ x: e.clientX, y: e.clientY, r: 42, a: 1.15 });
      if (hits.length > 5) hits.shift();
    });

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
      phase += dt * 0.72;
      ptr.amp += (ptr.target - ptr.amp) * Math.min(1, dt * 6);
      for (let i = hits.length - 1; i >= 0; i--) {
        hits[i].r += dt * 155; hits[i].a = Math.max(0, hits[i].a - dt * 0.72);
        if (hits[i].a <= 0.01) hits.splice(i, 1);
      }
      const k = 0.36, ang = -20 * Math.PI / 180;
      gl.uniform2f(U.uRes, cssW, cssH); gl.uniform2f(U.uK1, Math.cos(ang) * k, Math.sin(ang) * k);
      gl.uniform2f(U.uPtr, ptr.x, ptr.y); gl.uniform1f(U.uPhase, phase); gl.uniform1f(U.uWaveK, k);
      gl.uniform1f(U.uPtrAmp, ptr.amp); gl.uniform1f(U.uLight, light ? 1 : 0);
      if (light) { gl.uniform3f(U.uBg, 0.937, 0.918, 0.882); gl.uniform3f(U.uLine, 0.56, 0.52, 0.46); gl.uniform3f(U.uAccent, 0.71, 0.47, 0.09); }
      else { gl.uniform3f(U.uBg, 0.055, 0.075, 0.106); gl.uniform3f(U.uLine, 0.43, 0.53, 0.68); gl.uniform3f(U.uAccent, 0.96, 0.78, 0.40); }
      const hb = new Float32Array(20);
      for (let i = 0; i < hits.length; i++) { hb[i*4]=hits[i].x; hb[i*4+1]=hits[i].y; hb[i*4+2]=hits[i].r; hb[i*4+3]=hits[i].a; }
      gl.uniform4fv(U.uHits, hb);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    return { setTheme(isLight) { light = !!isLight; } };
  };
})();
