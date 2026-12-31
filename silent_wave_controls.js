// M:PY Silent Wave 3D ('静默波纹 · 三维回声潜行') — Dimension Switcher, Sector Bar & Parameter Controller
const SILENT_SLIDERS = [
  { key: 'spacingPx',  label: '波纹间距',   min: 16,   max: 46,   step: 1,    fmt: v => `${Math.round(v)}px` },
  { key: 'sonarRange', label: '声呐范围',   min: 0.65, max: 1.55, step: 0.05, fmt: v => `${v.toFixed(2)}×` },
  { key: 'revealDur',  label: '回波记忆',   min: 2.0,  max: 7.0,  step: 0.2,  fmt: v => `${v.toFixed(1)}s` },
  { key: 'lineWidth',  label: '基础线宽',   min: 0.60, max: 2.00, step: 0.05, fmt: v => `${v.toFixed(2)}px` },
  { key: 'bgLum',      label: '底波明暗',   min: 0.10, max: 0.65, step: 0.02, fmt: v => v.toFixed(2) },
  { key: 'rgbLag',     label: 'RGB 色散',   min: 0.00, max: 2.40, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'flowSpeed',  label: '波纹流速',   min: 0.00, max: 2.00, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'contrast',   label: '画面对比度', min: 0.75, max: 1.55, step: 0.02, fmt: v => v.toFixed(2) }
];
const SILENT_COLOR_KEYS = ['bgHex', 'oceanHex', 'playerHex', 'enemyHex', 'accentHex'];
const SILENT_PAL_ORDER = ['abyssSonar', 'v4Obsidian', 'paperInk', 'jadeDepth'];

function copySilentText(txt, btn, okLabel) {
  const prev = btn.textContent;
  const done = () => { btn.textContent = okLabel; setTimeout(() => { btn.textContent = prev; }, 1500); };
  const fb = () => {
    const t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} document.body.removeChild(t);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fb); else fb();
}

function applySilentPal(app, palKey) {
  const p = window.SILENT_PALETTES?.[palKey]; if (!p) return;
  app.params.palette = palKey; app.params.lightMode = !!p.light;
  SILENT_COLOR_KEYS.forEach(k => { app.params[k] = p[k]; });
}

