// ===== 画面・文字・入力・ウィンドウ =====
'use strict';
const W = 160, H = 144, TS = 16;
const screen = document.getElementById('screen');
const ctx = screen.getContext('2d');
ctx.imageSmoothingEnabled = false;

// ---------- 乱数（テスト用にシード可） ----------
let rngState = (Date.now() ^ 0x5f3759df) >>> 0;
function rnd() { rngState = (rngState * 1664525 + 1013904223) >>> 0; return rngState / 4294967296; }
function rint(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function pickW(list) { const tot = list.reduce((s, e) => s + e[1], 0); let r = rnd() * tot; for (const e of list) { r -= e[1]; if (r < 0) return e[0]; } return list[0][0]; }

// ---------- フォント ----------
const Font = { ready: false, idx: new Map(), half: new Set(), tint: [] };
function loadFont() {
  return new Promise(res => {
    const F = window.FONT_DATA; [...F.chars].forEach((c, i) => Font.idx.set(c, i)); [...F.half].forEach(c => Font.half.add(c));
    const img = new Image();
    img.onload = () => {
      const w = img.width, h = img.height, c = mkCanvas(w, h), cx = c.getContext('2d'); cx.drawImage(img, 0, 0);
      const src = cx.getImageData(0, 0, w, h);
      for (let k = 0; k < 4; k++) {
        const t = mkCanvas(w, h), tx = t.getContext('2d'), im = tx.createImageData(w, h), [r, g, b] = PAL_RGB[k];
        for (let i = 0; i < w * h; i++) if (src.data[i * 4] > 127) { im.data[i * 4] = r; im.data[i * 4 + 1] = g; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = 255; }
        tx.putImageData(im, 0, 0); Font.tint[k] = t;
      }
      Font.ready = true; res();
    };
    img.src = F.png;
  });
}
function charW(c) { return Font.half.has(c) ? 4 : 8; }
function textW(s) { let w = 0; for (const c of s) w += charW(c); return w; }
function drawText(s, x, y, col = 3, scale = 1) {
  const cols = window.FONT_DATA.cols, atlas = Font.tint[col];
  for (const c of String(s)) {
    const i = Font.idx.get(c);
    if (i !== undefined && c !== ' ' && c !== '　') ctx.drawImage(atlas, (i % cols) * 8, Math.floor(i / cols) * 8, 8, 8, x, y, 8 * scale, 8 * scale);
    x += charW(c) * scale;
  }
  return x;
}
function wrapText(s, maxW = 144) {
  const out = [];
  for (const para of String(s).split('\n')) {
    let line = '';
    const words = para.split(/(?<= )/);
    for (const w of words) {
      if (textW(line + w) <= maxW || !line) {
        if (textW(line + w) <= maxW) { line += w; continue; }
        // 単語が長すぎる → 文字で割る
        for (const c of w) { if (textW(line + c) > maxW) { out.push(line); line = ''; } line += c; }
      } else { out.push(line.trimEnd()); line = w; if (textW(line) > maxW) { let l2 = ''; for (const c of line) { if (textW(l2 + c) > maxW) { out.push(l2); l2 = ''; } l2 += c; } line = l2; } }
    }
    out.push(line.trimEnd());
  }
  return out;
}

// ---------- ウィンドウ ----------
function drawWin(x, y, w, h, bg = 0) {
  ctx.fillStyle = PAL[3]; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = PAL[bg]; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = PAL[3]; ctx.fillRect(x + 3, y + 3, w - 6, 1); ctx.fillRect(x + 3, y + h - 4, w - 6, 1); ctx.fillRect(x + 3, y + 3, 1, h - 6); ctx.fillRect(x + w - 4, y + 3, 1, h - 6);
  ctx.fillStyle = PAL[bg]; ctx.fillRect(x + 3, y + 3, 1, 1); ctx.fillRect(x + w - 4, y + 3, 1, 1); ctx.fillRect(x + 3, y + h - 4, 1, 1); ctx.fillRect(x + w - 4, y + h - 4, 1, 1);
}
function fillScreen(c) { ctx.fillStyle = PAL[c]; ctx.fillRect(0, 0, W, H); }

// ---------- 入力 ----------
const BTN = ['up', 'down', 'left', 'right', 'A', 'B', 'start', 'select'];
const Input = {
  held: {}, queue: [], rep: {},
  press(b) { Audio8.unlock(); if (!this.held[b]) { this.held[b] = true; this.queue.push(b); this.rep[b] = 0; } },
  release(b) { this.held[b] = false; },
  tap(b) { this.queue.push(b); },
  take() { return this.queue.shift(); },
  clear() { this.queue.length = 0; },
  dir() { for (const d of ['up', 'down', 'left', 'right']) if (this.held[d]) return d; return null; },
  frame() { // メニュー用のキーリピート
    for (const d of ['up', 'down', 'left', 'right']) {
      if (this.held[d]) { this.rep[d] = (this.rep[d] || 0) + 1; if (this.rep[d] > 18 && this.rep[d] % 6 === 0) this.queue.push(d); }
    }
  },
};
const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  KeyZ: 'A', Space: 'A', KeyX: 'B', Backspace: 'B', Escape: 'B', Enter: 'start', ShiftLeft: 'select', ShiftRight: 'select', KeyC: 'select' };
window.addEventListener('keydown', e => { const b = KEYMAP[e.code]; if (b) { e.preventDefault(); Input.press(b); } });
window.addEventListener('keyup', e => { const b = KEYMAP[e.code]; if (b) { e.preventDefault(); Input.release(b); } });
window.addEventListener('blur', () => BTN.forEach(b => Input.release(b)));

