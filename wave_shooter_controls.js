// M:PY v16 Orderly-Base + Localized Turbulent Wave Shooter — 5-Color, Contrast & Disruption Controls
const SHMUP_SLIDERS = [
  { key: 'disruptAmp',   label: '击打乱波强', min: 0.00, max: 2.40, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'disruptChaos', label: '乱波碎裂度', min: 0.20, max: 2.20, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'muzzleGain',   label: '射击形变',   min: 0.00, max: 2.00, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'contrast',     label: '画面对比度', min: 0.60, max: 1.80, step: 0.02, fmt: v => v.toFixed(2) },
  { key: 'brightness',   label: '波纹亮度',   min: 0.50, max: 1.60, step: 0.02, fmt: v => v.toFixed(2) },
  { key: 'saturation',   label: '色彩饱和',   min: 0.00, max: 1.80, step: 0.02, fmt: v => v.toFixed(2) },
  { key: 'bgLum',        label: '底波强弱',   min: 0.05, max: 0.85, step: 0.01, fmt: v => v.toFixed(2) },
  { key: 'waveK',        label: '波纹密度 k', min: 0.20, max: 0.75, step: 0.01, fmt: v => v.toFixed(2) },
  { key: 'waveAngle',    label: '波纹倾角 θ', min: -90,  max: 90,   step: 1,    fmt: v => `${Math.round(v)}°` },
  { key: 'phaseBeta',    label: '浮雕弯折 β', min: 0.5,  max: 30.0, step: 0.2,  fmt: v => v.toFixed(1) },
  { key: 'lineWidth',    label: '基础线宽',   min: 0.45, max: 2.00, step: 0.05, fmt: v => `${v.toFixed(2)}px` },
  { key: 'crestGain',    label: '实体加粗',   min: 0.00, max: 2.60, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'flowSpeed',    label: '波纹流速',   min: 0.00, max: 2.60, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'rgbLag',       label: 'RGB 色散',   min: 0.00, max: 3.60, step: 0.05, fmt: v => v.toFixed(2) }
];
const COLOR_KEYS = ['bgHex', 'oceanHex', 'playerHex', 'enemyHex', 'accentHex'];
const PAL_ORDER = ['moonAmber', 'pineScope', 'paperPrint', 'mono'];

function copyShooterText(txt, btn, okLabel) {
  const prev = btn.textContent;
  const done = () => { btn.textContent = okLabel; setTimeout(() => { btn.textContent = prev; }, 1500); };
  const fb = () => {
    const t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} document.body.removeChild(t);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fb); else fb();
}

function applyPaletteTemplate(app, palKey) {
  const p = window.SHOOTER_PALETTES?.[palKey];
  if (!p) return;
  app.params.palette = palKey;
  app.params.lightMode = !!p.light;
  app.params.bgHex = p.bgHex;
  app.params.oceanHex = p.oceanHex;
  app.params.playerHex = p.playerHex;
  app.params.enemyHex = p.enemyHex;
  app.params.accentHex = p.accentHex;
}

