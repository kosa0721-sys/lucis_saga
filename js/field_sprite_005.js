// FIELD-SPRITE-005（専用ローカル枝 feat/field-sprite-005-local）。第1章主要人物10名の正式技術加工版（正本台帳v19 #vtyiyy の approved_derivative）を
// 640x576 高精細レイヤー（#v7ryq8 / #h5zr8k 方式）で通常配置のまま描く。128x112セルを等倍（レイヤーpx）で置き、足元 (64,104) を既存の足元基準（タイル上端+14論理px）に合わせる。
// 論理 160x144・16pxタイル・移動・当たり判定・UI は変更しない。戦闘・その他の画面は従来どおり。
'use strict';
const FS5 = (() => {
  const K = 4, LW = 160, LH = 144;
  const CHARS = ['hero', 'deku', 'elena', 'lily', 'nou', 'bou', 'moran', 'baltor', 'gard', 'zeno'];
  const DIRS4 = ['down', 'left', 'right', 'up'];
  const S = { on: true };
  const F = { S, ready: false, failed: false, img: {}, ents: null, cam: null, samples: [], rects: {}, frames: 0 };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const scr = document.getElementById('screen');
  const low = mk(LW, LH), lg = low.getContext('2d'); lg.imageSmoothingEnabled = false;
  const a1 = mk(LW, LH), c1 = a1.getContext('2d', { willReadFrequently: true });
  const uiL = mk(LW, LH), cu = uiL.getContext('2d');
  const cv = mk(LW * K, LH * K); cv.id = 'fs5layer';
  cv.style.cssText = 'position:absolute;pointer-events:none;image-rendering:pixelated;display:none;';
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  F.init = async () => {
    try {
      await Promise.all(CHARS.flatMap(n => DIRS4.flatMap(d => [0, 1].map(async s => {
        const im = new Image(); im.src = 'assets/field_sprite_005/' + n + '/' + d + '_' + s + '.png?v=26'; await im.decode();
        F.img[n + '_' + d + '_' + s] = im;
      }))));
      F.ready = true;
    } catch (e) { F.failed = true; console.error('FS5 load failed', e); }
  };
  F.active = () => S.on && F.ready && Game.mode === 'field';
  const mount = () => {
    const par = scr.parentElement; if (getComputedStyle(par).position === 'static') par.style.position = 'relative';
    if (!cv.parentElement) par.appendChild(cv);
    const r = scr.getBoundingClientRect(), pr = par.getBoundingClientRect();
    cv.style.left = (r.left - pr.left) + 'px'; cv.style.top = (r.top - pr.top) + 'px';
    cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
  };
  // UI.draw の直前：フィールドだけの画面を保存
  F.beforeUI = () => { if (!F.active()) return; c1.clearRect(0, 0, LW, LH); c1.drawImage(scr, 0, 0); };
  const diffUI = () => {
    const a = c1.getImageData(0, 0, LW, LH).data, b = ctx.getImageData(0, 0, LW, LH).data, o = cu.createImageData(LW, LH), d = o.data; let n = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) { d[i] = b[i]; d[i + 1] = b[i + 1]; d[i + 2] = b[i + 2]; d[i + 3] = 255; n++; }
    }
    cu.putImageData(o, 0, 0); return n;
  };
  const blitLow = () => { g.imageSmoothingEnabled = false; g.drawImage(low, 0, 0, LW, LH, 0, 0, LW * K, LH * K); };
  const drawChar = (name, dir, step, x, y, cx, cy, sx, id) => {
    const im = F.img[name + '_' + (DIRS4.includes(dir) ? dir : 'down') + '_' + (step ? 1 : 0)]; if (!im) return;
    const footX = (x - cx + 8 + sx) * K, footY = (y - cy + 14) * K;
    g.drawImage(im, Math.round(footX - 64), Math.round(footY - 104));
    F.rects[id || name] = { name, dir, step: step ? 1 : 0, footX, footY, x, y };
  };
  // render() の最後（UI・フェードの後）
  F.afterRender = () => {
    if (!F.active() || !F.ents) { if (cv.style.display !== 'none') { cv.style.display = 'none'; scr.style.visibility = ''; } return; }
    const t0 = performance.now();
    mount();
    const uiPx = diffUI();
    const { cx, cy, px, py } = F.cam, m = Game.map;
    const sx = Game.shake ? ((Game.shake & 4) ? 2 : -2) : 0;
    lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, LW, LH);
    lg.save(); lg.translate(sx, 0);
    lg.fillStyle = PAL[m.fill === '#' ? 3 : 0]; lg.fillRect(-4, 0, LW + 8, LH);
    const x0 = Math.floor(cx / TS) - 1, y0 = Math.floor(cy / TS) - 1;
    for (let ty = y0; ty <= y0 + 11; ty++) for (let tx = x0; tx <= x0 + 12; tx++) lg.drawImage(tileSprite(tileAt(tx, ty), tx, ty), tx * TS - cx, ty * TS - cy);
    const ped = m.pedestal; if (ped && Game.S.flags.bossDown && !Bag.has('orb')) lg.drawImage(SPR.orb, ped.x * TS - cx + 3, ped.y * TS - cy - 1 + ((Game.frame >> 4) % 2));
    lg.restore();
    g.clearRect(0, 0, cv.width, cv.height);
    blitLow();
    F.rects = {};
    for (const e of F.ents) {
      if (e.hi) { drawChar(e.hi, e.dir, e.step, e.x, e.ey, cx, cy, sx, e.id); continue; }
      lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, LW, LH);
      lg.save(); lg.translate(sx, 0); e.drawLow(lg); lg.restore();
      blitLow();
    }
    if (m.dark) {
      lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, LW, LH); lg.save(); lg.translate(sx, 0); lg.drawImage(Game.darkMask, Math.round(px - cx + 8 - LW), Math.round(py - cy + 8 - LH)); lg.restore();
      blitLow();
    }
    if (uiPx) { g.imageSmoothingEnabled = false; g.drawImage(uiL, 0, 0, LW, LH, 0, 0, LW * K, LH * K); }
    if (typeof FADE !== 'undefined' && FADE > 0) { g.globalAlpha = Math.min(1, FADE); g.fillStyle = PAL[3]; g.fillRect(0, 0, cv.width, cv.height); g.globalAlpha = 1; }
    scr.style.visibility = 'hidden';
    cv.style.display = 'block';
    F.frames++; F.samples.push(performance.now() - t0); if (F.samples.length > 600) F.samples.shift();
  };
  F.perf = () => { const s = F.samples.slice().sort((a, b) => a - b); if (!s.length) return null; return { n: s.length, median: s[Math.floor(s.length / 2)], p95: s[Math.floor(s.length * 0.95)], max: s[s.length - 1] }; };
  F.npcChar = n => { const s = n.def.spr; return s && s !== 'hero' && CHARS.includes(s) ? s : null; };
  F.init();
  return F;
})();
