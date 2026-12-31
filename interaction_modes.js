// M:PY v6 Operator-Isomorphic Multi-Modal Interaction Engine (Zero Audio Output, 6 Switchable Modes):
// 1. draw     : Classic cursor-drawn open line growth
// 2. dwell    : Zero-click cursor gaze dwell integral ∫dt (Quadtree) & velocity inertia (Lenses)
// 3. keyboard : Physical 4x10 QWERTY matrix & ASCII 8-bit bitstream (Hilbert / Truchet / Optics)
// 4. mic      : Real silent Mic FFT Analyser + built-in zero-permission acoustic signal lab (Fourier / Wave)
// 5. pose     : Real Webcam tilt/hand-proximity + zero-camera spatial proxy (CubeWave / Molecules / Voronoi)
// 6. scroll   : Mouse wheel detent & 1D time-history slit-scan ribbons (Slit-Scan / Bitcrusher)

const MODE_META = {
  draw:     { label: '沿线手绘 Draw',       best: ['cubeWave','fourier','wave'], hint: '按住左键画一条线，抬笔后沿线生长并在数秒后归零。' },
  dwell:    { label: '凝视与惯性 Dwell',    best: ['quadtree','lenses'],         hint: '无需按键！静停光标让四叉树逐层聚焦细分；快速掠过让透镜惯性切出红青月牙。' },
  keyboard: { label: '键盘晶格 Keyboard',   best: ['hilbert','truchet','optics'],hint: '无需鼠标！直接敲击键盘任意字母数字，把键位矩阵与 ASCII 比特编译成正交电路/迷宫。' },
  mic:      { label: '声学频谱 Mic (静默)', best: ['fourier','wave'],            hint: '可启真实麦克风（零外放）或点右侧静默测试信号，直接用泛音谱/双连击驱动轮旋与克拉尼波。' },
  pose:     { label: '空间姿态 Pose/手距',  best: ['cubeWave','molecules','voronoi'], hint: '可启摄像头感知头偏/双手间距，或直接移动光标+滚轮体验零透视微视差、近距键合与晶胞领地。' },
  scroll:   { label: '时间切片 Scroll',     best: ['slitscan','optics'],         hint: '无需点击！滑动滚轮或触控板，把滚动惯性与刻度步进切片成莫尔琴弦或逐档像素化。' }
};

// Physical 4x10 QWERTY matrix mapping (row 0..3, col 0..9)
const QWERTY_ROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL;', 'ZXCVBNM,./'];
function keyToGridPos(key, fr) {
  const ch = (key || '').toUpperCase();
  for (let r = 0; r < QWERTY_ROWS.length; r++) {
    const c = QWERTY_ROWS[r].indexOf(ch);
    if (c >= 0) {
      return {
        row: r, col: c, code: ch.charCodeAt(0),
        x: fr.x + fr.w * (0.12 + (c / 9) * 0.76 + r * 0.018),
        y: fr.y + fr.h * (0.20 + (r / 3) * 0.60)
      };
    }
  }
  const code = ch.length ? ch.charCodeAt(0) : 32;
  return {
    row: code % 4, col: code % 10, code,
    x: fr.x + fr.w * (0.15 + ((code * 37) % 70) / 100),
    y: fr.y + fr.h * (0.20 + ((code * 53) % 60) / 100)
  };
}

class InteractionEngine {
  constructor(studio) {
    this.studio = studio;
    this.mode = 'draw';
    this.onStatusChange = null;

    // 2. Dwell & Momentum state
    this.ptr = { x: 0, y: 0, vx: 0, vy: 0, speed: 0, inside: false, dwellSec: 0, lastMoveAt: 0 };
    this.dwellNodes = [];     // { x, y, heat, maxHeat, age, phase }
    this.inertiaBuoys = [];   // 5 frictionless damped lens buoys for Dwell x Lenses
    this.lastDwellEmit = 0;

    // 3. Keyboard Matrix state
    this.keyEvents = [];      // { x, y, row, col, code, ch, age, order, rotDir }
    this.heldKeys = new Set();
    this.recentKeyTimes = [];
    this.lastKeyPos = null;

    // 4. Acoustic FFT (Mic + Silent Synthetic Lab) state
    this.micActive = false;
    this.micStream = null;
    this.micCtx = null;
    this.micAnalyser = null;
    this.micBins = new Float32Array(16);
    this.micEnv = 0;
    this.micPrevEnv = 0;
    this.micGain = 1.85;
    this.micNoiseFloor = 0.04;
    this.micPeakHz = 0;
    this.micDeviceName = '';
    this.lastMicOnset = -10;
    this.micSim = { type: 'none', t: 0, dur: 0 }; // silent synthetic harmonic/tap signal
    this.micPhase = 0;
    this.micWaveNodes = [];   // Chladni impulse emitters { x, y, k, age, amp }

    // 5. Spatial Pose & Proximity state
    this.camActive = false;
    this.camStream = null;
    this.camVideo = null;
    this.camCanvas = null;
    this.camCtx = null;
    this.camPrev = null;
    this.pose = { tiltX: 0, tiltY: 0, prevTiltX: 0, prevTiltY: 0, velX: 0, velY: 0, handDist: 0.42, active: false, idleSec: 99 };
    this.poseHist = [];       // rolling history for true t/t-dt/t-2dt tilt parallax
    this.poseNodes = [];      // multi-point proximity / territoriality nuclei

    // 6. Scroll / Slit-Scan Time-Flow state
    this.scrollVel = 0;
    this.scrollDetent = 0;
    this.scrollEnergy = 0;
    this.scrollHist = new Float32Array(64); // rolling 1D time-history H[t - k*dt]
    this.scrollDiscs = [];
    this.scrollTickAccum = 0;
  }

  setMode(newMode) {
    if (!MODE_META[newMode]) newMode = 'draw';
    if (this.mode === newMode) return;
    if (this.mode === 'mic') this.stopMic();
    if (this.mode === 'pose') this.stopCam();
    this.mode = newMode;
    this.resetModeState();
    this.studio.strokes = [];
    this.studio.activeStroke = null;
    if (this.onStatusChange) this.onStatusChange();
  }

  resetModeState() {
    this.dwellNodes = [];
    this.inertiaBuoys = [];
    this.keyEvents = [];
    this.heldKeys.clear();
    this.lastKeyPos = null;
    this.micBins.fill(0);
    this.micEnv = 0;
    this.micSim = { type: 'none', t: 0, dur: 0 };
    this.micWaveNodes = [];
    this.poseHist = [];
    this.poseNodes = [];
    this.pose.idleSec = 99;
    this.scrollVel = 0;
    this.scrollEnergy = 0;
    this.scrollHist.fill(0);
    this.scrollDiscs = [];
  }

  // Universal bridge: spawn an authentic stroke in ANY of the 11 styles from non-click trajectories
  spawnAutoStroke(pts) {
    if (pts.length < 2) return;
    const st = this.studio.createStrokeForCurrentStyle();
    for (const p of pts) st.addPoint(p.x, p.y);
    if (st.rawNormPts.length >= 2) {
      st.finish();
      this.studio.strokes.push(st);
      if (this.studio.strokes.length > 8) this.studio.strokes.shift();
    }
  }

