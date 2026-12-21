// ===== ゲーム本体（フィールド・メニュー・お店・セーブ） =====
'use strict';
const SAVE_KEY = 'lucis-saga-save-v1';
const LEGACY_SAVE_KEY = 'gb-rpg-save-v1'; // ドットクエスト時代のセーブ。読まない・消さない・上書きしない。
const SAVE_VERSION = 5; // v4: 第1章（story・Lv999の 経験値表・respawn・累計きょうか段階） / v5: 捕食者強化 v1.0（predCount・predGuar）
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const Game = {
  mode: 'boot', S: null, map: null, mapId: null, npcs: [], p: null, busy: false, frame: 0, shake: 0,
  noEnc: 0, encOff: false, lastMsg: null, bumpT: 0, darkMask: null,
};

// ---------- ステータス計算 ----------
function maxLvOf(s) { return Math.min(DATA.maxLevel, DATA.normalMaxLevel); } // 全恩恵 共通 Lv999（growth_system_design v2）
// 特殊効果（ガルドの 付与）の 合計値。効果が なければ 0（このとき 下の 計算は 従来と おなじ 値）
const AF = (k, s) => (typeof Affix !== 'undefined' ? Affix.sum(k, s) : 0);
const P = {
  base() { return DATA.levels[Game.S.lv]; },
  // 基本値 + 恩恵の 振りわけ（allocated）＝ 装備・バフ・捕食補正前の 基礎値
  statRaw(k) { const al = Game.S.cheat && Game.S.cheat.allocated; return this.base()[k] + ((al && al[k]) || 0); },
  // ＋ 捕食者の 永久吸収（有効値 = min(蓄積, 基礎値)・捕食者強化 v1.0）
  stat(k) { const r = this.statRaw(k); return r + Cheat.predEff(k, r); },
  maxLv() { return maxLvOf(Game.S); },
  maxhp() { return Math.floor(this.stat('hp') * (1 + AF('hpUp'))); }, maxmp() { return this.stat('mp'); },
  acc() { const a = Game.S.eq.acc; return a ? DATA.items[a].acc : null; },
  // 毎回 さいけいさん: 基本値（＋ふりわけ）＋ そうび（基本性能×きょうか倍率）。どこにも 足しこまないので 二重加算しない
  atk() { return Math.floor((this.stat('str') + Cheat.eqVal(Game.S.eq.weapon, 'atk')) * (1 + AF('might'))); },
  def() { return Math.floor((this.stat('vit') + Cheat.eqVal(Game.S.eq.armor, 'def')) * (1 + AF('defUp'))); },
  agi() { return Math.floor((this.stat('agi') + (this.acc() === 'speed' ? 10 : 0)) * (1 + AF('agiUp'))); },
  mag() { return Math.floor(this.stat('mag') * (1 + AF('magUp'))); },
  luk() { return this.stat('luk'); },
  // まりょく: じゅもんの 威力・回復量に 1ポイント = +1%（Lv1 で +3%）
  spellMul() { return 1 + this.mag() / 100; },
  // こううん: 会心・回避・ドロップに すこしだけ
  critRate() { return Math.min(DATA.cheatCaps.critMax, Math.min(1 / 8, 1 / 24 + this.luk() * 0.0005) + AF('critUp')); }, // 会心撃は 共通上限 critMax(50%) まで
  evadeRate() { return Math.min(1 / 10, 1 / 24 + this.luk() * 0.0003) + AF('evadeUp'); },
  dropMul() { return 1 + Math.min(1, this.luk() / 200); },
  spells() { return Object.keys(DATA.spells).filter(k => DATA.spells[k].lv <= Game.S.lv); },
};

// ---------- アイテム ----------
// v25-07 個体ID: ぶき・ぼうぐは 1行=1個体（{id, n:1, u}）。u は 永続の 個体ID（基底ID id とは べつ）。そうび中の 個体は S.eqU[slot]。
// 特殊効果（c.affix）・なまえ（c.eqNames）は 個体ID u に むすびつく（同じ 基底IDの べつの 個体とは 共有しない）。きょうか値は 従来どおり 基底IDごと。
const Unit = {
  isEq(id) { const k = id && DATA.items[id] && DATA.items[id].kind; return k === 'weapon' || k === 'armor'; },
  newId(s = Game.S) { s.uidNext = (s.uidNext | 0) + 1; return 'e' + s.uidNext; },
  // すべての 個体: [{u, id, slot(そうび中なら), row(もちものなら)}]
  all(s = Game.S) {
    const out = []; if (!s) return out;
    for (const sl of ['weapon', 'armor']) if (s.eq[sl] && s.eqU && s.eqU[sl]) out.push({ u: s.eqU[sl], id: s.eq[sl], slot: sl });
    for (const e of s.inv) if (e.u && this.isEq(e.id)) out.push({ u: e.u, id: e.id, row: e });
    return out;
  },
  find(u, s = Game.S) { return u ? this.all(s).find(o => o.u === u) || null : null; },
  baseOf(u, s = Game.S) { const o = this.find(u, s); return o ? o.id : null; },
  isEquipped(u, s = Game.S) { return !!u && !!s.eqU && (s.eqU.weapon === u || s.eqU.armor === u); },
  // 旧セーブ・新規: 個体IDの ない ぶき・ぼうぐに 安定した 順（そうび中 ぶき→ぼうぐ→もちもの順）で 採番。重複・不正IDは 採番しなおす
  normalize(s) {
    const okId = u => typeof u === 'string' && /^e[0-9]+$/.test(u);
    s.uidNext = typeof s.uidNext === 'number' && isFinite(s.uidNext) && s.uidNext >= 0 ? Math.floor(s.uidNext) : 0;
    const eqU = s.eqU && typeof s.eqU === 'object' ? s.eqU : {}; s.eqU = { weapon: null, armor: null };
    const seen = new Set(), maxN = u => { const n = +u.slice(1); if (n > s.uidNext) s.uidNext = n; };
    const take = u => { if (okId(u) && !seen.has(u)) { seen.add(u); maxN(u); return u; } return null; };
    const slots = ['weapon', 'armor'], pend = [];
    for (const sl of slots) if (s.eq[sl]) { const u = take(eqU[sl]); if (u) s.eqU[sl] = u; else pend.push(o => { s.eqU[sl] = o; }); }
    for (const e of s.inv) { if (!this.isEq(e.id)) { delete e.u; continue; } e.n = 1; const u = take(e.u); if (u) e.u = u; else { delete e.u; pend.push(o => { e.u = o; }); } }
    for (const f of pend) { let u; do { u = this.newId(s); } while (seen.has(u)); seen.add(u); f(u); }
    return s;
  },
};
const Bag = {
  MAX: 16,
  lastU: null,
  count(id) { const e = Game.S.inv.find(e => e.id === id); return e ? e.n : 0; },
  add(id, n = 1) {
    const it = DATA.items[id]; if (!it) return false; const e = Game.S.inv.find(e => e.id === id);
    if (e && (it.kind === 'use')) { e.n = Math.min(99, e.n + n); return true; }
    if (e && it.kind === 'key') return true;
    // キーアイテムは もちもの上限でも 受け取れる（物語進行の 詰み防止）
    if (Game.S.inv.length >= this.MAX && it.kind !== 'key') return false;
    if (it.kind === 'use') Game.S.inv.push({ id, n }); else for (let i = 0; i < n && (it.kind === 'key' || Game.S.inv.length < this.MAX); i++) { const row = { id, n: 1 }; if (Unit.isEq(id)) { row.u = Unit.newId(); this.lastU = row.u; } Game.S.inv.push(row); }
    return it.kind === 'key' || Game.S.inv.some(x => x.id === id);
  },
  remove(id, n = 1) {
    if (Unit.isEq(id)) { for (let k = 0; k < n; k++) { const r = this.plainRow(id) || Game.S.inv.find(e => e.id === id && !Affix.isProtectedUnit(e.u)); if (!r) return; this.removeU(r.u); } return; }
    const i = Game.S.inv.findIndex(e => e.id === id); if (i < 0) return; Game.S.inv[i].n -= n; if (Game.S.inv[i].n <= 0) Game.S.inv.splice(i, 1);
  },
  // 特殊効果・なまえの ない 個体（うる・すてる の とき さきに えらぶ）
  plainRow(id) { return Game.S.inv.find(e => e.id === id && e.u && !Affix.of(e.u) && !Affix.nameOf(e.u)) || null; },
  // 個体を もちものから のぞく（効果・なまえの 記録も けす。保護素材つき 個体は よびだし側で 先に こばむ）
  removeU(u) { const i = Game.S.inv.findIndex(e => e.u === u); if (i < 0) return false; Game.S.inv.splice(i, 1); Affix.dropUnit(u); return true; },
  pushUnit(id, u) { Game.S.inv.push({ id, n: 1, u }); },
  has(id) { return this.count(id) > 0 || Object.values(Game.S.eq).includes(id); },
  full() { return Game.S.inv.length >= this.MAX; },
};
const SLOT_OF = { weapon: 'weapon', armor: 'armor', acc: 'acc' };
const SLOT_NAME = { weapon: 'ぶき', armor: 'ぼうぐ', acc: 'どうぐ' };
function equip(id, u) { // バッグから装備（いまの装備はバッグへ）。ぶき・ぼうぐは 個体 u を 指定（なければ その基底IDの 最初の 個体）
  const S = Game.S, slot = SLOT_OF[DATA.items[id].kind], old = S.eq[slot], oldU = S.eqU && S.eqU[slot];
  if (Unit.isEq(id)) {
    const row = u ? S.inv.find(e => e.u === u && e.id === id) : S.inv.find(e => e.id === id); if (!row) return false;
    S.inv.splice(S.inv.indexOf(row), 1); S.eq[slot] = id; S.eqU[slot] = row.u;
  } else { Bag.remove(id); S.eq[slot] = id; }
  if (old) { if (Unit.isEq(old) && oldU) Bag.pushUnit(old, oldU); else Bag.add(old); }
  clampHpMp(); return true;
}
// そうびを かえて 最大HP（特殊効果 生命増幅）が へったら いまの HP・MP を 上限に おさめる
function clampHpMp() { const S = Game.S; S.hp = Math.min(S.hp, P.maxhp()); S.mp = Math.min(S.mp, P.maxmp()); }
function unequip(slot) { const S = Game.S, old = S.eq[slot]; if (!old) return false; if (Bag.full()) return false; S.eq[slot] = null; if (Unit.isEq(old) && S.eqU[slot]) { Bag.pushUnit(old, S.eqU[slot]); S.eqU[slot] = null; } else Bag.add(old); clampHpMp(); return true; }

