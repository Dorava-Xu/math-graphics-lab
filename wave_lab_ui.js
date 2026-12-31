// UI Controller for Wave Sculpture & Image Engraving Studio (Zero Audio, Zero Side Stripes)
const WL_SLIDERS = [
  { key: 'waveK',     label: '空间波数 k（疏密）', min: 0.12, max: 0.58, step: 0.01, unit: '' },
  { key: 'phaseBeta', label: '相位折射深度 β',     min: 0.8,  max: 12.0, step: 0.2,  unit: 'rad' },
  { key: 'crossMix',  label: '交叉双波干涉度',     min: 0.0,  max: 1.0,  step: 0.05, unit: '' },
  { key: 'waveAngle', label: '波前倾斜角度',       min: -90,  max: 90,   step: 2,    unit: '°' },
  { key: 'flowSpeed', label: '相位流动速度',       min: 0.0,  max: 2.6,  step: 0.05, unit: '×' },
  { key: 'rgbLag',    label: '三帧 RGB 色散',      min: 0.0,  max: 2.5,  step: 0.05, unit: '×' },
  { key: 'contrast',  label: '明暗雕塑对比度',     min: 0.5,  max: 2.2,  step: 0.05, unit: '×' }
];

function initWaveLabUI(canvasId = 'wave-canvas') {
  const lab = new WaveSculptureLab(document.getElementById(canvasId));
  window.__waveLab = lab;

  const syncPills = () => {
    document.querySelectorAll('#wl-sources .wl-btn[data-src]').forEach(b => b.classList.toggle('active', b.dataset.src === lab.params.source));
    document.querySelectorAll('#wl-algos .wl-btn[data-algo]').forEach(b => b.classList.toggle('active', b.dataset.algo === lab.params.algo));
    document.querySelectorAll('#wl-interacts .wl-btn[data-inter]').forEach(b => b.classList.toggle('active', b.dataset.inter === lab.params.interactMode));
    const tw = document.getElementById('wl-text-wrap');
    if (tw) tw.style.display = lab.params.source === 'text' ? 'block' : 'none';
    lab.canvas.style.cursor = lab.params.interactMode === 'reveal' ? 'crosshair' : 'default';
  };

  const buildSliders = () => {
    const host = document.getElementById('wl-sliders');
    if (!host) return;
    host.innerHTML = '<div class="wl-sec-h">三、光学与波场精细调参</div>';
    WL_SLIDERS.forEach(def => {
      const row = document.createElement('div');
      row.className = 'wl-row';
      const dec = def.step < 1 ? (def.step < 0.1 ? 2 : 1) : 0;
      row.innerHTML = `<div class="wl-row-top"><span>${def.label}</span><span class="wl-val">${Number(lab.params[def.key]).toFixed(dec)}${def.unit}</span></div>
        <input type="range" min="${def.min}" max="${def.max}" step="${def.step}" value="${lab.params[def.key]}" />`;
      const inp = row.querySelector('input'), val = row.querySelector('.wl-val');
      inp.addEventListener('input', () => {
        const v = parseFloat(inp.value);
        lab.params[def.key] = v;
        val.textContent = Number(v).toFixed(dec) + def.unit;
        if (['waveK', 'phaseBeta', 'waveAngle', 'contrast'].includes(def.key)) lab.cacheDirty = true;
        lab.render();
      });
      host.appendChild(row);
    });
    const addChk = (key, label) => {
      const l = document.createElement('label');
      l.className = 'wl-chk';
      l.innerHTML = `<span>${label}</span><input type="checkbox" ${lab.params[key] ? 'checked' : ''} style="accent-color:#18181B;" />`;
      l.querySelector('input').addEventListener('change', (e) => {
        lab.params[key] = e.target.checked;
        if (key === 'invertImg') lab.cacheDirty = true;
        lab.render();
      });
      host.appendChild(l);
    };
    addChk('maskBg', '背景纯黑裁切（让雕塑悬空）');
    addChk('invertImg', '明暗反相（适合白底线稿/Logo）');
  };

  document.querySelectorAll('#wl-sources .wl-btn[data-src]').forEach(b => {
    b.addEventListener('click', () => { lab.loadSource(b.dataset.src); syncPills(); });
  });
  document.querySelectorAll('#wl-algos .wl-btn[data-algo]').forEach(b => {
    b.addEventListener('click', () => { lab.params.algo = b.dataset.algo; lab.cacheDirty = true; syncPills(); lab.render(); });
  });
  document.querySelectorAll('#wl-interacts .wl-btn[data-inter]').forEach(b => {
    b.addEventListener('click', () => { lab.params.interactMode = b.dataset.inter; lab.reveals = []; syncPills(); lab.render(); });
  });

  const ti = document.getElementById('wl-text-in');
  if (ti) ti.addEventListener('input', () => { lab.params.textStr = ti.value; lab.loadSource('text'); });

  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => { lab.loadUploadedImage(img); syncPills(); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };
  const fi = document.getElementById('wl-file');
  const upBtn = document.getElementById('btn-upload');
  if (upBtn && fi) {
    upBtn.addEventListener('click', () => fi.click());
    fi.addEventListener('change', () => { if (fi.files && fi.files[0]) handleFile(fi.files[0]); fi.value = ''; });
  }
  const dz = document.getElementById('wl-drop-zone'), dh = document.getElementById('wl-drop-hint');
  if (dz && dh) {
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dh.classList.add('show'); });
    dz.addEventListener('dragleave', () => dh.classList.remove('show'));
    dz.addEventListener('drop', (e) => { e.preventDefault(); dh.classList.remove('show'); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); });
  }

  const rBtn = document.getElementById('btn-wl-reset');
  if (rBtn) rBtn.addEventListener('click', () => { Object.assign(lab.params, WAVE_LAB_DEFAULTS); lab.loadSource(lab.params.source); buildSliders(); syncPills(); });
  const pBtn = document.getElementById('btn-wl-png');
  if (pBtn) pBtn.addEventListener('click', () => lab.exportPNG());

  buildSliders();
  syncPills();
  return lab;
}

if (document.getElementById('wave-canvas') && !window.__SKIP_AUTO_WL) {
  window.addEventListener('DOMContentLoaded', () => initWaveLabUI('wave-canvas'));
}
