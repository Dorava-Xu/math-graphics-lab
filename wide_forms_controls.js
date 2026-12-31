// M:PY Wide-Wave Forms ('宽波造形') — 8-Form Morph Bar, Paper Mode & Parameter Controller
const WF_SLIDERS = [
  { key: 'spacingPx', label: '线条间距',   min: 16,   max: 52,   step: 1,    fmt: v => `${Math.round(v)}px` },
  { key: 'reachPx',   label: '包络留白',   min: 90,   max: 440,  step: 5,    fmt: v => `${Math.round(v)}px` },
  { key: 'levels',    label: '等值线层数', min: 1,    max: 3,    step: 1,    fmt: v => `${Math.round(v)} 层` },
  { key: 'lineWidth', label: '基础线宽',   min: 0.60, max: 2.20, step: 0.05, fmt: v => `${v.toFixed(2)}px` },
  { key: 'rgbLag',    label: 'RGB 色散',   min: 0.00, max: 2.80, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'flowSpeed', label: '呼吸流速',   min: 0.00, max: 3.00, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'breathAmp', label: '动态呼吸幅', min: 0.00, max: 1.80, step: 0.05, fmt: v => v.toFixed(2) },
  { key: 'contrast',  label: '画面对比度', min: 0.70, max: 1.60, step: 0.02, fmt: v => v.toFixed(2) }
];

function copyWfText(txt, btn, okLabel) {
  const prev = btn.textContent;
  const done = () => { btn.textContent = okLabel; setTimeout(() => { btn.textContent = prev; }, 1500); };
  const fb = () => {
    const t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} document.body.removeChild(t);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fb); else fb();
}