  onPointerMove(x, y) {
    const fr = this.studio.frameRect;
    const inside = x >= fr.x && x <= fr.x + fr.w && y >= fr.y && y <= fr.y + fr.h;
    const dt = Math.max(0.008, this.studio.elapsed - this.ptr.lastMoveAt);
    this.ptr.lastMoveAt = this.studio.elapsed;
    if (this.ptr.inside && inside) {
      this.ptr.vx = (x - this.ptr.x) / dt;
      this.ptr.vy = (y - this.ptr.y) / dt;
      this.ptr.speed = Math.hypot(this.ptr.vx, this.ptr.vy);
    } else {
      this.ptr.vx = 0; this.ptr.vy = 0; this.ptr.speed = 0;
    }
    this.ptr.x = x; this.ptr.y = y; this.ptr.inside = inside;
    if (!inside) return;

    if (this.mode === 'dwell') {
      if (this.ptr.speed > 55) this.ptr.dwellSec = Math.max(0, this.ptr.dwellSec - 0.18);
      // Fast whip in non-signature styles spawns a graceful zero-click momentum trail
      const st = this.studio.style;
      if (st !== 'quadtree' && st !== 'lenses' && this.ptr.speed > 260 && (this.studio.elapsed - this.lastDwellEmit) > 0.55) {
        this.lastDwellEmit = this.studio.elapsed;
        const l = this.ptr.speed || 1, ux = this.ptr.vx / l, uy = this.ptr.vy / l;
        const pts = Array.from({ length: 14 }, (_, i) => {
          const f = (i / 13) - 0.5;
          return { x: Core.clamp(x + ux * f * 150, fr.x + 8, fr.x + fr.w - 8), y: Core.clamp(y + uy * f * 150, fr.y + 8, fr.y + fr.h - 8) };
        });
        this.spawnAutoStroke(pts);
      }
    } else if (this.mode === 'pose' && !this.camActive) {
      // Zero-camera spatial proxy: passive cursor maps cleanly to head-tilt (-1..1) & spatial field
      this.pose.tiltX = Core.clamp(((x - fr.x) / Math.max(1, fr.w)) * 2 - 1, -1, 1);
      this.pose.tiltY = Core.clamp(((y - fr.y) / Math.max(1, fr.h)) * 2 - 1, -1, 1);
      this.pose.active = true;
      this.pose.idleSec = 0;
    }
  }

  onKeyDown(key) {
    if (this.mode !== 'keyboard') return;
    if (!key || key.length > 1 && key !== 'Backspace' && key !== 'Space' && key !== ' ') return;
    const fr = this.studio.frameRect;
    const now = this.studio.elapsed;
    this.heldKeys.add(key);
    this.recentKeyTimes.push(now);
    this.recentKeyTimes = this.recentKeyTimes.filter(t => now - t < 1.5);
    const cadence = this.recentKeyTimes.length; // higher cadence -> deeper Hilbert order!
    const g = keyToGridPos(key === 'Backspace' ? 'M' : key, fr);
    const ord = cadence >= 6 ? 4 : (cadence >= 3 ? 3 : 2);
    this.keyEvents.push({
      ...g, ch: key === ' ' ? '␣' : key.toUpperCase(),
      age: 0, order: ord, rotDir: key === 'Backspace' ? -1 : 1,
      concurrency: Math.max(1, this.heldKeys.size)
    });
    if (this.keyEvents.length > 26) this.keyEvents.shift();

    const st = this.studio.style;
    if (st !== 'hilbert' && st !== 'truchet' && st !== 'optics') {
      const prev = this.lastKeyPos || { x: g.x - 56, y: g.y + 32 };
      const pts = Array.from({ length: 12 }, (_, i) => ({
        x: Core.lerp(prev.x, g.x, i / 11),
        y: Core.lerp(prev.y, g.y, i / 11)
      }));
      this.spawnAutoStroke(pts);
    }
    this.lastKeyPos = { x: g.x, y: g.y };
  }

  onKeyUp(key) { this.heldKeys.delete(key); }

  onWheel(deltaY) {
    if (this.mode === 'pose' && !this.camActive) {
      // Wheel smoothly opens/closes virtual two-hand proximity distance (0.10..0.95)!
      this.pose.handDist = Core.clamp(this.pose.handDist + Math.sign(deltaY) * 0.055, 0.10, 0.95);
      this.pose.active = true;
      this.pose.idleSec = 0;
      return;
    }
    if (this.mode !== 'scroll') return;
    const dir = Math.sign(deltaY) || 1;
    const impulse = Core.clamp(deltaY / 90, -2.6, 2.6);
    this.scrollVel = Core.clamp(this.scrollVel + impulse * 1.45, -5.5, 5.5);
    this.scrollDetent = (this.scrollDetent + dir + 6) % 6;
    this.scrollEnergy = Math.min(1.0, this.scrollEnergy + 0.42);

    const fr = this.studio.frameRect;
    if (this.studio.style === 'optics') {
      const idx = this.scrollDiscs.length;
      const y = fr.y + fr.h * (0.22 + ((idx * 19) % 56) / 100);
      this.scrollDiscs.push({
        x: dir > 0 ? fr.x + fr.w * 0.22 : fr.x + fr.w * 0.78,
        y, dir, age: 0, r: 22 + (idx % 3) * 8,
        bs: 4 + (this.scrollDetent % 4) * 4 // mechanical detent steps: 4 -> 8 -> 12 -> 16px!
      });
      if (this.scrollDiscs.length > 10) this.scrollDiscs.shift();
    } else if (this.studio.style !== 'slitscan') {
      // Universal time-flow line injection for other styles on wheel flick
      const y = fr.y + fr.h * (0.26 + ((this.scrollDetent * 13) % 48) / 100);
      const pts = Array.from({ length: 14 }, (_, i) => ({
        x: fr.x + fr.w * (0.16 + 0.68 * (i / 13)),
        y: y + Math.sin(i * 0.65) * 18 * dir
      }));
      this.spawnAutoStroke(pts);
    }
  }