function bindPad() {
  // ボタン
  document.querySelectorAll('[data-btn]').forEach(el => {
    const b = el.dataset.btn;
    const down = e => { e.preventDefault(); el.setPointerCapture && el.setPointerCapture(e.pointerId); el.classList.add('on'); Input.press(b); };
    const up = e => { e.preventDefault(); el.classList.remove('on'); Input.release(b); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  });
  // 十字キー（指をすべらせて方向を変えられる）
  const pad = document.getElementById('dpad');
  let pid = null, curDir = null;
  const setDir = d => { if (d === curDir) return; if (curDir) Input.release(curDir); curDir = d; if (d) Input.press(d); pad.dataset.dir = d || ''; pad.querySelectorAll('[data-dir-btn]').forEach(el => el.classList.toggle('on', el.dataset.dirBtn === d)); };
  const calc = e => {
    const r = pad.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(x, y) < r.width * 0.1) return curDir; return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
  };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); pid = e.pointerId; pad.setPointerCapture(pid); setDir(calc(e)); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === pid) setDir(calc(e)); });
  const end = e => { if (e.pointerId === pid) { pid = null; setDir(null); } };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  // ダブルタップ拡大・長押しメニューを防ぐ
  document.addEventListener('touchstart', e => { if (e.target.closest('#body')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('contextmenu', e => e.preventDefault());
}

// ---------- 画面サイズ（ドットがにじまない整数倍に近いサイズ） ----------
function layoutShell() {
  // 横幅100%レイアウト: スマホは 画面幅いっぱい。縦が 足りないときは 城の 部分を 重ねて つめる（上=ロゴ＋画面, 下=金の 下枠）
  const shell = document.getElementById('shell'); if (!shell) return;
  const vw = window.innerWidth, vh = window.innerHeight;
  const Wd = Math.min(vw, 520, vh * 841 / 1480);   // 1480u = 画面まで 975u ＋ 操作 280u ＋ 下枠 225u の 最小
  const u = Wd / 841, Hs = Math.min(vh, 1950 * u);
  shell.style.width = Wd + 'px'; shell.style.height = Hs + 'px';
  const rowTop = 975 * u, rowBot = Hs - 228 * u, rowH = rowBot - rowTop, mid = rowTop + rowH / 2;
  const D = Math.min(340 * u, rowH - 4);                // 方向パッド（4方向の 合計）
  const G = Math.min(165 * u, D * 0.54);                // 宝石ボタン
  const off = Math.min(D * 0.2, 60 * u);
  const put = (el, x, y, w, h) => { if (!el) return; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px'; };
  put(document.getElementById('dpad'), 205 * u - D / 2, mid - D / 2, D, D);
  put(shell.querySelector('.btnWrap.b'), 512 * u - G / 2, mid + off - G / 2, G, G);
  put(shell.querySelector('.btnWrap.a'), 698 * u - G / 2, mid - off - G / 2, G, G);
  const pw = 180 * u, ph = 58 * u, py = Hs - 190 * u - ph / 2;
  put(shell.querySelector('.pill.sel'), 300 * u - pw / 2, py, pw, ph);
  put(shell.querySelector('.pill.sta'), 541 * u - pw / 2, py, pw, ph);
}
function resize() {
  layoutShell();
  // 画面金枠（#screenWrap）に 合わせる。整数倍（実ピクセル）で 枠の 94%以上 埋まれば 整数倍、たりなければ 枠いっぱい（アスペクト固定）
  const dpr = window.devicePixelRatio || 1;
  const wrap = document.getElementById('screenWrap');
  const r = wrap.getBoundingClientRect();
  const fit = Math.min(r.width / W, r.height / H);
  let k = Math.floor(fit * dpr);
  let cssW, cssH;
  if (k >= 1 && k / dpr >= fit * 0.94) { cssW = W * k / dpr; cssH = H * k / dpr; }
  else { cssW = Math.floor(W * fit); cssH = Math.round(cssW * H / W); }
  screen.style.width = cssW + 'px'; screen.style.height = cssH + 'px';
  wrap.style.setProperty('--sw', cssW + 'px');
}
window.addEventListener('resize', resize);

// ---------- タイマー（フレーム単位のウェイト） ----------
const Timers = [];
let TURBO = false;
function wait(frames) { return new Promise(r => { if (TURBO) frames = Math.min(frames, 1); Timers.push({ t: frames, r }); }); }
function tickTimers() { for (let i = Timers.length - 1; i >= 0; i--) { if (--Timers[i].t <= 0) { const r = Timers[i].r; Timers.splice(i, 1); r(); } } }

// ---------- フェード（画面の読み戻しはしない・点滅なし） ----------
// FADE: 0〜1 の暗さ。いちばん暗い色を半透明で重ねるだけの、なめらかなフェード。
let FADE = 0;
function postFx() {
  if (FADE <= 0) return;
  ctx.globalAlpha = Math.min(1, FADE); ctx.fillStyle = PAL[3]; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
}
async function fadeOut() { for (let i = 1; i <= 6; i++) { FADE = i / 6; await wait(2); } FADE = 1; }
async function fadeIn() { for (let i = 5; i >= 0; i--) { FADE = i / 6; await wait(2); } FADE = 0; }
