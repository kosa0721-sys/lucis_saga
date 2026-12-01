// ===== UI スタック（メッセージ・選択肢・メニュー） =====
'use strict';
const UI = {
  stack: [],
  push(w) { this.stack.push(w); return w; },
  remove(w) { const i = this.stack.indexOf(w); if (i >= 0) this.stack.splice(i, 1); },
  top() { for (let i = this.stack.length - 1; i >= 0; i--) if (this.stack[i].update) return this.stack[i]; return null; },
  update() { const t = this.top(); if (t) { const b = Input.take(); t.update(b); } },
  draw() { this.stack.forEach(w => w.draw()); },
  get active() { return !!this.top(); },
};
function fmt(s) { return String(s).replace(/\{name\}/g, Game.S ? Game.S.name : 'ゆうしゃ'); }

// ---------- メッセージウィンドウ ----------
// lines: 文字列の配列（1要素=1行、長ければ自動改行） 3行ごとにページ送り
function say(lines, opts = {}) {
  if (!Array.isArray(lines)) lines = [lines];
  const all = []; lines.forEach(l => all.push(...wrapText(fmt(l))));
  const L = opts.lines || 3, hh = L === 3 ? 48 : L * 12 + 8, py = L === 3 ? 8 : 5; // lines: 1ページの行数（オープニングは 2行窓）
  const pages = []; for (let i = 0; i < all.length; i += L) pages.push(all.slice(i, i + L));
  return new Promise(res => {
    const w = { pages, page: 0, shown: 0, blink: 0, keep: opts.keep, y: opts.y ?? 96,
      total() { return this.pages[this.page].join('').length; },
      update(b) {
        this.blink++;
        const tot = this.total();
        if (this.shown < tot) {
          this.shown += TURBO ? 999 : 1;
          if (b === 'A' || b === 'B') this.shown = tot;
          if (this.shown >= tot && this.keep && this.page === this.pages.length - 1) { this.update = null; res(); }
          return;
        }
        if (b === 'A' || b === 'B') {
          Audio8.sfx('cursor');
          if (this.page < this.pages.length - 1) { this.page++; this.shown = 0; }
          else { UI.remove(this); res(); }
        }
      },
      draw() {
        drawWin(0, this.y, W, hh);
        let n = this.shown;
        this.pages[this.page].forEach((ln, i) => { const part = [...ln].slice(0, Math.max(0, n)).join(''); n -= [...ln].length; drawText(part, 8, this.y + py + i * 12); });
        if (this.update && this.shown >= this.total() && (this.blink >> 4) % 2 === 0) drawText('▼', 144, this.y + hh - 12);
      } };
    if (opts.shake) Game.shake = 16; // ゆっくり小さく揺れるだけ（点滅なし）
    Game.lastMsg = w;
    UI.push(w);
  });
}
function closeKept() { UI.stack = UI.stack.filter(w => !(w.keep && !w.update)); }

// ---------- 汎用メニュー ----------
// items: [{label, disabled, right}] or strings
function menu(opts) {
  const items = opts.items.map(it => typeof it === 'string' ? { label: it } : it);
  const cols = opts.cols || 1, rowH = opts.rowH || 12;
  const rows = Math.ceil(items.length / cols);
  const visRows = Math.min(rows, opts.maxRows || rows);
  const w0 = opts.w || (Math.max(...items.map(i => textW(i.label) + (i.right ? textW(i.right) + 8 : 0))) * cols + 18 * cols + 4);
  const h0 = opts.h || visRows * rowH + 12 + (opts.title ? 12 : 0);
  return new Promise(res => {
    const m = { items, sel: opts.sel || 0, scroll: 0, x: opts.x ?? 0, y: opts.y ?? 0, w: w0, h: h0,
      update(b) {
        if (!b) return;
        const n = items.length; let s = this.sel;
        if (b === 'up') s -= cols; else if (b === 'down') s += cols; else if (b === 'left' && cols > 1) s -= 1; else if (b === 'right' && cols > 1) s += 1;
        else if (b === 'A') { if (items[s].disabled && !opts.allowDisabled) { Audio8.sfx('bump'); return; } Audio8.sfx('ok'); finish(s); return; }
        else if (b === 'B' && opts.cancel !== false) { Audio8.sfx('cancel'); finish(-1); return; }
        else return;
        if (s < 0) s = cols > 1 ? s + cols * rows : n - 1; if (s >= n) s = cols > 1 ? s % cols : 0; if (s >= n) s = n - 1;
        if (s !== this.sel) { this.sel = s; Audio8.sfx('cursor'); opts.onMove && opts.onMove(s); }
        const r = Math.floor(this.sel / cols); if (r < this.scroll) this.scroll = r; if (r >= this.scroll + visRows) this.scroll = r - visRows + 1;
      },
      draw() {
        drawWin(this.x, this.y, this.w, this.h);
        let y0 = this.y + (opts.padTop ?? 6);
        if (opts.title) { drawText(opts.title, this.x + 8, y0); y0 += 12; }
        const colW = (this.w - 8) / cols;
        for (let r = this.scroll; r < this.scroll + visRows; r++) for (let c = 0; c < cols; c++) {
          const i = r * cols + c; if (i >= items.length) continue; const it = items[i];
          const x = this.x + 12 + c * colW, y = y0 + (r - this.scroll) * rowH;
          drawText(it.label, x, y, it.disabled ? 1 : 3);
          if (it.right) drawText(it.right, this.x + this.w - 8 - textW(it.right), y, it.disabled ? 1 : 3);
          if (i === this.sel && (this.update || opts.showSel)) ctx.drawImage(SPR.cursor, x - 7, y);
        }
        if (this.scroll > 0) drawText('▲', this.x + this.w - 12, this.y + 2);
        if (this.scroll + visRows < rows) drawText('▼', this.x + this.w - 12, this.y + this.h - 9);
        opts.onDraw && opts.onDraw(this.sel);
      } };
    const finish = s => { if (opts.stay) { m.update = null; m.result = s; } else UI.remove(m); res(s); };
    opts.onMove && opts.onMove(m.sel);
    UI.push(m);
  });
}
function choose(options, opts = {}) { // はい/いいえ
  const w = Math.max(...options.map(textW)) + 24;
  return menu({ items: options, x: opts.x ?? (W - w), y: opts.y ?? (96 - options.length * 12 - 12), w, cancel: true }).then(i => { closeKept(); return i < 0 ? options.length - 1 : i; });
}
function panel(drawFn) { const p = { draw: drawFn }; UI.push(p); return p; }
