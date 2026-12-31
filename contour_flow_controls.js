// M:PY Contour Flow ('塑波') — Sculpt Tool, 6-Level Puzzle + Sandbox, 5-Color & Parameter Controller
const CF_SLIDERS = [
  { key: 'phaseBeta',  label: '浮雕深度 β', min: 8.0,  max: 40.0, step: 0.5,  fmt: v => v.toFixed(1) },
  { key: 'gravity',    label: '坡度引力',   min: 0.40, max: 2.40, step: 0.05, fmt: v => `${v.toFixed(2)}×` },
  { key: 'brushSize',  label: '画笔半径',   min: 0.04, max: 0.18, step: 0.005,fmt: v => v.toFixed(3) },
  { key: 'brushPower', label: '塑形力度',   min: 0.40, max: 2.20, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'disruptAmp', label: '乱波扰乱',   min: 0.00, max: 2.20, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'waveK',      label: '波纹密度 k', min: 0.24, max: 0.72, step: 0.01, fmt: v => v.toFixed(2) },
  { key: 'waveAngle',  label: '波纹倾角 θ', min: -90,  max: 90,   step: 1,    fmt: v => `${Math.round(v)}°` },
  { key: 'lineWidth',  label: '基础线宽',   min: 0.45, max: 2.00, step: 0.05, fmt: v => `${v.toFixed(2)}px` },
  { key: 'bgLum',      label: '底波明暗',   min: 0.06, max: 0.75, step: 0.01, fmt: v => v.toFixed(2) },
  { key: 'contrast',   label: '画面对比度', min: 0.65, max: 1.75, step: 0.02, fmt: v => v.toFixed(2) },
  { key: 'flowSpeed',  label: '波纹流速',   min: 0.00, max: 2.20, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'rgbLag',     label: 'RGB 色散',   min: 0.00, max: 3.20, step: 0.05, fmt: v => v.toFixed(2) }
];
const CF_COLOR_KEYS = ['bgHex', 'oceanHex', 'playerHex', 'enemyHex', 'accentHex'];
const CF_PAL_ORDER = ['moonSculpt', 'celadonRelief', 'paperWoodcut', 'obsidianMono'];

function copyCfText(txt, btn, okLabel) {
  const prev = btn.textContent;
  const done = () => { btn.textContent = okLabel; setTimeout(() => { btn.textContent = prev; }, 1500); };
  const fb = () => {
    const t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} document.body.removeChild(t);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fb); else fb();
}

function applyCfPal(app, palKey) {
  const p = window.SCULPT_PALETTES?.[palKey]; if (!p) return;
  app.params.palette = palKey; app.params.lightMode = !!p.light;
  CF_COLOR_KEYS.forEach(k => { app.params[k] = p[k]; });
}

