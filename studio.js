// M:PY v3 Pure-Visual Spectrum-Dark Studio Controller + Collapsible Live Parameter Drawer (Zero Audio)
const PARAM_DEFS = {
  global: [
    { key: 'life',      label: '留存时长 Life',   min: 3.0, max: 16.0, step: 0.2, unit: 's' },
    { key: 'reach',     label: '扩散半径 Reach',  min: 35,  max: 160,  step: 2,   unit: 'px' },
    { key: 'pitch',     label: '网格间距 Pitch',  min: 22,  max: 58,   step: 2,   unit: 'px' },
    { key: 'rgbLag',    label: 'RGB 时差倍率',    min: 0.0, max: 2.5,  step: 0.05, unit: '×' },
    { key: 'speed',     label: '生长速度 Speed',  min: 0.4, max: 2.5,  step: 0.05, unit: '×' }
  ],
  cubeWave: [
    { key: 'cubeExtrude',  label: '挤出深度 Extrude', min: 12,   max: 65,  step: 1,    unit: 'px' },
    { key: 'cubeAngle',    label: '斜向角度 Angle',   min: -180, max: 180, step: 2,    unit: '°' },
    { key: 'cubePopRatio', label: '浮起密度 Pop',     min: 0.10, max: 0.75,step: 0.02, unit: '%' },
    { key: 'cubeLagMs',    label: '三帧时差 Δt',      min: 20,   max: 160, step: 2,    unit: 'ms' },
    { key: 'cubeStroke',   label: '线框粗细 Stroke',  min: 0.7,  max: 2.2, step: 0.05, unit: 'px' }
  ],
  optics: [
    { key: 'optEmitRate',  label: '发射密度 Emit',    min: 1,    max: 10,  step: 1,    unit: '' },
    { key: 'optBlockSize', label: '像素块尺寸 Block', min: 4,    max: 16,  step: 1,    unit: 'px' },
    { key: 'optCrush',     label: '像素化比例 Crush', min: 0.0,  max: 1.0, step: 0.05, unit: '%' },
    { key: 'optDiscSize',  label: '圆盘半径 Size',    min: 10,   max: 42,  step: 1,    unit: 'px' },
    { key: 'optDrift',     label: '滑行距离 Drift',   min: 0.3,  max: 2.5, step: 0.05, unit: '×' }
  ],
  molecules: [
    { key: 'molFillet',    label: '花生颈弧度 Fillet',min: 0.20, max: 0.62,step: 0.02, unit: '' },
    { key: 'molLinkRatio', label: '胶囊配对密度',     min: 0.20, max: 1.0, step: 0.05, unit: '%' },
    { key: 'molFlowSpeed', label: '液滴流速 Flow',    min: 0.4,  max: 2.2, step: 0.05, unit: '×' },
    { key: 'molSocketR',   label: '插槽半径占比',     min: 0.24, max: 0.40,step: 0.01, unit: '' }
  ],
  fourier: [
    { key: 'fourierHarmonics',   label: '谐波阶数 Harmonics', min: 4,   max: 120, step: 2,    unit: '' },
    { key: 'fourierSpeed',       label: '轮旋扫频 Speed',     min: 0.4, max: 2.0, step: 0.05, unit: '×' },
    { key: 'fourierRingOpacity', label: '轨道圆透明度',       min: 0.0, max: 1.0, step: 0.05, unit: '%' },
    { key: 'fourierLagMs',       label: '三帧时差 Δt',        min: 20,  max: 160, step: 2,    unit: 'ms' }
  ],
  wave: [
    { key: 'waveK',          label: '空间波数 k',        min: 0.06, max: 0.22, step: 0.005, unit: '' },
    { key: 'waveSources',    label: '相干波源数 Sources',min: 2,    max: 12,   step: 1,     unit: '' },
    { key: 'waveLevels',     label: '等值线层数 Levels', min: 1,    max: 3,    step: 1,     unit: '' },
    { key: 'wavePhaseSpeed', label: '传播相速 Phase',    min: 0.4,  max: 2.2,  step: 0.05,  unit: '×' },
    { key: 'waveLagMs',      label: '三帧时差 Δt',       min: 20,   max: 160,  step: 2,     unit: 'ms' }
  ],
  quadtree: [
    { key: 'quadDepth',     label: '递归阶数 Depth',  min: 1,    max: 4,    step: 1,    unit: '' },
    { key: 'quadAxis',      label: '折叠轴角 Axis',   min: 0,    max: 90,   step: 5,    unit: '°' },
    { key: 'quadFoldRatio', label: '翻转比例 Fold',   min: 0.15, max: 0.85, step: 0.05, unit: '%' },
    { key: 'quadLagMs',     label: '三帧时差 Δt',     min: 20,   max: 140,  step: 2,    unit: 'ms' }
  ],
  lenses: [
    { key: 'lensPeriod', label: '光栅周期 Period', min: 10,   max: 26,   step: 1,    unit: 'px' },
    { key: 'lensCount',  label: '透镜数量 Count',  min: 2,    max: 8,    step: 1,    unit: '' },
    { key: 'lensRadius', label: '透镜半径 Radius', min: 24,   max: 68,   step: 2,    unit: 'px' },
    { key: 'lensPhase',  label: '相位偏置 Phase',  min: 0.10, max: 0.90, step: 0.05, unit: '' },
    { key: 'lensLagMs',  label: '三帧时差 Δt',     min: 20,   max: 150,  step: 2,    unit: 'ms' }
  ],
  truchet: [
    { key: 'truchetFlipRatio', label: '90° 重连比例',    min: 0.15, max: 0.90, step: 0.05, unit: '%' },
    { key: 'truchetScale',     label: '格距倍率 Scale',  min: 0.80, max: 1.80, step: 0.05, unit: '×' },
    { key: 'truchetStroke',    label: '圆弧线宽 Stroke', min: 0.80, max: 2.20, step: 0.05, unit: 'px' },
    { key: 'truchetLagMs',     label: '三帧时差 Δt',     min: 20,   max: 150,  step: 2,    unit: 'ms' }
  ],
  hilbert: [
    { key: 'hilbertOrder',  label: '递归阶数 Order',  min: 2,   max: 4,   step: 1,    unit: '' },
    { key: 'hilbertBlock',  label: '区块边长 Block',  min: 56,  max: 130, step: 4,    unit: 'px' },
    { key: 'hilbertStroke', label: '走线线宽 Stroke', min: 0.7, max: 2.0, step: 0.05, unit: 'px' },
    { key: 'hilbertLagMs',  label: '三帧时差 Δt',     min: 20,  max: 150, step: 2,    unit: 'ms' }
  ],
  voronoi: [
    { key: 'voronoiSeeds',  label: '晶种密度 Seeds',  min: 8,   max: 34,  step: 1,    unit: '' },
    { key: 'voronoiSpread', label: '弛豫扩张 Spread', min: 0.4, max: 1.8, step: 0.05, unit: '×' },
    { key: 'voronoiStroke', label: '晶界线宽 Stroke', min: 0.7, max: 2.0, step: 0.05, unit: 'px' },
    { key: 'voronoiLagMs',  label: '三帧时差 Δt',     min: 20,  max: 150, step: 2,    unit: 'ms' }
  ],
  slitscan: [
    { key: 'slitCount',   label: '切片条数 Count',  min: 6,  max: 24,  step: 1, unit: '' },
    { key: 'slitSpacing', label: '切片间距 Space',  min: 7,  max: 20,  step: 1, unit: 'px' },
    { key: 'slitAmp',     label: '谐波振幅 Amp',    min: 4,  max: 36,  step: 1, unit: 'px' },
    { key: 'slitLagMs',   label: '三帧时差 Δt',     min: 20, max: 150, step: 2, unit: 'ms' }
  ]
};
const STYLE_ORDER = ['cubeWave','optics','molecules','fourier','wave','quadtree','lenses','truchet','hilbert','voronoi','slitscan'];

