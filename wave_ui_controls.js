// M:PY v12 Collapsible Minimal Parameter Drawer + Quick Presets + Copy/Paste JSON + 3D View Reset (3A)
const WUI_SLIDERS = [
  { key: 'waveK',          label: '波纹密度 k',    min: 0.16, max: 0.78, step: 0.01, fmt: v => v.toFixed(2) },
  { key: 'phaseBeta',      label: '相位弯折 β',    min: 0.5,  max: 30.0, step: 0.2,  fmt: v => v.toFixed(1) },
  { key: 'waveAngle',      label: '波纹倾角 θ',    min: -90,  max: 90,   step: 1,    fmt: v => `${Math.round(v)}°` },
  { key: 'lineWidth',      label: '基础线宽',      min: 0.45, max: 2.00, step: 0.05, fmt: v => `${v.toFixed(2)}px` },
  { key: 'crestGain',      label: '雕刻粗细',      min: 0.00, max: 2.80, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'bgLum',          label: '底波亮度',      min: 0.05, max: 0.85, step: 0.01, fmt: v => v.toFixed(2) },
  { key: 'reliefContrast', label: '浮雕对比',      min: 0.15, max: 1.00, step: 0.01, fmt: v => v.toFixed(2) },
  { key: 'crossMix',       label: '交织干涉',      min: 0.00, max: 1.00, step: 0.02, fmt: v => v.toFixed(2) },
  { key: 'flowSpeed',      label: '波纹流速',      min: 0.00, max: 2.80, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'rgbLag',         label: 'RGB 色散',      min: 0.00, max: 4.00, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'morphDur',       label: '切景时长',      min: 0.40, max: 3.00, step: 0.05, fmt: v => `${v.toFixed(2)}s` },
  { key: 'morphDelay',     label: '柔波延迟',      min: 0.00, max: 1.20, step: 0.02, fmt: v => v.toFixed(2) },
  { key: 'cursorHoverAmp', label: '悬停微干涉',    min: 0.00, max: 1.20, step: 0.02, fmt: v => v.toFixed(2) },
  { key: 'cursorHoldAmp',  label: '按住局部干涉',  min: 0.00, max: 3.20, step: 0.04, fmt: v => v.toFixed(2) },
  { key: 'cursorRadius',   label: '光标影响半径',  min: 0.03, max: 0.34, step: 0.01, fmt: v => v.toFixed(2) }
];

function copyTextSafe(txt, btn, okLabel) {
  const prev = btn.textContent;
  const done = () => { btn.textContent = okLabel; setTimeout(() => { btn.textContent = prev; }, 1600); };
  const fb = () => {
    const t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} document.body.removeChild(t);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fb); else fb();
}