function mountContourFlowControls(app, root) {
  const screenEl = root.querySelector('.wui-screen');
  const drawer = root.querySelector('.wui-drawer');
  const toggleBtn = root.querySelector('.wui-toggle-btn');
  const closeBtn = root.querySelector('.wui-close-btn');
  const palCycleBtn = root.querySelector('.wui-pal-btn');
  const fullBtn = root.querySelector('.wui-full-btn');
  const undoBtn = root.querySelector('.wui-undo-btn');
  const flatBtn = root.querySelector('.wui-flat-btn');
  const modeBtn = root.querySelector('.wui-mode-btn');
  const lightBtn = root.querySelector('.wui-light-btn');
  const hudBtn = root.querySelector('.wui-hud-btn');
  const burstBtn = root.querySelector('.wui-burst-btn');
  const hintEl = root.querySelector('.wui-hint');
  const fpsEl = root.querySelector('.wui-fps');
  const sliderBox = root.querySelector('.wui-sliders');
  const toolBtns = [...root.querySelectorAll('[data-tool]')];
  const palBtns = [...root.querySelectorAll('[data-pal]')];
  const lvlBtns = [...root.querySelectorAll('[data-lvl]')];
  const surfBtns = [...root.querySelectorAll('[data-surf]')];
  const colorInputs = {};
  CF_COLOR_KEYS.forEach(k => { const el = root.querySelector(`[data-col="${k}"]`); if (el) colorInputs[k] = el; });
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
  if (undoBtn) undoBtn.addEventListener('click', () => app.undo());
  if (flatBtn) flatBtn.addEventListener('click', () => app.clearUserTerrain());
  if (burstBtn) burstBtn.addEventListener('click', () => { if (app.state === 'title') app.loadSandbox('canyon'); else app.spawnPearlBurst(14); });
  if (modeBtn) modeBtn.addEventListener('click', () => {
    if (app.mode === 'puzzle' && app.state === 'play') app.loadSandbox('canyon');
    else app.loadLevel(app.levelIdx || 0);
    syncUI();
  });

  const syncUI = () => {
    toolBtns.forEach(b => b.classList.toggle('on', b.dataset.tool === app.tool));
    palBtns.forEach(b => b.classList.toggle('on', b.dataset.pal === app.params.palette));
    lvlBtns.forEach(b => b.classList.toggle('on', app.mode === 'puzzle' && app.state !== 'title' && Number(b.dataset.lvl) === app.levelIdx));
    const pObj = window.SCULPT_PALETTES?.[app.params.palette];
    if (palCycleBtn) palCycleBtn.textContent = `配色: ${pObj ? pObj.name : '自定义'}`;
    if (modeBtn) modeBtn.textContent = (app.mode === 'sandbox' && app.state === 'play') ? '切回解谜' : '自由沙盒';
    root.classList.toggle('is-light-pal', !!app.params.lightMode);
    if (screenEl) screenEl.style.background = app.params.bgHex;
    if (lightBtn) { lightBtn.classList.toggle('on', !!app.params.lightMode); lightBtn.textContent = app.params.lightMode ? '浅色纸感: 开' : '浅色纸感: 关'; }
    if (hudBtn) { hudBtn.classList.toggle('on', !!app.params.showHud); hudBtn.textContent = app.params.showHud ? '波纹 HUD: 显示' : '波纹 HUD: 隐藏'; }
    CF_COLOR_KEYS.forEach(k => { if (colorInputs[k]) colorInputs[k].value = app.params[k]; });
    CF_SLIDERS.forEach(s => { const ref = inputs[s.key]; if (!ref) return; ref.inp.value = app.params[s.key]; ref.val.textContent = s.fmt(app.params[s.key]); });
  };

  toolBtns.forEach(b => b.addEventListener('click', () => { app.tool = b.dataset.tool; syncUI(); }));
  if (palCycleBtn) palCycleBtn.addEventListener('click', () => {
    const idx = CF_PAL_ORDER.indexOf(app.params.palette);
    applyCfPal(app, CF_PAL_ORDER[(idx + 1) % CF_PAL_ORDER.length]);
    syncUI(); app.render();
  });
  palBtns.forEach(b => b.addEventListener('click', () => { applyCfPal(app, b.dataset.pal); syncUI(); app.render(); }));
  lvlBtns.forEach(b => b.addEventListener('click', () => { app.loadLevel(Number(b.dataset.lvl)); syncUI(); }));
  surfBtns.forEach(b => b.addEventListener('click', () => {
    if (app.mode !== 'sandbox' || app.state !== 'play') app.loadSandbox(b.dataset.surf);
    else app.applySandboxPreset(b.dataset.surf);
    syncUI();
  }));
  if (lightBtn) lightBtn.addEventListener('click', () => { app.params.lightMode = !app.params.lightMode; app.params.palette = 'custom'; syncUI(); app.render(); });
  if (hudBtn) hudBtn.addEventListener('click', () => { app.params.showHud = !app.params.showHud; syncUI(); app.render(); });
  CF_COLOR_KEYS.forEach(k => {
    if (!colorInputs[k]) return;
    colorInputs[k].addEventListener('input', () => { app.params[k] = colorInputs[k].value.toUpperCase(); app.params.palette = 'custom'; syncUI(); app.render(); });
  });

  window.addEventListener('keydown', (e) => {
    const tg = (e.target && e.target.tagName) || '';
    if (tg === 'INPUT' || tg === 'TEXTAREA') return;
    if (e.key.toLowerCase() === 'p') setOpen(!drawer.classList.contains('open'));
    else if (e.key === '1') { app.tool = 'raise'; syncUI(); }
    else if (e.key === '2') { app.tool = 'carve'; syncUI(); }
    else if (e.key === '3') { app.tool = 'smooth'; syncUI(); }
    else if (e.key === 'Escape' && root.classList.contains('is-fullscreen')) setFull(false);
  });

  CF_SLIDERS.forEach(s => {
    const row = document.createElement('label'); row.className = 'wui-srow';
    row.innerHTML = `<div class="wui-shead"><span>${s.label}</span><span class="wui-sval">${s.fmt(app.params[s.key])}</span></div>
      <input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${app.params[s.key]}" />`;
    const inp = row.querySelector('input'), val = row.querySelector('.wui-sval');
    inp.addEventListener('input', () => { const v = parseFloat(inp.value); app.params[s.key] = v; val.textContent = s.fmt(v); app.render(); });
    inputs[s.key] = { inp, val }; sliderBox.appendChild(row);
  });

  const copyBtn = root.querySelector('.wui-copy-btn');
  if (copyBtn) copyBtn.addEventListener('click', () => {
    const payload = JSON.stringify({ game: 'contour_flow', version: 'v1', ...app.params }, null, 2);
    window.__lastCopiedParams = payload; copyCfText(payload, copyBtn, '✓ 已复制');
  });
  const pasteToggle = root.querySelector('.wui-paste-btn'), pasteBox = root.querySelector('.wui-paste-box');
  const pasteTa = root.querySelector('.wui-paste-ta'), pasteApply = root.querySelector('.wui-paste-apply');
  if (pasteToggle && pasteBox) pasteToggle.addEventListener('click', () => { pasteBox.classList.toggle('open'); if (pasteBox.classList.contains('open') && pasteTa) pasteTa.focus(); });
  if (pasteApply && pasteTa) pasteApply.addEventListener('click', () => {
    try {
      const obj = JSON.parse(pasteTa.value.trim());
      if (obj.palette && window.SCULPT_PALETTES?.[obj.palette]) applyCfPal(app, obj.palette);
      for (const k of Object.keys(window.SCULPT_DEFAULTS)) {
        if (!(k in obj)) continue;
        const defT = typeof window.SCULPT_DEFAULTS[k];
        if (defT === 'number') app.params[k] = Number(obj[k]);
        else if (defT === 'boolean') app.params[k] = !!obj[k];
        else app.params[k] = String(obj[k]);
      }
      syncUI(); app.render(); pasteBox.classList.remove('open'); pasteTa.value = '';
    } catch (e) { pasteApply.textContent = 'JSON有误'; setTimeout(() => { pasteApply.textContent = '应用 JSON'; }, 1400); }
  });
  const resetBtn = root.querySelector('.wui-reset-btn');
  if (resetBtn) resetBtn.addEventListener('click', () => { Object.assign(app.params, window.SCULPT_DEFAULTS); syncUI(); app.render(); });
  const expBtn = root.querySelector('.wui-export-btn');
  if (expBtn) expBtn.addEventListener('click', () => app.exportPNG());

  const origCb = app.onStateChange;
  app.onStateChange = (kind, val) => {
    origCb(kind, val);
    if (kind === 'fps' && fpsEl) fpsEl.textContent = `${val} FPS`;
    else if (kind === 'level' && hintEl) { hintEl.textContent = `${val.name} · ${val.hint}`; syncUI(); }
    else if (kind === 'brush') syncUI();
  };
  syncUI();
  return { setOpen, setFull, syncUI };
}

window.mountContourFlowControls = mountContourFlowControls;