class EphemeralStudio {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    const q = new URLSearchParams(location.search);
    this.seed = parseInt(q.get('seed') || '42', 10) || 42;
    this.testClock = q.get('testClock') === '1';
    this.style = q.get('style') || 'cubeWave';
    if (!STYLE_ORDER.includes(this.style)) this.style = 'cubeWave';
    this.params = { ...DEFAULT_PARAMS };
    this.strokeCounter = 0;
    this.waveRenderer = new WaveFieldRenderer();
    this.interact = new InteractionEngine(this);
    const initMode = q.get('mode') || 'draw';
    if (MODE_META[initMode]) this.interact.mode = initMode;
    this.interact.onStatusChange = (msg) => this.renderModeBar(msg);

    this.strokes = [];
    this.activeStroke = null;
    this.lastStrokePts = [];

    this.width = 800; this.height = 800;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.frameRect = { x: 0, y: 0, w: 800, h: 800 };
    this.elapsed = 0;
    this.lastNow = performance.now();

    if (this.testClock) {
      this._virtualNow = 0;
      performance.now = () => this._virtualNow;
      Date.now = () => 1700000000000 + Math.floor(this._virtualNow);
    }

    this.resize();
    this.applyStyleUI();
    this.applyModeUI();
    this.renderModeBar();
    this.buildParamDrawer();
    this.bindEvents();
    this.exposeHooks();
    this.render();