function mountSilentWaveControls(app, root) {
  const screenEl = root.querySelector('.wui-screen');
  const drawer = root.querySelector('.wui-drawer');
  const toggleBtn = root.querySelector('.wui-toggle-btn[data-act="drawer"]');
  const closeBtn = root.querySelector('.wui-close-btn');
  const palCycleBtn = root.querySelector('.wui-pal-btn');
  const phantomBtn = root.querySelector('.wui-phantom-btn');
  const resetLvlBtn = root.querySelector('.wui-restart-btn');
  const fullBtn = root.querySelector('.wui-full-btn');
  const pngBtn = root.querySelector('.wui-png-btn');
  const hintEl = root.querySelector('.wui-hint') || document.querySelector('.wui-hint');
  const fpsEl = root.querySelector('.wui-fps');
  const sliderBox = root.querySelector('.wui-sliders');
  const dimBtns = [...root.querySelectorAll('[data-dim]')];
  const secBtns = [...root.querySelectorAll('[data-sec]')];
  const palBtns = [...root.querySelectorAll('[data-pal]')];
  const inputs = {};

  const setOpen = (open) => { drawer.classList.toggle('open', open); if (toggleBtn) toggleBtn.classList.toggle('on', open); };
  const setFull = (full) => {
    root.classList.toggle('is-fullscreen', full);
    document.body.classList.toggle('wui-body-full', full);
    if (fullBtn) { fullBtn.classList.toggle('on', full); fullBtn.textContent = full ? '✕ 退出满屏' : '⛶ 满屏查看'; }
    requestAnimationFrame(() => { app.resize(); app.render(); });
  };

  if (toggleBtn) toggleBtn.addEventListener('click', () => setOpen(!drawer.classList.contains('open')));
  if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
  if (fullBtn) fullBtn.addEventListener('click', () => setFull(!root.classList.contains('is-fullscreen')));
  if (pngBtn) pngBtn.addEventListener('click', () => app.exportPNG());
  if (phantomBtn) phantomBtn.addEventListener('click', () => { app.deployPhantom(); syncUI(); });
  if (resetLvlBtn) resetLvlBtn.addEventListener('click', () => { app.loadSector(app.sectorIdx); syncUI(); });

  const syncUI = () => {
    dimBtns.forEach(b => b.classList.toggle('on', b.dataset.dim === app.dim));
    secBtns.forEach((b, i) => b.classList.toggle('on', i === app.sectorIdx));
    palBtns.forEach(b => b.classList.toggle('on', b.dataset.pal === app.params.palette));
    const pObj = window.SILENT_PALETTES?.[app.params.palette];
    if (palCycleBtn) palCycleBtn.textContent = `风格: ${pObj ? pObj.name : '自定义'}`;
    root.classList.toggle('is-light-pal', !!app.params.lightMode);
    if (screenEl) screenEl.style.background = app.params.bgHex;
    const sec = window.SILENT_SECTORS?.[app.sectorIdx];
    if (hintEl && sec) hintEl.textContent = sec.hint;
    SILENT_SLIDERS.forEach(s => { const ref = inputs[s.key]; if (!ref) return; ref.inp.value = app.params[s.key]; ref.val.textContent = s.fmt(app.params[s.key]); });
  };

  dimBtns.forEach(b => b.addEventListener('click', () => { app.setDim(b.dataset.dim); syncUI(); }));
  secBtns.forEach(b => b.addEventListener('click', () => { app.loadSector(Number(b.dataset.sec)); syncUI(); }));
  palBtns.forEach(b => b.addEventListener('click', () => { applySilentPal(app, b.dataset.pal); syncUI(); app.render(); }));
  if (palCycleBtn) palCycleBtn.addEventListener('click', () => {
    const idx = SILENT_PAL_ORDER.indexOf(app.params.palette);
    applySilentPal(app, SILENT_PAL_ORDER[(idx + 1) % SILENT_PAL_ORDER.length]);
    syncUI(); app.render();
  });

  window.addEventListener('keydown', (e) => {
    const tg = (e.target && e.target.tagName) || '';
    if (tg === 'INPUT' || tg === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (k === 'p') setOpen(!drawer.classList.contains('open'));
    else if (e.key === 'Escape' && root.classList.contains('is-fullscreen')) setFull(false);
  });

  SILENT_SLIDERS.forEach(s => {
    const row = document.createElement('label'); row.className = 'wui-srow';
    row.innerHTML = `<div class="wui-shead"><span>${s.label}</span><span class="wui-sval">${s.fmt(app.params[s.key])}</span></div>
      <input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${app.params[s.key]}" />`;
    const inp = row.querySelector('input'), val = row.querySelector('.wui-sval');
    inp.addEventListener('input', () => { const v = parseFloat(inp.value); app.params[s.key] = v; val.textContent = s.fmt(v); app.render(); });
    inputs[s.key] = { inp, val }; sliderBox.appendChild(row);
  });

  const copyBtn = root.querySelector('.wui-copy-btn');
  if (copyBtn) copyBtn.addEventListener('click', () => {
    const payload = JSON.stringify({ game: 'silent_wave_3d', dim: app.dim, sector: app.sectorIdx + 1, ...app.params }, null, 2);
    window.__lastCopiedParams = payload; copySilentText(payload, copyBtn, '✓ 已复制');
  });
  const pasteToggle = root.querySelector('.wui-paste-btn'), pasteBox = root.querySelector('.wui-paste-box');
  const pasteTa = root.querySelector('.wui-paste-ta'), pasteApply = root.querySelector('.wui-paste-apply');
  if (pasteToggle && pasteBox) pasteToggle.addEventListener('click', () => { pasteBox.classList.toggle('open'); if (pasteBox.classList.contains('open') && pasteTa) pasteTa.focus(); });
  if (pasteApply && pasteTa) pasteApply.addEventListener('click', () => {
    try {
      const obj = JSON.parse(pasteTa.value.trim());
      if (obj.palette && window.SILENT_PALETTES?.[obj.palette]) applySilentPal(app, obj.palette);
      if (obj.dim === '2d' || obj.dim === '3d' || obj.dim === 'echo') app.setDim(obj.dim);
      for (const k of Object.keys(window.SILENT_DEFAULTS)) {
        if (!(k in obj)) continue;
        const defT = typeof window.SILENT_DEFAULTS[k];
        if (defT === 'number') app.params[k] = Number(obj[k]);
        else if (defT === 'boolean') app.params[k] = !!obj[k];
        else app.params[k] = String(obj[k]);
      }
      syncUI(); app.render(); pasteBox.classList.remove('open'); pasteTa.value = '';
    } catch (e) { pasteApply.textContent = 'JSON有误'; setTimeout(() => { pasteApply.textContent = '应用 JSON'; }, 1400); }
  });
  const resetBtn = root.querySelector('.wui-reset-btn');
  if (resetBtn) resetBtn.addEventListener('click', () => { Object.assign(app.params, window.SILENT_DEFAULTS); syncUI(); app.render(); });
  const expBtn = root.querySelector('.wui-export-btn');
  if (expBtn) expBtn.addEventListener('click', () => app.exportPNG());

  const origCb = app.onStateChange;
  app.onStateChange = (kind, val) => {
    origCb(kind, val);
    if (kind === 'fps' && fpsEl) fpsEl.textContent = `${val} FPS`;
    if (kind === 'dim' || kind === 'sector') syncUI();
  };
  syncUI();
  return { setOpen, setFull, syncUI };
}

window.mountSilentWaveControls = mountSilentWaveControls;