  // Real Microphone FFT (100% SILENT: AnalyserNode ONLY, never connected to destination!)
  async startMic() {
    if (this.micActive) return { ok: true, msg: '麦克风监听中（纯视觉零外放）' };
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        video: false
      });
      const AC = window.AudioContext || window.webkitAudioContext;
      const actx = new AC();
      if (actx.state === 'suspended') await actx.resume();
      const src = actx.createMediaStreamSource(stream);
      const ana = actx.createAnalyser();
      ana.fftSize = 1024;
      ana.minDecibels = -86;
      ana.maxDecibels = -18;
      ana.smoothingTimeConstant = 0.72;
      // Zero-gain pull sink forces Chromium to pump live MediaStream samples while guaranteeing 0.000 silent output!
      const zeroGain = actx.createGain();
      zeroGain.gain.value = 0;
      src.connect(ana);
      ana.connect(zeroGain);
      zeroGain.connect(actx.destination);
      this.micStream = stream; this.micCtx = actx; this.micAnalyser = ana;
      this.micDeviceName = (stream.getAudioTracks()[0] && stream.getAudioTracks()[0].label) || '默认麦克风';
      this.micActive = true;
      this.micSim.type = 'none';
      if (this.onStatusChange) this.onStatusChange(`正在监听「${this.micDeviceName}」（1024点 FFT，零外放）`);
      return { ok: true, device: this.micDeviceName };
    } catch (err) {
      if (this.onStatusChange) this.onStatusChange(`未获取到麦克风权限（${err.name || 'Blocked'}），请在本机 localhost 浏览器中打开或使用右侧静默测试源`);
      return { ok: false, err: String(err) };
    }
  }

  stopMic() {
    this.micActive = false;
    try { if (this.micStream) this.micStream.getTracks().forEach(t => t.stop()); } catch {}
    try { if (this.micCtx) this.micCtx.close(); } catch {}
    this.micStream = null; this.micCtx = null; this.micAnalyser = null;
  }

  // Zero-permission silent synthetic acoustic signal stimulator (works everywhere, 0 AudioContext!)
  triggerMicSim(type) {
    this.micSim = { type, t: 0, dur: type === 'doubleTap' ? 4.8 : (type === 'breath' ? 5.6 : 5.2) };
    const fr = this.studio.frameRect;
    if (type === 'doubleTap') {
      // Immediate first Chladni impulse; second impulse fires automatically at t = 0.55s in update()
      this.micWaveNodes.push({ x: fr.x + fr.w * 0.36, y: fr.y + fr.h * 0.54, age: 0, k: 0.11, fired2: false });
    } else if (type === 'bell') {
      this.micWaveNodes.push({ x: fr.x + fr.w * 0.50, y: fr.y + fr.h * 0.50, age: 0, k: 0.13, fired2: true });
    }
    if (this.studio.style !== 'fourier' && this.studio.style !== 'wave') {
      const pts = Array.from({ length: 18 }, (_, i) => {
        const f = i / 17;
        return { x: fr.x + fr.w * (0.18 + 0.64 * f), y: fr.y + fr.h * 0.5 + Math.sin(f * Math.PI * 3) * 72 };
      });
      this.spawnAutoStroke(pts);
    }
    if (this.onStatusChange) this.onStatusChange();
  }

  async startCam() {
    if (this.camActive) return { ok: true };
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 160, height: 120 }, audio: false });
      const v = document.createElement('video');
      v.srcObject = stream; v.muted = true; v.playsInline = true;
      await v.play();
      const c = document.createElement('canvas'); c.width = 64; c.height = 48;
      this.camStream = stream; this.camVideo = v; this.camCanvas = c;
      this.camCtx = c.getContext('2d', { willReadFrequently: true });
      this.camPrev = null; this.camActive = true;
      if (this.onStatusChange) this.onStatusChange('摄像头无接触追踪中（头偏/双手间距/光流）');
      return { ok: true };
    } catch (err) {
      if (this.onStatusChange) this.onStatusChange('未授予摄像头权限，已启用「光标微倾 + 滚轮手距代理」');
      return { ok: false, err: String(err) };
    }
  }

  stopCam() {
    this.camActive = false;
    try { if (this.camStream) this.camStream.getTracks().forEach(t => t.stop()); } catch {}
    this.camStream = null; this.camVideo = null; this.camPrev = null;
  }

  update(dt) {
    const fr = this.studio.frameRect, life = this.studio.params.life;
    this.ptr.speed *= Math.exp(-dt * 8);

    // 1. DWELL & MOMENTUM update
    if (this.mode === 'dwell') {
      if (this.ptr.inside) {
        if (this.ptr.speed < 42) {
          this.ptr.dwellSec = Math.min(3.5, this.ptr.dwellSec + dt);
          let near = this.dwellNodes.find(n => Math.hypot(n.x - this.ptr.x, n.y - this.ptr.y) < 38);
          if (!near) {
            near = { x: this.ptr.x, y: this.ptr.y, heat: 0, maxHeat: 0, age: 0, active: true };
            this.dwellNodes.push(near);
            if (this.dwellNodes.length > 6) this.dwellNodes.shift();
          }
          near.x = Core.lerp(near.x, this.ptr.x, 0.12);
          near.y = Core.lerp(near.y, this.ptr.y, 0.12);
          near.heat = Math.min(1.0, near.heat + dt * 0.62);
          near.maxHeat = Math.max(near.maxHeat, near.heat);
          near.age = 0; near.active = true;
        }
        // Spring-damped frictionless optical buoys following cursor (velocity = phase lag!)
        const cnt = Math.max(2, Math.min(8, Math.round(this.studio.params.lensCount)));
        while (this.inertiaBuoys.length < cnt) {
          const i = this.inertiaBuoys.length;
          const a = (i / cnt) * Math.PI * 2;
          this.inertiaBuoys.push({ x: this.ptr.x + Math.cos(a) * 52, y: this.ptr.y + Math.sin(a) * 52, vx: 0, vy: 0, r: 34 + (i % 3) * 8, ox: Math.cos(a) * 68, oy: Math.sin(a) * 54, hist: [] });
        }
        for (const b of this.inertiaBuoys) {
          const tx = this.ptr.x + b.ox, ty = this.ptr.y + b.oy;
          b.vx += (tx - b.x) * 28 * dt; b.vy += (ty - b.y) * 28 * dt;
          const damp = Math.exp(-dt * 6.2); b.vx *= damp; b.vy *= damp;
          b.x += b.vx * dt; b.y += b.vy * dt;
          b.hist.push({ x: b.x, y: b.y });
          if (b.hist.length > 10) b.hist.shift();
        }
      }
      for (let i = this.dwellNodes.length - 1; i >= 0; i--) {
        const n = this.dwellNodes[i];
        const isNear = this.ptr.inside && Math.hypot(n.x - this.ptr.x, n.y - this.ptr.y) < 42 && this.ptr.speed < 42;
        if (!isNear) { n.age += dt; n.heat = Math.max(0, n.heat - dt * 0.24); }
        if (n.heat <= 0.005 && n.age > 0.5) this.dwellNodes.splice(i, 1);
      }
    }

    // 2. KEYBOARD MATRIX update
    if (this.mode === 'keyboard') {
      for (let i = this.keyEvents.length - 1; i >= 0; i--) {
        this.keyEvents[i].age += dt;
        if (this.keyEvents[i].age >= life) this.keyEvents.splice(i, 1);
      }
    }

    // 3. ACOUSTIC FFT (Mic + Silent Simulator) update
    if (this.mode === 'mic') {
      this.micPhase += dt * 2.2;
      if (this.micActive && this.micAnalyser) {
        const raw = new Uint8Array(this.micAnalyser.frequencyBinCount);
        this.micAnalyser.getByteFrequencyData(raw);
        const sr = (this.micCtx && this.micCtx.sampleRate) || 48000;
        const binHz = sr / this.micAnalyser.fftSize;
        let sum = 0, maxVal = 0, maxBin = 0;
        const loBin = Math.max(1, Math.floor(70 / binHz));
        const hiBin = Math.min(raw.length - 1, Math.ceil(3600 / binHz));
        for (let b = loBin; b <= hiBin; b++) {
          if (raw[b] > maxVal) { maxVal = raw[b]; maxBin = b; }
        }
        this.micPeakHz = maxVal > 28 ? Math.round(maxBin * binHz) : 0;
        // 16 log-spaced perceptual bands covering 80Hz..3600Hz (captures full vocal fundamental + overtones!)
        for (let i = 0; i < 16; i++) {
          const f0 = 80 * Math.pow(45, i / 16);
          const f1 = 80 * Math.pow(45, (i + 1) / 16);
          const b0 = Math.max(1, Math.floor(f0 / binHz));
          const b1 = Math.min(raw.length - 1, Math.max(b0, Math.ceil(f1 / binHz)));
          let pk = 0;
          for (let b = b0; b <= b1; b++) if (raw[b] > pk) pk = raw[b];
          const norm = Core.clamp((pk / 255 - this.micNoiseFloor) * this.micGain, 0, 1);
          this.micBins[i] = Core.lerp(this.micBins[i], norm, 0.38);
          sum += this.micBins[i];
        }
        this.micPrevEnv = this.micEnv;
        this.micEnv = sum / 16;
        const now = this.studio.elapsed;
        const isSharp = (this.micEnv - this.micPrevEnv > 0.065) && this.micEnv > 0.11 && (now - this.lastMicOnset > 0.28);
        const isHum = this.micEnv > 0.20 && (now - this.lastMicOnset > 1.15);
        if (isSharp || isHum) {
          this.lastMicOnset = now;
          const pitchNorm = Core.clamp(Math.log2(Math.max(80, this.micPeakHz || 220) / 80) / 5.2, 0.08, 0.92);
          const wx = fr.x + fr.w * (0.16 + pitchNorm * 0.68);
          const wy = fr.y + fr.h * (0.28 + (((this.micWaveNodes.length * 37) % 44) / 100));
          this.micWaveNodes.push({ x: wx, y: wy, age: 0, k: 0.085 + pitchNorm * 0.055, fired2: true });
          if (this.micWaveNodes.length > 6) this.micWaveNodes.shift();
          if (this.studio.style !== 'fourier' && this.studio.style !== 'wave') {
            const amp = 35 + this.micEnv * 95;
            const pts = Array.from({ length: 16 }, (_, j) => {
              const f = j / 15;
              return { x: fr.x + fr.w * (0.16 + 0.68 * f), y: wy + Math.sin(f * Math.PI * (2 + pitchNorm * 3)) * amp * 0.55 };
            });
            this.spawnAutoStroke(pts);
          }
        }
        const fill = document.getElementById('mic-meter-fill');
        const hzEl = document.getElementById('mic-hz-readout');
        if (fill) fill.style.width = `${Math.round(Math.min(1, this.micEnv * 1.45) * 100)}%`;
        if (hzEl) hzEl.textContent = this.micPeakHz ? `${this.micPeakHz} Hz` : '静默';
      } else if (this.micSim.type !== 'none') {
        this.micSim.t += dt;
        const st = this.micSim.t, dur = this.micSim.dur;
        const env = st < dur ? Math.sin(Core.clamp(st / dur, 0, 1) * Math.PI) : 0;
        this.micEnv = env;
        for (let i = 0; i < 16; i++) {
          let target = 0;
          if (this.micSim.type === 'hum') target = env * (i === 0 ? 0.92 : (i === 1 ? 0.42 : (i === 2 ? 0.24 : (i === 4 ? 0.14 : 0.03))));
          else if (this.micSim.type === 'bell') target = env * Math.exp(-st * 0.35 * (1 + i * 0.35)) * ([0.88,0.12,0.56,0.08,0.34,0.28,0.05,0.18][i % 8] || 0.04);
          else if (this.micSim.type === 'breath') target = env * (0.5 + 0.5 * Math.sin(st * 1.4 - i * 0.3)) * Math.exp(-i * 0.28);
          else if (this.micSim.type === 'doubleTap') target = (Math.exp(-st * 2.2) + Math.exp(-Math.max(0, st - 0.55) * 2.2) * (st >= 0.55 ? 1 : 0)) * (0.7 / (1 + i * 0.4));
          this.micBins[i] = Core.lerp(this.micBins[i], target, 0.28);
        }
        if (this.micSim.type === 'doubleTap' && st >= 0.55 && this.micWaveNodes.length && !this.micWaveNodes[this.micWaveNodes.length - 1].fired2) {
          this.micWaveNodes[this.micWaveNodes.length - 1].fired2 = true;
          this.micWaveNodes.push({ x: fr.x + fr.w * 0.64, y: fr.y + fr.h * 0.46, age: 0, k: 0.11, fired2: true });
        }
        if (st >= dur) { this.micSim.type = 'none'; this.micBins.fill(0); this.micEnv = 0; }
      }
      for (let i = this.micWaveNodes.length - 1; i >= 0; i--) {
        this.micWaveNodes[i].age += dt;
        if (this.micWaveNodes[i].age >= life) this.micWaveNodes.splice(i, 1);
      }
    }

    // 4. SPATIAL POSE & PROXIMITY update
    if (this.mode === 'pose') {
      if (this.camActive && this.camVideo && this.camVideo.readyState >= 2) {
        this.camCtx.drawImage(this.camVideo, 0, 0, 64, 48);
        const cur = this.camCtx.getImageData(0, 0, 64, 48).data;
        if (this.camPrev) {
          let sumM = 0, sx = 0, sy = 0, lSum = 0, lx = 0, rSum = 0, rx = 0;
          for (let y = 0; y < 48; y++) {
            for (let x = 0; x < 64; x++) {
              const idx = (y * 64 + x) * 4;
              const d = Math.abs(cur[idx] - this.camPrev[idx]) + Math.abs(cur[idx + 1] - this.camPrev[idx + 1]);
              if (d > 26) {
                const mx = 63 - x; // mirrored selfie coordinates
                sumM += d; sx += mx * d; sy += y * d;
                if (mx < 32) { lSum += d; lx += mx * d; } else { rSum += d; rx += mx * d; }
              }
            }
          }
          if (sumM > 400) {
            this.pose.tiltX = Core.lerp(this.pose.tiltX, ((sx / sumM) / 63) * 2 - 1, 0.25);
            this.pose.tiltY = Core.lerp(this.pose.tiltY, ((sy / sumM) / 47) * 2 - 1, 0.25);
            if (lSum > 180 && rSum > 180) {
              const distNorm = Math.abs((rx / rSum) - (lx / lSum)) / 63;
              this.pose.handDist = Core.lerp(this.pose.handDist, Core.clamp(distNorm * 1.4, 0.12, 0.92), 0.22);
            }
            this.pose.active = true; this.pose.idleSec = 0;
          }
        }
        this.camPrev = new Uint8ClampedArray(cur);
      }
      this.pose.idleSec += dt;
      this.pose.velX = (this.pose.tiltX - this.pose.prevTiltX) / Math.max(0.008, dt);
      this.pose.velY = (this.pose.tiltY - this.pose.prevTiltY) / Math.max(0.008, dt);
      this.pose.prevTiltX = this.pose.tiltX;
      this.pose.prevTiltY = this.pose.tiltY;
      this.poseHist.push({ tx: this.pose.tiltX, ty: this.pose.tiltY, hd: this.pose.handDist });
      if (this.poseHist.length > 16) this.poseHist.shift();
      if (this.pose.idleSec > life) this.pose.active = false;
    }

    // 5. SCROLL / SLIT-SCAN TIME-FLOW update
    if (this.mode === 'scroll') {
      this.scrollTickAccum += dt;
      while (this.scrollTickAccum >= 0.025) {
        this.scrollTickAccum -= 0.025;
        for (let i = this.scrollHist.length - 1; i > 0; i--) this.scrollHist[i] = this.scrollHist[i - 1];
        this.scrollHist[0] = this.scrollVel;
      }
      this.scrollVel *= Math.exp(-dt * 2.8);
      this.scrollEnergy = Math.max(0, this.scrollEnergy - dt * 0.22);
      for (let i = this.scrollDiscs.length - 1; i >= 0; i--) {
        const d = this.scrollDiscs[i];
        d.age += dt;
        d.x += d.dir * Math.exp(-d.age * 1.1) * 145 * dt;
        if (d.age >= life * 0.72) this.scrollDiscs.splice(i, 1);
      }
    }
  }

  render(ctx, fr) {
    if (this.mode === 'draw') return;
    if (this.mode === 'dwell') this.renderDwell(ctx, fr);
    else if (this.mode === 'keyboard') this.renderKeyboard(ctx, fr);
    else if (this.mode === 'mic') this.renderMic(ctx, fr);
    else if (this.mode === 'pose') this.renderPose(ctx, fr);
    else if (this.mode === 'scroll') this.renderScroll(ctx, fr);
  }

  renderDwell(ctx, fr) {
    const p = this.studio.params, st = this.studio.style;
    if (st === 'lenses' && this.inertiaBuoys.length && this.ptr.inside) {
      // Zero-click Velocity-Inertia Refractive Lenses!
      const per = Math.max(10, p.lensPeriod), cx0 = this.ptr.x, cy0 = this.ptr.y, rad = p.reach * 1.25;
      ctx.save(); ctx.beginPath(); ctx.arc(cx0, cy0, rad, 0, Math.PI * 2); ctx.clip();
      ctx.strokeStyle = 'rgba(225,222,216,0.46)'; ctx.lineWidth = 1.05; ctx.beginPath();
      for (let x = cx0 - rad; x <= cx0 + rad; x += per) { ctx.moveTo(x, cy0 - rad); ctx.lineTo(x, cy0 + rad); }
      ctx.stroke(); ctx.restore();
      const prev = ctx.globalCompositeOperation;
      for (const b of this.inertiaBuoys) {
        const pR = b.hist[b.hist.length - 1] || b;
        const rawB = b.hist[Math.max(0, b.hist.length - 6)] || b;
        const dx = rawB.x - pR.x, dy = rawB.y - pR.y, rawSep = Math.hypot(dx, dy);
        const cap = rawSep > 4.2 ? (4.2 / rawSep) : 1;
        const pB = { x: pR.x + dx * cap, y: pR.y + dy * cap };
        const pG = { x: (pR.x + pB.x) * 0.5, y: (pR.y + pB.y) * 0.5 };
        ctx.globalCompositeOperation = prev; ctx.fillStyle = '#131315';
        ctx.beginPath(); ctx.arc(pG.x, pG.y, b.r, 0, Math.PI * 2); ctx.fill();
        const sep = Math.hypot(pR.x - pB.x, pR.y - pB.y);
        const drawPass = (px, py, col) => {
          ctx.save(); ctx.beginPath(); ctx.arc(px, py, b.r, 0, Math.PI * 2); ctx.clip();
          ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.beginPath();
          const rp = per * 1.22, base = Math.floor((px - b.r) / rp) * rp + p.lensPhase * rp;
          for (let x = base - rp; x <= px + b.r + rp; x += rp) { ctx.moveTo(x, py - b.r); ctx.lineTo(x, py + b.r); }
          ctx.stroke(); ctx.restore();
          ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(px, py, b.r, 0, Math.PI * 2); ctx.stroke();
        };
        if (sep < 0.15) drawPass(pR.x, pR.y, 'rgba(255,255,255,0.88)');
        else { ctx.globalCompositeOperation = 'lighter'; drawPass(pR.x, pR.y, 'rgba(255,0,0,0.88)'); drawPass(pG.x, pG.y, 'rgba(0,255,0,0.88)'); drawPass(pB.x, pB.y, 'rgba(0,0,255,0.88)'); }
      }
      ctx.globalCompositeOperation = prev;
      return;
    }
    if (!this.dwellNodes.length) return;
    // Attention-Entropy Dwell Quadtree (dwell time ∫dt drives recursive 2^k subdivision!)
    const baseS = Math.max(58, Math.round(p.pitch * 2.3)), maxD = Math.max(1, Math.min(4, Math.round(p.quadDepth)));
    const cols = Math.floor(fr.w / baseS), rows = Math.floor(fr.h / baseS);
    const ox = fr.x + (fr.w - cols * baseS) * 0.5, oy = fr.y + (fr.h - rows * baseS) * 0.5;
    const prev = ctx.globalCompositeOperation;
    const heatAt = (x, y) => {
      let best = 0;
      for (const n of this.dwellNodes) {
        const d = Math.hypot(x - n.x, y - n.y);
        const h = n.heat * Math.exp(-(d * d) / (2 * Math.pow(p.reach * 0.78, 2)));
        if (h > best) best = h;
      }
      return best;
    };
    const drawCell = (x, y, s, depth) => {
      const cx = x + s * 0.5, cy = y + s * 0.5, h = heatAt(cx, cy);
      if (h < 0.08) return;
      if (depth < maxD && s >= 20 && h > 0.24 + depth * 0.19) {
        const hs = s * 0.5; drawCell(x, y, hs, depth + 1); drawCell(x + hs, y, hs, depth + 1); drawCell(x, y + hs, hs, depth + 1); drawCell(x + hs, y + hs, hs, depth + 1);
      } else {
        const fold = Math.cos(Math.min(1, h * 1.45) * Math.PI);
        const shift = Math.min(3.0, Math.abs(Math.sin(h * Math.PI)) * 3.0 * p.rgbLag);
        const hs = s * 0.45;
        const box = (sc, col) => { ctx.save(); ctx.translate(cx, cy); ctx.scale(Math.abs(sc) < 0.04 ? 0.04 : sc, 1); ctx.strokeStyle = col; ctx.lineWidth = 0.95; ctx.strokeRect(-hs, -hs, hs * 2, hs * 2); ctx.restore(); };
        if (shift < 0.12) { ctx.globalCompositeOperation = prev; box(fold, `rgba(255,255,255,${(h * 0.92).toFixed(3)})`); }
        else { ctx.globalCompositeOperation = 'lighter'; box(fold, `rgba(255,0,0,${(h * 0.90).toFixed(3)})`); box(fold + shift * 0.025, `rgba(0,255,0,${(h * 0.90).toFixed(3)})`); box(fold + shift * 0.05, `rgba(0,0,255,${(h * 0.90).toFixed(3)})`); }
      }
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) drawCell(ox + c * baseS, oy + r * baseS, baseS, 0);
    ctx.globalCompositeOperation = prev;
  }

  renderKeyboard(ctx, fr) {
    if (!this.keyEvents.length) return;
    const p = this.studio.params, life = p.life, st = this.studio.style;
    const prev = ctx.globalCompositeOperation;

    // 1. Keyboard x Optics (Bitcrusher): Multi-key concurrency controls block quantization!
    if (st === 'optics') {
      for (const ev of this.keyEvents) {
        const a = Math.max(0, 1 - Core.easeInOutSine(Core.clamp((ev.age - life * 0.45) / (life * 0.55), 0, 1)));
        if (a <= 0.01) continue;
        const u = MathEase.smoother(ev.age / 2.4);
        const r = (18 + (ev.code % 14)) * (0.4 + 0.6 * Core.easeOutCubic(ev.age / 0.45));
        const dx = (1 - u) * 3.2 * p.rgbLag;
        const bs = Math.min(16, 4 + ev.concurrency * 4);
        if (ev.age < 1.8) Core.drawBitcrushedDisc(ctx, ev.x, ev.y - u * 44, r, bs, dx, 0, a * 0.94);
        else Core.drawOpticalDisc(ctx, ev.x, ev.y - u * 44, r, dx, 0, a * 0.94);
      }
      return;
    }

    // 2. Keyboard x Truchet: 8-bit ASCII binary code flips 4x2 quarter-arc circuit patch!
    if (st === 'truchet') {
      const sz = Math.max(26, Math.round(p.pitch * 0.96));
      const drawArcTile = (cx, cy, ang, col) => {
        const hs = sz * 0.5;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
        ctx.strokeStyle = col; ctx.lineWidth = 1.05; ctx.beginPath();
        for (const r of [hs - 2.4, hs + 2.4]) {
          ctx.moveTo(-hs + r, -hs); ctx.arc(-hs, -hs, r, 0, Math.PI * 0.5);
          ctx.moveTo(hs - r, hs); ctx.arc(hs, hs, r, Math.PI, Math.PI * 1.5);
        }
        ctx.stroke(); ctx.restore();
      };
      for (const ev of this.keyEvents) {
        const a = Core.easeOutCubic(ev.age / 0.28) * Math.max(0, 1 - Core.easeInOutSine(Core.clamp((ev.age - life * 0.52) / (life * 0.48), 0, 1)));
        if (a <= 0.01) continue;
        const uR = MathEase.smoother(ev.age / 1.4), uG = MathEase.smoother(Math.max(0, ev.age - 0.055 * p.rgbLag) / 1.4), uB = MathEase.smoother(Math.max(0, ev.age - 0.11 * p.rgbLag) / 1.4);
        const sep = Math.abs(uR - uB);
        for (let bit = 0; bit < 8; bit++) {
          const bVal = (ev.code >> bit) & 1;
          const cx = ev.x + ((bit % 4) - 1.5) * sz, cy = ev.y + (Math.floor(bit / 4) - 0.5) * sz;
          const base = bVal ? Math.PI * 0.5 : 0;
          const dAng = ev.rotDir * Math.PI * 0.5;
          if (sep < 0.02) { ctx.globalCompositeOperation = prev; drawArcTile(cx, cy, base + dAng * uR, `rgba(255,255,255,${(a * 0.88).toFixed(3)})`); }
          else { ctx.globalCompositeOperation = 'lighter'; drawArcTile(cx, cy, base + dAng * uR, `rgba(255,0,0,${(a * 0.88).toFixed(3)})`); drawArcTile(cx, cy, base + dAng * uG, `rgba(0,255,0,${(a * 0.88).toFixed(3)})`); drawArcTile(cx, cy, base + dAng * uB, `rgba(0,0,255,${(a * 0.88).toFixed(3)})`); }
        }
      }
      ctx.globalCompositeOperation = prev;
      return;
    }

    // 3. Keyboard x Hilbert (Default Keyboard Matrix Circuit): QWERTY key blocks + 90° orthogonal bus routing!
    ctx.strokeStyle = 'rgba(218,215,208,0.22)'; ctx.lineWidth = 0.85; ctx.beginPath();
    for (let i = 1; i < this.keyEvents.length; i++) {
      const a = this.keyEvents[i - 1], b = this.keyEvents[i];
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, a.y); ctx.lineTo(b.x, b.y); // strict 90° Manhattan bus!
    }
    ctx.stroke();
    for (const ev of this.keyEvents) {
      const a = Core.easeOutCubic(ev.age / 0.25) * Math.max(0, 1 - Core.easeInOutSine(Core.clamp((ev.age - life * 0.54) / (life * 0.46), 0, 1)));
      if (a <= 0.01) continue;
      const bs = 64, nFin = 1 << Math.min(3, ev.order), cnt = nFin * nFin;
      const uR = MathEase.smoother(ev.age / 1.6), uB = MathEase.smoother(Math.max(0, ev.age - 0.12 * p.rgbLag) / 1.6);
      const drawBlock = (u, col) => {
        ctx.strokeStyle = col; ctx.lineWidth = 0.95; ctx.beginPath();
        for (let i = 0; i < cnt; i++) {
          const [fx, fy] = hilbertD2XY(nFin, i), [cx, cy] = hilbertD2XY(2, i >> Math.max(2, (Math.min(3, ev.order) - 1) * 2));
          const px = ev.x + (Core.lerp((cx + 0.5) / 2, (fx + 0.5) / nFin, u) - 0.5) * bs;
          const py = ev.y + (Core.lerp((cy + 0.5) / 2, (fy + 0.5) / nFin, u) - 0.5) * bs;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };
      if (Math.abs(uR - uB) < 0.02) { ctx.globalCompositeOperation = prev; drawBlock(uR, `rgba(255,255,255,${(a * 0.88).toFixed(3)})`); }
      else { ctx.globalCompositeOperation = 'lighter'; drawBlock(uR, `rgba(255,0,0,${(a * 0.88).toFixed(3)})`); drawBlock(MathEase.smoother(Math.max(0, ev.age - 0.06 * p.rgbLag) / 1.6), `rgba(0,255,0,${(a * 0.88).toFixed(3)})`); drawBlock(uB, `rgba(0,0,255,${(a * 0.88).toFixed(3)})`); }
    }
    ctx.globalCompositeOperation = prev;
  }

  renderMic(ctx, fr) {
    const p = this.studio.params, st = this.studio.style;
    const prev = ctx.globalCompositeOperation;
    // 1. Acoustic Chladni Wave Interference (driven by real mic onset or doubleTap / bell simulator!)
    if (st === 'wave' && this.micWaveNodes.length) {
      const step = 10, cols = Math.floor(fr.w / step) + 1, rows = Math.floor(fr.h / step) + 1;
      const n = cols * rows, fR = new Float32Array(n), fG = new Float32Array(n), fB = new Float32Array(n), wM = new Float32Array(n);
      const life = p.life;
      for (const nd of this.micWaveNodes) {
        const a = Core.easeOutCubic(nd.age / 0.45) * Math.max(0, 1 - Core.easeInOutSine(Core.clamp((nd.age - life * 0.5) / (life * 0.5), 0, 1)));
        if (a <= 0.01) continue;
        const reach = Core.lerp(40, Math.min(fr.w, fr.h) * 0.48, Core.easeOutCubic(nd.age / 1.8));
        const inv2s2 = 0.5 / Math.max(400, (reach * 0.52) ** 2);
        const phR = 5.2 * MathEase.smoother(nd.age / 3.4), phG = 5.2 * MathEase.smoother(Math.max(0, nd.age - 0.05 * p.rgbLag) / 3.4), phB = 5.2 * MathEase.smoother(Math.max(0, nd.age - 0.10 * p.rgbLag) / 3.4);
        for (let r = 0; r < rows; r++) {
          const py = fr.y + r * step, ro = r * cols;
          for (let c = 0; c < cols; c++) {
            const d = Math.hypot((fr.x + c * step) - nd.x, py - nd.y);
            const env = Math.exp(-d * d * inv2s2) * a;
            if (env < 0.03) continue;
            const idx = ro + c, kr = nd.k * d;
            wM[idx] += env;
            fR[idx] += env * Math.cos(kr - phR); fG[idx] += env * Math.cos(kr - phG); fB[idx] += env * Math.cos(kr - phB);
          }
        }
      }
      const trace = (fld, col) => {
        ctx.strokeStyle = col; ctx.lineWidth = 1.0; ctx.beginPath();
        for (let r = 0; r < rows - 1; r++) {
          const r0 = r * cols, r1 = r0 + cols, cy = fr.y + r * step;
          for (let c = 0; c < cols - 1; c++) {
            if (wM[r0 + c] < 0.12) continue;
            const v0 = fld[r0 + c], v1 = fld[r0 + c + 1], v2 = fld[r1 + c + 1], v3 = fld[r1 + c];
            const b0 = v0 >= 0 ? 1 : 0, b1 = v1 >= 0 ? 1 : 0, b2 = v2 >= 0 ? 1 : 0, b3 = v3 >= 0 ? 1 : 0;
            const m = b0 | (b1 << 1) | (b2 << 2) | (b3 << 3);
            if (m === 0 || m === 15) continue;
            const cx = fr.x + c * step, pts = [];
            if (b0 !== b1) pts.push([cx + (v0 / (v0 - v1)) * step, cy]);
            if (b1 !== b2) pts.push([cx + step, cy + (v1 / (v1 - v2)) * step]);
            if (b2 !== b3) pts.push([cx + (v3 / (v3 - v2)) * step, cy + step]);
            if (b3 !== b0) pts.push([cx, cy + (v0 / (v0 - v3)) * step]);
            if (pts.length >= 2) { ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); }
          }
        }
        ctx.stroke();
      };
      ctx.globalCompositeOperation = 'lighter';
      trace(fR, 'rgba(255,0,0,0.85)'); trace(fG, 'rgba(0,255,0,0.85)'); trace(fB, 'rgba(0,0,255,0.85)');
      ctx.globalCompositeOperation = prev;
      return;
    }

    // 2. Acoustic Harmonic Fourier Epicycles (live FFT bins -> auto-framed nested harmonic clockwork!)
    if (this.micEnv <= 0.01) return;
    const cx0 = fr.x + fr.w * 0.5, cy0 = fr.y + fr.h * 0.5;
    const maxR = Math.min(fr.w, fr.h) * 0.22, maxSpan = Math.min(fr.w, fr.h) * 0.42;
    const rawAmps = [];
    let ampSum = 0;
    for (let i = 0; i < 12; i++) {
      const a = this.micBins[i] * maxR * (1 / (1 + i * 0.30));
      rawAmps.push(a); ampSum += a;
    }
    const fit = ampSum > maxSpan ? (maxSpan / ampSum) : 1.0;
    const drawSpecRig = (ph, colRing, colTrace) => {
      let x = cx0, y = cy0;
      ctx.strokeStyle = colRing; ctx.lineWidth = 0.85; ctx.beginPath();
      const armPts = [{ x, y }];
      for (let i = 0; i < 12; i++) {
        const amp = rawAmps[i] * fit;
        if (amp < 1.5) continue;
        ctx.moveTo(x + amp, y); ctx.arc(x, y, amp, 0, Math.PI * 2);
        const freq = (i % 2 === 0 ? 1 : -1) * (i + 1);
        x += amp * Math.cos(freq * ph + i * 0.7); y += amp * Math.sin(freq * ph + i * 0.7);
        armPts.push({ x, y });
      }
      ctx.stroke();
      ctx.strokeStyle = colTrace; ctx.lineWidth = 1.05; ctx.beginPath();
      for (let i = 0; i < armPts.length; i++) if (i === 0) ctx.moveTo(armPts[i].x, armPts[i].y); else ctx.lineTo(armPts[i].x, armPts[i].y);
      ctx.stroke();
      // Live timbre Lissajous curve swept by current FFT harmonic spectrum
      ctx.strokeStyle = colTrace; ctx.lineWidth = 1.25; ctx.beginPath();
      for (let s = 0; s <= 120; s++) {
        const th = ph - (s / 120) * Math.PI * 1.85;
        let px = cx0, py = cy0;
        for (let i = 0; i < 12; i++) {
          const amp = rawAmps[i] * fit;
          const freq = (i % 2 === 0 ? 1 : -1) * (i + 1);
          px += amp * Math.cos(freq * th + i * 0.7); py += amp * Math.sin(freq * th + i * 0.7);
        }
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };
    const dPh = 0.032 * p.rgbLag;
    ctx.globalCompositeOperation = 'lighter';
    drawSpecRig(this.micPhase, 'rgba(255,0,0,0.45)', 'rgba(255,0,0,0.88)');
    drawSpecRig(this.micPhase - dPh, 'rgba(0,255,0,0.45)', 'rgba(0,255,0,0.88)');
    drawSpecRig(this.micPhase - dPh * 2, 'rgba(0,0,255,0.45)', 'rgba(0,0,255,0.88)');
    ctx.globalCompositeOperation = prev;
  }

  renderPose(ctx, fr) {
    if (!this.pose.active) return;
    const p = this.studio.params, st = this.studio.style, life = p.life;
    const fade = this.pose.idleSec < life * 0.65 ? 1.0 : Math.max(0, 1 - Core.easeInOutSine((this.pose.idleSec - life * 0.65) / (life * 0.35)));
    if (fade <= 0.01) return;
    const hLen = this.poseHist.length;
    const sR = this.poseHist[hLen - 1] || this.pose;
    const sG = this.poseHist[Math.max(0, hLen - 5)] || sR;
    const sB = this.poseHist[Math.max(0, hLen - 9)] || sR;
    const prev = ctx.globalCompositeOperation;
    const cx0 = fr.x + fr.w * 0.5, cy0 = fr.y + fr.h * 0.5;

    // 1. Pose x Molecules: Dual-Hand Proximity Magnetic Bonding (D < 2.8*R -> G1 Peanut Capsule!)
    if (st === 'molecules') {
      const span = Math.min(fr.w, fr.h) * 0.36;
      const R = 30;
      const buildPair = (ps) => {
        const halfD = span * ps.hd * 0.5 + 24;
        const oy = ps.ty * span * 0.35, ox = ps.tx * span * 0.25;
        return { ax: cx0 + ox - halfD, ay: cy0 + oy, bx: cx0 + ox + halfD, by: cy0 + oy, D: halfD * 2 };
      };
      const pR = buildPair(sR), rawB = buildPair(sB);
      const dxa = rawB.ax - pR.ax, dya = rawB.ay - pR.ay, dxb = rawB.bx - pR.bx, dyb = rawB.by - pR.by;
      const maxM = Math.max(Math.hypot(dxa, dya), Math.hypot(dxb, dyb));
      const cM = maxM > 4.4 ? (4.4 / maxM) : 1;
      const pB = { ax: pR.ax + dxa * cM, ay: pR.ay + dya * cM, bx: pR.bx + dxb * cM, by: pR.by + dyb * cM, D: Core.lerp(pR.D, rawB.D, cM) };
      const pG = { ax: (pR.ax + pB.ax) * 0.5, ay: (pR.ay + pB.ay) * 0.5, bx: (pR.bx + pB.bx) * 0.5, by: (pR.by + pB.by) * 0.5, D: (pR.D + pB.D) * 0.5 };
      const bondLimit = R * 4.4;
      const drawMolState = (pr, col) => {
        ctx.strokeStyle = col; ctx.lineWidth = 1.1;
        if (pr.D < bondLimit) {
          Core.traceMoleculeCapsule(ctx, pr.ax, pr.ay, pr.bx, pr.by, R, p.molFillet);
          ctx.stroke();
          // Transit droplet automatically glides across waist when bonded!
          const u = 0.5 + 0.42 * Math.sin(this.studio.elapsed * 2.2);
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(Core.lerp(pr.ax, pr.bx, u), Core.lerp(pr.ay, pr.by, u), R * 0.44, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.beginPath(); ctx.arc(pr.ax, pr.ay, R, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(pr.bx, pr.by, R, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(pr.ax, pr.ay, R * 0.48, 0, Math.PI * 2); ctx.arc(pr.bx, pr.by, R * 0.48, 0, Math.PI * 2); ctx.fill();
        }
      };
      const sep = Math.abs(pR.ax - pB.ax) + Math.abs(pR.ay - pB.ay);
      if (sep < 0.25) drawMolState(pR, `rgba(255,255,255,${(fade * 0.90).toFixed(3)})`);
      else { ctx.globalCompositeOperation = 'lighter'; drawMolState(pR, `rgba(255,0,0,${(fade * 0.90).toFixed(3)})`); drawMolState(pG, `rgba(0,255,0,${(fade * 0.90).toFixed(3)})`); drawMolState(pB, `rgba(0,0,255,${(fade * 0.90).toFixed(3)})`); }
      ctx.globalCompositeOperation = prev;
      return;
    }

    // 2. Pose x Voronoi: Live Spatial Territoriality Crystal!
    if (st === 'voronoi') {
      const makeSites = (ps) => {
        const res = [];
        const span = Math.min(fr.w, fr.h) * 0.34;
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2 + ps.tx * 0.4;
          const rad = span * (0.45 + 0.45 * ps.hd) * (i % 2 === 0 ? 1.0 : 0.62);
          res.push({ x: cx0 + Math.cos(ang) * rad, y: cy0 + Math.sin(ang) * rad });
        }
        res.push({ x: cx0 + ps.tx * span * 0.65, y: cy0 + ps.ty * span * 0.65 });
        return res;
      };
      const drawVor = (ps, col) => {
        const cur = makeSites(ps), cellR = 115;
        ctx.strokeStyle = col; ctx.lineWidth = 0.95; ctx.beginPath();
        for (let i = 0; i < cur.length; i++) {
          const ci = cur[i]; let poly = [];
          for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; poly.push({ x: ci.x + Math.cos(a) * cellR, y: ci.y + Math.sin(a) * cellR, id: -1 }); }
          for (let j = 0; j < cur.length; j++) if (i !== j) { poly = clipVoronoiPoly(poly, ci.x, ci.y, cur[j].x, cur[j].y, j); if (poly.length < 3) break; }
          if (poly.length >= 3) { ctx.moveTo(poly[0].x, poly[0].y); for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k].x, poly[k].y); ctx.closePath(); }
        }
        ctx.stroke();
      };
      const sep = Math.hypot(sR.tx - sB.tx, sR.ty - sB.ty) + Math.abs(sR.hd - sB.hd);
      if (sep < 0.004) drawVor(sR, `rgba(255,255,255,${(fade * 0.88).toFixed(3)})`);
      else { ctx.globalCompositeOperation = 'lighter'; drawVor(sR, `rgba(255,0,0,${(fade * 0.88).toFixed(3)})`); drawVor(sG, `rgba(0,255,0,${(fade * 0.88).toFixed(3)})`); drawVor(sB, `rgba(0,0,255,${(fade * 0.88).toFixed(3)})`); }
      ctx.globalCompositeOperation = prev;
      return;
    }

    // 3. Pose x Cube Wave (Default Spatial Relief Parallax — 100% Zero Perspective!)
    const pitch = Math.max(38, p.pitch * 1.25), cols = 7, rows = 7;
    const gx0 = cx0 - (cols * pitch) * 0.5, gy0 = cy0 - (rows * pitch) * 0.5;
    const extMax = p.cubeExtrude * 1.25;
    const sep = Math.hypot(sR.tx - sB.tx, sR.ty - sB.ty) * extMax;
    const drawParallax = (ps, col) => {
      ctx.strokeStyle = col; ctx.lineWidth = 1.0; ctx.beginPath();
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const bx = gx0 + (c + 0.5) * pitch, by = gy0 + (r + 0.5) * pitch;
        const pop = ((c * 13 + r * 29) % 5) < 2;
        if (pop) Core.traceParallelCube(ctx, bx, by, pitch, ps.tx * extMax, ps.ty * extMax);
        else ctx.rect(bx - pitch * 0.5, by - pitch * 0.5, pitch, pitch);
      }
      ctx.stroke();
    };
    if (sep < 0.25) drawParallax(sR, `rgba(255,255,255,${(fade * 0.86).toFixed(3)})`);
    else { ctx.globalCompositeOperation = 'lighter'; drawParallax(sR, `rgba(255,0,0,${(fade * 0.86).toFixed(3)})`); drawParallax(sG, `rgba(0,255,0,${(fade * 0.86).toFixed(3)})`); drawParallax(sB, `rgba(0,0,255,${(fade * 0.86).toFixed(3)})`); }
    ctx.globalCompositeOperation = prev;
  }

  renderScroll(ctx, fr) {
    const p = this.studio.params, st = this.studio.style, life = p.life;
    const prev = ctx.globalCompositeOperation;
    // 1. Scroll x Optics (Bitcrusher): Mechanical Wheel Detent Quantization!
    if (st === 'optics' && this.scrollDiscs.length) {
      for (const d of this.scrollDiscs) {
        const a = Math.max(0, 1 - Core.easeInOutSine(Core.clamp((d.age - life * 0.35) / (life * 0.37), 0, 1)));
        if (a <= 0.01) continue;
        const vel = Math.exp(-d.age * 1.1);
        const dx = vel * 3.4 * p.rgbLag;
        if (d.age < 1.9) Core.drawBitcrushedDisc(ctx, d.x, d.y, d.r, d.bs, dx, 0, a * 0.94);
        else Core.drawOpticalDisc(ctx, d.x, d.y, d.r, dx, 0, a * 0.94);
      }
      return;
    }

    // 2. Scroll x Slit-Scan (Default): Rolling 1D Time-History H[t - k*Δt] Silk Ribbons!
    if (this.scrollEnergy <= 0.008) return;
    const N = Math.max(8, Math.min(24, Math.round(p.slitCount)));
    const a = Core.clamp(this.scrollEnergy * 1.35, 0, 1);
    const spanY = fr.h * 0.62, yStart = fr.y + (fr.h - spanY) * 0.5;
    const drawTimeRibbons = (lagIdx, rgb) => {
      ctx.lineWidth = 0.95;
      for (let k = 0; k < N; k++) {
        const fRow = k / Math.max(1, N - 1);
        const baseY = yStart + fRow * spanY;
        const hIdx = Math.min(this.scrollHist.length - 1, Math.round(fRow * 42) + lagIdx);
        const amp = this.scrollHist[hIdx] * (p.slitAmp * 1.45);
        const rowA = a * (0.90 - 0.45 * Math.abs(fRow - 0.5) * 2);
        ctx.strokeStyle = `rgba(${rgb},${rowA.toFixed(3)})`;
        ctx.beginPath();
        for (let s = 0; s <= 48; s++) {
          const u = s / 48;
          const px = fr.x + fr.w * (0.10 + 0.80 * u);
          const py = baseY + amp * Math.sin(u * Math.PI) * Math.sin(u * Math.PI * 3.0 + fRow * 3.2);
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    };
    const sep = Math.abs(this.scrollHist[0] - this.scrollHist[4]) + Math.abs(this.scrollVel);
    if (sep < 0.08) {
      drawTimeRibbons(0, '255,255,255');
    } else {
      ctx.globalCompositeOperation = 'lighter';
      drawTimeRibbons(0, '255,0,0');
      drawTimeRibbons(1, '0,255,0');
      drawTimeRibbons(2, '0,0,255');
      ctx.globalCompositeOperation = prev;
    }
  }

  activeCount() {
    return this.dwellNodes.length + this.keyEvents.length + this.micWaveNodes.length +
           this.scrollDiscs.length + (this.micEnv > 0.02 ? 1 : 0) + (this.pose.active ? 1 : 0) + (this.scrollEnergy > 0.02 ? 1 : 0);
  }
}

window.MODE_META = MODE_META;
window.InteractionEngine = InteractionEngine;