// ---------- G: データ（会話・イベント）から使う API ----------
const G = {
  txn: fn => Txn.run(fn),
  say: (l, o) => say(l, o), choose: (o, op) => choose(o, op),
  flag: k => !!Game.S.flags[k], setFlag: (k, v = true) => { Game.S.flags[k] = v; },
  has: id => Bag.has(id), addItem: id => Bag.add(id), gold: () => Game.S.gold, addGold: n => { Game.S.gold = Math.max(0, Math.min(99999, Game.S.gold + n)); },
  sfx: n => Audio8.sfx(n), bgm: n => Audio8.play(n),
  fullHeal() { Game.S.hp = P.maxhp(); Game.S.mp = P.maxmp(); Game.S.poison = false; },
  async sleep() { Audio8.play(null); await fadeOut(); G.fullHeal(); Audio8.sfx('heal'); if (!Game.map.legacy) { Game.S.respawn = { map: Game.mapId, x: Game.p.x, y: Game.p.y }; if (Game.S.story) Game.S.story.lastTown = Game.mapId.startsWith('elm') ? 'elm' : 'leaf'; } await wait(50); await fadeIn(); Audio8.play(Game.map.bgm); saveGame(true); },
  event: name => DATA.events[name](G),
  battle: id => Battle.start(id),
  shop: id => Shop.open(id),
  ending: () => Ending.run(),
  saveAuto: () => saveGame(true),
  // 第1章で つかう API
  battle: (id, opts) => Battle.start(id, opts),
  warp: (id, x, y, dir) => { UI.stack = []; return warpTo(id, x, y, dir); },
  fieldMenu: () => fieldMenu(),
  levelUpField: () => levelUpField(),
  chapterClear: () => ChapterClear.run(),
  chapterEndCG: () => ChapterEndCG.run(),
};
// 戦闘の そと（依頼の 固定EXP）での レベルアップ
async function levelUpField() {
  const S = Game.S, L = DATA.levels;
  while (S.lv < P.maxLv() && L[S.lv + 1] && S.exp >= L[S.lv + 1].exp) {
    const a = L[S.lv], b = L[S.lv + 1]; S.lv++; S.hp += b.hp - a.hp; S.mp += b.mp - a.mp;
    Audio8.sfx('level'); await say([`{name}は レベル${S.lv}に あがった！`]);
    for (const k in DATA.spells) if (DATA.spells[k].lv === S.lv) await say([`${DATA.spells[k].name}の じゅもんを おぼえた！`]);
    const pt = Cheat.grantPoints(); if (pt) await say([`ふりわけポイント +${pt}`]);
  }
}
// もどりのはね／リターン の 行き先: さいごに やすんだ まち（旧マップに いるときは はじまりのむら）
function homeWarp() {
  if (Game.map && Game.map.legacy) return { map: 'town', x: 9, y: 16, dir: 'up' };
  return Game.S.story && Game.S.story.step >= 3 && Game.S.story.lastTown === 'elm' ? { map: 'elm', x: 20, y: 17, dir: 'down' } : { map: 'leaf', x: 11, y: 19, dir: 'down' };
}
function atHome() { const h = homeWarp(); return Game.mapId === h.map; }
// まけたときの 復帰地点（さいごに やすんだ ところ）
function respawnPoint() {
  const r = Game.S.respawn, m = r && DATA.maps[r.map];
  if (m && m.rows[r.y] && DATA.tiles[m.rows[r.y][r.x]] && DATA.tiles[m.rows[r.y][r.x]].pass) return r;
  return { map: 'leaf_home', x: 2, y: 2 };
}