function mountWideFormsControls(app, root) {
  const screenEl = root.querySelector('.wui-screen');
  const drawer = root.querySelector('.wui-drawer');
  const toggleBtn = root.querySelector('.wui-toggle-btn');
  const closeBtn = root.querySelector('.wui-close-btn');
  const paperBtn = root.querySelector('.wui-paper-btn');
  const nodesBtn = root.querySelector('.wui-nodes-btn');
  const reformBtn = root.querySelector('.wui-reform-btn');
  const fullBtn = root.querySelector('.wui-full-btn');
  const pngBtn = root.querySelector('.wui-png-btn');
  const descEl = root.querySelector('.wui-hint');
  const fpsEl = root.querySelector('.wui-fps');
  const sliderBox = root.querySelector('.wui-sliders');
  const formBtns = [...root.querySelectorAll('[data-form]')];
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
  if (pngBtn) pngBtn.addEventListener('click', () => app.exportPNG());
  if (reformBtn) reformBtn.addEventListener('click', () => { app.setForm(app.params.form, true); syncUI(); });

  const syncUI = () => {
    formBtns.forEach(b => b.classList.toggle('on', b.dataset.form === app.params.form));
    root.classList.toggle('is-light-pal', !!app.params.paperMode);
    if (screenEl) screenEl.style.background = app.params.paperMode ? '#F1ECE5' : '#0F0F11';
    if (paperBtn) { paperBtn.classList.toggle('on', !!app.params.paperMode); paperBtn.textContent = app.params.paperMode ? '暗黑 RGB' : '宣纸版画'; }
    if (nodesBtn) { nodesBtn.classList.toggle('on', !!app.params.showNodes); nodesBtn.textContent = app.params.showNodes ? '波源点: 开' : '波源点: 关'; }
    const fObj = window.WIDE_FORMS?.[app.params.form];
    if (descEl && fObj) descEl.textContent = `${fObj.name} · 拖动白点拉扯形状 · 双击加点 · 右键删点`;
    WF_SLIDERS.forEach(s => { const ref = inputs[s.key]; if (!ref) return; ref.inp.value = app.params[s.key]; ref.val.textContent = s.fmt(app.params[s.key]); });
  };

  formBtns.forEach(b => b.addEventListener('click', () => { app.setForm(b.dataset.form, true); syncUI(); }));
  if (paperBtn) paperBtn.addEventListener('click', () => { app.params.paperMode = !app.params.paperMode; syncUI(); app.render(); });
  if (nodesBtn) nodesBtn.addEventListener('click', () => { app.params.showNodes = !app.params.showNodes; syncUI(); app.render(); });

  const formOrder = ['jellyfish', 'mitosis', 'chladni', 'roche', 'typhoon', 'lemniscate', 'vase', 'islands'];
  window.addEventListener('keydown', (e) => {
    const tg = (e.target && e.target.tagName) || '';
    if (tg === 'INPUT' || tg === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (k === 'p') setOpen(!drawer.classList.contains('open'));
    else if (k === ' ') { e.preventDefault(); app.paused = !app.paused; }
    else if (k >= '1' && k <= '8') { app.setForm(formOrder[Number(k) - 1], true); syncUI(); }
    else if (e.key === 'Escape' && root.classList.contains('is-fullscreen')) setFull(false);
  });

  WF_SLIDERS.forEach(s => {
    const row = document.createElement('label'); row.className = 'wui-srow';
    row.innerHTML = `<div class="wui-shead"><span>${s.label}</span><span class="wui-sval">${s.fmt(app.params[s.key])}</span></div>
      <input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${app.params[s.key]}" />`;
    const inp = row.querySelector('input'), val = row.querySelector('.wui-sval');
    inp.addEventListener('input', () => { const v = parseFloat(inp.value); app.params[s.key] = v; val.textContent = s.fmt(v); app.render(); });
    inputs[s.key] = { inp, val }; sliderBox.appendChild(row);
  });

  const copyBtn = root.querySelector('.wui-copy-btn');
  if (copyBtn) copyBtn.addEventListener('click', () => {
    const payload = JSON.stringify({ exhibit: 'wide_wave_forms', ...app.params }, null, 2);
    window.__lastCopiedParams = payload; copyWfText(payload, copyBtn, '✓ 已复制');
  });
  const pasteToggle = root.querySelector('.wui-paste-btn'), pasteBox = root.querySelector('.wui-paste-box');
  const pasteTa = root.querySelector('.wui-paste-ta'), pasteApply = root.querySelector('.wui-paste-apply');
  if (pasteToggle && pasteBox) pasteToggle.addEventListener('click', () => { pasteBox.classList.toggle('open'); if (pasteBox.classList.contains('open') && pasteTa) pasteTa.focus(); });
  if (pasteApply && pasteTa) pasteApply.addEventListener('click', () => {
    try {
      const obj = JSON.parse(pasteTa.value.trim());
      if (obj.form && window.WIDE_FORMS?.[obj.form]) app.setForm(obj.form, false);
      for (const k of Object.keys(window.WIDE_DEFAULTS)) {
        if (!(k in obj)) continue;
        const defT = typeof window.WIDE_DEFAULTS[k];
        if (defT === 'number') app.params[k] = Number(obj[k]);
        else if (defT === 'boolean') app.params[k] = !!obj[k];
        else app.params[k] = String(obj[k]);
      }
      syncUI(); app.render(); pasteBox.classList.remove('open'); pasteTa.value = '';
    } catch (e) { pasteApply.textContent = 'JSON有误'; setTimeout(() => { pasteApply.textContent = '应用 JSON'; }, 1400); }
  });
  const resetBtn = root.querySelector('.wui-reset-btn');
  if (resetBtn) resetBtn.addEventListener('click', () => { Object.assign(app.params, window.WIDE_DEFAULTS); app.setForm(app.params.form, false); syncUI(); });
  const expBtn = root.querySelector('.wui-export-btn');
  if (expBtn) expBtn.addEventListener('click', () => app.exportPNG());

  const origCb = app.onStateChange;
  app.onStateChange = (kind, val) => { origCb(kind, val); if (kind === 'fps' && fpsEl) fpsEl.textContent = `${val} FPS`; };
  syncUI();
  return { setOpen, setFull, syncUI };
}

window.mountWideFormsControls = mountWideFormsControls;