function mountWaveShooterControls(app, root) {
  const screenEl = root.querySelector('.wui-screen');
  const drawer = root.querySelector('.wui-drawer');
  const toggleBtn = root.querySelector('.wui-toggle-btn');
  const closeBtn = root.querySelector('.wui-close-btn');
  const palCycleBtn = root.querySelector('.wui-pal-btn');
  const fullBtn = root.querySelector('.wui-full-btn');
  const autoBtn = root.querySelector('.wui-auto-btn');
  const pauseBtn = root.querySelector('.wui-pause-btn');
  const restartBtn = root.querySelector('.wui-restart-btn');
  const lightBtn = root.querySelector('.wui-light-btn');
  const hudBtn = root.querySelector('.wui-hud-btn');
  const fpsEl = root.querySelector('.wui-fps');
  const sliderBox = root.querySelector('.wui-sliders');
  const palBtns = [...root.querySelectorAll('[data-pal]')];
  const colorInputs = {};
  COLOR_KEYS.forEach(k => { const el = root.querySelector(`[data-col="${k}"]`); if (el) colorInputs[k] = el; });
  const inputs = {};

  const setOpen = (open) => { drawer.classList.toggle('open', open); toggleBtn.classList.toggle('on', open); };
  const setFull = (full) => {
    root.classList.toggle('is-fullscreen', full);
    document.body.classList.toggle('wui-body-full', full);
    if (fullBtn) { fullBtn.classList.toggle('on', full); fullBtn.textContent = full ? '✕ 退出满屏' : '⛶ 满屏查看'; }
    requestAnimationFrame(() => { app.resize(); app.render(); });
  };
  toggleBtn.addEventListener('click', () => setOpen(!drawer.classList.contains('open')));
  if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
  if (fullBtn) fullBtn.addEventListener('click', () => setFull(!root.classList.contains('is-fullscreen')));
  if (autoBtn) autoBtn.addEventListener('click', () => { app.autoFire = !app.autoFire; autoBtn.classList.toggle('on', app.autoFire); autoBtn.textContent = app.autoFire ? '自动射击: 开' : '自动射击: 关'; });
  if (pauseBtn) pauseBtn.addEventListener('click', () => { app.paused = !app.paused; pauseBtn.classList.toggle('on', app.paused); pauseBtn.textContent = app.paused ? '继续' : '暂停'; });
  if (restartBtn) restartBtn.addEventListener('click', () => { app.startGame(); if (pauseBtn) { pauseBtn.classList.remove('on'); pauseBtn.textContent = '暂停'; } });

  const syncUI = () => {
    palBtns.forEach(b => b.classList.toggle('on', b.dataset.pal === app.params.palette));
    const pObj = window.SHOOTER_PALETTES?.[app.params.palette];
    if (palCycleBtn) palCycleBtn.textContent = `配色: ${pObj ? pObj.name : '自定义'}`;
    root.classList.toggle('is-light-pal', !!app.params.lightMode);
    if (screenEl) screenEl.style.background = app.params.bgHex;
    if (lightBtn) { lightBtn.classList.toggle('on', !!app.params.lightMode); lightBtn.textContent = app.params.lightMode ? '浅色纸感: 开' : '浅色纸感: 关'; }
    if (hudBtn) { hudBtn.classList.toggle('on', !!app.params.showHud); hudBtn.textContent = app.params.showHud ? '波纹 HUD: 显示' : '波纹 HUD: 隐藏'; }
    COLOR_KEYS.forEach(k => { if (colorInputs[k]) colorInputs[k].value = app.params[k]; });
    SHMUP_SLIDERS.forEach(s => { const ref = inputs[s.key]; if (!ref) return; ref.inp.value = app.params[s.key]; ref.val.textContent = s.fmt(app.params[s.key]); });
  };

  if (palCycleBtn) palCycleBtn.addEventListener('click', () => {
    const idx = PAL_ORDER.indexOf(app.params.palette);
    applyPaletteTemplate(app, PAL_ORDER[(idx + 1) % PAL_ORDER.length]);
    syncUI(); app.render();
  });
  palBtns.forEach(b => b.addEventListener('click', () => { applyPaletteTemplate(app, b.dataset.pal); syncUI(); app.render(); }));
  if (lightBtn) lightBtn.addEventListener('click', () => { app.params.lightMode = !app.params.lightMode; app.params.palette = 'custom'; syncUI(); app.render(); });
  if (hudBtn) hudBtn.addEventListener('click', () => { app.params.showHud = !app.params.showHud; syncUI(); app.render(); });
  COLOR_KEYS.forEach(k => {
    if (!colorInputs[k]) return;
    colorInputs[k].addEventListener('input', () => { app.params[k] = colorInputs[k].value.toUpperCase(); app.params.palette = 'custom'; syncUI(); app.render(); });
  });

  window.addEventListener('keydown', (e) => {
    const tg = (e.target && e.target.tagName) || '';
    if (tg === 'INPUT' || tg === 'TEXTAREA') return;
    if (e.key.toLowerCase() === 'p') setOpen(!drawer.classList.contains('open'));
    else if (e.key === 'Escape' && root.classList.contains('is-fullscreen')) setFull(false);
  });

  SHMUP_SLIDERS.forEach(s => {
    const row = document.createElement('label'); row.className = 'wui-srow';
    row.innerHTML = `<div class="wui-shead"><span>${s.label}</span><span class="wui-sval">${s.fmt(app.params[s.key])}</span></div>
      <input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${app.params[s.key]}" />`;
    const inp = row.querySelector('input'), val = row.querySelector('.wui-sval');
    inp.addEventListener('input', () => { const v = parseFloat(inp.value); app.params[s.key] = v; val.textContent = s.fmt(v); app.render(); });
    inputs[s.key] = { inp, val }; sliderBox.appendChild(row);
  });

  const copyBtn = root.querySelector('.wui-copy-btn');
  if (copyBtn) copyBtn.addEventListener('click', () => {
    const payload = JSON.stringify({ game: 'wave_shooter', version: 'v16', ...app.params }, null, 2);
    window.__lastCopiedParams = payload; copyShooterText(payload, copyBtn, '✓ 已复制');
  });
  const pasteToggle = root.querySelector('.wui-paste-btn'), pasteBox = root.querySelector('.wui-paste-box');
  const pasteTa = root.querySelector('.wui-paste-ta'), pasteApply = root.querySelector('.wui-paste-apply');
  if (pasteToggle && pasteBox) pasteToggle.addEventListener('click', () => { pasteBox.classList.toggle('open'); if (pasteBox.classList.contains('open') && pasteTa) pasteTa.focus(); });
  if (pasteApply && pasteTa) pasteApply.addEventListener('click', () => {
    try {
      const obj = JSON.parse(pasteTa.value.trim());
      if (obj.palette && window.SHOOTER_PALETTES?.[obj.palette]) applyPaletteTemplate(app, obj.palette);
      for (const k of Object.keys(window.SHOOTER_DEFAULTS)) {
        if (!(k in obj)) continue;
        const defT = typeof window.SHOOTER_DEFAULTS[k];
        if (defT === 'number') app.params[k] = Number(obj[k]);
        else if (defT === 'boolean') app.params[k] = !!obj[k];
        else app.params[k] = String(obj[k]);
      }
      syncUI(); app.render(); pasteBox.classList.remove('open'); pasteTa.value = '';
    } catch (e) { pasteApply.textContent = 'JSON有误'; setTimeout(() => { pasteApply.textContent = '应用 JSON'; }, 1400); }
  });
  const resetBtn = root.querySelector('.wui-reset-btn');
  if (resetBtn) resetBtn.addEventListener('click', () => { Object.assign(app.params, window.SHOOTER_DEFAULTS); syncUI(); app.render(); });
  const expBtn = root.querySelector('.wui-export-btn');
  if (expBtn) expBtn.addEventListener('click', () => app.exportPNG());

  const origCb = app.onStateChange;
  app.onStateChange = (kind, val) => { origCb(kind, val); if (kind === 'fps' && fpsEl) fpsEl.textContent = `${val} FPS`; };
  syncUI();
  return { setOpen, setFull, syncUI };
}

window.mountWaveShooterControls = mountWaveShooterControls;