// ---------- セーブ ----------
function saveGame(auto) {
  const s = Game.S; if (!s) return false;
  if (auto && typeof C1 !== 'undefined' && C1.dnbLock && !C1.dnbCommit) return false; // v25-07 R1: C06 三連戦 中の 未確定状態は 自動保存しない（確定保存だけ 許可）
  const meta = { map: s.map, x: s.x, y: s.y, dir: s.dir, savedAt: s.savedAt, auto: s.auto }; // v25-07 R4: 失敗時は 保存メタデータも もとに もどす
  s.map = Game.mapId; s.x = Game.p.x; s.y = Game.p.y; s.dir = Game.p.dir; s.savedAt = Date.now(); s.auto = !!auto;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); Game.saveErr = false; return true; }
  catch (e) { for (const k in meta) { if (meta[k] === undefined) delete s[k]; else s[k] = meta[k]; } Game.saveErr = true; Game.saveErrN = (Game.saveErrN | 0) + 1; return false; }
}
// v25-07 R4: 自動セーブの 失敗は フィールドに もどった ときに 明示で しらせる（呼び出し側の 進行は 止めない・つぎの 自動セーブ／手動セーブで 再試行）
async function saveErrNotice() {
  if (!Game.saveErr) return; Game.saveErr = false; Audio8.sfx('bump');
  await say(['（ぼうけんのしょへの きろくに', 'しっぱいしました。', 'メニューの セーブで やりなおせます）']);
}
// v25-07 R4: 経済取引（付与・解除・素材購入・てっこうせき）の 原子保存。fn() で 変更 → 保存 → 失敗なら 変更前に もどして false
const Txn = {
  KEYS: ['gold', 'inv', 'eq', 'eqU', 'uidNext', 'cheat', 'hp', 'mp', 'flags', 'exp', 'lv', 'story'],
  snap() { const S = Game.S, o = {}; for (const k of this.KEYS) o[k] = S[k] === undefined ? undefined : JSON.parse(JSON.stringify(S[k])); return o; },
  // 参照を たもったまま もとに もどす（Game.S.cheat などを にぎっている コードが 古い オブジェクトを さわらないように）
  restore(o) {
    const S = Game.S;
    for (const k of this.KEYS) {
      const v = o[k], cur = S[k];
      if (v === undefined) delete S[k];
      else if (Array.isArray(v) && Array.isArray(cur)) { cur.length = 0; cur.push(...v); }
      else if (v && typeof v === 'object' && cur && typeof cur === 'object' && !Array.isArray(cur)) { for (const x of Object.keys(cur)) delete cur[x]; Object.assign(cur, v); }
      else S[k] = v;
    }
  },
  // fn は 同期で 変更し、成否（false/null で 中止）を かえす。保存に 失敗したら もとに もどして { ok:false, why:'save' }
  run(fn) {
    const o = this.snap(); let r;
    try { r = fn(); } catch (e) { console.warn(e); this.restore(o); return { ok: false, why: 'error' }; }
    if (!r || r.ok === false) { this.restore(o); return r || { ok: false, why: 'error' }; }
    if (!saveGame(true)) { this.restore(o); Game.saveErr = false; return { ok: false, why: 'save' }; }
    return r;
  },
  async failMsg(G) { Audio8.sfx('bump'); await say(['きろくに しっぱいしたため', 'とりひきを とりけしました。', '（なにも かわっていません）']); },
};
function loadSave() {
  try { const j = localStorage.getItem(SAVE_KEY); return j ? migrateSave(JSON.parse(j)) : null; } catch (e) { console.warn('save load failed', e); return null; }
}
function newCheatState() {
  return { id: null, stage: 1,
    counters: { kills: 0, distinctKills: [], captureAttempts: {}, firstKillRewards: [], predHp: 0, predMp: 0 },
    learnedSkills: [], learnedPassives: [], equippedSkills: [], equippedPassives: [],
    allocatedPoints: 0, allocated: { str: 0, vit: 0, agi: 0, hp: 0, mp: 0, mag: 0, luk: 0 }, unlockFlags: {},
    // 段階2: ptLv=ふりわけポイントを 付与ずみの レベル / mats=神匠の そざい / enh=そうびごとの きょうか値 / enhancedKinds=きょうかした そうびの しゅるい
    ptLv: 1, mats: {}, enh: {}, enhancedKinds: [], enhSteps: 0, enhPeak: {},
    // v5 捕食者強化: predCount=種別ごとの 捕食成功回数（熟練度・永久吸収の 共通カウンタ）/ predGuar=初回保証を つかった 種別
    predCount: {}, predGuar: [],
    // 特殊効果付与（第1章 先行試作）: affix=そうびIDごとの 効果 {e:効果ID, t:段階, m:素材ID}（1わく）/ eqNames=そうびの なまえ（表示だけ）
    affix: {}, eqNames: {} };
}
function newStory() { return { ch: 1, step: 0, rank: null, q: {}, qBase: {}, got: {}, herbPicked: 0, herbSpots: [], oreSpots: [], slimeKills: 0, wave: 0, lastTown: 'leaf' }; }
// セーブの形を 最新版に そろえる（古い版・こわれた値・消えたID があっても 止まらない）
function migrateSave(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const s = raw, def = newState(typeof s.name === 'string' && s.name ? s.name : 'ゆうしゃ');
  const num = (v, d, lo = 0, hi = 1e9) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : d);
  const arr = v => (Array.isArray(v) ? v : []), obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  let v = num(s.v, 1);
  // --- v1 → v2: 恩恵（チート）を追加
  if (v < 2) { s.cheat = s.cheat || newCheatState(); v = 2; }
  // --- v2 → v3: 恩恵の 実効果（ptLv / mats / enh / enhancedKinds・id smith → godsmith）。足りない ものは 下の 補正で 安全に うめる
  if (v < 3) { v = 3; }
  // --- v3 → v4: 第1章。経験値を Lv999 の 新しい 表に そろえる（レベルは そのまま）・旧マップに いたら リーフ村へ
  const fromV = v;
  if (v < 4) { s.story = s.story || newStory(); s.migratedFrom = fromV; v = 4; }
  // --- v4 → v5: 捕食者強化 v1.0。新フィールドは 下の Cheat.normalize で 既定値（0・空）に。過去の 撃破数は 捕食成功回数と みなさない
  const from5 = v; if (v < 5) { v = 5; }
  // （今後: if (v < 6) { ...; v = 6; } と ここに 足していく）
  s.v = SAVE_VERSION;
  // --- 基本の数値
  s.name = def.name; s.lv = num(s.lv, 1, 1, DATA.maxLevel); s.exp = num(s.exp, 0);
  s.gold = num(s.gold, def.gold, 0, 99999); s.time = num(s.time, 0); s.steps = num(s.steps, 0); s.kills = num(s.kills, 0);
  // （場所の 補正のあとで 恩恵がわかってから レベル上限を かける）
  s.hp = num(s.hp, DATA.levels[s.lv].hp, 0); s.mp = num(s.mp, DATA.levels[s.lv].mp, 0);
  if (s.hp <= 0) s.hp = 1;
  s.poison = !!s.poison; s.flags = obj(s.flags);
  // --- 第1章の 進行（こわれた値は 安全に うめる）
  { const st = obj(s.story), d = newStory(); s.story = Object.assign(d, st);
    s.story.step = num(st.step, 0, 0, 12); s.story.wave = num(st.wave, 0, 0, DATA.ch1.waves.length); s.story.herbPicked = num(st.herbPicked, 0); s.story.slimeKills = num(st.slimeKills, 0);
    for (const k of ['q', 'qBase', 'got']) s.story[k] = obj(st[k]);
    for (const k of ['herbSpots', 'oreSpots']) s.story[k] = arr(st[k]).filter(x => typeof x === 'string');
    s.story.rank = ['F', 'E', 'D'].includes(st.rank) ? st.rank : null; s.story.lastTown = st.lastTown === 'elm' ? 'elm' : 'leaf';
    for (let i = 1; i <= s.story.step; i++) s.flags['c1s' + i] = true; }
  s.deaths = num(s.deaths, 0); s.questExp = num(s.questExp, 0);
  // --- もちもの・そうび（消えたIDは すてる）
  s.inv = arr(s.inv).filter(e => e && DATA.items[e.id]).map(e => (typeof e.u === 'string' ? { id: e.id, n: num(e.n, 1, 1, 99), u: e.u } : { id: e.id, n: num(e.n, 1, 1, 99) })).slice(0, Bag.MAX);
  const eq = obj(s.eq); s.eq = { weapon: null, armor: null, acc: null };
  for (const k of ['weapon', 'armor', 'acc']) { const id = eq[k]; if (id && DATA.items[id] && DATA.items[id].kind === k) s.eq[k] = id; }
  // --- 恩恵
  const c = obj(s.cheat), dc = newCheatState();
  s.cheat = Object.assign(dc, c);
  if (DATA.cheatAlias[c.id]) c.id = DATA.cheatAlias[c.id];
  s.cheat.id = DATA.cheats[c.id] ? c.id : null;
  s.cheat.stage = DATA.cheatStages.includes(c.stage) ? c.stage : 1;
  s.cheat.counters = Object.assign(newCheatState().counters, obj(c.counters));
  for (const k of ['distinctKills', 'firstKillRewards']) s.cheat.counters[k] = arr(s.cheat.counters[k]);
  s.cheat.counters.captureAttempts = obj(s.cheat.counters.captureAttempts); s.cheat.counters.kills = num(s.cheat.counters.kills, 0);
  for (const k of ['learnedSkills', 'learnedPassives', 'equippedSkills', 'equippedPassives']) s.cheat[k] = arr(c[k]);
  s.cheat.allocatedPoints = num(c.allocatedPoints, 0); s.cheat.allocated = Object.assign(newCheatState().allocated, obj(c.allocated));
  s.cheat.unlockFlags = obj(c.unlockFlags);
  for (const k in s.cheat.allocated) s.cheat.allocated[k] = num(s.cheat.allocated[k], 0);
  Cheat.normalize(s.cheat);
  // v25-07: 個体IDの 移行（旧セーブは 安定順で 採番・重複は つけなおし）→ 特殊効果・なまえを 個体へ（旧: 基底IDキー）
  Unit.normalize(s); if (typeof Affix !== 'undefined') Affix.migrate(s);
  // v5 移行: すでに たおした ことの ある 通常魔物は「はじめて たおした」では ないので 初回保証を つかいずみに する（旧セーブで 一斉に 確定捕食させない）
  if (from5 < 5) for (const id of s.cheat.counters.distinctKills) { const b = Cheat.baseOf(id); if (DATA.monsters[b] && !s.cheat.predGuar.includes(b)) s.cheat.predGuar.push(b); }
  if (s.cheat.id === 'predator') s.cheat.equippedSkills = s.cheat.equippedSkills.slice(0, Cheat.eff('slots', s) || 3);
  if (s.cheat.ptLv > s.lv) s.cheat.ptLv = s.lv;
  // --- レベル上限（ふつう 99 / 超成長 段階60 で 150）
  const cap = maxLvOf(s); if (s.lv > cap) s.lv = cap;
  // 経験値は 今の レベルの 範囲に おさめる（旧 v1〜v3 の 表から 移行しても レベルが 上下しない）
  { const lo = DATA.levels[s.lv].exp, hi = s.lv < DATA.maxLevel ? DATA.levels[s.lv + 1].exp - 1 : lo; s.exp = Math.max(lo, Math.min(hi, s.exp)); }
  const L = DATA.levels[s.lv], al = s.cheat.allocated;
  { const rh = L.hp + al.hp, rm = L.mp + al.mp; s.hp = Math.min(s.hp, Math.floor((rh + Cheat.predEff('hp', rh, s)) * (1 + AF('hpUp', s)))); s.mp = Math.min(s.mp, rm + Cheat.predEff('mp', rm, s)); }
  // --- 場所（消えたマップ・範囲外・かべの中 → はじまりのむら）
  const m = DATA.maps[s.map]; let x = num(s.x, -1, -1), y = num(s.y, -1, -1);
  // 新しく 置いた 家具の 上で 保存された 旧セーブ だけ: 同じ マップの いちばん 近い 安全な 床へ（ほかの 保存内容は そのまま）
  if (m && y >= 0 && y < m.rows.length && x >= 0 && x < m.rows[0].length && N2_FURN[m.rows[y][x]]) { const q = safeFloorNear(m, x, y); if (q) { x = q.x; y = q.y; } }
  const okPos = m && y >= 0 && y < m.rows.length && x >= 0 && x < m.rows[0].length && DATA.tiles[m.rows[y][x]] && DATA.tiles[m.rows[y][x]].pass;
  if (!okPos) { s.map = def.map; s.x = def.x; s.y = def.y; s.dir = def.dir; } else { s.x = x; s.y = y; }
  // 旧ドットクエストの マップの セーブ（v3 以前）は 第1章の リーフ村から（つよさ・もちもの・恩恵は そのまま）
  if (s.migratedFrom && s.migratedFrom < 4 && DATA.maps[s.map] && DATA.maps[s.map].legacy) {
    s.map = 'leaf'; s.x = 6; s.y = 7; s.dir = 'up'; if (s.story.step < 1) s.story.step = 1; s.flags.c1s1 = true;
  }
  delete s.migratedFrom;
  const r = obj(s.respawn); s.respawn = (DATA.maps[r.map] && !DATA.maps[r.map].legacy) ? { map: r.map, x: num(r.x, 2), y: num(r.y, 2) } : { map: 'leaf_home', x: 2, y: 2 };
  if (!DIRS[s.dir]) s.dir = 'down';
  return s;
}
// 家具に ふさがれた 保存位置の 移動先: 同じ マップを 4方向 BFS（通れる セルだけを たどる）。
// えらぶのは 通れる ふつうの セルで、家具・NPC の 位置・出入口（ワープ・とびら）・イベント発動セル・宝箱 では ない もの
function safeFloorNear(m, sx, sy) {
  const H = m.rows.length, W = m.rows[0].length, at = (x, y) => m.rows[y][x];
  const pass = (x, y) => x >= 0 && y >= 0 && x < W && y < H && DATA.tiles[at(x, y)] && DATA.tiles[at(x, y)].pass && !N2_FURN[at(x, y)];
  const npc = new Set((m.npcs || []).map(n => n.x + ',' + n.y));
  const warp = new Set((m.warps || []).map(w => w.x + ',' + w.y));
  const chest = new Set((m.chests || []).map(c => c.x + ',' + c.y));
  const trig = (x, y) => (m.triggers || []).some(t => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h);
  const safe = (x, y) => { const k = x + ',' + y, sp = DATA.tiles[at(x, y)].spr; return !npc.has(k) && !warp.has(k) && !chest.has(k) && !trig(x, y) && sp !== 'door' && sp !== 'hdoor'; };
  const seen = new Set([sx + ',' + sy]), q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (seen.has(k) || !pass(nx, ny)) continue;
      seen.add(k); if (safe(nx, ny)) return { x: nx, y: ny }; q.push([nx, ny]);
    }
  }
  return null;
}
function newState(name) {
  return { v: SAVE_VERSION, cheat: newCheatState(), name: name || 'ゆうしゃ', lv: 1, exp: 0, hp: 20, mp: 4, gold: 30, inv: [{ id: 'herb', n: 2 }], eq: { weapon: 'club', armor: 'cloth', acc: null }, eqU: { weapon: 'e1', armor: 'e2' }, uidNext: 2,
    poison: false, flags: {}, map: 'leaf', x: 6, y: 7, dir: 'up', time: 0, steps: 0, kills: 0, story: newStory(), respawn: { map: 'leaf_home', x: 2, y: 2 }, deaths: 0, questExp: 0 };
}