    if (!this.testClock) {
      const loop = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastNow) / 1000));
        this.lastNow = now;
        this.update(dt);
        this.render();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(r.width));
    this.height = Math.max(320, Math.floor(r.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const sf = this.params.showFrame;
    const padX = sf ? Math.round(Math.max(22, this.width * 0.045)) : 0;
    const padTop = sf ? Math.round(Math.max(44, this.height * 0.065)) : 0;
    const padBot = sf ? Math.round(Math.max(30, this.height * 0.05)) : 0;
    this.frameRect = { x: padX, y: padTop, w: this.width - padX * 2, h: this.height - padTop - padBot };
    this.canvas.dataset.frameRect = JSON.stringify(this.frameRect);
    for (const s of this.strokes) s.syncFrame(this.frameRect);
  }

  setStyle(newStyle) {
    if (this.style === newStyle) return;
    this.style = newStyle;
    this.strokes = [];
    this.activeStroke = null;
    this.applyStyleUI();
    this.buildParamDrawer();
    this.render();
  }

  applyStyleUI() {
    document.querySelectorAll('.hud-btn[data-style]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.style === this.style);
    });
    const sel = document.getElementById('style-select');
    if (sel && sel.value !== this.style) sel.value = this.style;
    this.renderModeBar();
  }

  setMode(newMode, autoPickBest = false) {
    this.interact.setMode(newMode);
    if (autoPickBest && MODE_META[newMode] && !MODE_META[newMode].best.includes(this.style)) {
      this.setStyle(MODE_META[newMode].best[0]);
    }
    this.applyModeUI();
    this.renderModeBar();
    this.render();
  }

  applyModeUI() {
    const m = this.interact.mode;
    const ms = document.getElementById('mode-select');
    if (ms && ms.value !== m) ms.value = m;
    document.querySelectorAll('.mode-btn[data-mode]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === m);
    });
    this.canvas.style.cursor = m === 'draw' ? 'crosshair' : (m === 'dwell' || m === 'pose' ? 'none' : 'default');
  }

  renderModeBar(statusMsg = '') {
    const bar = document.getElementById('mode-bar');
    if (!bar) return;
    const m = this.interact.mode;
    if (m === 'draw') { bar.classList.add('hidden'); bar.innerHTML = ''; return; }
    bar.classList.remove('hidden');
    const meta = MODE_META[m];
    const parts = [`<span><strong>${meta.label}</strong>：${statusMsg || meta.hint}</span>`];
    if (meta.best && meta.best.length) {
      parts.push(`<span style="opacity:.6;">推荐搭配:</span>` + meta.best.map(b =>
        `<button type="button" class="mode-chip ${this.style === b ? 'on' : ''}" data-pick-style="${b}">${b}</button>`
      ).join(''));
    }
    if (m === 'keyboard') {
      parts.push(`<button type="button" class="mode-chip" data-act="key-demo">模拟键入 "PIERINI"</button>`);
    } else if (m === 'mic') {
      parts.push(`<button type="button" class="mode-chip ${this.interact.micActive ? 'on' : ''}" data-act="toggle-mic">${this.interact.micActive ? '停止麦克风' : '启用真实麦克风 (零外放)'}</button>`);
      if (this.interact.micActive) {
        parts.push(`<span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:68px;height:6px;background:#DDD8CE;border-radius:999px;overflow:hidden;display:inline-block;"><span id="mic-meter-fill" style="display:block;height:100%;width:0%;background:#18181B;transition:width 50ms linear;"></span></span><code id="mic-hz-readout" style="font-size:10.5px;min-width:46px;">静默</code><label style="display:inline-flex;align-items:center;gap:3px;font-size:10.5px;">灵敏度<input id="mic-gain-rng" type="range" min="0.6" max="3.5" step="0.1" value="${this.interact.micGain}" style="width:58px;accent-color:#18181B;"/></label></span>`);
      } else {
        parts.push(`<button type="button" class="mode-chip" data-mic-sim="hum">泛音哼唱</button><button type="button" class="mode-chip" data-mic-sim="doubleTap">双连击干涉</button><button type="button" class="mode-chip" data-mic-sim="bell">泛音钟声</button><button type="button" class="mode-chip" data-mic-sim="breath">慢呼吸波</button>`);
      }
    } else if (m === 'pose') {
      parts.push(`<button type="button" class="mode-chip ${this.interact.camActive ? 'on' : ''}" data-act="toggle-cam">${this.interact.camActive ? '关闭摄像头' : '启用摄像头追踪'}</button>`);
      parts.push(`<button type="button" class="mode-chip" data-act="pose-bond">模拟双手靠近键合</button><button type="button" class="mode-chip" data-act="pose-apart">模拟双手拉开</button>`);
    } else if (m === 'scroll') {
      parts.push(`<button type="button" class="mode-chip" data-act="scroll-flick">模拟拨动滚轮</button>`);
    }
    bar.innerHTML = parts.join(' ');
    bar.querySelectorAll('[data-pick-style]').forEach(el => el.addEventListener('click', () => this.setStyle(el.dataset.pickStyle)));
    bar.querySelectorAll('[data-mic-sim]').forEach(el => el.addEventListener('click', () => this.interact.triggerMicSim(el.dataset.micSim)));
    const act = (name, fn) => { const el = bar.querySelector(`[data-act="${name}"]`); if (el) el.addEventListener('click', fn); };
    const mg = bar.querySelector('#mic-gain-rng');
    if (mg) mg.addEventListener('input', () => { this.interact.micGain = parseFloat(mg.value); });
    act('toggle-mic', () => this.interact.micActive ? (this.interact.stopMic(), this.renderModeBar()) : this.interact.startMic());
    act('toggle-cam', () => this.interact.camActive ? (this.interact.stopCam(), this.renderModeBar()) : this.interact.startCam());
    act('key-demo', () => { 'PIERINI'.split('').forEach((c, i) => setTimeout(() => this.interact.onKeyDown(c), i * 110)); });
    act('pose-bond', () => { this.interact.pose.active = true; this.interact.pose.idleSec = 0; this.interact.pose.handDist = 0.22; this.interact.pose.tiltX = 0.45; this.interact.pose.tiltY = -0.25; });
    act('pose-apart', () => { this.interact.pose.active = true; this.interact.pose.idleSec = 0; this.interact.pose.handDist = 0.82; this.interact.pose.tiltX = -0.45; this.interact.pose.tiltY = 0.22; });
    act('scroll-flick', () => { this.interact.onWheel(180); });
  }

  fmtVal(def, v) {
    if (def.unit === '%') return Math.round(v * 100) + '%';
    const dec = def.step < 1 ? (def.step < 0.1 ? 2 : 1) : 0;
    return Number(v).toFixed(dec) + def.unit;
  }

  buildParamDrawer() {
    const gHost = document.getElementById('pd-global');
    const sHost = document.getElementById('pd-style');
    if (!gHost || !sHost) return;
    const renderList = (host, title, defs, extras = []) => {
      host.innerHTML = `<div class="pd-section-label">${title}</div>`;
      defs.forEach(def => {
        const row = document.createElement('div');
        row.className = 'pd-row';
        row.innerHTML = `<div class="pd-row-top"><span>${def.label}</span><span class="pd-val">${this.fmtVal(def, this.params[def.key])}</span></div>
          <input type="range" min="${def.min}" max="${def.max}" step="${def.step}" value="${this.params[def.key]}" />`;
        const inp = row.querySelector('input'), valEl = row.querySelector('.pd-val');
        inp.addEventListener('input', () => {
          const v = parseFloat(inp.value);
          this.params[def.key] = v;
          valEl.textContent = this.fmtVal(def, v);
          if (def.key === 'pitch' || def.key === 'reach' || def.key === 'cubePopRatio' || def.key === 'molLinkRatio') {
            for (const s of this.strokes) {
              if (s.refreshLattice && s.style !== 'optics') { s.cells.clear(); s.capsules = []; s.refreshLattice(); }
              if (s.buildQuadtree) s.buildQuadtree();
              if (s.buildTiles) s.buildTiles();
              if (s.buildBlocks) s.buildBlocks();
              if (s.buildLenses) s.buildLenses();
              if (s.buildSites) s.buildSites();
            }
          }
          if (def.key === 'waveSources') { for (const s of this.strokes) if (s.rebuildEmitters) s.rebuildEmitters(); }
          if (def.key === 'quadDepth' || def.key === 'quadFoldRatio') { for (const s of this.strokes) if (s.buildQuadtree) s.buildQuadtree(); }
          if (def.key === 'truchetScale' || def.key === 'truchetFlipRatio') { for (const s of this.strokes) if (s.buildTiles) s.buildTiles(); }
          if (def.key === 'hilbertOrder' || def.key === 'hilbertBlock') { for (const s of this.strokes) if (s.buildBlocks) s.buildBlocks(); }
          if (def.key === 'lensCount' || def.key === 'lensRadius') { for (const s of this.strokes) if (s.buildLenses) s.buildLenses(); }
          if (def.key === 'voronoiSeeds' || def.key === 'voronoiSpread') { for (const s of this.strokes) if (s.buildSites) s.buildSites(); }
          this.render();
        });
        host.appendChild(row);
      });
      extras.forEach(ex => {
        const lbl = document.createElement('label');
        lbl.style.cssText = 'display:flex;align-items:center;justify-content:space-between;font-size:11px;cursor:pointer;padding-top:2px;';
        lbl.innerHTML = `<span>${ex.label}</span><input type="checkbox" ${this.params[ex.key] ? 'checked' : ''} style="accent-color:#18181B;" />`;
        lbl.querySelector('input').addEventListener('change', (e) => {
          this.params[ex.key] = e.target.checked;
          if (ex.key === 'showFrame') this.resize();
          this.render();
        });
        host.appendChild(lbl);
      });
    };
    renderList(gHost, '通用参数 · Global', PARAM_DEFS.global, [{ key: 'showFrame', label: '暖米白画框 + 三色角标' }]);
    const stNames = {
      cubeWave: 'Cube Wave 专属', optics: 'Bitcrusher 专属', molecules: 'Molecules 专属',
      fourier: 'Fourier 轮旋专属', wave: 'Wave 干涉网专属', quadtree: 'Quadtree 折叠专属',
      lenses: 'Lenses 折射透镜专属', truchet: 'Truchet 双圆弧专属', hilbert: 'Hilbert 走线专属',
      voronoi: 'Voronoi 晶胞专属', slitscan: 'Slit-Scan 琴弦专属'
    };
    const extrasMap = {
      molecules: [{ key: 'molSatellites', label: '尾随 RGB 卫星点' }],
      fourier:   [{ key: 'fourierShowArms', label: '显示机械半径连杆' }],
      truchet:   [{ key: 'truchetDouble', label: '双轨同心圆弧电路' }],
      voronoi:   [{ key: 'voronoiDual', label: '叠加对偶 Delaunay 三角网' }]
    };
    renderList(sHost, stNames[this.style] || this.style, PARAM_DEFS[this.style] || [], extrasMap[this.style] || []);
  }

  getPos(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  setDrawingHud(isDraw) {
    const hud = document.getElementById('hud-bar');
    const pd = document.getElementById('param-drawer');
    if (hud) hud.classList.toggle('drawing-fade', isDraw);
    if (pd) pd.classList.toggle('drawing-fade', isDraw);
  }

  createStrokeForCurrentStyle() {
    const sSeed = this.seed + (++this.strokeCounter) * 97;
    if (this.style === 'fourier') return new FourierStroke(this.frameRect, sSeed, this.params);
    if (this.style === 'wave') return new WaveStroke(this.frameRect, sSeed, this.params);
    if (this.style === 'quadtree') return new QuadtreeStroke(this.frameRect, sSeed, this.params);
    if (this.style === 'lenses') return new LensesStroke(this.frameRect, sSeed, this.params);
    if (this.style === 'truchet') return new TruchetStroke(this.frameRect, sSeed, this.params);
    if (this.style === 'hilbert') return new HilbertStroke(this.frameRect, sSeed, this.params);
    if (this.style === 'voronoi') return new VoronoiStroke(this.frameRect, sSeed, this.params);
    if (this.style === 'slitscan') return new SlitScanStroke(this.frameRect, sSeed, this.params);
    return new SpectrumStroke(this.style, this.frameRect, sSeed, this.params);
  }

  bindEvents() {
    window.addEventListener('resize', () => { this.resize(); this.render(); });
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || this.interact.mode !== 'draw') return;
      const p = this.getPos(e);
      if (p.x < this.frameRect.x || p.x > this.frameRect.x + this.frameRect.w ||
          p.y < this.frameRect.y || p.y > this.frameRect.y + this.frameRect.h) return;
      const st = this.createStrokeForCurrentStyle();
      st.addPoint(p.x, p.y);
      this.activeStroke = st;
      this.strokes.push(st);
      this.setDrawingHud(true);
    });

    window.addEventListener('pointermove', (e) => {
      const p = this.getPos(e);
      if (this.activeStroke) this.activeStroke.addPoint(p.x, p.y);
      else if (this.interact.mode !== 'draw') this.interact.onPointerMove(p.x, p.y);
    });

    window.addEventListener('keydown', (e) => {
      const tg = (e.target && e.target.tagName) || '';
      if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
      if (this.interact.mode === 'keyboard') {
        if (e.key === ' ' || e.key === 'Backspace') e.preventDefault();
        this.interact.onKeyDown(e.key);
      }
    });
    window.addEventListener('keyup', (e) => { if (this.interact.mode === 'keyboard') this.interact.onKeyUp(e.key); });
    this.canvas.addEventListener('wheel', (e) => {
      if (this.interact.mode === 'scroll' || this.interact.mode === 'pose') {
        e.preventDefault();
        this.interact.onWheel(e.deltaY);
      }
    }, { passive: false });

    const endStroke = () => {
      if (!this.activeStroke) return;
      const st = this.activeStroke;
      this.activeStroke = null;
      this.setDrawingHud(false);
      if (st.rawNormPts.length < 2) {
        const idx = this.strokes.indexOf(st);
        if (idx >= 0) this.strokes.splice(idx, 1);
        return;
      }
      st.finish();
      this.lastStrokePts = st.pts.map(p => ({ x: p.x, y: p.y }));
    };

    window.addEventListener('pointerup', endStroke);
    window.addEventListener('pointercancel', endStroke);
    window.addEventListener('blur', endStroke);

    document.querySelectorAll('.hud-btn[data-style]').forEach(btn => {
      btn.addEventListener('click', () => this.setStyle(btn.dataset.style));
    });
    const sel = document.getElementById('style-select');
    if (sel) sel.addEventListener('change', () => this.setStyle(sel.value));
    const stepStyle = (delta) => {
      const idx = STYLE_ORDER.indexOf(this.style);
      this.setStyle(STYLE_ORDER[(idx + delta + STYLE_ORDER.length) % STYLE_ORDER.length]);
    };
    const prevBtn = document.getElementById('btn-prev-style');
    const nextBtn = document.getElementById('btn-next-style');
    if (prevBtn) prevBtn.addEventListener('click', () => stepStyle(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepStyle(1));
    const ms = document.getElementById('mode-select');
    if (ms) ms.addEventListener('change', () => this.setMode(ms.value, true));
    document.querySelectorAll('.mode-btn[data-mode]').forEach(btn => {
      btn.addEventListener('click', () => this.setMode(btn.dataset.mode, true));
    });
    const pBtn = document.getElementById('btn-params');
    const drawer = document.getElementById('param-drawer');
    if (pBtn && drawer) {
      pBtn.addEventListener('click', () => {
        const open = drawer.classList.toggle('hidden');
        pBtn.classList.toggle('active', !open);
      });
    }
    const cBtn = document.getElementById('btn-close-params');
    if (cBtn && drawer && pBtn) cBtn.addEventListener('click', () => { drawer.classList.add('hidden'); pBtn.classList.remove('active'); });
    const rBtn = document.getElementById('btn-reset-params');
    if (rBtn) rBtn.addEventListener('click', () => { Object.assign(this.params, DEFAULT_PARAMS); this.resize(); this.buildParamDrawer(); this.render(); });
    const expBtn = document.getElementById('btn-export');
    if (expBtn) expBtn.addEventListener('click', () => this.exportPNG());
  }

  update(dt) {
    dt = Math.min(0.05, Math.max(0, dt));
    this.elapsed += dt;
    this.interact.update(dt);
    for (let i = this.strokes.length - 1; i >= 0; i--) {
      if (!this.strokes[i].update(dt)) this.strokes.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx, fr = this.frameRect;
    ctx.fillStyle = this.params.showFrame ? '#F1ECE5' : '#131315';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.beginPath(); ctx.rect(fr.x, fr.y, fr.w, fr.h); ctx.clip();
    ctx.fillStyle = '#131315';
    ctx.fillRect(fr.x, fr.y, fr.w, fr.h);
    const waveStrokes = [];
    for (const st of this.strokes) {
      if (st.style === 'wave') waveStrokes.push(st);
      else st.render(ctx);
    }
    if (waveStrokes.length) this.waveRenderer.render(ctx, waveStrokes, fr, this.params);
    this.interact.render(ctx, fr);
    ctx.restore();

    if (this.params.showFrame) {
      const sw = 8, gap = 2;
      const sx = fr.x + fr.w - (sw * 3 + gap * 2);
      const sy = fr.y + fr.h + Math.max(6, Math.floor((this.height - (fr.y + fr.h) - sw) * 0.5));
      ctx.fillStyle = '#0038FF'; ctx.fillRect(sx, sy, sw, sw);
      ctx.fillStyle = '#00C853'; ctx.fillRect(sx + sw + gap, sy, sw, sw);
      ctx.fillStyle = '#FF1E3C'; ctx.fillRect(sx + (sw + gap) * 2, sy, sw, sw);
    }
  }

  exportPNG() {
    this.render();
    const a = document.createElement('a');
    a.href = this.canvas.toDataURL('image/png');
    a.download = `mpy-v6-${this.interact.mode}-${this.style}-${Date.now()}.png`;
    a.click();
  }

  exposeHooks() {
    window.__diag = () => {
      let ents = 0, mv = 0, imp = false;
      for (const s of this.strokes) {
        ents += (s.cells ? s.cells.size : 0) + (s.discs ? s.discs.length : 0) +
                (s.harmonics ? s.harmonics.length : 0) + (s.emitters ? s.emitters.length : 0) +
                (s.leaves ? s.leaves.length : 0) + (s.lenses ? s.lenses.length : 0) +
                (s.tiles ? s.tiles.length : 0) + (s.blocks ? s.blocks.length : 0) +
                (s.sites ? s.sites.length : 0) + (s.samples ? s.samples.length : 0);
        mv = Math.max(mv, s.meanVel || 0);
        if (s.impactWindow) imp = true;
      }
      return {
        frameRect: { ...this.frameRect }, mode: this.interact.mode, modeEntities: this.interact.activeCount(),
        activeStrokes: this.strokes.length, activeEntities: ents,
        isDrawing: !!this.activeStroke, meanVelRatio: mv, impactWindow: imp, lastStrokePts: this.lastStrokePts
      };
    };
    if (this.testClock) {
      window.__clock = {
        step: (ms) => {
          const n = Math.max(1, Math.round(ms / 16.6667));
          const sub = (ms / n) / 1000;
          for (let i = 0; i < n; i++) { this._virtualNow += sub * 1000; this.update(sub); }
          this.render();
        },
        injectStall: (ms) => { this._virtualNow += ms; this.update(ms / 1000); this.render(); }
      };
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__studio = new EphemeralStudio(document.getElementById('art-canvas'));
});
