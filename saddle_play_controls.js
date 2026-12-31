// M:PY Saddle Play ('鞍点游戏') — Dual-Mode Switcher (Saddle Slip <-> Mitosis Trap), 8-Stage Bar & Parameter Drawer
const SP_SLIDERS = [
  { key: 'spacingPx',   label: '线条间距',   min: 22,   max: 52,   step: 1,    fmt: v => `${Math.round(v)}px` },
  { key: 'reachPx',     label: '包络留白',   min: 140,  max: 420,  step: 5,    fmt: v => `${Math.round(v)}px` },
  { key: 'lineWidth',   label: '基础线宽',   min: 0.60, max: 2.20, step: 0.05, fmt: v => `${v.toFixed(2)}px` },
  { key: 'rgbLag',      label: 'RGB 色散',   min: 0.00, max: 2.80, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'breathSpeed', label: '波场呼吸速', min: 0.00, max: 2.20, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'contrast',    label: '画面对比度', min: 0.70, max: 1.60, step: 0.02, fmt: v => v.toFixed(2) }
];

function copySpText(txt, btn, okLabel) {
  const prev = btn.textContent;
  const done = () => { btn.textContent = okLabel; setTimeout(() => { btn.textContent = prev; }, 1500); };
  const fb = () => {
    const t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} document.body.removeChild(t);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fb); else fb();
}

