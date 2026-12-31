// Controller for M:PY v8 1-Bit Mathematical Wave Interface (Zero Audio, Zero Side Stripes)
const B1_SLIDERS = [
  { key: 'waveK',     label: '波数疏密 k',   min: 0.16, max: 0.85, step: 0.02, unit: '' },
  { key: 'phaseBeta', label: '相位深度 β',   min: 1.0,  max: 11.0, step: 0.2,  unit: '' },
  { key: 'flowSpeed', label: '流动速度',     min: 0.0,  max: 2.5,  step: 0.05, unit: '×' },
  { key: 'contrast',  label: '1-Bit 对比度', min: 0.5,  max: 2.2,  step: 0.05, unit: '×' }
];

function initBit1UI() {
  const studio = new Bit1Studio(document.getElementById('bit1-stage'));
  window.__bit1 = studio;

  const rail = document.getElementById('bit1-btn-rail');
  rail.innerHTML = '';
  studio.buttons = [];
  BIT1_SCENES.forEach((sc, idx) => {
    const cv = document.createElement('canvas');
    cv.className = 'b1-btn-slot';
    cv.dataset.sceneId = sc.id;
    cv.setAttribute('role', 'button');
    cv.setAttribute('aria-label', `${sc.code} ${sc.zh} ${sc.en}`);
    rail.appendChild(cv);
    const btn = new Bit1TextButton(cv, sc, (cfg, ux) => {
      const originU = (idx + ux) / BIT1_SCENES.length;
      studio.selectScene(cfg.id, Core.clamp(originU, 0.08, 0.92), 0.06, false);
    });
    btn.active = (sc.id === studio.activeSceneId);
    studio.buttons.push(btn);
  });

  const syncMeta = () => {
    const sc = BIT1_SCENES.find(s => s.id === studio.activeSceneId);
    const sl = document.getElementById('b1-scene-label');
    if (sl) sl.textContent = sc ? `${sc.code} · ${sc.en} // ${sc.sub}` : 'UPLOAD // CUSTOM 1-BIT IMAGE FIELD';
    const ml = document.getElementById('b1-mode-label');
    const mNames = { wave1bit: 'WAVE 1-BIT', bayer1bit: 'BAYER 4×4', atkinson1bit: 'ATKINSON 1-BIT', screen1bit: 'WAVE SCREEN' };
    if (ml) ml.textContent = `MODE: ${mNames[studio.params.mode] || studio.params.mode} · ${studio.params.pixelScale}PX`;
    document.querySelectorAll('#b1-modes .b1-act').forEach(b => b.classList.toggle('on', b.dataset.m === studio.params.mode));
    document.querySelectorAll('#b1-scales .b1-act').forEach(b => b.classList.toggle('on', Number(b.dataset.sc) === studio.params.pixelScale));
    const invB = document.getElementById('b1-inv-btn'); if (invB) invB.classList.toggle('on', studio.params.invert);
    const rgbB = document.getElementById('b1-rgb-btn'); if (rgbB) rgbB.classList.toggle('on', studio.params.kineticRgb);
  };
  studio.onSceneChange = syncMeta;

  const sh = document.getElementById('b1-sliders');
  if (sh) {
    sh.innerHTML = '<div class="b1-sec-h">04 / 数学波场微调</div>';
    B1_SLIDERS.forEach(def => {
      const row = document.createElement('div'); row.className = 'b1-row';
      const dec = def.step < 1 ? (def.step < 0.1 ? 2 : 1) : 0;
      row.innerHTML = `<div class="b1-row-top"><span>${def.label}</span><span class="bv">${Number(studio.params[def.key]).toFixed(dec)}${def.unit}</span></div>
        <input type="range" min="${def.min}" max="${def.max}" step="${def.step}" value="${studio.params[def.key]}" />`;
      const inp = row.querySelector('input'), bv = row.querySelector('.bv');
      inp.addEventListener('input', () => {
        const v = parseFloat(inp.value);
        studio.params[def.key] = v;
        bv.textContent = Number(v).toFixed(dec) + def.unit;
      });
      sh.appendChild(row);
    });
  }

  document.querySelectorAll('#b1-modes .b1-act').forEach(b => b.addEventListener('click', () => { studio.params.mode = b.dataset.m; studio.triggerPulse(); syncMeta(); }));
  document.querySelectorAll('#b1-scales .b1-act').forEach(b => b.addEventListener('click', () => { studio.setPixelScale(Number(b.dataset.sc)); syncMeta(); }));
  const invB = document.getElementById('b1-inv-btn');
  if (invB) invB.addEventListener('click', () => { studio.params.invert = !studio.params.invert; studio.triggerPulse(); syncMeta(); });
  const rgbB = document.getElementById('b1-rgb-btn');
  if (rgbB) rgbB.addEventListener('click', () => { studio.params.kineticRgb = !studio.params.kineticRgb; syncMeta(); });
  const pB = document.getElementById('b1-pulse-btn');
  if (pB) pB.addEventListener('click', () => studio.triggerPulse());

  const ti = document.getElementById('b1-text-in'), mt = document.getElementById('b1-morph-txt');
  const applyTxt = () => { if (ti) studio.setCustomText(ti.value); };
  if (mt) mt.addEventListener('click', applyTxt);
  if (ti) ti.addEventListener('keydown', (e) => { if (e.key === 'Enter') applyTxt(); });

  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => { const img = new Image(); img.onload = () => studio.loadUploadedImage(img); img.src = reader.result; };
    reader.readAsDataURL(file);
  };
  const fi = document.getElementById('b1-file'), ub = document.getElementById('b1-up-btn');
  if (ub && fi) { ub.addEventListener('click', () => fi.click()); fi.addEventListener('change', () => { if (fi.files[0]) handleFile(fi.files[0]); fi.value = ''; }); }
  const dz = document.getElementById('b1-drop-zone'), dh = document.getElementById('b1-drop-hint');
  if (dz && dh) {
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dh.classList.add('show'); });
    dz.addEventListener('dragleave', () => dh.classList.remove('show'));
    dz.addEventListener('drop', (e) => { e.preventDefault(); dh.classList.remove('show'); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); });
  }
  const ex = document.getElementById('b1-export-btn');
  if (ex) ex.addEventListener('click', () => studio.exportPNG());

  syncMeta();
  return studio;
}

if (document.getElementById('bit1-stage') && !window.__SKIP_AUTO_B1) {
  window.addEventListener('DOMContentLoaded', () => initBit1UI());
}