// ---------- マップ ----------
function tileAt(x, y) { const m = Game.map; const row = m.rows[y]; const c = row ? row[x] : undefined; return c === undefined ? m.fill : c; }
function npcAt(x, y, ignore) {
  return Game.npcs.find(n => n !== ignore && !npcGone(n) && ((n.x === x && n.y === y) || (n.moving && n.tx === x && n.ty === y) || (n.def.big && x >= n.x && x <= n.x + 1 && y >= n.y && y <= n.y + 1)));
}
function npcGone(n) { return n.hidden || (n.def.unless && Game.S && Game.S.flags[n.def.unless]) || (n.def.show && Game.S && !n.def.show(Game.S)); }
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
  Game.npcs = (Game.map.npcs || []).filter(n => !(n.unless && Game.S.flags[n.unless]) && !(n.show && !n.show(Game.S))).map(n => ({ def: n, x: n.x, y: n.y, hx: n.x, hy: n.y, moving: false, prog: 0, tx: n.x, ty: n.y, t: rint(30, 150) }));
  Game.noEnc = 3;
  if (Game.S && Game.S.story && (id === 'elm' || id === 'leaf')) Game.S.story.lastTown = id;
  Audio8.play(Game.map.bgm);
}
async function warpTo(id, x, y, dir, sfx = 'door') {
  Game.busy = true; Audio8.sfx(sfx);
  await fadeOut(); loadMap(id, x, y, dir); saveGame(true);
  await wait(4); await fadeIn();
  if (typeof C1 !== 'undefined' && C1.dnbReady && C1.dnbReady()) await DATA.events.c1_dnb(G);
  Game.busy = false;
}