function mountWaveDisplayControls(app, root) {
  const drawer = root.querySelector('.wui-drawer');
  const toggleBtn = root.querySelector('.wui-toggle-btn');
  const closeBtn = root.querySelector('.wui-close-btn');
  const fpsEl = root.querySelector('.wui-fps');
  const sliderBox = root.querySelector('.wui-sliders');
  const algoBtns = [...root.querySelectorAll('[data-algo]')];
  const presetBtns = [...root.querySelectorAll('[data-preset]')];
  const inputs = {};

  const setOpen = (open) => { drawer.classList.toggle('open', open); toggleBtn.classList.toggle('on', open); };
  toggleBtn.addEventListener('click', () => setOpen(!drawer.classList.contains('open')));
  if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
  window.addEventListener('keydown', (e) => {
    const tg = (e.target && e.target.tagName) || '';
    if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
    if (e.key.toLowerCase() === 'p') setOpen(!drawer.classList.contains('open'));
  });

  const syncUI = () => {
    algoBtns.forEach(b => b.classList.toggle('on', b.dataset.algo === app.params.algo));
    WUI_SLIDERS.forEach(s => {
      const ref = inputs[s.key];
      if (!ref) return;
      ref.inp.value = app.params[s.key];
      ref.val.textContent = s.fmt(app.params[s.key]);
    });
  };

  algoBtns.forEach(b => b.addEventListener('click', () => {
    app.params.algo = b.dataset.algo;
    if (app.params.algo === 'crossed' && app.params.crossMix < 0.45) app.params.crossMix = 0.55;
    else if (app.params.algo === 'hologram' && app.params.crossMix >= 0.45) app.params.crossMix = 0.0;
    syncUI(); app.render();
  }));

  presetBtns.forEach(b => b.addEventListener('click', () => {
    const pr = window.WAVE_DISPLAY_PRESETS?.[b.dataset.preset];
    if (!pr) return;
    const { name, ...vals } = pr;
    Object.assign(app.params, vals);
    presetBtns.forEach(x => x.classList.toggle('on', x === b));
    syncUI(); app.render();
  }));

  WUI_SLIDERS.forEach(s => {
    const row = document.createElement('label');
    row.className = 'wui-srow';
    row.innerHTML = `<div class="wui-shead"><span>${s.label}</span><span class="wui-sval">${s.fmt(app.params[s.key])}</span></div>
      <input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${app.params[s.key]}" />`;
    const inp = row.querySelector('input'), val = row.querySelector('.wui-sval');
    inp.addEventListener('input', () => { const v = parseFloat(inp.value); app.params[s.key] = v; val.textContent = s.fmt(v); app.render(); });
    inputs[s.key] = { inp, val };
    sliderBox.appendChild(row);
  });

  const copyBtn = root.querySelector('.wui-copy-btn');
  if (copyBtn) copyBtn.addEventListener('click', () => {
    const payload = JSON.stringify({ scene: app.scene, ...app.params }, null, 2);
    window.__lastCopiedParams = payload;
    copyTextSafe(payload, copyBtn, '✓ 已复制');
  });

  // Sandbox-proof inline JSON Paste Drawer (no blocked window.prompt!)
  const pasteToggle = root.querySelector('.wui-paste-btn');
  const pasteBox = root.querySelector('.wui-paste-box');
  const pasteTa = root.querySelector('.wui-paste-ta');
  const pasteApply = root.querySelector('.wui-paste-apply');
  if (pasteToggle && pasteBox) pasteToggle.addEventListener('click', () => { pasteBox.classList.toggle('open'); if (pasteBox.classList.contains('open') && pasteTa) pasteTa.focus(); });
  if (pasteApply && pasteTa) pasteApply.addEventListener('click', () => {
    try {
      const obj = JSON.parse(pasteTa.value.trim());
      for (const k of Object.keys(window.WAVE_DISPLAY_DEFAULTS)) {
        if (k in obj) app.params[k] = typeof window.WAVE_DISPLAY_DEFAULTS[k] === 'number' ? Number(obj[k]) : String(obj[k]);
      }
      syncUI(); app.render(); pasteBox.classList.remove('open'); pasteTa.value = '';
    } catch (e) { pasteApply.textContent = 'JSON格式有误'; setTimeout(() => { pasteApply.textContent = '应用 JSON'; }, 1400); }
  });

  const viewBtn = root.querySelector('.wui-view-btn');
  if (viewBtn) viewBtn.addEventListener('click', () => app.resetView());
  const resetBtn = root.querySelector('.wui-reset-btn');
  if (resetBtn) resetBtn.addEventListener('click', () => { Object.assign(app.params, window.WAVE_DISPLAY_DEFAULTS); app.flowing = true; syncUI(); app.render(); });
  const expBtn = root.querySelector('.wui-export-btn');
  if (expBtn) expBtn.addEventListener('click', () => app.exportPNG());

  const origCb = app.onStateChange;
  app.onStateChange = (kind, val) => { origCb(kind, val); if (kind === 'fps' && fpsEl) fpsEl.textContent = `${val} FPS`; if (kind === 'params') syncUI(); };
  syncUI();
  return { setOpen, syncUI };
}

window.mountWaveDisplayControls = mountWaveDisplayControls;
