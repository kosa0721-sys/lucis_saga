// ===== 神匠・ガルドの 特殊効果付与（第1章 先行試作） =====
// 基準: files/docs/chapter1_affix_material_design.md v2（#yh6lnp）／ godsmith_creation_design.md v1（#wkeny9）
// 効果ID・段階・効果量（DATA.affixEffects）／素材ID・対象装備・必要数・費用（DATA.affixRecipes）／文（DATA.affixText）を 分けて もつ。
// 鑑定・効果説明・付与結果の 文は すべて 共通テンプレート（Affix.label / desc / appraise / resultLines）から つくる。
// 数値・費用は 原本の 初期候補（検証用）。販売価格・在庫・素材返却は 未決（ここでは 実装しない）。
'use strict';
// unit: pct=〇% / pt=〇ポイント（確率の 加算）/ mul=×〇
DATA.affixEffects = {
  // --- 武器
  power:      { name: '強打',     unit: 'pct', v: 0.25, desc: 'つうじょうこうげき+{v}' },
  critUp:     { name: '会心撃',   unit: 'pt',  v: 0.15, desc: 'かいしん+{v}' },
  drain:      { name: '生命吸収', unit: 'pct', v: 0.10, desc: 'ダメージの{v}を すいとる' },
  poisonHit:  { name: '毒撃',     unit: 'pct', v: 0.30, desc: '{v}で てきを どくにする' },
  pursuit:    { name: '追撃',     unit: 'pct', tiers: [0.30, 0.40, 0.50], desc: '{v}で もう1かい こうげき' },
  pierce:     { name: '貫通',     unit: 'pct', v: 0.20, desc: 'てきの ぼうぎょ{v}を むし' },
  twin:       { name: '双撃',     unit: 'pct', v: 0.70, hits: 2, desc: '{v}の こうげきを 2かい' },
  armorBreak: { name: '防御破壊', unit: 'pct', v: 0.30, down: 0.20, turns: 3, desc: '{v}で ぼうぎょ20%ダウン' },
  magicBlade: { name: '魔法剣',   unit: 'pct', v: 0.50, desc: 'まりょく{v}ぶんの まほう' },
  // --- 武器・防具 共通
  expBoost:   { name: '成長促進', unit: 'mul', v: 1.5,  desc: 'けいけんち×{v}（かさならない）' },
  // --- 防具
  regen:      { name: '自己再生', unit: 'pct', v: 0.03, desc: 'まいターン HP{v}かいふく' },
  agiUp:      { name: '俊敏',     unit: 'pct', v: 0.20, desc: 'すばやさ+{v}' },
  winHeal:    { name: '戦闘回復', unit: 'pct', v: 0.10, desc: 'しょうりじ HP{v}かいふく' },
  poisonRes:  { name: '毒耐性',   unit: 'pct', v: 0.50, desc: 'どくを {v}の かくりつで ふせぐ' },
  might:      { name: '剛力',     unit: 'pct', tiers: [0.20, 0.30, 0.40], desc: 'こうげき+{v}' },
  hpUp:       { name: '生命増幅', unit: 'pct', v: 0.20, desc: 'さいだいHP+{v}' },
  evadeUp:    { name: '疾風',     unit: 'pt',  v: 0.15, desc: 'かいひ+{v}' },
  defUp:      { name: '鉄壁',     unit: 'pct', v: 0.20, desc: 'ぼうぎょ+{v}' },
  magUp:      { name: '魔力増幅', unit: 'pct', v: 0.20, desc: 'まりょく+{v}' },
};
// 素材ID → 必要数・付与費G・武器／防具の [効果ID, 段階]（段階なしは 0）。rare: 第1章で 入手機会が かぎられる 素材（使う前に 確認）
// 第1章の 入手機会: ゴブの角 最大2こ・ゴブの大角 最大1こ（設計書 v2）。ゴブの王角（ゴブリンキング）は 今回 追加しない。
DATA.affixRecipes = {
  slimeC:  { need: 3, gold: 30,  weapon: ['power'],      armor: ['regen'] },
  ratC:    { need: 3, gold: 30,  weapon: ['critUp'],     armor: ['agiUp'] },
  batF:    { need: 3, gold: 50,  weapon: ['drain'],      armor: ['winHeal'] },
  spore:   { need: 3, gold: 50,  weapon: ['poisonHit'],  armor: ['poisonRes'] },
  gobF:    { need: 3, gold: 60,  weapon: ['pursuit', 1], armor: ['might', 1] },
  boarT:   { need: 2, gold: 80,  weapon: ['pierce'],     armor: ['hpUp'] },
  wolfF:   { need: 2, gold: 80,  weapon: ['twin'],       armor: ['evadeUp'] },
  phantom: { need: 1, gold: 100, weapon: ['expBoost'],   armor: ['expBoost'], rare: true },
  bone:    { need: 2, gold: 80,  weapon: ['armorBreak'], armor: ['defUp'] },
  manaC:   { need: 2, gold: 100, weapon: ['magicBlade'], armor: ['magUp'] },
  hobH:    { need: 1, gold: 100, weapon: ['pursuit', 2], armor: ['might', 2], rare: true },
  leadB:   { need: 1, gold: 100, weapon: ['pursuit', 3], armor: ['might', 3], rare: true },
};
DATA.affixOrder = ['slimeC', 'ratC', 'batF', 'spore', 'gobF', 'boarT', 'wolfF', 'phantom', 'bone', 'manaC', 'hobH', 'leadB'];
// 共通テンプレート（{name} {tier} {label} {desc} {item}）
DATA.affixText = {
  roman: ['', 'Ⅰ', 'Ⅱ', 'Ⅲ'],
  label: '{name}{tier}',
  appraise: '{label}：{desc}',
  result: ['{item}に', '{label}が ついた！', '（{desc}）'],
  none: 'とくしゅこうか なし',
};
DATA.affixUnlockStage = 10; // 神匠 Lv10 以上で ガルドを たずねると 解放（本人の 合成は 従来どおり Lv20・第1章では ふういん）
DATA.affixNameMax = 6;      // そうびの なまえ（表示だけ・内部ID／性能には えいきょう しない）
// v25-07 FORGE #xxtpoh / 契約 #jobocf: 一般9種の 購入価格（無限在庫・所持上限999）。希少3種（phantom / hobH / leadB）は 非売
DATA.matShop = { slimeC: 20, ratC: 30, batF: 40, spore: 50, gobF: 60, boarT: 100, wolfF: 120, bone: 150, manaC: 200 };
DATA.matShopLv = 10;  // 主人公 Lv10 以上（＋神匠・ガルド解放・対応まもの 初撃破）
DATA.matMax = 999;