function mountSaddlePlayControls(app, root) {
  const screenEl = root.querySelector('.wui-screen');
  const drawer = root.querySelector('.wui-drawer');
  const toggleBtn = root.querySelector('.wui-toggle-btn[data-act="drawer"]');
  const closeBtn = root.querySelector('.wui-close-btn');
  const paperBtn = root.querySelector('.wui-paper-btn');
  const resetLvlBtn = root.querySelector('.wui-reset-lvl-btn');
  const fullBtn = root.querySelector('.wui-full-btn');
  const pngBtn = root.querySelector('.wui-png-btn');
  const hintEl = root.querySelector('.wui-hint') || document.querySelector('.wui-hint');
  const fpsEl = root.querySelector('.wui-fps');
  const sliderBox = root.querySelector('.wui-sliders');
  const modeBtns = [...root.querySelectorAll('[data-mode]')];
  const lvlBtns = [...root.querySelectorAll('[data-lvl]')];
  const inputs = {};

  const setOpen = (open) => { drawer.classList.toggle('open', open); if (toggleBtn) toggleBtn.classList.toggle('on', open); };
  const setFull = (full) => {
    root.classList.toggle('is-fullscreen', full);
    document.body.classList.toggle('wui-body-full', full);
    if (fullBtn) { fullBtn.classList.toggle('on', full); fullBtn.textContent = full ? '✕ 退出满屏' : '⛶ 满屏查看'; }
    requestAnimationFrame(() => { app.resize(); app.syncNodePositions(); app.render(); });
  };

  if (toggleBtn) toggleBtn.addEventListener('click', () => setOpen(!drawer.classList.contains('open')));
  if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
  if (fullBtn) fullBtn.addEventListener('click', () => setFull(!root.classList.contains('is-fullscreen')));
  if (pngBtn) pngBtn.addEventListener('click', () => app.exportPNG());
  if (resetLvlBtn) resetLvlBtn.addEventListener('click', () => { app.loadStage(app.mode, app.levelIdx); syncUI(); });

  const syncUI = () => {
    const isSlip = app.mode === 'slip';
    const list = isSlip ? window.SLIP_LEVELS : window.TRAP_LEVELS;
    const lv = list[app.levelIdx];
    modeBtns.forEach(b => b.classList.toggle('on', b.dataset.mode === app.mode));
    lvlBtns.forEach((b, i) => {
      b.classList.toggle('on', i === app.levelIdx);
      b.textContent = list[i] ? list[i].name : `${isSlip ? 'S' : 'T'}${i + 1}`;
    });
    root.classList.toggle('is-light-pal', !!app.params.paperMode);
    if (screenEl) screenEl.style.background = app.params.paperMode ? '#F1ECE5' : '#0F0F11';
    if (paperBtn) { paperBtn.classList.toggle('on', !!app.params.paperMode); paperBtn.textContent = app.params.paperMode ? '暗黑 RGB' : '宣纸版画'; }
    if (hintEl && lv) hintEl.textContent = lv.hint;
    SP_SLIDERS.forEach(s => { const ref = inputs[s.key]; if (!ref) return; ref.inp.value = app.params[s.key]; ref.val.textContent = s.fmt(app.params[s.key]); });
  };

  modeBtns.forEach(b => b.addEventListener('click', () => { app.loadStage(b.dataset.mode, 0); syncUI(); }));
  lvlBtns.forEach(b => b.addEventListener('click', () => { app.loadStage(app.mode, Number(b.dataset.lvl)); syncUI(); }));
  if (paperBtn) paperBtn.addEventListener('click', () => { app.params.paperMode = !app.params.paperMode; syncUI(); app.render(); });

  window.addEventListener('keydown', (e) => {
    const tg = (e.target && e.target.tagName) || '';
    if (tg === 'INPUT' || tg === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (k === 'p') setOpen(!drawer.classList.contains('open'));
    else if (e.key === 'Tab') { e.preventDefault(); app.loadStage(app.mode === 'slip' ? 'trap' : 'slip', 0); syncUI(); }
    else if (k >= '1' && k <= '4') { app.loadStage(app.mode, Number(k) - 1); syncUI(); }
    else if (e.key === 'Escape' && root.classList.contains('is-fullscreen')) setFull(false);
  });

  SP_SLIDERS.forEach(s => {
    const row = document.createElement('label'); row.className = 'wui-srow';
    row.innerHTML = `<div class="wui-shead"><span>${s.label}</span><span class="wui-sval">${s.fmt(app.params[s.key])}</span></div>
      <input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${app.params[s.key]}" />`;
    const inp = row.querySelector('input'), val = row.querySelector('.wui-sval');
    inp.addEventListener('input', () => { const v = parseFloat(inp.value); app.params[s.key] = v; val.textContent = s.fmt(v); app.render(); });
    inputs[s.key] = { inp, val }; sliderBox.appendChild(row);
  });

  const copyBtn = root.querySelector('.wui-copy-btn');
  if (copyBtn) copyBtn.addEventListener('click', () => {
    const payload = JSON.stringify({ game: 'saddle_play', mode: app.mode, level: app.levelIdx + 1, ...app.params }, null, 2);
    window.__lastCopiedParams = payload; copySpText(payload, copyBtn, '✓ 已复制');
  });
  const pasteToggle = root.querySelector('.wui-paste-btn'), pasteBox = root.querySelector('.wui-paste-box');
  const pasteTa = root.querySelector('.wui-paste-ta'), pasteApply = root.querySelector('.wui-paste-apply');
  if (pasteToggle && pasteBox) pasteToggle.addEventListener('click', () => { pasteBox.classList.toggle('open'); if (pasteBox.classList.contains('open') && pasteTa) pasteTa.focus(); });
  if (pasteApply && pasteTa) pasteApply.addEventListener('click', () => {
    try {
      const obj = JSON.parse(pasteTa.value.trim());
      if (obj.mode === 'slip' || obj.mode === 'trap') app.loadStage(obj.mode, Number(obj.level || 1) - 1);
      for (const k of Object.keys(window.SADDLE_DEFAULTS)) {
        if (!(k in obj) || k === 'mode') continue;
        const defT = typeof window.SADDLE_DEFAULTS[k];
        if (defT === 'number') app.params[k] = Number(obj[k]);
        else if (defT === 'boolean') app.params[k] = !!obj[k];
        else app.params[k] = String(obj[k]);
      }
      syncUI(); app.render(); pasteBox.classList.remove('open'); pasteTa.value = '';
    } catch (e) { pasteApply.textContent = 'JSON有误'; setTimeout(() => { pasteApply.textContent = '应用 JSON'; }, 1400); }
  });
  const resetBtn = root.querySelector('.wui-reset-btn');
  if (resetBtn) resetBtn.addEventListener('click', () => {
    const curM = app.mode, curL = app.levelIdx;
    Object.assign(app.params, window.SADDLE_DEFAULTS);
    app.loadStage(curM, curL); syncUI();
  });
  const expBtn = root.querySelector('.wui-export-btn');
  if (expBtn) expBtn.addEventListener('click', () => app.exportPNG());

  const origCb = app.onStateChange;
  app.onStateChange = (kind, val) => {
    origCb(kind, val);
    if (kind === 'fps' && fpsEl) fpsEl.textContent = `${val} FPS`;
    if (kind === 'stage') syncUI();
  };
  syncUI();
  return { setOpen, setFull, syncUI };
}

window.mountSaddlePlayControls = mountSaddlePlayControls;
