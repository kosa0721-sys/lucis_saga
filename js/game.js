// ===== ゲーム本体（フィールド・メニュー・お店・セーブ） =====
'use strict';
const SAVE_KEY = 'lucis-saga-save-v1';
const LEGACY_SAVE_KEY = 'gb-rpg-save-v1'; // ドットクエスト時代のセーブ。読まない・消さない・上書きしない。
const SAVE_VERSION = 2;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const Game = {
  mode: 'boot', S: null, map: null, mapId: null, npcs: [], p: null, busy: false, frame: 0, shake: 0,
  noEnc: 0, encOff: false, lastMsg: null, bumpT: 0, darkMask: null,
};

// ---------- ステータス計算 ----------
function maxLvOf(s) { const c = s && s.cheat; return c && c.id === 'growth' && c.stage >= 60 ? DATA.maxLevel : DATA.normalMaxLevel; }
const P = {
  base() { return DATA.levels[Game.S.lv]; },
  // 基本値 + 恩恵の 振りわけ（allocated）
  stat(k) { const al = Game.S.cheat && Game.S.cheat.allocated; return this.base()[k] + ((al && al[k]) || 0); },
  maxLv() { return maxLvOf(Game.S); },
  maxhp() { return this.stat('hp'); }, maxmp() { return this.stat('mp'); },
  acc() { const a = Game.S.eq.acc; return a ? DATA.items[a].acc : null; },
  atk() { const w = Game.S.eq.weapon; return this.stat('str') + (w ? DATA.items[w].atk : 0); },
  def() { const a = Game.S.eq.armor; return this.stat('vit') + (a ? DATA.items[a].def : 0); },
  agi() { return this.stat('agi') + (this.acc() === 'speed' ? 10 : 0); },
  mag() { return this.stat('mag'); },
  luk() { return this.stat('luk'); },
  // まりょく: じゅもんの 威力・回復量に 1ポイント = +1%（Lv1 で +3%）
  spellMul() { return 1 + this.mag() / 100; },
  // こううん: 会心・回避・ドロップに すこしだけ
  critRate() { return Math.min(1 / 8, 1 / 24 + this.luk() * 0.0005); },
  evadeRate() { return Math.min(1 / 10, 1 / 24 + this.luk() * 0.0003); },
  dropMul() { return 1 + Math.min(1, this.luk() / 200); },
  spells() { return Object.keys(DATA.spells).filter(k => DATA.spells[k].lv <= Game.S.lv); },
};

// ---------- アイテム ----------
const Bag = {
  MAX: 16,
  count(id) { const e = Game.S.inv.find(e => e.id === id); return e ? e.n : 0; },
  add(id, n = 1) {
    const it = DATA.items[id]; const e = Game.S.inv.find(e => e.id === id);
    if (e && (it.kind === 'use')) { e.n = Math.min(99, e.n + n); return true; }
    if (e && it.kind === 'key') return true;
    if (Game.S.inv.length >= this.MAX) return false;
    if (it.kind === 'use') Game.S.inv.push({ id, n }); else for (let i = 0; i < n && Game.S.inv.length < this.MAX; i++) Game.S.inv.push({ id, n: 1 });
    return true;
  },
  remove(id, n = 1) { const i = Game.S.inv.findIndex(e => e.id === id); if (i < 0) return; Game.S.inv[i].n -= n; if (Game.S.inv[i].n <= 0) Game.S.inv.splice(i, 1); },
  has(id) { return this.count(id) > 0 || Object.values(Game.S.eq).includes(id); },
  full() { return Game.S.inv.length >= this.MAX; },
};
const SLOT_OF = { weapon: 'weapon', armor: 'armor', acc: 'acc' };
const SLOT_NAME = { weapon: 'ぶき', armor: 'ぼうぐ', acc: 'どうぐ' };
function equip(id) { // バッグから装備（いまの装備はバッグへ）
  const slot = SLOT_OF[DATA.items[id].kind]; const old = Game.S.eq[slot];
  Bag.remove(id); Game.S.eq[slot] = id; if (old) Bag.add(old);
}
function unequip(slot) { const old = Game.S.eq[slot]; if (!old) return false; if (Bag.full()) return false; Game.S.eq[slot] = null; Bag.add(old); return true; }