const Affix = {
  // ---- データ・テンプレート（id = 基底ID）
  slotOf(id) { const k = id && DATA.items[id] && DATA.items[id].kind; return k === 'weapon' || k === 'armor' ? k : null; },
  pick(mat, id) { const r = DATA.affixRecipes[mat], sl = this.slotOf(id); if (!r || !sl) return null; const [e, t] = r[sl]; return { e, t: t || 0, m: mat }; },
  value(a) { const d = DATA.affixEffects[a.e]; return d.tiers ? d.tiers[a.t - 1] : d.v; },
  fmtV(a) { const d = DATA.affixEffects[a.e], v = this.value(a); return d.unit === 'mul' ? String(v) : Math.round(v * 100) + (d.unit === 'pt' ? 'ポイント' : '%'); },
  tpl(s, a, extra = {}) { const d = DATA.affixEffects[a.e], o = Object.assign({ name: d.name, tier: DATA.affixText.roman[a.t] || '', v: this.fmtV(a) }, extra);
    return s.replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m)); },
  label(a) { return a ? this.tpl(DATA.affixText.label, a) : DATA.affixText.none; },
  desc(a) { return a ? this.tpl(DATA.affixEffects[a.e].desc, a) : ''; },
  appraise(a) { return a ? this.tpl(DATA.affixText.appraise, a, { label: this.label(a), desc: this.desc(a) }) : DATA.affixText.none; },
  resultLines(u, a) { return DATA.affixText.result.map(s => this.tpl(s, a, { item: Cheat.unitName(u), label: this.label(a), desc: this.desc(a) })); },
  // ---- 保護素材（希少3種）: 汎用きょうか消費・売却・廃棄・汎用ぶんかい生成の 対象外
  isProtectedMat(k) { const r = DATA.affixRecipes[k]; return !!(r && r.rare); },
  depOf(a) { return a && a.dep ? a.dep : {}; },
  isProtectedUnit(u, s = Game.S) { const d = this.depOf(this.of(u, s)); return Object.keys(d).some(k => d[k] > 0); },
  // ---- 状態（u = 個体ID）
  of(u, s = Game.S) { const c = s && s.cheat; return (c && c.affix && u && c.affix[u]) || null; },
  canUnlock() { return Cheat.is('godsmith') && Game.S.cheat.stage >= DATA.affixUnlockStage; },
  unlocked(s = Game.S) { const c = s && s.cheat; return !!(c && c.id === 'godsmith' && c.unlockFlags && c.unlockFlags.affix); },
  unlock() { if (!this.canUnlock() || this.unlocked()) return false; Game.S.cheat.unlockFlags.affix = true; return true; }, // 1回だけ
  // そうび中の ぶき・ぼうぐ個体の 効果（そうびの 種類と 効果の 対象が あう ものだけ）
  equipped(s = Game.S) {
    const out = []; if (!s || !s.cheat || !s.eq) return out;
    for (const sl of ['weapon', 'armor']) { const id = s.eq[sl], u = s.eqU && s.eqU[sl], a = this.of(u, s); if (a && this.slotOf(id) === sl && DATA.affixEffects[a.e]) out.push(a); }
    return out;
  },
  has(e, s = Game.S) { return this.equipped(s).some(a => a.e === e); },
  sum(e, s = Game.S) { return this.equipped(s).filter(a => a.e === e).reduce((x, a) => x + this.value(a), 0); },
  // ---- 付与・上書き（成功率 100%・装備ロストなし・強化値は そのまま）
  // 上書き時の 正味: 旧レコードの 希少素材を 返却 → 新素材を 消費。返却素材は その場で 再利用できる。最終在庫が 999 を こえる なら 全体を 拒否
  netMats(u, mat) {
    const r = DATA.affixRecipes[mat], cur = this.of(u), d = this.depOf(cur), out = {};
    for (const k in d) out[k] = (out[k] || 0) + d[k];
    out[mat] = (out[mat] || 0) - r.need; return out;
  },
  check(u, mat) {
    if (!this.unlocked()) return 'locked';
    const id = Unit.baseOf(u), r = DATA.affixRecipes[mat], a = id && this.pick(mat, id); if (!r || !a) return 'slot';
    const cur = this.of(u); if (cur && cur.e === a.e && cur.t === a.t) return 'same'; // 同じ 効果の 重ねがけ・二重払いを ふせぐ
    const net = this.netMats(u, mat);
    if (Cheat.mat(mat) + net[mat] < 0) return 'mats';
    for (const k in net) if (Cheat.mat(k) + net[k] > DATA.matMax) return 'cap';
    if (Game.S.gold < r.gold) return 'gold';
    return 'ok';
  },
  // 原子性: 検証が すべて とおった あとで、旧返却・新消費・ゴールド・効果を 同期で まとめて 反映（途中で 例外が でたら もとに もどす）
  apply(u, mat) {
    const why = this.check(u, mat); if (why !== 'ok') return { ok: false, why };
    const S = Game.S, c = S.cheat, r = DATA.affixRecipes[mat], a = this.pick(mat, Unit.baseOf(u)), net = this.netMats(u, mat);
    const snap = { mats: Object.assign({}, c.mats), g: S.gold, prev: c.affix[u], hp: S.hp, mp: S.mp };
    try {
      for (const k in net) { c.mats[k] = (c.mats[k] || 0) + net[k]; if (c.mats[k] < 0 || c.mats[k] > DATA.matMax) throw new Error('affix: mats'); }
      S.gold -= r.gold; if (S.gold < 0) throw new Error('affix: gold');
      const rec = { e: a.e, t: a.t, m: mat }; if (r.rare) rec.dep = { [mat]: r.need };
      c.affix[u] = rec; if (this._failAt === 'apply') throw new Error('affix: injected'); // テスト用の 途中例外
      clampHpMp();
    } catch (e) { c.mats = snap.mats; S.gold = snap.g; if (snap.prev) c.affix[u] = snap.prev; else delete c.affix[u]; S.hp = snap.hp; S.mp = snap.mp; console.warn(e); return { ok: false, why: 'error' }; }
    return { ok: true, a: c.affix[u], prev: snap.prev || null, back: this.depOf(snap.prev) };
  },
  // ---- 明示解除: 希少素材は 実投入数を 全数返却・G返却なし・解除費0。通常素材は もどらない。返却で 999 を こえる なら 拒否
  checkRemove(u) {
    if (!this.unlocked()) return 'locked';
    const cur = this.of(u); if (!cur) return 'none';
    const d = this.depOf(cur); for (const k in d) if (Cheat.mat(k) + d[k] > DATA.matMax) return 'cap';
    return 'ok';
  },
  remove(u) {
    const why = this.checkRemove(u); if (why !== 'ok') return { ok: false, why };
    const S = Game.S, c = S.cheat, prev = c.affix[u], d = this.depOf(prev), snap = { mats: Object.assign({}, c.mats), hp: S.hp, mp: S.mp };
    try {
      for (const k in d) c.mats[k] = (c.mats[k] || 0) + d[k];
      delete c.affix[u]; if (this._failAt === 'remove') throw new Error('affix: injected');
      clampHpMp();
    } catch (e) { c.mats = snap.mats; c.affix[u] = prev; S.hp = snap.hp; S.mp = snap.mp; console.warn(e); return { ok: false, why: 'error' }; }
    return { ok: true, prev, back: Object.assign({}, d) };
  },
  // 個体が きえた とき（うる・すてる）: 効果と なまえの 記録を けす（保護素材つきは よびだし前に こばむ）
  dropUnit(u) { const c = Game.S.cheat; if (c.affix) delete c.affix[u]; if (c.eqNames) delete c.eqNames[u]; },
  // ---- 素材購入（ガルド）: 神匠・主人公Lv10・ガルド解放・対応まもの 初撃破。希少は 非売。所持上限 999
  shopList() { return DATA.affixOrder.filter(k => typeof DATA.matShop[k] === 'number'); },
  canBuyMat(k) {
    if (!Cheat.is('godsmith') || !this.unlocked()) return 'locked';
    const p = DATA.matShop[k]; if (typeof p !== 'number' || this.isProtectedMat(k)) return 'nosale';
    if (Game.S.lv < DATA.matShopLv) return 'lv';
    const from = DATA.materials[k] && DATA.materials[k].from; if (!from || !Game.S.cheat.counters.distinctKills.includes(from)) return 'kill';
    if (Cheat.mat(k) >= DATA.matMax) return 'cap';
    if (Game.S.gold < p) return 'gold';
    return 'ok';
  },
  buyMax(k) { const p = DATA.matShop[k]; return Math.max(0, Math.min(DATA.matMax - Cheat.mat(k), Math.floor(Game.S.gold / p))); },
  buyMat(k, n) {
    const why = this.canBuyMat(k); if (why !== 'ok') return { ok: false, why };
    n = Math.floor(n); if (!(n >= 1)) return { ok: false, why: 'qty' };
    if (Cheat.mat(k) + n > DATA.matMax) return { ok: false, why: 'cap' };
    const cost = DATA.matShop[k] * n; if (Game.S.gold < cost) return { ok: false, why: 'gold' };
    Game.S.gold -= cost; Game.S.cheat.mats[k] = Cheat.mat(k) + n; if (this._failAt === 'buy') throw new Error('affix: injected');
    return { ok: true, k, n, cost };
  },
  // 結果プレビュー用: 一時的に 効果を さしかえて 能力を はかる（同期・かならず もとに もどす）
  withAffix(u, a, fn) {
    const c = Game.S.cheat, had = Object.prototype.hasOwnProperty.call(c.affix, u), prev = c.affix[u];
    try { if (a) c.affix[u] = a; else delete c.affix[u]; return fn(); } finally { if (had) c.affix[u] = prev; else delete c.affix[u]; }
  },
  STAT: { might: ['こうげき', () => P.atk()], defUp: ['ぼうぎょ', () => P.def()], agiUp: ['すばやさ', () => P.agi()], magUp: ['まりょく', () => P.mag()], hpUp: ['さいだいHP', () => P.maxhp()],
    critUp: ['かいしん', () => Math.round(P.critRate() * 100) + '%'], evadeUp: ['かいひ', () => Math.round(P.evadeRate() * 100) + '%'] },
  previewStat(u, a) {
    const st = (a && this.STAT[a.e]) || (this.of(u) && this.STAT[this.of(u).e]); if (!st) return '';
    if (!Unit.isEquipped(u)) return '（そうびすると はつどう）';
    const b = this.withAffix(u, this.of(u), st[1]), n = this.withAffix(u, a, st[1]);
    return st[0] + ' ' + b + '→' + n;
  },
  // ---- なまえ（個体ごと・表示だけ）
  nameOf(u, s = Game.S) { const c = s && s.cheat, n = c && c.eqNames && u && c.eqNames[u]; return typeof n === 'string' && n ? n : null; },
  setName(u, name) { const c = Game.S.cheat; if (!Unit.find(u)) return false; const n = [...String(name || '')].slice(0, DATA.affixNameMax).join(''); if (n) c.eqNames[u] = n; else delete c.eqNames[u]; return true; },
  // ---- セーブの 補正（構造だけ。キーの 検証は 個体IDの 移行後に migrate で）
  normalize(c) {
    const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    c.affix = obj(c.affix); c.eqNames = obj(c.eqNames);
    c.unlockFlags = obj(c.unlockFlags); if (c.unlockFlags.affix !== undefined) c.unlockFlags.affix = !!c.unlockFlags.affix;
    return c;
  },
  // v25-07 移行: 旧（基底IDキー）の 効果・なまえは その基底IDの 最初の 個体（そうび中→もちもの順）へ。
  // 旧セーブの 希少素材レコード（投入記録なし）は レシピの 必要数を 実投入と みなして dep を つける（解除で 返却される）
  migrate(s) {
    const c = s.cheat, units = Unit.all(s), byU = {}; for (const o of units) byU[o.u] = o;
    const valid = (a, id) => { const sl = this.slotOf(id), r = a && DATA.affixRecipes[a.m], p = r && sl && r[sl]; return p && p[0] === a.e && (p[1] || 0) === (a.t | 0) ? { r, p } : null; };
    const clean = (a, id) => {
      const v = valid(a, id); if (!v) return null; const rec = { e: a.e, t: v.p[1] || 0, m: a.m };
      if (v.r.rare) { const d = a.dep && typeof a.dep === 'object' ? a.dep : null, o = {};
        if (d) for (const k in d) if (this.isProtectedMat(k) && typeof d[k] === 'number' && d[k] > 0) o[k] = Math.min(DATA.matMax, Math.floor(d[k]));
        rec.dep = Object.keys(o).length ? o : { [a.m]: v.r.need }; }
      return rec;
    };
    const oldA = c.affix, oldN = c.eqNames; c.affix = {}; c.eqNames = {};
    for (const k in oldA) if (byU[k]) { const r = clean(oldA[k], byU[k].id); if (r) c.affix[k] = r; }
    for (const k in oldA) if (!byU[k] && this.slotOf(k)) { const o = units.find(o => o.id === k && !c.affix[o.u]); if (o) { const r = clean(oldA[k], k); if (r) c.affix[o.u] = r; } }
    const nm = n => (typeof n === 'string' && n ? [...n].slice(0, DATA.affixNameMax).join('') : null);
    for (const k in oldN) if (byU[k] && nm(oldN[k])) c.eqNames[k] = nm(oldN[k]);
    for (const k in oldN) if (!byU[k] && this.slotOf(k) && nm(oldN[k])) { const o = units.find(o => o.id === k && !c.eqNames[o.u]); if (o) c.eqNames[o.u] = nm(oldN[k]); }
    return s;
  },
};