// ---------- フィールド更新 ----------
function fieldUpdate() {
  const p = Game.p;
  Game.npcs.forEach(n => npcUpdate(n));
  if (Game.busy || UI.active || (typeof C1 !== 'undefined' && C1.dnbLock)) return;
  if (Game.saveErr && !p.moving) { runScript(saveErrNotice); return; } // v25-07 R4: 自動セーブ失敗の 明示通知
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
  if (n.moving) {
    n.prog += 1; n.anim = (n.anim | 0) + 1; // 既存の 2コマ歩き（charSteps）。1マス 16フレームで 途中位置を 描く
    if (n.prog >= TS) { n.x = n.tx; n.y = n.ty; n.moving = false; n.prog = 0; }
    return;
  }
  if (!n.def.move || Game.busy || UI.active || (typeof C1 !== 'undefined' && C1.dnbLock)) return;
  if (--n.t > 0) return;
  n.t = rint(60, 180);
  const ds = Object.keys(DIRS), d = ds[rint(0, 3)], [dx, dy] = DIRS[d], nx = n.x + dx, ny = n.y + dy;
  if (Math.abs(nx - n.hx) > 2 || Math.abs(ny - n.hy) > 2) return;
  if (!passable(nx, ny, n)) return;
  if (['door', 'hdoor'].includes(DATA.tiles[tileAt(nx, ny)].spr)) return; // 歩く NPC は 建物の とびら（hdoor）にも のらない
  if (n.def.keepOut && n.def.keepOut.some(([kx, ky]) => kx === nx && ky === ny)) return; // 歩く 子どもの 移動範囲から のぞく マス（戸口の 前など）
  n.tx = nx; n.ty = ny; n.moving = true; n.prog = 0; n.anim = 0; n.dir = d; n.face = null;
}
// ---------- 脚本つきの 歩行（C06 など）。1マスずつ・既存の npcUpdate で 補間する。離れたマスへは 動かさない ----------
function npcById(id) { return Game.npcs.find(n => n.def.id === id && !npcGone(n)); }
function tileOpen(x, y, who) {
  if (!passable(x, y, who)) return false;
  const t = DATA.tiles[tileAt(x, y)];
  if (!t || t.spr === 'door' || t.spr === 'hdoor') return false;
  if ((Game.map.warps || []).some(w => w.x === x && w.y === y)) return false;
  return true;
}
function beginStep(n, x, y) {
  const dx = x - n.x, dy = y - n.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return false;
  if (!tileOpen(x, y, n)) return false;
  n.face = null;
  n.dir = dx < 0 ? 'left' : dx > 0 ? 'right' : dy < 0 ? 'up' : 'down';
  n.tx = x; n.ty = y; n.moving = true; n.prog = 0; n.anim = 0;
  return true;
}
function bfsPath(n, gx, gy) {
  const key = (x, y) => x + ',' + y;
  if (n.x === gx && n.y === gy) return [];
  const q = [[n.x, n.y]], prev = new Map([[key(n.x, n.y), null]]);
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (prev.has(k) || !tileOpen(nx, ny, n)) continue;
      prev.set(k, [x, y]); q.push([nx, ny]);
      if (nx === gx && ny === gy) { q.length = 0; break; }
    }
  }
  if (!prev.has(key(gx, gy))) return null;
  const path = []; let cur = [gx, gy];
  while (cur && (cur[0] !== n.x || cur[1] !== n.y)) { path.push(cur); cur = prev.get(key(cur[0], cur[1])); }
  path.reverse();
  return path;
}
function nearestOpen(n, avoid) {
  const key = (x, y) => x + ',' + y;
  const q = [[n.x, n.y]], seen = new Set([key(n.x, n.y)]);
  while (q.length) {
    const [x, y] = q.shift();
    if ((x !== n.x || y !== n.y) && !avoid.has(key(x, y))) return { x, y };
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (seen.has(k) || !tileOpen(nx, ny, n)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return null;
}
async function walkNpcs(specs) {
  const groups = specs.map(s => ({ n: npcById(s.id), path: (s.path || []).map(p => [p[0], p[1]]) })).filter(g => g.n);
  let frames = 0, stall = 0;
  while (groups.some(g => g.path.length || g.n.moving)) {
    if (++frames > 1200) { console.warn('walkNpcs timeout'); break; }
    let stepped = false;
    for (const g of groups) {
      if (g.n.moving || !g.path.length) { if (g.n.moving) stepped = true; continue; }
      const [x, y] = g.path[0];
      if (!beginStep(g.n, x, y)) continue;
      g.path.shift(); stepped = true; stall = 0;
    }
    if (!stepped) {
      if (++stall > 45) { console.warn('walkNpcs stalled', groups.map(g => [g.n.def.id, g.n.x, g.n.y, g.path[0]])); break; }
    }
    await wait(1);
  }
}
async function walkTo(id, x, y) {
  const n = npcById(id);
  if (!n) return false;
  let guard = 0;
  while ((n.x !== x || n.y !== y || n.moving) && guard++ < 8) {
    if (n.moving) { await walkNpcs([{ id, path: [] }]); continue; }
    if (n.x === x && n.y === y) return true;
    const path = bfsPath(n, x, y);
    if (!path || !path.length) { console.warn('walkTo blocked', id, n.x, n.y, x, y); return false; }
    await walkNpcs([{ id, path }]);
  }
  return n.x === x && n.y === y && !n.moving;
}
async function parkNpcs(avoid, keep) {
  const keepSet = new Set(keep || []);
  let guard = 0;
  while (Game.npcs.some(n => n.moving) && guard++ < 80) await wait(1);
  for (const n of Game.npcs.slice()) {
    if (npcGone(n) || keepSet.has(n.def.id) || !avoid.has(n.x + ',' + n.y)) continue;
    const spot = nearestOpen(n, avoid);
    if (!spot) { console.warn('park failed', n.def.id); continue; }
    await walkTo(n.def.id, spot.x, spot.y);
  }
}
G.walkNpcs = walkNpcs;
G.walkTo = walkTo;
G.parkNpcs = parkNpcs;
G.faceNpc = (id, dir) => { const n = npcById(id); if (!n) return; n.face = dir; n.dir = dir; };
G.resetNpcFacing = id => { const n = npcById(id); if (!n) return; n.face = null; n.dir = n.def.dir || 'down'; };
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
  // C06: 出口の 直前マスに 着いたら デク・ノウ・ボウ戦（操作は runScript が 止める）
  if (typeof C1 !== 'undefined' && C1.dnbReady && C1.dnbReady()) { runScript(() => DATA.events.c1_dnb(G)); return; }
  if (typeof C1 !== 'undefined' && C1.dnbLock) return;
  // ワープ
  const w = (Game.map.warps || []).find(w => w.x === p.x && w.y === p.y);
  if (w) {
    if ((w.need && !Game.S.flags[w.need]) || (w.cond && !w.cond(Game.S)) || !w.to) {
      runScript(async () => { await say(typeof w.needMsg === 'function' ? w.needMsg(Game.S) : w.needMsg); const [dx, dy] = DIRS[p.dir]; p.x -= dx; p.y -= dy; p.tx = p.x; p.ty = p.y; p.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir]; });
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
    if (!n.def.big) n.face = { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir]; // はなしかけると こちらを むく（見た目のみ）
    runScript(() => DATA.talks[n.def.talk](G)); return;
  }
  const ax = p.x + dx, ay = p.y + dy;
  const chest = (Game.map.chests || []).find(c => c.x === ax && c.y === ay);
  if (chest) { runScript(() => openChest(chest)); return; }
  const ta = DATA.tiles[tileAt(ax, ay)];
  if (ta && ta.act && DATA.tileActs && DATA.tileActs[ta.act]) { runScript(() => DATA.tileActs[ta.act](G, ax, ay)); return; }
  if (ta && ta.spr === 'bed' && Game.map.restBed && DATA.tileActs) { runScript(() => DATA.tileActs.bed(G, ax, ay)); return; }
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
// 内壁の 描画（見た目だけ。マップ文字・通行・ワープは 変えない）: 各部屋の 背面壁（部屋の いちばん上の 壁の行）の 左右の 端を のぞいた 部分だけ 既存の 壁模様
const N2_INTERIORS = new Set(['leaf_home', 'leaf_elder', 'leaf_house', 'leaf_shop', 'elm_guild', 'elm_inn', 'elm_weapon', 'elm_armor', 'elm_smith', 'elm_item', 'elm_house', 'elm_house2']);
function n2Wall(x, y) {
  if (!N2_INTERIORS.has(Game.mapId)) return SPR.n2_wall;
  const w = Game.map.rows[0].length;
  if (y === 0 && x > 0 && x < w - 1) return SPR.n2_wall;
  if (Game.mapId === 'elm_guild' && y === 4 && x > 0 && x < w - 1) return SPR.n2_wall; // ギルド中央の 仕切り（4行目）は 手前部屋の 背面として 壁模様
  return SPR.n2_wall_solid || SPR.n2_wall;
}
// リーフ村・エルム・12施設の 内装は 新グラフィック n2_*（論理の 文字・通行は そのまま。見た目だけ）
const N2_MAPS = new Set(['leaf', 'elm', 'leaf_home', 'leaf_elder', 'leaf_house', 'leaf_shop', 'elm_guild', 'elm_inn', 'elm_weapon', 'elm_armor', 'elm_smith', 'elm_item', 'elm_house', 'elm_house2']);
const N2_FURN = { E: 'fireplace', L: 'table', J: 'chair', O: 'pot', Q: 'bottle', G: 'plant', K: 'cupboard' }; // 今回 追加の 家具（通行不可）
const n2Plaza = (x, y) => x >= 17 && x <= 23 && y >= 14 && y <= 18;            // エルム中央の 広場（道 34セル＋井戸）
function n2Tile(c, t, x, y) {
  const id = Game.mapId;
  if (id === 'leaf' || id === 'elm') {
    if (c === ':') return id === 'elm' ? (n2Plaza(x, y) ? SPR.n2_plaza : SPR.n2_pathTown) : SPR.n2_path;
    if (c === 'w' && id === 'elm' && n2Plaza(x, y)) return SPR.n2_wellPlaza;
    if (c === '.' || (Game.map.buildings && (t.spr === 'roof' || t.spr === 'hwall' || t.spr === 'hdoor'))) return SPR.n2_grass;
    if (c === ',') return SPR.n2_grass2;
    if (c === '*') return SPR.n2_flower;
    return n2Swapped(t.spr, 'grass');                                         // 木・立て札・リーフの 井戸 など
  }
  if (c === 'f') return SPR.n2_floor;
  if (c === 'W') return n2Wall(x, y);                                        // 内壁: 背面の 中央は 既存の 壁模様、背面の 両端・左右・手前・ギルドの 仕切りは #0F380F の べた塗り
  if (c === 'd') return SPR.n2_floor_exit;                                    // 屋内の 出入口（12室の 出口＋ギルド奥 (8,4)）: 床＋左右 1px の 線
  if (N2_FURN[c]) return SPR['n2c_' + N2_FURN[c]];
  return n2Swapped(t.spr, 'floor');                                           // ベッド・本棚・カウンター・敷物・机 l・金床 Y・掲示板 B
}
function tileSprite(c, x, y) {
  const t = DATA.tiles[c]; if (!t) return SPR.blank;
  if (SPR.n2_floor && N2_MAPS.has(Game.mapId)) { const s = n2Tile(c, t, x, y); if (s) return s; }
  if (Game.map.buildings && (t.spr === 'roof' || t.spr === 'hwall' || t.spr === 'hdoor')) return SPR[DATA.tiles['.'].spr] || SPR.blank; // 建物の 足もとは 草（外観は 1枚絵で 上から 描く）
  if (t.spr === 'water') return (Game.frame % 96) < 48 ? SPR.water : SPR.water2;
  if (SPR.ts_roofMidC && (t.spr === 'roof' || t.spr === 'hwall')) return buildingTile(t.spr, x, y);
  if (t.spr === 'path' && Game.mapId === 'elm' && SPR.ts_pathTown) return SPR.ts_pathTown; // 商業都市エルムは 石だたみ
  if (t.spr === 'chest') { const ch = (Game.map.chests || []).find(k => k.x === x && k.y === y), cv = Game.map.cave && SPR.ts_chestCave ? 'Cave' : ''; if (ch && Game.S.flags[ch.flag]) return cv ? SPR.ts_chestOpenCave : SPR.chestOpen; if (cv) return SPR.ts_chestCave; }
  if ((t.act === 'herb' || t.act === 'ore') && Game.S.story) { const key = `${Game.mapId}:${x},${y}`; if ((t.act === 'herb' ? Game.S.story.herbSpots : Game.S.story.oreSpots).includes(key)) return t.act === 'herb' ? SPR.herbspotDone : SPR.oreveinDone; }
  return SPR[t.spr] || SPR.blank;
}
// 承認タイルセットの 建物: 屋根（上段・中段・のき）× 左右はし、壁（左右はし・窓 / 窓なし）を となりの タイルで えらぶ
function buildingTile(kind, x, y) {
  const sp = (tx, ty) => { const t = DATA.tiles[tileAt(tx, ty)]; return t ? t.spr : ''; };
  if (kind === 'roof') {
    const row = sp(x, y - 1) !== 'roof' ? 'Top' : (sp(x, y + 1) !== 'roof' ? 'Eave' : 'Mid');
    const col = sp(x - 1, y) !== 'roof' ? 'L' : (sp(x + 1, y) !== 'roof' ? 'R' : 'C');
    return SPR['ts_roof' + row + col] || SPR.roof;
  }
  const wl = s => s === 'hwall' || s === 'hdoor';
  if (!wl(sp(x - 1, y))) return SPR.ts_hwallL || SPR.hwall;
  if (!wl(sp(x + 1, y))) return SPR.ts_hwallR || SPR.hwall;
  return (x % 2 ? SPR.ts_hwallWin : SPR.ts_hwallPlain) || SPR.hwall;
}
// 第1章の 建物スプライト（assets/buildings/*.png・原画を 等倍縮小＋4階調化したもの）。ピクセルは そのまま 等倍で 描く
const BLD_IMG = {};
function buildingImg(name) {
  let im = BLD_IMG[name];
  if (!im) { im = BLD_IMG[name] = new Image(); im.onload = () => { im.ok = true; }; im.onerror = () => { im.ok = false; }; im.src = `assets/buildings/${name}.png?v=21`; }
  return im;
}
function preloadBuildings() { for (const n of ['house', 'guild', 'inn', 'item_shop', 'weapon_shop', 'armor_shop', 'smithy', 'elder_house']) buildingImg(n); }
preloadBuildings();
// 透過マップオブジェクト PNG（assets/objects/*.png）と 横長カウンター PNG（assets/counters/counter-{2,3,4}x1.png）
const OBJ_PNG_NAMES = ['tree', 'well', 'sign', 'chest', 'chestOpen', 'chestCave', 'chestOpenCave', 'herbspot', 'herbspotDone', 'bed', 'table', 'shelf', 'rug', 'anvil', 'boardIn', 'orevein', 'oreveinDone', 'rubble', 'spring'];
const OBJ_IMG = {};
function objImg(name) {
  let im = OBJ_IMG[name];
  if (!im) { im = OBJ_IMG[name] = new Image(); im.onload = () => { im.ok = true; }; im.onerror = () => { im.ok = false; }; im.src = 'assets/objects/' + name + '.png'; }
  return im;
}
const CTR_IMG = {};
function counterImg(len) {
  let im = CTR_IMG[len];
  if (!im) { im = CTR_IMG[len] = new Image(); im.onload = () => { im.ok = true; }; im.onerror = () => { im.ok = false; }; im.src = 'assets/counters/counter-' + len + 'x1.png'; }
  return im;
}
function preloadMapAssets() {
  for (const n of OBJ_PNG_NAMES) objImg(n);
  for (const len of [2, 3, 4]) counterImg(len);
}
preloadMapAssets();
function tileOverlay(c, x, y) {
  const t = DATA.tiles[c]; if (!t) return null;
  const m = Game.map, id = Game.mapId;
  const isN2 = !!(SPR.n2_floor && N2_MAPS.has(id));
  const isIndoor = isN2 && id !== 'leaf' && id !== 'elm';
  const grass = isN2 ? SPR.n2_grass : SPR.grass;
  const floor = isIndoor ? SPR.n2_floor : SPR.floor;
  if (c === 'c') return [floor, null];
  if (t.spr === 'tree' || t.spr === 'sign') return [grass, objImg(t.spr)];
  if (t.spr === 'well') return [(id === 'elm' && n2Plaza(x, y)) ? SPR.n2_pathTown : grass, objImg('well')];
  if (t.spr === 'chest') {
    const ch = (m.chests || []).find(k => k.x === x && k.y === y);
    const opened = !!(ch && Game.S && Game.S.flags && Game.S.flags[ch.flag]);
    if (m.cave) return [SPR.cfloor, objImg(opened ? 'chestOpenCave' : 'chestCave')];
    return [isIndoor ? floor : grass, objImg(opened ? 'chestOpen' : 'chest')];
  }
  if (t.act === 'herb') {
    const done = !!(Game.S && Game.S.story && Game.S.story.herbSpots.includes(id + ':' + x + ',' + y));
    return [grass, objImg(done ? 'herbspotDone' : 'herbspot')];
  }
  if (t.act === 'ore') {
    const done = !!(Game.S && Game.S.story && Game.S.story.oreSpots.includes(id + ':' + x + ',' + y));
    return [SPR.rock, objImg(done ? 'oreveinDone' : 'orevein')];
  }
  if (t.spr === 'rubble') return [SPR.rock, objImg('rubble')];
  if (t.spr === 'spring') return [SPR.cfloor, objImg('spring')];
  if (t.spr === 'board') return [floor, objImg('boardIn')];
  if (t.spr === 'bed' || t.spr === 'table' || t.spr === 'shelf' || t.spr === 'rug' || t.spr === 'anvil') return [floor, objImg(t.spr)];
  return null;
}
function fieldDraw() {
  const { cx, cy, px, py } = camera(), m = Game.map;
  const sx = Game.shake ? ((Game.shake & 4) ? 2 : -2) : 0;
  ctx.save(); ctx.translate(sx, 0);
  fillScreen(m.fill === '#' ? 3 : 0);
  const x0 = Math.floor(cx / TS) - 1, y0 = Math.floor(cy / TS) - 1;
  for (let ty = y0; ty <= y0 + 11; ty++) for (let tx = x0; tx <= x0 + 12; tx++) {
    const c = tileAt(tx, ty), dx = tx * TS - cx, dy = ty * TS - cy, ly = tileOverlay(c, tx, ty);
    if (ly) {
      if (ly[0]) ctx.drawImage(ly[0], dx, dy);
      if (ly[1] && ly[1].ok) ctx.drawImage(ly[1], dx, dy);
      else if (ly[1]) ctx.drawImage(tileSprite(c, tx, ty), dx, dy);
    } else ctx.drawImage(tileSprite(c, tx, ty), dx, dy);
  }
  for (let ty = y0; ty <= y0 + 11; ty++) {
    for (let tx = x0 - 3; tx <= x0 + 12; tx++) {
      if (tileAt(tx, ty) !== 'c' || tileAt(tx - 1, ty) === 'c') continue;
      let len = 1; while (tileAt(tx + len, ty) === 'c') len++;
      const im = (len >= 2 && len <= 4) ? counterImg(len) : null;
      if (im && im.ok) ctx.drawImage(im, tx * TS - cx, ty * TS - cy);
      else for (let i = 0; i < len; i++) ctx.drawImage(tileSprite('c', tx + i, ty), (tx + i) * TS - cx, ty * TS - cy);
    }
  }
  // 台座の玉
  const ped = m.pedestal; if (ped && Game.S.flags.bossDown && !Bag.has('orb')) ctx.drawImage(SPR.orb, ped.x * TS - cx + 3, ped.y * TS - cy - 1 + ((Game.frame >> 4) % 2));
  // NPC
  const ents = Game.npcs.filter(n => !npcGone(n)).map(n => {
    let x = n.x * TS, y = n.y * TS; if (n.moving) { x += (n.tx - n.x) * n.prog; y += (n.ty - n.y) * n.prog; }
    if (n.def.pendingArt && !n.def.spr) return { y, draw: () => {} }; // 承認スプライト待ちの NPC は 絵を かかない（代わりの絵は つかわない）
    // 向き: はなしかけ中(face) → 歩いた向き(dir) → 定義の 初期向き(def.dir: デク・ノウ・ボウの 'up') → 正面
    return { y, draw: () => { const D = SPR['npcd_' + n.def.spr], fr = (D && D[n.face || n.dir || n.def.dir || 'down']) || SPR['npc_' + n.def.spr] || SPR.npc_man, img = fr[n.moving ? ((n.anim >> 2) % 2) : ((Game.frame >> 5) % 2)]; ctx.drawImage(img, x - cx - (img.width - 16) / 2, y - cy - (n.def.big ? 0 : 2) - Math.max(0, img.height - 16)); } }; // 横: 足元中央（幅 16 超の 枠は 左右に 均等に はみ出す）。歩行中は 既存の 歩きコマ
  });
  // 建物（原画から 切り出した 1枚絵）: とびら行の 下端で 前後を きめる（同じ行の キャラより 手前）
  for (const b of (m.buildings || [])) { const img = buildingImg(b.spr); if (img.ok) ents.push({ y: b.door[1] * TS + 0.5, draw: () => ctx.drawImage(img, b.x - cx, b.y - cy) }); }
  const hp = Game.p; const hf = SPR.hero[hp.dir][hp.moving ? ((hp.anim >> 2) % 2) : ((Game.frame >> 5) % 2 && Game.mode === 'field' && !UI.active ? 0 : 0)];
  ents.push({ y: py, draw: () => ctx.drawImage(hf, px - cx - (hf.width - 16) / 2, py - cy - 2 - Math.max(0, hf.height - 16)) });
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

// A ボタンの かんいステータス。HP/MP は 「いまの値/さいだい値」。けたが ふえたら 窓の はばを ひろげる（右の メニュー x=92 の てまえ まで）
function statusWin(x = 0, y = 0) {
  const S = Game.S, hp = `${S.hp}/${P.maxhp()}`, mp = `${S.mp}/${P.maxmp()}`;
  const w = Math.min(90, Math.max(64, 12 + textW('HP ') + Math.max(textW(hp), textW(mp)) + 4));
  drawWin(x, y, w, 54);
  const val = (s, yy, col = 3) => drawText(s, x + w - 6 - textW(s), yy, col);
  drawText(S.name, x + 6, y + 5);
  drawText('Lv ' + S.lv, x + 6, y + 15);
  drawText('HP', x + 6, y + 24, S.hp <= P.maxhp() / 4 ? 2 : 3); val(hp, y + 24, S.hp <= P.maxhp() / 4 ? 2 : 3);
  drawText('MP', x + 6, y + 33); val(mp, y + 33);
  drawText('G', x + 6, y + 42); val(String(S.gold), y + 42);
  if (S.poison) drawText('どく', x + w - 6 - textW('どく'), y + 15);
}

// ---------- フィールドメニュー ----------
async function fieldMenu() {
  const st = panel(() => statusWin(0, 0));
  let sel = 0;
  for (;;) {
    const i = await menu({ items: ['つよさ', 'じゅもん', 'どうぐ', 'そうび', 'セーブ', 'おんけい', 'とじる'], x: 92, y: 0, w: 68, sel });
    if (i < 0 || i === 6) break; sel = i;
    if (i === 5) await BlessMenu.open();
    if (i === 0) await showStatus();
    if (i === 1) { if (await spellMenuField()) break; }
    if (i === 2) { if (await itemMenuField()) break; }
    if (i === 3) await equipMenu();
    if (i === 4) {
      await say(['ぼうけんのしょに', 'きろくしますか？'], { keep: true });
      if (await choose(['はい', 'いいえ']) === 0) { saveGame(false) ? (Audio8.sfx('item'), await say(['ぼうけんのしょに', 'きろくしました。'])) : (Game.saveErr = false, await say(['きろくに しっぱいしました。', 'もういちど セーブを ためしてね。'])); }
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
    if (S.story && S.story.rank) { const rk = 'ランク ' + S.story.rank; drawText(rk, 150 - textW(rk) - 10, 128); }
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
    if (atHome()) { await say(['ここでは つかえない。']); return false; }
    S.mp -= sp.mp; await say([`{name}は ${sp.name}を となえた！`]); UI.stack = []; const h = homeWarp(); await warpTo(h.map, h.x, h.y, h.dir, 'magic'); return true;
  }
  return false;
}
async function useItem(id, inBattle) { // 戻り値: {used, msgs, ret}
  const S = Game.S, it = DATA.items[id], e = it.effect || {};
  if (it.kind === 'key') return { used: false, msgs: id === 'torch' ? ['たいまつは あかあかと', 'もえている。'] : id === 'gcard' ? [`ギルドカード（ランク ${(S.story && S.story.rank) || 'F'}）`] : id === 'bstone' ? ['まっくろな ませきだ。', 'ぶきみな まりょくを かんじる……'] : id === 'letter' ? ['おうとへの すいせんじょうだ。'] : [`${it.name}が やさしく ひかっている。`] };
  if (it.kind !== 'use') return { used: false, msgs: ['それは そうびひんだ。', 'そうびメニューから', 'そうびしよう。'] };
  if (e.ret) {
    if (inBattle) return { used: false, msgs: ['ここでは つかえない。'] };
    if (atHome()) return { used: false, msgs: ['ここでは つかえない。'] };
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
function itemLabel(e) { const it = DATA.items[e.id]; return { label: e.u ? Cheat.unitName(e.u) : Cheat.itemName(e.id), right: it.kind === 'use' ? '×' + e.n : (it.kind === 'key' ? '★' : '') }; }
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
      if (opts[0] === 'そうびする') { equip(id, list[i].e.u); Audio8.sfx('ok'); await say([`${it.name}を そうびした。`]); continue; }
      const r = await useItem(id, false); await say(r.msgs);
      if (r.ret) { UI.stack = []; const h = homeWarp(); await warpTo(h.map, h.x, h.y, h.dir, 'magic'); return true; }
    } else {
      if (it.kind === 'key') { await say(['それを すてるなんて', 'とんでもない！']); continue; }
      const u = list[i].e.u;
      if (u && Affix.isProtectedUnit(u)) { await say(['きしょうな そざいが やどっている。', 'かじやで こうかを はずしてから', 'すてよう。']); continue; }
      await say([`${it.name}を すてますか？`], { keep: true });
      if (await choose(['はい', 'いいえ']) === 0) { if (u) Bag.removeU(u); else Bag.remove(id, list[i].e.n); await say([`${it.name}を すてた。`]); }
    }
  }
}
async function equipMenu() {
  const S = Game.S, slots = ['weapon', 'armor', 'acc'];
  let sel = 0, desc = '', afx = '';
  const af = u => (u && typeof Affix !== 'undefined' && Affix.of(u) ? Affix.appraise(Affix.of(u)) : '');
  const eqName = s => (S.eqU && S.eqU[s] ? Cheat.unitName(S.eqU[s]) : Cheat.itemName(S.eq[s]));
  const info = panel(() => {
    drawWin(0, 64, W, 80);
    drawText('こうげき ' + P.atk(), 8, 72); drawText('ぼうぎょ ' + P.def(), 8, 84); drawText('すばやさ ' + P.agi(), 8, 96);
    const a = P.acc(); drawText('こうか：' + (a ? DATA.accEffects[a] : 'なし'), 8, 108);
    if (afx) drawText(afx, 8, 117); // 鑑定（特殊効果の テンプレート文）
    if (desc) drawText(desc, 8, 128, 2);
  });
  for (;;) {
    const items = slots.map(s => ({ label: SLOT_NAME[s] + '：' + (S.eq[s] ? eqName(s) : 'なし') }));
    const i = await menu({ items, x: 0, y: 0, w: W, title: 'そうび（3つまで）', sel, onMove: k => { desc = S.eq[slots[k]] ? DATA.items[S.eq[slots[k]]].desc : ''; afx = af(S.eqU && S.eqU[slots[k]]); } });
    if (i < 0) break; sel = i;
    const slot = slots[i];
    const cands = invItems(it => it.kind === slot);
    const opts = cands.map(o => ({ label: o.e.u ? Cheat.unitName(o.e.u) : Cheat.itemName(o.e.id) }));
    opts.push({ label: 'はずす', disabled: !S.eq[slot] });
    const c = await menu({ items: opts, x: 24, y: 24, w: 128, maxRows: 6, onMove: k => { desc = k < cands.length ? DATA.items[cands[k].e.id].desc : ''; afx = k < cands.length ? af(cands[k].e.u) : ''; } });
    if (c < 0) continue;
    if (c < cands.length) { equip(cands[c].e.id, cands[c].e.u); Audio8.sfx('ok'); }
    else if (!unequip(slot)) await say(['もちものが いっぱいで', 'はずせない。']);
    desc = S.eq[slot] ? DATA.items[S.eq[slot]].desc : ''; afx = af(S.eqU && S.eqU[slot]);
  }
  UI.remove(info);
}

// ---------- お店 ----------
const Shop = {
  async sellOnly() { const gp = panel(() => { drawWin(96, 0, 64, 20); const g = Game.S.gold + 'G'; drawText(g, 152 - textW(g), 6); }); await this.sell(); UI.remove(gp); },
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
      G.addGold(-it.price); Bag.add(id); Audio8.sfx('item'); const nu = Unit.isEq(id) ? Bag.lastU : null;
      if (SLOT_OF[it.kind]) {
        await say(['まいど！', 'いま そうびしていくかい？'], { keep: true });
        if (await choose(['はい', 'いいえ']) === 0) { equip(id, nu); await say([`${it.name}を そうびした！`]); }
      } else await say(['まいど！']);
    }
  },
  // うれる もの（もちもの内・同じ IDは 1行に まとめて 所持数を だす。そうび中の ものは かぞえない）
  // v25-07: ぶき・ぼうぐは 効果も なまえも ない 個体だけを まとめる。効果・なまえつきの 個体は 1行ずつ（u）。保護素材つきは うる前に はずす必要あり
  sellRows() {
    const rows = [];
    for (const o of invItems(it => it.kind !== 'key' && !it.nosell)) {
      const id = o.e.id, u = o.e.u;
      if (u && (Affix.of(u) || Affix.nameOf(u))) { rows.push({ id, n: 1, u }); continue; }
      const n = DATA.items[id].kind === 'use' ? o.e.n : 1, r = rows.find(r => r.id === id && !r.u);
      if (r) r.n += n; else rows.push({ id, n });
    }
    return rows;
  },
  // うる こすうを えらぶ: 上下 ±1（はしで まわる）・左右 ±10（1〜所持数で とめる）。A=けってい→こすう / B=やめる→0
  pickQty(max, unit, title = 'いくつ うる？') {
    return new Promise(res => {
      let n = 1;
      const w = { qty: true, get n() { return n; }, x: 16, y: 36, w: 128, h: 56,
        update(b) {
          if (!b) return;
          const o = n;
          if (b === 'up') n = n >= max ? 1 : n + 1;
          else if (b === 'down') n = n <= 1 ? max : n - 1;
          else if (b === 'right') n = Math.min(max, n + 10);
          else if (b === 'left') n = Math.max(1, n - 10);
          else if (b === 'A') { Audio8.sfx('ok'); UI.remove(w); res(n); return; }
          else if (b === 'B') { Audio8.sfx('cancel'); UI.remove(w); res(0); return; }
          else return;
          if (n !== o) Audio8.sfx('cursor');
        },
        draw() {
          drawWin(this.x, this.y, this.w, this.h);
          drawText(title, this.x + 10, this.y + 8);
          const q = '×' + n, g = (unit * n) + 'G';
          drawText(q, this.x + 16, this.y + 24);
          drawText(g, this.x + this.w - 10 - textW(g), this.y + 24);
          drawText('上下±1 左右±10', this.x + 10, this.y + 40, 2);
        } };
      UI.push(w);
    });
  },
  async sell() {
    let sel = 0;
    for (;;) {
      const list = this.sellRows(); // うるたびに 作りなおす: 売った あとの 所持数が すぐ 反映・0こに なった行は きえる
      if (!list.length) { await say(['うれる ものが ないようだね。']); return; }
      sel = Math.max(0, Math.min(sel, list.length - 1));
      const i = await menu({ items: list.map(o => ({ label: o.u ? Cheat.unitName(o.u) : `${DATA.items[o.id].name} x${o.n}`, right: Math.floor(DATA.items[o.id].price / 2) + 'G' })), x: 0, y: 20, w: W, maxRows: 6, sel });
      if (i < 0) return; sel = i;
      const id = list[i].id, it = DATA.items[id], pr = Math.floor(it.price / 2), own = list[i].n, su = list[i].u;
      if (su && Affix.isProtectedUnit(su)) { await say(['きしょうな そざいが やどっているね。', 'かじやで こうかを はずしてから', 'もってきておくれ。']); continue; }
      let q = 1;
      if (own > 1) { q = await this.pickQty(own, pr); if (q <= 0) continue; } // 2こ以上 もっている ときだけ こすうを えらぶ（Bで もどる）
      const total = pr * q;
      await say([q > 1 ? `${it.name}を ${q}こなら` : `${it.name}なら`, `${total}ゴールドで かいとろう。`, 'いいかい？'], { keep: true });
      if (await choose(['はい', 'いいえ']) !== 0) continue;
      if (su) Bag.removeU(su); else if (it.kind === 'use') Bag.remove(id, q); else for (let k = 0; k < q; k++) Bag.remove(id); // そうび品は 1つずつ べつの行なので 1こずつ けす
      G.addGold(total); Audio8.sfx('item'); await say(['まいど！']);
    }
  },
};

// ---------- おんけい（恩恵）メニュー: 段階・つぎの しんか条件・しんか・各チートの 操作 ----------
const STAT_JP = [['こうげき', 'str'], ['ぼうぎょ', 'vit'], ['すばやさ', 'agi'], ['まりょく', 'mag'], ['こううん', 'luk']];
const BlessMenu = {
  info() { // 上の 情報窓（0〜84）
    const S = Game.S, d = Cheat.def(), c = S.cheat;
    drawWin(0, 0, W, 84);
    if (!d) { drawText('おんけい：なし', 8, 8); return; }
    const sn = Cheat.is('predator') && d.stages[c.stage] && d.stages[c.stage].name; drawText(`${d.name} Lv${c.stage}${sn ? ' ' + sn : ''}`, 8, 6); const cur = d.stages[c.stage]; drawText(cur ? cur.desc : '', 8, 16, 2);
    if (Cheat.canEvolve() && (Game.frame >> 4) % 2 === 0) drawText('しんかOK', 152 - textW('しんかOK'), 6);
    const n = Cheat.nextStage();
    if (!n) { drawText('さいごの だんかい', 8, 30); return; }
    drawText(`つぎ Lv${n.g}${n.chapter ? `（だい${n.chapter}しょう いこう）` : n.sealed ? '（ふういん）' : ''}`, 8, 28); if (!n.sealed || n.chapter) drawText(n.desc, 8, 38, 2);
    if (n.chapter) { drawText('この しょうでは しんか できない', 8, 50, 2); return; }
    Cheat.needList().slice(0, 3).forEach((r, i) => { const ok = r.have >= r.need; drawText(`${ok ? '◆' : '・'}${r.label}`, 8, 50 + i * 10, ok ? 3 : 2); const v = `${Math.min(r.have, r.need)}/${r.need}`; drawText(v, 152 - textW(v), 50 + i * 10, ok ? 3 : 2); });
  },
  items() {
    const id = Cheat.id(), it = [{ label: 'しんか', disabled: !Cheat.canEvolve(), key: 'evolve' }];
    if (id === 'growth') it.push({ label: 'ふりわけ', right: String(Game.S.cheat.allocatedPoints), disabled: !Cheat.eff('pointsPerLv'), key: 'alloc' });
    if (id === 'predator') { it.push({ label: 'わざセット', key: 'skills' }); it.push({ label: 'ほしょく', key: 'pred' }); }
    if (id === 'godsmith') { it.push({ label: 'きょうか', key: 'enh' }); it.push({ label: 'ぶんかい', disabled: !Cheat.canDismantle(), key: 'dis' }); it.push({ label: 'そざい', key: 'mats' }); }
    return it;
  },
  async open() {
    if (!Cheat.def()) { await say(['おんけいを もっていない。']); return; }
    const p = panel(() => this.info());
    let sel = 0;
    for (;;) {
      const items = this.items();
      const i = await menu({ items, x: 0, y: 84, w: 88, rowH: 12, sel, allowDisabled: true });
      if (i < 0) break; sel = i;
      const k = items[i].key;
      if (items[i].disabled) { Audio8.sfx('bump'); if (k === 'evolve') { const n = Cheat.nextStage(); await say(n && n.chapter ? ['この しんかは', `だい${n.chapter}しょう いこうで`, 'かいほうされる。'] : ['まだ しんかの じょうけんを', 'みたしていない。']); } else if (k === 'alloc') await say(['Lv10に しんかすると', 'ふりわけが できる。']); else await say(['Lv10に しんかすると', 'つかえる。']); continue; }
      if (k === 'evolve') await this.evolve();
      if (k === 'alloc') await this.alloc();
      if (k === 'skills') await this.skills();
      if (k === 'pred') await this.predRecord();
      if (k === 'enh') await this.enhance();
      if (k === 'dis') await this.dismantle();
      if (k === 'mats') await this.mats();
    }
    UI.remove(p);
  },
  async evolve() {
    const n = Cheat.nextStage();
    await say([`${Cheat.def().name}を Lv${n.g}に`, 'しんか させますか？'], { keep: true });
    if (await choose(['はい', 'いいえ']) !== 0) return;
    const before = Game.S.cheat.allocatedPoints;
    if (!Cheat.evolve()) return;
    Audio8.sfx('level');
    const msg = [`${Cheat.def().name}が Lv${n.g}に しんかした！`, n.desc];
    if (Game.S.cheat.allocatedPoints > before) msg.push(`ふりわけポイント +${Game.S.cheat.allocatedPoints - before}`);
    await say(msg);
  },
  async alloc() {
    const c = Game.S.cheat; let sel = 0;
    for (;;) {
      const items = STAT_JP.map(([nm, k]) => ({ label: nm, right: `${P.stat(k)}(+${c.allocated[k]})` }));
      const i = await menu({ items, x: 24, y: 20, w: 136, title: `ふりわけ のこり ${c.allocatedPoints}`, sel });
      if (i < 0) return; sel = i;
      if (!Cheat.allocate(STAT_JP[i][1])) { Audio8.sfx('bump'); await say(['ポイントが ない。']); continue; }
      Audio8.sfx('ok');
    }
  },
  async skills() {
    const c = Game.S.cheat;
    if (!c.learnedSkills.length) { await say(['まだ ほしょくわざを', 'おぼえていない。', 'まものを たおして とりこもう。']); return; }
    let sel = 0, desc = '';
    const dp = panel(() => { drawWin(0, 112, W, 32); drawText(`わく ${c.equippedSkills.length}/${Cheat.slots()}`, 8, 116, 2); if (desc) drawText(desc, 8, 128); });
    for (;;) {
      const L = c.learnedSkills;
      const items = L.map(k => ({ label: (c.equippedSkills.includes(k) ? '★' : '　') + DATA.predSkills[k].name, right: 'MP' + DATA.predSkills[k].mp }));
      const i = await menu({ items, x: 0, y: 0, w: W, maxRows: 7, title: 'ほしょくわざ（★=セット）', sel, onMove: s => { desc = DATA.predSkills[L[s]].desc; } });
      if (i < 0) break; sel = i;
      const sk = L[i];
      if (Cheat.setSkill(sk)) { Audio8.sfx('ok'); continue; }
      // わくが いっぱい → いれかえ
      const r = await menu({ items: c.equippedSkills.map(k => DATA.predSkills[k].name), x: 40, y: 40, w: 120, title: 'どれと いれかえる？' });
      if (r >= 0) { Cheat.setSkill(sk, r); Audio8.sfx('ok'); }
    }
    UI.remove(dp);
  },
  // 捕食者強化 v1.0: ほしょく きろく（種別ごとの 成功回数・吸収 上限・熟練度）と 永久ボーナス（蓄積／有効）
  async predRecord() {
    const c = Game.S.cheat, ids = Object.keys(DATA.predAbsorb); let page = 0;
    const seen = b => (c.predCount[b] || 0) > 0 || c.counters.distinctKills.some(id => Cheat.baseOf(id) === b);
    const SJ = { hp: 'さいだいHP', mp: 'さいだいMP', str: 'ちから', vit: 'みのまもり', agi: 'すばやさ', mag: 'まりょく', luk: 'こううん' };
    const p = panel(() => {
      drawWin(0, 0, W, H);
      if (page === 0) {
        drawText('ほしょく きろく', 8, 4); drawText('1/2', 124 - textW('1/2'), 4, 2); drawText('★', 144, 4, 2);
        ids.forEach((b, i) => {
          const y = 16 + i * 10, n = c.predCount[b] || 0, d = DATA.predAbsorb[b], sn = seen(b);
          drawText(sn ? DATA.monsters[b].name : '？？？', 8, y, sn ? 3 : 2);
          const v = `${n}/${d.cap}`; drawText(v, 124 - textW(v), y, n >= d.cap ? 3 : 2);
          const t = Cheat.tierOf(n); if (t) drawText(String(t), 152 - textW(String(t)), y);
        });
      } else {
        const bo = Cheat.predBonus(), ef = Cheat.predEffAll(), pct = x => Math.round(x * 100) + '%';
        drawText('えいきゅう ボーナス', 8, 4); drawText('2/2', 152 - textW('2/2'), 4, 2); drawText('ちくせき', 104 - textW('ちくせき'), 16, 2); drawText('ゆうこう', 152 - textW('ゆうこう'), 16, 2);
        DATA.predStats.forEach((k, i) => { const y = 28 + i * 10; drawText(SJ[k], 8, y); const a = '+' + bo[k], e = '+' + ef[k]; drawText(a, 104 - textW(a), y, 2); drawText(e, 152 - textW(e), y, ef[k] < bo[k] ? 2 : 3); });
        drawText(`ほしょく ${pct(Cheat.eff('rate') || 0)}  HPきゅうしゅう ${pct(Cheat.hpDrainRate())}`, 8, 102, 2);
        drawText('ゆうこう＝きそちまで', 8, 114, 2);
      }
    });
    await new Promise(r => { p.update = b => { if (b === 'right' || b === 'left' || b === 'A') { page = 1 - page; Audio8.sfx('cursor'); } else if (b === 'B') { UI.remove(p); r(); } }; });
  },
  async enhance() {
    const S = Game.S;
    let msg = '';
    for (;;) {
      const slots = ['weapon', 'armor'];
      const lines = slots.map(s => { const id = S.eq[s]; return { label: SLOT_NAME[s] + '：' + (id ? Cheat.itemName(id) : 'なし'), disabled: !id }; });
      let cur = 0;
      const dp = panel(() => {
        drawWin(0, 48, W, 96); const id = S.eq[slots[cur]];
        drawText(`てっこうせき ${Cheat.mat('ore')}  そざい ${Cheat.monTotal()}`, 8, 58); drawText(`${S.gold}G`, 152 - textW(`${S.gold}G`), 72);
        if (id) {
          const key = slots[cur] === 'weapon' ? 'atk' : 'def', n = Cheat.enhOf(id), mx = Cheat.enhMax();
          if (n >= mx) drawText(`+${n}（じょうげん）`, 8, 90);
          else { const c = Cheat.enhCost(id), nx = Cheat.eqMul(DATA.items[id][key], n + 1);
            drawText(`+${n}→+${n + 1}  ${key === 'atk' ? 'こうげき' : 'ぼうぎょ'} ${Cheat.eqVal(id, key)}→${nx}`, 8, 90);
            drawText(`ひつよう：てっこうせき${c.ore}${c.mon ? ' そざい' + c.mon : ''} ${c.gold}G`, 8, 102, 2); }
          drawText('せいこうりつ 100%', 8, 114, 2);
        }
        if (msg) drawText(msg, 8, 128);
      });
      const i = await menu({ items: lines, x: 0, y: 0, w: W, title: 'そうび きょうか', allowDisabled: true, onMove: s => { cur = s; } });
      UI.remove(dp);
      if (i < 0) return;
      const id = S.eq[slots[i]]; if (!id) continue;
      const why = Cheat.canEnhance(id);
      if (why !== 'ok') { Audio8.sfx('bump'); msg = { max: 'これいじょう きょうか できない', mats: 'そざいが たりない', gold: 'ゴールドが たりない' }[why] || ''; continue; }
      await say([`${Cheat.itemName(id)}を きょうか しますか？`], { keep: true });
      if (await choose(['はい', 'いいえ']) !== 0) { msg = ''; continue; }
      Cheat.enhance(id); Audio8.sfx('level'); msg = `${Cheat.itemName(id)}に なった！`;
    }
  },
  // #u88tot: ぶんかい＝そうびの 原品は のこす。きょうかを +0に もどし、投入した てっこうせき・そざいの 一部だけ かえす（ゴールドは かえらない・未きょうかは 不可・そうび中でも そのまま）
  async dismantle() {
    let sel = 0, cur = null;
    for (;;) {
      const list = Cheat.dismantleList();
      if (!list.length) { await say(['きょうかした ぶきや ぼうぐが ない。', '（ぶんかいは きょうかを +0に', 'もどして そざいを かえす）']); return; }
      sel = Math.max(0, Math.min(sel, list.length - 1));
      const dp = panel(() => {
        drawWin(0, 100, W, 44); if (cur == null || !list[cur]) return;
        const id = list[cur], y = Cheat.dismantleYield(id), n = Cheat.enhOf(id);
        drawText(`+${n}→+0`, 8, 106); const t = 'E=そうびちゅう'; if (Cheat.isEquipped(id)) drawText(t, 152 - textW(t), 106, 2);
        drawText(`かえる：てっこうせき${y.ore} そざい${y.mon}`, 8, 118); drawText('ゴールドは かえらない', 8, 130, 2);
      });
      const i = await menu({ items: list.map(id => ({ label: Cheat.itemName(id), right: (Cheat.isEquipped(id) ? 'E' : '') + (Cheat.copies(id) > 1 ? ' x' + Cheat.copies(id) : '') })), x: 0, y: 0, w: W, maxRows: 6, title: 'ぶんかい（きょうかを もどす）', sel, onMove: k => { cur = k; } });
      UI.remove(dp);
      if (i < 0) return; sel = i;
      const id = list[i], y = Cheat.dismantleYield(id), n = Cheat.enhOf(id);
      await say([`${DATA.items[id].name}の きょうか`, `+${n}を +0に もどす。`, `かえる：てっこうせき${y.ore} そざい${y.mon}`, '（そうびは なくならない）', 'いいかい？'], { keep: true });
      if (await choose(['はい', 'いいえ']) !== 0) continue;
      if (!Cheat.dismantle(id)) { Audio8.sfx('bump'); continue; }
      Audio8.sfx('item'); await say([`${DATA.items[id].name}の きょうかを`, '+0に もどした！']);
    }
  },
  async mats() {
    const ks = Object.keys(DATA.materials).filter(k => Cheat.mat(k) > 0);
    if (!ks.length) { await say(['そざいを もっていない。']); return; }
    await menu({ items: ks.map(k => ({ label: DATA.materials[k].name, right: '×' + Cheat.mat(k) })), x: 0, y: 0, w: W, maxRows: 9, title: 'そざい' });
  },
};