// ---------- G: データ（会話・イベント）から使う API ----------
const G = {
  say: (l, o) => say(l, o), choose: (o, op) => choose(o, op),
  flag: k => !!Game.S.flags[k], setFlag: (k, v = true) => { Game.S.flags[k] = v; },
  has: id => Bag.has(id), addItem: id => Bag.add(id), gold: () => Game.S.gold, addGold: n => { Game.S.gold = Math.max(0, Math.min(99999, Game.S.gold + n)); },
  sfx: n => Audio8.sfx(n), bgm: n => Audio8.play(n),
  fullHeal() { Game.S.hp = P.maxhp(); Game.S.mp = P.maxmp(); Game.S.poison = false; },
  async sleep() { Audio8.play(null); await fadeOut(); G.fullHeal(); Audio8.sfx('heal'); await wait(50); await fadeIn(); Audio8.play(Game.map.bgm); saveGame(true); },
  event: name => DATA.events[name](G),
  battle: id => Battle.start(id),
  shop: id => Shop.open(id),
  ending: () => Ending.run(),
  saveAuto: () => saveGame(true),
};

// ---------- セーブ ----------
function saveGame(auto) {
  const s = Game.S; if (!s) return false;
  s.map = Game.mapId; s.x = Game.p.x; s.y = Game.p.y; s.dir = Game.p.dir; s.savedAt = Date.now(); s.auto = !!auto;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch (e) { return false; }
}
function loadSave() {
  try { const j = localStorage.getItem(SAVE_KEY); return j ? migrateSave(JSON.parse(j)) : null; } catch (e) { console.warn('save load failed', e); return null; }
}
function newCheatState() {
  return { id: null, stage: 1,
    counters: { kills: 0, distinctKills: [], captureAttempts: {}, firstKillRewards: [] },
    learnedSkills: [], learnedPassives: [], equippedSkills: [], equippedPassives: [],
    allocatedPoints: 0, allocated: { str: 0, vit: 0, agi: 0, hp: 0, mp: 0, mag: 0, luk: 0 }, unlockFlags: {} };
}
// セーブの形を 最新版に そろえる（古い版・こわれた値・消えたID があっても 止まらない）
function migrateSave(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const s = raw, def = newState(typeof s.name === 'string' && s.name ? s.name : 'ゆうしゃ');
  const num = (v, d, lo = 0, hi = 1e9) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : d);
  const arr = v => (Array.isArray(v) ? v : []), obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  let v = num(s.v, 1);
  // --- v1 → v2: 恩恵（チート）を追加
  if (v < 2) { s.cheat = s.cheat || newCheatState(); v = 2; }
  // （今後: if (v < 3) { ...; v = 3; } と ここに 足していく）
  s.v = SAVE_VERSION;
  // --- 基本の数値
  s.name = def.name; s.lv = num(s.lv, 1, 1, DATA.maxLevel); s.exp = num(s.exp, 0);
  s.gold = num(s.gold, def.gold, 0, 99999); s.time = num(s.time, 0); s.steps = num(s.steps, 0); s.kills = num(s.kills, 0);
  // （場所の 補正のあとで 恩恵がわかってから レベル上限を かける）
  s.hp = num(s.hp, DATA.levels[s.lv].hp, 0); s.mp = num(s.mp, DATA.levels[s.lv].mp, 0);
  if (s.hp <= 0) s.hp = 1;
  s.poison = !!s.poison; s.flags = obj(s.flags);
  // --- もちもの・そうび（消えたIDは すてる）
  s.inv = arr(s.inv).filter(e => e && DATA.items[e.id]).map(e => ({ id: e.id, n: num(e.n, 1, 1, 99) })).slice(0, Bag.MAX);
  const eq = obj(s.eq); s.eq = { weapon: null, armor: null, acc: null };
  for (const k of ['weapon', 'armor', 'acc']) { const id = eq[k]; if (id && DATA.items[id] && DATA.items[id].kind === k) s.eq[k] = id; }
  // --- 恩恵
  const c = obj(s.cheat), dc = newCheatState();
  s.cheat = Object.assign(dc, c);
  s.cheat.id = DATA.cheats[c.id] ? c.id : null;
  s.cheat.stage = DATA.cheatStages.includes(c.stage) ? c.stage : 1;
  s.cheat.counters = Object.assign(newCheatState().counters, obj(c.counters));
  for (const k of ['distinctKills', 'firstKillRewards']) s.cheat.counters[k] = arr(s.cheat.counters[k]);
  s.cheat.counters.captureAttempts = obj(s.cheat.counters.captureAttempts); s.cheat.counters.kills = num(s.cheat.counters.kills, 0);
  for (const k of ['learnedSkills', 'learnedPassives', 'equippedSkills', 'equippedPassives']) s.cheat[k] = arr(c[k]);
  s.cheat.allocatedPoints = num(c.allocatedPoints, 0); s.cheat.allocated = Object.assign(newCheatState().allocated, obj(c.allocated));
  s.cheat.unlockFlags = obj(c.unlockFlags);
  for (const k in s.cheat.allocated) s.cheat.allocated[k] = num(s.cheat.allocated[k], 0);
  // --- レベル上限（ふつう 99 / 超成長 段階60 で 150）
  const cap = maxLvOf(s); if (s.lv > cap) s.lv = cap;
  const L = DATA.levels[s.lv], al = s.cheat.allocated;
  s.hp = Math.min(s.hp, L.hp + al.hp); s.mp = Math.min(s.mp, L.mp + al.mp);
  // --- 場所（消えたマップ・範囲外・かべの中 → はじまりのむら）
  const m = DATA.maps[s.map], x = num(s.x, -1, -1), y = num(s.y, -1, -1);
  const okPos = m && y >= 0 && y < m.rows.length && x >= 0 && x < m.rows[0].length && DATA.tiles[m.rows[y][x]] && DATA.tiles[m.rows[y][x]].pass;
  if (!okPos) { s.map = def.map; s.x = def.x; s.y = def.y; s.dir = def.dir; } else { s.x = x; s.y = y; }
  if (!DIRS[s.dir]) s.dir = 'down';
  return s;
}
function newState(name) {
  return { v: SAVE_VERSION, cheat: newCheatState(), name: name || 'ゆうしゃ', lv: 1, exp: 0, hp: 20, mp: 4, gold: 30, inv: [{ id: 'herb', n: 2 }], eq: { weapon: 'club', armor: 'cloth', acc: null },
    poison: false, flags: {}, map: 'town', x: 9, y: 4, dir: 'up', time: 0, steps: 0, kills: 0 };
}