// ---------- ガルドの かじや: 特殊効果付与サービス（UI） ----------
const AffixUI = {
  // 神匠 Lv10 以上で はじめて たずねた ときの 説明イベント（1回だけ）
  async intro(G) {
    // 台詞は LUMEN 監修 確定版（Crosswalk #j6y9yi ①〜⑦・解放通知・再訪・対象装備なし）。/ の 位置で 改行
    await G.say(['ガルド「……ほう。', 'その そうびは', 'おまえが きたえたのか？」']);
    await G.say(['ガルド「いい うでだ。', 'さすがは しんしょうだな。」']);
    await G.say(['ガルド「まものの そざいには', 'ふしぎな ちからが', 'やどっている。」']);
    await G.say(['ガルド「その ちからを', 'そうびに うつすことが', 'できるんだ。」']);
    await G.say(['ガルド「そうびひとつに', 'つけられる ちからは', 'ひとつだけだ。」']);
    await G.say(['ガルド「そざいと だいきんは', 'もらうが、しっぱいは', 'しない。あんしんしろ。」']);
    await G.say(['ガルド「きたえた そうびの', 'つよさも そのままだ。']); // ⑦は 4行のため 2行ずつ 2ページ
    await G.say(['なにを つけるかは', 'おまえしだいだ。」']);
    Affix.unlock(); G.sfx('level');
    await G.say(['ガルドの かじやで', 'とくしゅこうかを', 'つけられるように なった！']);
  },
  // v25-07: 個体ごと。そうび中（ぶき→ぼうぐ）→ もちもの の じゅん。同じ 基底IDの 個体も べつべつに ならぶ
  candidates(filter) { return Unit.all().filter(o => Affix.slotOf(o.id) && (!filter || filter(o))); },
  matsText(d) { const ks = Object.keys(d || {}).filter(k => d[k] > 0); return ks.length ? ks.map(k => DATA.materials[k].name + '×' + d[k]).join(' ') : 'なし'; },
  pickEquip(title, filter) {
    const list = this.candidates(filter); let cur = 0;
    const dp = panel(() => { drawWin(0, 100, W, 44); const o = list[cur]; if (!o) return; const a = Affix.of(o.u);
      drawText((Affix.slotOf(o.id) === 'weapon' ? 'ぶき' : 'ぼうぐ') + (Unit.isEquipped(o.u) ? '（そうびちゅう）' : ''), 8, 106, 2);
      drawText(Affix.label(a), 8, 118); if (a) drawText(Affix.desc(a), 8, 130, 2); });
    return menu({ items: list.map(o => ({ label: Cheat.unitName(o.u), right: (Affix.of(o.u) ? '◆' : '') + (Unit.isEquipped(o.u) ? 'E' : '') })), x: 0, y: 0, w: W, maxRows: 6, title, onMove: k => { cur = k; } })
      .then(i => { UI.remove(dp); return i < 0 ? null : list[i].u; });
  },
  // R4: 経済取引を 原子保存。保存に 失敗したら 変更前に もどし、明示通知して 再試行を えらべる
  async commit(G, fn) {
    for (;;) {
      const r = G.txn(fn);
      if (r.ok || r.why !== 'save') return r;
      await Txn.failMsg(G);
      await G.say(['もういちど ためしますか？'], { keep: true });
      if (await G.choose(['はい', 'いいえ'], { x: 112, y: 100 }) !== 0) return r;
    }
  },
  WHY: { mats: 'そざいが たりない。', gold: 'ゴールドが たりない。', same: 'もう その こうかが ついている。', cap: ['そざいが もちきれなくなる。', '（それぞれ 999こまで）'], error: 'いまは できない。' },
  async whyMsg(G, why) { Audio8.sfx('bump'); const m = this.WHY[why] || 'いまは つけられない。'; await G.say(Array.isArray(m) ? m : [m]); },
  async service(G) {
    for (;;) {
      if (!this.candidates().length) { await G.say(['ガルド「まずは そうびを', 'もってきてくれ。」']); return; }
      const u = await this.pickEquip('どれに つける？'); if (!u) return;
      await this.pickMat(G, u);
    }
  },
  async pickMat(G, u) {
    const ks = DATA.affixOrder, id = Unit.baseOf(u); let sel = 0;
    for (;;) {
      let cur = sel;
      const dp = panel(() => { drawWin(0, 96, W, 48); const m = ks[cur], r = DATA.affixRecipes[m], a = Affix.pick(m, id); if (!a) return;
        drawText(Affix.label(a), 8, 102); const g = Game.S.gold + 'G'; drawText(g, 152 - textW(g), 102, 2);
        drawText(Affix.desc(a), 8, 114, 2); drawText(`ひつよう ${r.need}こ ${r.gold}G`, 8, 126); });
      const i = await menu({ items: ks.map(m => ({ label: DATA.materials[m].name, right: Cheat.mat(m) + '/' + DATA.affixRecipes[m].need, disabled: Cheat.mat(m) + (Affix.netMats(u, m)[m] + DATA.affixRecipes[m].need) < DATA.affixRecipes[m].need })),
        x: 0, y: 0, w: W, maxRows: 6, title: Cheat.unitName(u), sel, allowDisabled: true, onMove: k => { cur = k; } });
      UI.remove(dp);
      if (i < 0) return; sel = i;
      const m = ks[i], why = Affix.check(u, m);
      if (why !== 'ok') { await this.whyMsg(G, why); continue; }
      if (await this.preview(G, u, m)) return;
    }
  },
  // 結果プレビュー → 確認 →（きしょうな そざいは もう1回 確認）→ 付与（原子保存）→ 結果 → 命名（任意・入力なしで おわれる）
  async preview(G, u, m) {
    const r = DATA.affixRecipes[m], a = Affix.pick(m, Unit.baseOf(u)), cur = Affix.of(u), stat = Affix.previewStat(u, a), back = Affix.depOf(cur);
    const pp = panel(() => {
      drawWin(0, 0, W, 96);
      drawText('プレビュー', 8, 5); drawText('せいこう100%', 152 - textW('せいこう100%'), 5, 2);
      drawText(Cheat.unitName(u), 8, 15);
      drawText('いま：' + Affix.label(cur), 8, 25, cur ? 3 : 2);
      drawText('あと：' + Affix.label(a), 8, 35);
      drawText(Affix.desc(a), 8, 45, 2);
      if (stat) drawText(stat, 8, 55);
      drawText(`ひつよう：${DATA.materials[m].name}×${r.need} ${r.gold}G`, 8, 67);
      drawText(Object.keys(back).length ? 'もどる：' + this.matsText(back) : 'そうび・きょうかちは のこる', 8, 79, 2);
    });
    if (cur) await G.say(Object.keys(back).length ? ['（いまの こうかは うわがき。', 'きしょうな そざいは もどる）'] : ['（いまの こうかは', 'うわがき される）']);
    await G.say(this.askLines(Affix.label(a) + 'を', 'つけますか？'), { keep: true });
    if (await G.choose(['はい', 'いいえ'], { x: 112, y: 100 }) !== 0) { UI.remove(pp); return false; }
    if (r.rare) {
      await G.say(['きしょうな そざいです。'].concat(this.askLines(DATA.materials[m].name + 'を', 'つかいますか？')), { keep: true });
      if (await G.choose(['はい', 'いいえ'], { x: 112, y: 100 }) !== 0) { UI.remove(pp); return false; }
    }
    const res = await this.commit(G, () => Affix.apply(u, m));
    UI.remove(pp);
    if (!res.ok) { if (res.why !== 'save') await this.whyMsg(G, res.why); return false; }
    G.sfx('level');
    await G.say(Affix.resultLines(u, a));
    if (Object.keys(res.back || {}).length) await G.say([this.matsText(res.back) + 'が', 'もどってきた。']);
    await this.nameFlow(G, u, true);
    return true;
  },
  // v25-07: こうかを はずす（解除費 0G・G返却なし。希少素材は 実投入数を 全数返却・通常素材は もどらない）
  async removeFlow(G) {
    const uf = Game.S.cheat.unlockFlags;
    if (!uf.rareHint) { await G.say(['ガルド「めずらしい そざいは', 'こうかを はずせば', 'てばなさずに すむぞ。」']); uf.rareHint = true; } // LUMEN #xuwvrj: 解除案内で 1回
    for (;;) {
      if (!this.candidates(o => Affix.of(o.u)).length) { await G.say(['こうかの ついた そうびが ない。']); return; }
      const u = await this.pickEquip('どれの こうかを はずす？', o => Affix.of(o.u)); if (!u) return;
      const a = Affix.of(u), back = Affix.depOf(a), stat = Affix.previewStat(u, null);
      const pp = panel(() => {
        drawWin(0, 0, W, 96);
        drawText('こうかを はずす', 8, 5); drawText('0G', 152 - textW('0G'), 5, 2);
        drawText(Cheat.unitName(u), 8, 15);
        drawText('いま：' + Affix.label(a), 8, 25);
        drawText('あと：' + Affix.label(null), 8, 35, 2);
        drawText('もどる：' + this.matsText(back), 8, 45);
        if (stat) drawText(stat, 8, 55);
        drawText('ふつうの そざいは もどらない', 8, 67, 2);
        drawText('そうびを はずすだけでは もどらない', 8, 79, 2);
      });
      await G.say(this.askLines(Affix.label(a) + 'を', 'はずしますか？'), { keep: true });
      if (await G.choose(['はい', 'いいえ'], { x: 112, y: 100 }) !== 0) { UI.remove(pp); continue; }
      const res = await this.commit(G, () => Affix.remove(u));
      UI.remove(pp);
      if (!res.ok) { if (res.why !== 'save') await this.whyMsg(G, res.why); continue; }
      G.sfx('item');
      await G.say(this.askLines(Affix.label(res.prev) + 'を', 'はずした。').concat(Object.keys(res.back).length ? [this.matsText(res.back) + 'が もどった。'] : []));
    }
  },
  // v25-07: そざいを かう（一般9種・無限在庫・所持上限999。希少3種は 非売）
  SHOPWHY: { lv: 'レベル10から', kill: 'まだ たおしていない', cap: 'もちきれない', gold: 'ゴールドが たりない', nosale: 'ひばいひん', locked: 'まだ かえない' },
  async buyFlow(G) {
    const gp = panel(() => { drawWin(96, 0, 64, 20); const g = Game.S.gold + 'G'; drawText(g, 152 - textW(g), 6); });
    const ks = Affix.shopList(); let sel = 0;
    for (;;) {
      let cur = sel;
      const dp = panel(() => { drawWin(0, 104, W, 40); const k = ks[cur], why = Affix.canBuyMat(k);
        drawText(`もっている ${Cheat.mat(k)}/${DATA.matMax}`, 8, 112);
        drawText(why === 'ok' || why === 'gold' ? 'ガルドの ざいこは じゅうぶん' : this.SHOPWHY[why] || '', 8, 124, 2); });
      const i = await menu({ items: ks.map(k => { const why = Affix.canBuyMat(k); return { label: DATA.materials[k].name, right: DATA.matShop[k] + 'G', disabled: why !== 'ok' }; }),
        x: 0, y: 20, w: W, maxRows: 5, sel, allowDisabled: true, title: 'そざいを かう', onMove: k => { cur = k; } });
      UI.remove(dp);
      if (i < 0) break; sel = i;
      const k = ks[i], why = Affix.canBuyMat(k), nm = DATA.materials[k].name, pr = DATA.matShop[k];
      if (why !== 'ok') { Audio8.sfx('bump'); await G.say([nm + '：' + (this.SHOPWHY[why] || 'まだ かえない') + '。']); continue; }
      const max = Affix.buyMax(k); let q = 1;
      if (max > 1) { q = await Shop.pickQty(max, pr, 'いくつ かう？'); if (q <= 0) continue; }
      await G.say([`${nm}を ${q}こ`, `${pr * q}ゴールドだ。いいか？`], { keep: true });
      if (await G.choose(['はい', 'いいえ'], { x: 112, y: 100 }) !== 0) continue;
      const res = await this.commit(G, () => Affix.buyMat(k, q));
      if (!res.ok) { if (res.why !== 'save') { Audio8.sfx('bump'); await G.say([nm + '：' + (this.SHOPWHY[res.why] || 'かえなかった') + '。']); } continue; }
      G.sfx('item'); await G.say([`${nm}を ${q}こ てにいれた！`, `（${Cheat.mat(k)}こ）`]);
    }
    UI.remove(gp);
  },
  // v25-07: そざいの かんてい（無料・共通テンプレート #utgewt。データから 生成）
  appraiseLines(k) {
    const r = DATA.affixRecipes[k], nm = DATA.materials[k].name;
    if (!r) return ['ガルド「' + nm + 'か。', 'こいつは とくしゅこうかには', 'つかえねえな。」', '（とくしゅこうか：みたいおう）'];
    const w = Affix.label(Affix.pick(k, 'club')), a = Affix.label(Affix.pick(k, 'cloth'));
    const eff = w === a ? w : w + '／' + a;
    return ['ガルド「ほう、' + nm + 'か。', 'こいつを使えば、', eff + 'の', '効果を武具に宿せるぞ」'];
  },
  // 付与に つかえる 12種（FORGE 表の 順）→ そのほか もっている 素材（未対応）
  appraiseList() { return DATA.affixOrder.concat(Object.keys(DATA.materials).filter(k => !DATA.affixRecipes[k] && Cheat.mat(k) > 0)); },
  async appraise(G) {
    const ks = this.appraiseList();
    let sel = 0;
    for (;;) {
      let cur = sel;
      const dp = panel(() => { drawWin(0, 96, W, 48); const k = ks[cur], r = DATA.affixRecipes[k]; if (!k) return;
        if (!r) { drawText('とくしゅこうか：みたいおう', 8, 102, 2); return; }
        const wa = Affix.pick(k, 'club'), aa = Affix.pick(k, 'cloth');
        drawText('ぶき：' + Affix.label(wa) + ' ' + Affix.fmtV(wa), 8, 102);
        drawText('ぼうぐ：' + Affix.label(aa) + ' ' + Affix.fmtV(aa), 8, 113);
        drawText(`ひつよう ${r.need}こ ${r.gold}G`, 8, 124, 2);
        const p = typeof DATA.matShop[k] === 'number' ? 'ねだん ' + DATA.matShop[k] + 'G' : 'ひばいひん'; drawText(p, 152 - textW(p), 124, 2); });
      const i = await menu({ items: ks.map(k => ({ label: DATA.materials[k].name, right: Cheat.mat(k) + 'こ' })), x: 0, y: 0, w: W, maxRows: 6, sel, title: 'そざいかんてい（むりょう）', onMove: k => { cur = k; } });
      UI.remove(dp);
      if (i < 0) return; sel = i;
      const L = this.appraiseLines(ks[i]);
      await G.say(L.slice(0, 3)); if (L.length > 3) await G.say(L.slice(3));
    }
  },
  // v25-07: しんしょうについて（恩恵データの 段階 ＋ #utgewt の 将来解放: 本人の 付与 Lv20・複合合成 Lv30。第1章では ふういん・未実装の まま）
  aboutRows() {
    const st = DATA.cheats.godsmith.stages, cur = Game.S.cheat.stage | 0, extra = { 10: 'ガルドの とくしゅこうか', 20: 'じぶんで とくしゅこうか', 30: 'ふくごう ごうせい' };
    return Object.keys(st).map(Number).sort((a, b) => a - b).map(lv => ({ lv, open: !st[lv].sealed && cur >= lv,
      lines: [st[lv].sealed ? (extra[lv] || 'みらいの ちから') : st[lv].desc].concat(!st[lv].sealed && extra[lv] ? [extra[lv]] : []) }));
  },
  async about(G) {
    const rows = this.aboutRows(); let cur = 0;
    const dp = panel(() => { drawWin(0, 96, W, 48); const r = rows[cur]; if (!r) return;
      r.lines.forEach((s, j) => drawText(s, 8, 102 + j * 11, r.open ? 3 : 2));
      drawText(r.open ? 'かいほうずみ' : '（ふういん）', 8, 124, 2); });
    await menu({ items: rows.map(r => ({ label: 'Lv' + r.lv, right: r.open ? '◆' : '' })), x: 0, y: 0, w: W, title: 'しんしょうの ちから', maxRows: 6, onMove: k => { cur = k; } });
    UI.remove(dp);
  },
  // はい／いいえ の 選択窓（x=112）に 文字が かからないよう、1行に 入らない ときは 「〜を」「〜ますか？」の 2行に 分ける
  ASK_MAX_X: 112 - 8 - 2,
  askLines(head, tail) { const one = head + ' ' + tail; return textW(one) <= this.ASK_MAX_X ? [one] : [head, tail]; },
  async nameFlow(G, u, ask) {
    if (ask) {
      await G.say(['そうびに なまえを つけますか？', '（つけなくても よい）'], { keep: true });
      if (await G.choose(['つける', 'つけない']) !== 0) return;
    }
    const n = await NameEntry.input({ title: 'そうびの なまえ（' + DATA.affixNameMax + 'もじまで）', max: DATA.affixNameMax, init: Affix.nameOf(u) || '' });
    if (!n) { await G.say(['なまえは そのままに した。']); return; }
    Affix.setName(u, n); Audio8.sfx('ok'); await G.say([`「${Cheat.unitName(u)}」に なった！`]);
  },
  async rename(G) {
    if (!this.candidates().length) { await G.say(['ガルド「まずは そうびを', 'もってきてくれ。」']); return; }
    const u = await this.pickEquip('なまえを つける'); if (!u) return;
    const c = await menu({ items: ['なまえを かえる', { label: 'もとに もどす', disabled: !Affix.nameOf(u) }, 'やめる'], x: 40, y: 40, w: 112 });
    if (c === 0) await this.nameFlow(G, u, false);
    if (c === 1) { Affix.setName(u, ''); Audio8.sfx('ok'); await G.say([`「${Cheat.unitName(u)}」に もどした。`]); }
  },
};