// ---------- マップ ----------
function tileAt(x, y) { const m = Game.map; const row = m.rows[y]; const c = row ? row[x] : undefined; return c === undefined ? m.fill : c; }
function npcAt(x, y, ignore) {
  return Game.npcs.find(n => n !== ignore && !npcGone(n) && ((n.x === x && n.y === y) || (n.moving && n.tx === x && n.ty === y) || (n.def.big && x >= n.x && x <= n.x + 1 && y >= n.y && y <= n.y + 1)));
}
function npcGone(n) { return n.hidden || (n.def.unless && Game.S && Game.S.flags[n.def.unless]); }
function passable(x, y, who) {
  const m = Game.map; if (x < 0 || y < 0 || x >= m.rows[0].length || y >= m.rows.length) return false;
  const t = DATA.tiles[tileAt(x, y)]; if (!t || !t.pass) return false;
  if (npcAt(x, y, who)) return false;
  if (who && who !== Game.p && ((Game.p.x === x && Game.p.y === y) || (Game.p.moving && Game.p.tx === x && Game.p.ty === y))) return false;
  return true;
}
function loadMap(id, x, y, dir) {
  Game.mapId = id; Game.map = DATA.maps[id];
  Game.p = { x, y, dir: dir || 'down', moving: false, prog: 0, tx: x, ty: y, anim: 0 };
  Game.npcs = (Game.map.npcs || []).filter(n => !(n.unless && Game.S.flags[n.unless])).map(n => ({ def: n, x: n.x, y: n.y, hx: n.x, hy: n.y, moving: false, prog: 0, tx: n.x, ty: n.y, t: rint(30, 150) }));
  Game.noEnc = 3;
  Audio8.play(Game.map.bgm);
}
async function warpTo(id, x, y, dir, sfx = 'door') {
  Game.busy = true; Audio8.sfx(sfx);
  await fadeOut(); loadMap(id, x, y, dir); saveGame(true);
  await wait(4); await fadeIn(); Game.busy = false;
}

// ---------- フィールド更新 ----------
function fieldUpdate() {
  const p = Game.p;
  Game.npcs.forEach(n => npcUpdate(n));
  if (Game.busy || UI.active) return;
  if (p.moving) {
    p.prog += 2; p.anim++;
    if (p.prog >= TS) { p.x = p.tx; p.y = p.ty; p.moving = false; p.prog = 0; onStep(); if (Game.busy || UI.active || Game.mode !== 'field') return; }
    else return;
  }
  const b = Input.take();
  if (b === 'start') { Audio8.sfx('ok'); runScript(fieldMenu); return; }
  if (b === 'select') { toggleMute(); return; }
  if (b === 'A') { interact(); return; }
  const d = Input.dir();
  if (d) {
    p.dir = d; const [dx, dy] = DIRS[d]; const nx = p.x + dx, ny = p.y + dy;
    if (passable(nx, ny, p)) { p.moving = true; p.prog = 0; p.tx = nx; p.ty = ny; }
    else if (Game.frame - Game.bumpT > 20) { Game.bumpT = Game.frame; Audio8.sfx('bump'); }
  }
}
function npcUpdate(n) {
  if (n.moving) { n.prog += 1; if (n.prog >= TS) { n.x = n.tx; n.y = n.ty; n.moving = false; n.prog = 0; } return; }
  if (!n.def.move || Game.busy || UI.active) return;
  if (--n.t > 0) return;
  n.t = rint(60, 180);
  const ds = Object.keys(DIRS), d = ds[rint(0, 3)], [dx, dy] = DIRS[d], nx = n.x + dx, ny = n.y + dy;
  if (Math.abs(nx - n.hx) > 2 || Math.abs(ny - n.hy) > 2) return;
  if (!passable(nx, ny, n)) return;
  if (DATA.tiles[tileAt(nx, ny)].spr === 'door') return;
  n.tx = nx; n.ty = ny; n.moving = true; n.prog = 0;
}
function runScript(fn) {
  Game.busy = true; Input.clear();
  return Promise.resolve().then(fn).catch(e => console.error(e)).finally(() => { Game.busy = false; Input.clear(); });
}
function toggleMute() { Audio8.setMute(!Audio8.muted); toast(Audio8.muted ? 'おと：オフ' : 'おと：オン'); }
let toastT = 0, toastMsg = '';
function toast(m) { toastMsg = m; toastT = 90; }

function onStep() {
  const S = Game.S, p = Game.p; S.steps++;
  if (S.poison) {
    if (S.hp > 1) { S.hp--; Audio8.sfx('poison'); }
  }
  if (P.acc() === 'regen' && S.steps % 2 === 0) S.hp = Math.min(P.maxhp(), S.hp + 1);
  // ワープ
  const w = (Game.map.warps || []).find(w => w.x === p.x && w.y === p.y);
  if (w) {
    if (w.need && !Game.S.flags[w.need]) {
      runScript(async () => { await say(w.needMsg); const [dx, dy] = DIRS[p.dir]; p.x -= dx; p.y -= dy; p.tx = p.x; p.ty = p.y; p.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir]; });
      return;
    }
    runScript(() => warpTo(w.to, w.tx, w.ty, w.dir, DATA.tiles[tileAt(p.x, p.y)].spr.startsWith('stairs') ? 'stairs' : 'door'));
    return;
  }
  // トリガー
  const tr = (Game.map.triggers || []).find(t => p.x >= t.x && p.x < t.x + t.w && p.y >= t.y && p.y < t.y + t.h && !(t.unless && S.flags[t.unless]));
  if (tr) { runScript(() => DATA.events[tr.event](G)); return; }
  // エンカウント
  if (Game.noEnc > 0) { Game.noEnc--; return; }
  if (Game.encOff || !Game.map.encounter) return;
  const t = DATA.tiles[tileAt(p.x, p.y)];
  const key = Game.map.encounter(p.x, p.y, t); const tab = DATA.encounters[key];
  if (tab && rnd() < tab.rate) { const mon = pickW(tab.list); runScript(async () => { await Battle.start(mon); }); }
}

function interact() {
  const p = Game.p, [dx, dy] = DIRS[p.dir];
  let tx = p.x + dx, ty = p.y + dy;
  if (DATA.tiles[tileAt(tx, ty)] && DATA.tiles[tileAt(tx, ty)].counter) { tx += dx; ty += dy; }
  const n = npcAt(tx, ty);
  if (n) {
    if (n.def.move && !n.def.big) n.face = { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir];
    runScript(() => DATA.talks[n.def.talk](G)); return;
  }
  const ax = p.x + dx, ay = p.y + dy;
  const chest = (Game.map.chests || []).find(c => c.x === ax && c.y === ay);
  if (chest) { runScript(() => openChest(chest)); return; }
  const sign = (Game.map.signs || []).find(s => s.x === ax && s.y === ay);
  if (sign) { runScript(() => say(sign.text)); return; }
  if ((Game.map.springs || []).some(s => s.x === ax && s.y === ay)) {
    runScript(async () => { await say(['ふしぎな いずみが わいている。', 'ひとくち のんでみた……']); G.fullHeal(); Audio8.sfx('heal'); await say(['からだじゅうに ちからが みなぎる！', 'HPと MPが かいふくした！']); });
    return;
  }
  const ped = Game.map.pedestal; if (ped && ped.x === ax && ped.y === ay) { runScript(() => DATA.events.pedestal(G)); return; }
  Audio8.sfx('ok'); runScript(fieldMenu);
}
async function openChest(c) {
  const S = Game.S;
  if (S.flags[c.flag]) { await say(['からっぽだ。']); return; }
  if (c.item && Bag.full()) { await say(['たからばこを あけた！', `${DATA.items[c.item].name}が はいっていたが`, 'もちものが いっぱいだ。']); return; }
  S.flags[c.flag] = true; Audio8.sfx('item');
  if (c.gold) { G.addGold(c.gold); await say(['たからばこを あけた！', `${c.gold}ゴールドを てにいれた！`]); }
  else { Bag.add(c.item); await say(['たからばこを あけた！', `{name}は ${DATA.items[c.item].name}を`, 'てにいれた！']); }
}

// ---------- フィールド描画 ----------
function camera() {
  const p = Game.p, m = Game.map;
  let px = p.x * TS, py = p.y * TS;
  if (p.moving) { const [dx, dy] = DIRS[p.dir]; px += dx * p.prog; py += dy * p.prog; }
  const mw = m.rows[0].length * TS, mh = m.rows.length * TS;
  let cx = px - (W / 2 - 8), cy = py - (H / 2 - 8);
  if (mw <= W) cx = (mw - W) / 2; else cx = Math.max(0, Math.min(mw - W, cx));
  if (mh <= H) cy = (mh - H) / 2; else cy = Math.max(0, Math.min(mh - H, cy));
  return { cx: Math.round(cx), cy: Math.round(cy), px, py };
}
function tileSprite(c, x, y) {
  const t = DATA.tiles[c]; if (!t) return SPR.blank;
  if (t.spr === 'water') return (Game.frame % 96) < 48 ? SPR.water : SPR.water2;
  if (t.spr === 'chest') { const ch = (Game.map.chests || []).find(k => k.x === x && k.y === y); if (ch && Game.S.flags[ch.flag]) return SPR.chestOpen; }
  return SPR[t.spr] || SPR.blank;
}
function fieldDraw() {
  const { cx, cy, px, py } = camera(), m = Game.map;
  const sx = Game.shake ? ((Game.shake & 4) ? 2 : -2) : 0;
  ctx.save(); ctx.translate(sx, 0);
  fillScreen(m.fill === '#' ? 3 : 0);
  const x0 = Math.floor(cx / TS) - 1, y0 = Math.floor(cy / TS) - 1;
  for (let ty = y0; ty <= y0 + 11; ty++) for (let tx = x0; tx <= x0 + 12; tx++) ctx.drawImage(tileSprite(tileAt(tx, ty), tx, ty), tx * TS - cx, ty * TS - cy);
  // 台座の玉
  const ped = m.pedestal; if (ped && Game.S.flags.bossDown && !Bag.has('orb')) ctx.drawImage(SPR.orb, ped.x * TS - cx + 3, ped.y * TS - cy - 1 + ((Game.frame >> 4) % 2));
  // NPC
  const ents = Game.npcs.filter(n => !npcGone(n)).map(n => {
    let x = n.x * TS, y = n.y * TS; if (n.moving) { x += (n.tx - n.x) * n.prog; y += (n.ty - n.y) * n.prog; }
    return { y, draw: () => { const fr = SPR['npc_' + n.def.spr]; ctx.drawImage(fr[(Game.frame >> 5) % 2], x - cx, y - cy - (n.def.big ? 0 : 2)); } };
  });
  const hp = Game.p; const hf = SPR.hero[hp.dir][hp.moving ? ((hp.anim >> 2) % 2) : ((Game.frame >> 5) % 2 && Game.mode === 'field' && !UI.active ? 0 : 0)];
  ents.push({ y: py, draw: () => ctx.drawImage(hf, px - cx, py - cy - 2) });
  ents.sort((a, b) => a.y - b.y).forEach(e => e.draw());
  if (m.dark) drawDark(px - cx + 8, py - cy + 8);
  ctx.restore();
}
function buildDarkMask() {
  const r = new Raster(W * 2, H * 2), R1 = 50, R2 = 62;
  for (let y = 0; y < H * 2; y++) for (let x = 0; x < W * 2; x++) {
    const d = Math.hypot(x - W, y - H);
    if (d > R2) r.g[y * r.w + x] = 3; else if (d > R1 && (x + y) % 2 === 0) r.g[y * r.w + x] = 3; else if (d > R1 - 8 && (x % 2 === 0 && y % 2 === 0)) r.g[y * r.w + x] = 3;
  }
  Game.darkMask = r.canvas();
}
function drawDark(x, y) { ctx.drawImage(Game.darkMask, Math.round(x - W), Math.round(y - H)); }

function statusWin(x = 0, y = 0) {
  const S = Game.S; drawWin(x, y, 64, 54);
  drawText(S.name, x + 6, y + 5);
  drawText('Lv ' + S.lv, x + 6, y + 15);
  drawText('HP ' + S.hp, x + 6, y + 24, S.hp <= P.maxhp() / 4 ? 2 : 3);
  drawText('MP ' + S.mp, x + 6, y + 33);
  drawText('G  ' + S.gold, x + 6, y + 42);
  if (S.poison) drawText('どく', x + 40, y + 15);
}

// ---------- フィールドメニュー ----------
async function fieldMenu() {
  const st = panel(() => statusWin(0, 0));
  let sel = 0;
  for (;;) {
    const i = await menu({ items: ['つよさ', 'じゅもん', 'どうぐ', 'そうび', 'セーブ', 'とじる'], x: 92, y: 0, w: 68, sel });
    if (i < 0 || i === 5) break; sel = i;
    if (i === 0) await showStatus();
    if (i === 1) { if (await spellMenuField()) break; }
    if (i === 2) { if (await itemMenuField()) break; }
    if (i === 3) await equipMenu();
    if (i === 4) {
      await say(['ぼうけんのしょに', 'きろくしますか？'], { keep: true });
      if (await choose(['はい', 'いいえ']) === 0) { saveGame(false) ? (Audio8.sfx('item'), await say(['ぼうけんのしょに', 'きろくしました。'])) : await say(['きろくに しっぱいしました。']); }
    }
  }
  UI.remove(st);
}
function fmtTime(sec) { const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60; return `${h}:${String(m).padStart(2, '0')}`; }
async function showStatus() {
  const S = Game.S;
  const p = panel(() => {
    drawWin(0, 0, W, H);
    const L = DATA.levels, next = (S.lv < P.maxLv() && L[S.lv + 1]) ? Math.max(0, L[S.lv + 1].exp - S.exp) : 0;
    const row = (k, v, y, x0 = 10, x1 = 150) => { drawText(k, x0, y); const s = String(v); drawText(s, x1 - textW(s), y); };
    row('なまえ', S.name, 6); row('レベル', `${S.lv}/${P.maxLv()}`, 16);
    row('HP', `${S.hp}/${P.maxhp()}`, 26, 10, 76); row('MP', `${S.mp}/${P.maxmp()}`, 26, 84, 150);
    // 能力（2列）
    ctx.fillStyle = PAL[1]; ctx.fillRect(8, 36, 144, 1);
    row('こうげき', P.atk(), 40, 10, 76); row('ぼうぎょ', P.def(), 40, 84, 150);
    row('すばやさ', P.agi(), 50, 10, 76); row('まりょく', P.mag(), 50, 84, 150);
    row('こううん', P.luk(), 60, 10, 76);
    ctx.fillStyle = PAL[1]; ctx.fillRect(8, 70, 144, 1);
    row('けいけんち', S.exp, 74); row('つぎのLvまで', next, 84); row('ゴールド', S.gold, 94); row('プレイじかん', fmtTime(S.time), 104);
    const ch = S.cheat && DATA.cheats[S.cheat.id];
    row('おんけい', ch ? `${ch.name} Lv${S.cheat.stage}` : 'なし', 116);
    drawText(S.poison ? 'じょうたい：どく' : 'じょうたい：ふつう', 10, 128);
    if ((Game.frame >> 4) % 2 === 0) drawText('▼', 144, 132);
  });
  p.update = b => { if (b === 'A' || b === 'B') { UI.remove(p); p.done(); } };
  await new Promise(r => p.done = r);
}
async function spellMenuField() {
  const S = Game.S, list = P.spells();
  if (!list.length) { await say(['まだ じゅもんを', 'おぼえていない。']); return false; }
  const i = await menu({ items: list.map(k => ({ label: DATA.spells[k].name, right: String(DATA.spells[k].mp), disabled: !DATA.spells[k].field })), x: 40, y: 20, w: 100, allowDisabled: true });
  if (i < 0) return false;
  const sp = DATA.spells[list[i]];
  if (!sp.field) { await say(['ここでは つかえない。']); return false; }
  if (S.mp < sp.mp) { await say(['MPが たりない！']); return false; }
  if (sp.type === 'heal') { S.mp -= sp.mp; const v = Math.floor(rint(...sp.power) * P.spellMul()); S.hp = Math.min(P.maxhp(), S.hp + v); Audio8.sfx('heal'); await say([`{name}は ${sp.name}を となえた！`, `HPが ${v} かいふくした。`]); return false; }
  if (sp.type === 'return') {
    if (Game.mapId === 'town') { await say(['ここでは つかえない。']); return false; }
    S.mp -= sp.mp; await say([`{name}は ${sp.name}を となえた！`]); UI.stack = []; await warpTo('town', 9, 16, 'up', 'magic'); return true;
  }
  return false;
}
async function useItem(id, inBattle) { // 戻り値: {used, msgs, ret}
  const S = Game.S, it = DATA.items[id], e = it.effect || {};
  if (it.kind === 'key') return { used: false, msgs: id === 'torch' ? ['たいまつは あかあかと', 'もえている。'] : [`${it.name}が やさしく ひかっている。`] };
  if (it.kind !== 'use') return { used: false, msgs: ['それは そうびひんだ。', 'そうびメニューから', 'そうびしよう。'] };
  if (e.ret) {
    if (inBattle) return { used: false, msgs: ['ここでは つかえない。'] };
    if (Game.mapId === 'town') return { used: false, msgs: ['ここでは つかえない。'] };
    Bag.remove(id); return { used: true, msgs: [`{name}は ${it.name}を つかった！`], ret: true };
  }
  Bag.remove(id);
  const msgs = [`{name}は ${it.name}を つかった！`];
  if (e.heal) { const v = rint(...e.heal); const b = S.hp; S.hp = Math.min(P.maxhp(), S.hp + v); msgs.push(`HPが ${S.hp - b} かいふくした。`); Audio8.sfx('heal'); }
  if (e.mp) { const v = rint(...e.mp); const b = S.mp; S.mp = Math.min(P.maxmp(), S.mp + v); msgs.push(`MPが ${S.mp - b} かいふくした。`); Audio8.sfx('heal'); }
  if (e.cure) { if (S.poison) { S.poison = false; msgs.push('どくが きえた！'); Audio8.sfx('heal'); } else msgs.push('しかし なにも おこらなかった。'); }
  return { used: true, msgs };
}
function invItems(filter) { return Game.S.inv.map((e, i) => ({ e, i })).filter(o => !filter || filter(DATA.items[o.e.id])); }
function itemLabel(e) { const it = DATA.items[e.id]; return { label: it.name, right: it.kind === 'use' ? '×' + e.n : (it.kind === 'key' ? '★' : '') }; }
async function itemMenuField() {
  for (;;) {
    const list = invItems();
    if (!list.length) { await say(['なにも もっていない。']); return false; }
    let desc = '';
    const dp = panel(() => { if (desc) { drawWin(0, 112, W, 32); drawText(desc, 8, 124); } });
    const i = await menu({ items: list.map(o => itemLabel(o.e)), x: 20, y: 0, w: 140, maxRows: 7, onMove: s => { desc = DATA.items[list[s].e.id].desc; } });
    UI.remove(dp);
    if (i < 0) return false;
    const id = list[i].e.id, it = DATA.items[id];
    const opts = ['つかう']; if (['weapon', 'armor', 'acc'].includes(it.kind)) opts[0] = 'そうびする'; opts.push('すてる');
    const c = await menu({ items: opts, x: 80, y: 60, w: 72 });
    if (c < 0) continue;
    if (c === 0) {
      if (opts[0] === 'そうびする') { equip(id); Audio8.sfx('ok'); await say([`${it.name}を そうびした。`]); continue; }
      const r = await useItem(id, false); await say(r.msgs);
      if (r.ret) { UI.stack = []; await warpTo('town', 9, 16, 'up', 'magic'); return true; }
    } else {
      if (it.kind === 'key') { await say(['それを すてるなんて', 'とんでもない！']); continue; }
      await say([`${it.name}を すてますか？`], { keep: true });
      if (await choose(['はい', 'いいえ']) === 0) { Bag.remove(id, list[i].e.n); await say([`${it.name}を すてた。`]); }
    }
  }
}
async function equipMenu() {
  const S = Game.S, slots = ['weapon', 'armor', 'acc'];
  let sel = 0, desc = '';
  const info = panel(() => {
    drawWin(0, 64, W, 80);
    drawText('こうげき ' + P.atk(), 8, 72); drawText('ぼうぎょ ' + P.def(), 8, 84); drawText('すばやさ ' + P.agi(), 8, 96);
    const a = P.acc(); drawText('こうか：' + (a ? DATA.accEffects[a] : 'なし'), 8, 108);
    if (desc) drawText(desc, 8, 126, 2);
  });
  for (;;) {
    const items = slots.map(s => ({ label: SLOT_NAME[s] + '：' + (S.eq[s] ? DATA.items[S.eq[s]].name : 'なし') }));
    const i = await menu({ items, x: 0, y: 0, w: W, title: 'そうび（3つまで）', sel, onMove: k => { desc = S.eq[slots[k]] ? DATA.items[S.eq[slots[k]]].desc : ''; } });
    if (i < 0) break; sel = i;
    const slot = slots[i];
    const cands = invItems(it => it.kind === slot);
    const opts = cands.map(o => ({ label: DATA.items[o.e.id].name }));
    opts.push({ label: 'はずす', disabled: !S.eq[slot] });
    const c = await menu({ items: opts, x: 24, y: 24, w: 128, maxRows: 6, onMove: k => { desc = k < cands.length ? DATA.items[cands[k].e.id].desc : ''; } });
    if (c < 0) continue;
    if (c < cands.length) { equip(cands[c].e.id); Audio8.sfx('ok'); }
    else if (!unequip(slot)) await say(['もちものが いっぱいで', 'はずせない。']);
    desc = S.eq[slot] ? DATA.items[S.eq[slot]].desc : '';
  }
  UI.remove(info);
}

// ---------- お店 ----------
const Shop = {
  async open(id) {
    const sh = DATA.shops[id], S = Game.S;
    const gp = panel(() => { drawWin(96, 0, 64, 20); const g = S.gold + 'G'; drawText(g, 152 - textW(g), 6); });
    await say([sh.greet], { keep: true });
    for (;;) {
      const c = await menu({ items: ['かう', 'うる', 'やめる'], x: 104, y: 24, w: 56 });
      closeKept();
      if (c < 0 || c === 2) break;
      if (c === 0) await this.buy(sh); else await this.sell();
      await say(['ほかにも なにか あるかい？'], { keep: true });
    }
    closeKept(); UI.remove(gp);
    await say(['まいど ありがとう！', 'また きてくれよな。']);
  },
  async buy(sh) {
    const S = Game.S;
    for (;;) {
      let desc = '';
      const dp = panel(() => { drawWin(0, 104, W, 40); if (desc) { drawText(desc[0], 8, 112); if (desc[1]) drawText(desc[1], 8, 124, 2); } });
      const i = await menu({ items: sh.items.map(k => ({ label: DATA.items[k].name, right: DATA.items[k].price + 'G' })), x: 0, y: 20, w: W, maxRows: 6,
        onMove: s => { const it = DATA.items[sh.items[s]]; let cmp = ''; const slot = SLOT_OF[it.kind];
          if (slot === 'weapon') cmp = `いま こうげき+${S.eq.weapon ? DATA.items[S.eq.weapon].atk : 0} → +${it.atk}`;
          if (slot === 'armor') cmp = `いま ぼうぎょ+${S.eq.armor ? DATA.items[S.eq.armor].def : 0} → +${it.def}`;
          if (slot === 'acc') cmp = 'どうぐスロットに 1つ そうびできる';
          desc = [it.desc, cmp]; } });
      UI.remove(dp);
      if (i < 0) return;
      const id = sh.items[i], it = DATA.items[id];
      if (S.gold < it.price) { await say(['ゴールドが たりないようだね。']); continue; }
      if (Bag.full() && !(it.kind === 'use' && Bag.count(id))) { await say(['もちものが いっぱいだよ。']); continue; }
      await say([`${it.name}だね。`, `${it.price}ゴールドだよ。いいかい？`], { keep: true });
      if (await choose(['はい', 'いいえ']) !== 0) continue;
      G.addGold(-it.price); Bag.add(id); Audio8.sfx('item');
      if (SLOT_OF[it.kind]) {
        await say(['まいど！', 'いま そうびしていくかい？'], { keep: true });
        if (await choose(['はい', 'いいえ']) === 0) { equip(id); await say([`${it.name}を そうびした！`]); }
      } else await say(['まいど！']);
    }
  },
  async sell() {
    const S = Game.S;
    for (;;) {
      const list = invItems(it => it.kind !== 'key');
      if (!list.length) { await say(['うれる ものが ないようだね。']); return; }
      const i = await menu({ items: list.map(o => ({ label: DATA.items[o.e.id].name, right: Math.floor(DATA.items[o.e.id].price / 2) + 'G' })), x: 0, y: 20, w: W, maxRows: 6 });
      if (i < 0) return;
      const id = list[i].e.id, it = DATA.items[id], pr = Math.floor(it.price / 2);
      await say([`${it.name}なら`, `${pr}ゴールドで かいとろう。`, 'いいかい？'], { keep: true });
      if (await choose(['はい', 'いいえ']) !== 0) continue;
      Bag.remove(id); G.addGold(pr); Audio8.sfx('item'); await say(['まいど！']);
    }
  },
};
