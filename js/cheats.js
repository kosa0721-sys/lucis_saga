// ===== 女神の恩恵（チート能力）: 数値・進化条件・処理を ここ 1か所に まとめる（段階2） =====
// 段階: 1 / 10 / 20 / 30 / 40 / 50 / 60（Game.S.cheat.stage）。効果は「いまの段階 以下で いちばん 新しい 値」を つかう（重ねがけしない）。
// sealed: true … まだ 物語に 出てこない 段階（条件の 目安だけ 定義・進化は できない）。
'use strict';
DATA.cheatStages = [1, 10, 20, 30, 40, 50, 60];
DATA.cheatOrder = ['growth', 'predator', 'godsmith'];
DATA.cheatAlias = { smith: 'godsmith' }; // 段階1の セーブ（id:'smith'）を よみかえる
DATA.cheats = {
  growth: { id: 'growth', name: '超成長', kana: 'ちょうせいちょう', alias: 'グロウス',
    lines: ['けいけんち 3ばい', 'つよい からだで おしきる'],
    stages: {
      1:  { eff: { expMul: 3 }, desc: 'せんとうの けいけんち×3' },
      10: { need: { lv: 10, kinds: 5 }, eff: { pointsPerLv: 2 }, desc: 'Lvアップごとに ふりわけ+2' },
      // #stxw5g: 段階20 は 第2章 以降（第1章では 解放しない。条件の 目安だけ 表示）
      20: { need: { lv: 20, kills: 100, bossKinds: 1 }, sealed: true, chapter: 2, eff: { expMul: 5 }, desc: 'けいけんち×5' },
      30: { need: { lv: 30 }, sealed: true, desc: '（ふういん）' },
      40: { need: { lv: 40 }, sealed: true, desc: '（ふういん）' },
      50: { need: { lv: 50 }, sealed: true, desc: '（ふういん）' },
      60: { need: { lv: 60 }, sealed: true, desc: '（ふういん）' }, // 旧「Lv150 解放」は 廃止（全恩恵 Lv999・growth_system_design v2）
    } },
  predator: { id: 'predator', name: '捕食者', kana: 'ほしょくしゃ', alias: 'プレデター',
    lines: ['まものの わざを おぼえる', 'わざと たいせいで たたかう'],
    // 捕食者強化設計 v1.0（#xhxznh）: rate=捕食成功率 / hpDrain=与えた ダメージの HP吸収率 / mpWin=勝利時 MP回復（最大MP比）/ slots=アクティブ枠 / pslots=パッシブ枠（未使用・データのみ）
    // 段階20 以降は 第1章では ふういん（値は データとして 先行定義・進化は できない）
    stages: {
      1:  { name: '捕食',       eff: { rate: 0.50, slots: 3, pity: 5, hpDrain: 0.03, mpWin: 0 }, desc: 'ほしょく50%・HPきゅうしゅう3%' },
      10: { name: '強欲なる捕食', need: { lv: 10, skills: 5 }, eff: { rate: 0.70, slots: 4, hpDrain: 0.05 }, desc: 'ほしょく70%・HP5%・わざ4わく' },
      20: { name: '適応進化',   need: { lv: 20 }, sealed: true, eff: { rate: 0.85, hpDrain: 0.07, mpWin: 0.02, pslots: 3 }, desc: '（ふういん）' },
      30: { name: '魔眼解析',   need: { lv: 30 }, sealed: true, eff: { rate: 1.00, hpDrain: 0.10, mpWin: 0.03 }, desc: '（ふういん）' },
      40: { name: '能力融合',   need: { lv: 40 }, sealed: true, eff: { hpDrain: 0.12, mpWin: 0.04 }, desc: '（ふういん）' },
      50: { name: '暴食',       need: { lv: 50 }, sealed: true, eff: { hpDrain: 0.15, mpWin: 0.05, slots: 6, pslots: 5 }, desc: '（ふういん）' },
      60: { name: '神喰',       need: { lv: 60 }, sealed: true, eff: { hpDrain: 0.15, mpWin: 0.07 }, desc: '（ふういん）' },
    } },
  godsmith: { id: 'godsmith', name: '神匠', kana: 'しんしょう', alias: 'ゴッドスミス',
    lines: ['そうびを +10まで きょうか', 'さいきょうの ぶぐで たたかう'],
    stages: {
      1:  { eff: { enhMax: 10, starter: { ore: 3 } }, desc: 'そうび きょうか +10まで' },
      // #stxw5g: Lv10 しんか条件は「累計5段階 強化」（ぶんかい→さいきょうか では ふえない）
      10: { need: { lv: 10, enhSteps: 5 }, eff: { dismantle: true }, desc: 'そうびを ぶんかいできる' },
      20: { need: { lv: 20 }, sealed: true, eff: { enhMax: 20 }, desc: '（ふういん）' },
      30: { need: { lv: 30 }, sealed: true, eff: { enhMax: 30 }, desc: '（ふういん）' },
      40: { need: { lv: 40 }, sealed: true, desc: '（ふういん）' }, 50: { need: { lv: 50 }, sealed: true, desc: '（ふういん）' },
      60: { need: { lv: 60 }, sealed: true, desc: '（ふういん）' },
    } },
};
// 共通の 上限ルール
DATA.cheatCaps = { drainRate: 0.15, reduceMax: 0.40, critMax: 0.50, endurePerBattle: 1 };
DATA.needLabel = { lv: 'Lv', kinds: 'たおした しゅるい', kills: 'たおした かず', bossKinds: 'ボス', skills: 'おぼえた わざ', enhKinds: 'きょうかした そうび', enhSteps: 'きょうか るいけい' };

// ---------- 捕食技（GDDの 9たいに 対応） ----------
// type: heal / multi / drain / poison / crit / endure / mpdrain / wall / breath
DATA.predSkills = {
  regen:   { name: 'じこさいせい',       from: 'slime',  mp: 3,  type: 'heal',    rate: 0.35, magMul: 0.5, desc: 'さいだいHPの35%＋まりょくで かいふく' },
  bite2:   { name: 'れんぞくかみ',       from: 'rat',    mp: 3,  type: 'multi',   mul: 0.7, hits: 2,  desc: '0.7ばいの こうげきを 2かい' },
  drain:   { name: 'きゅうけつ',         from: 'bat',    mp: 4,  type: 'drain',   mul: 1.0, desc: 'こうげき＋ダメージの15%を すいとる' },
  spore:   { name: 'どくほうし',         from: 'shroom', mp: 4,  type: 'poison',  mul: 0.5, tick: 0.08, desc: 'てきを どくに する' },
  vital:   { name: 'きゅうしょづき',     from: 'goblin', mp: 4,  type: 'crit',    mul: 1.3, crit: 0.5, desc: 'かいしん50%の 1.3ばい こうげき' },
  undying: { name: 'ふしのしゅうねん',   from: 'skel',   mp: 5,  type: 'endure',  desc: 'いちどだけ HP1で ふみとどまる' },
  absorb:  { name: 'まりょくきゅうしゅう', from: 'mage', mp: 0,  type: 'mpdrain', power: [2, 4], mpGain: [3, 5], desc: 'てきに こダメージ＋MPを すう' },
  wall:    { name: 'てっぺき',           from: 'golem',  mp: 4,  type: 'wall',    reduce: 0.4, turns: 2, desc: '2ターン ダメージ40%けいげん' },
  doom:    { name: 'しゅうえんのいぶき', from: 'dragon', mp: 10, type: 'breath',  power: [40, 52], desc: 'きょうりょくな ブレス' },
  // 第1章の 追加まもの
  charge:  { name: 'もうしん',           from: 'boar',   mp: 4,  type: 'charge',  mul: 1.6, recoil: 0.1, desc: '1.6ばいの とっしん（はんどう 1わり）' },
  fang:    { name: 'はやてのきば',       from: 'wolf',   mp: 4,  type: 'multi',   mul: 0.6, hits: 3, desc: '0.6ばいの こうげきを 3かい' },
  heavy:   { name: 'ごうわんいちげき',   from: 'hob',    mp: 6,  type: 'crit',    mul: 1.6, crit: 0.25, desc: '1.6ばい・かいしん25%の いちげき' },
  roar:    { name: 'とうそつのさけび',   from: 'leader', mp: 5,  type: 'buff',    atkMul: 1.3, turns: 3, desc: '3ターン こうげき1.3ばい' },
};
// ---------- 捕食者の パッシブ（アクティブ技とは べつ・わく不要） ----------
// growth_system_design v2: ミラージュスライム「成長促進」×1.5。ほかの 経験値ばいりつとは 重ならない（いちばん 大きい ものを つかう）
DATA.predPassives = {
  growthBoost: { name: '成長促進', from: 'mirage', expMul: 1.5, desc: 'せんとうの けいけんち×1.5（かさならない）' },
};
// ---------- 捕食者強化 v1.0: 永久ステータス吸収（#xhxznh 第1節）----------
// 1成功あたりの 加算（add）と 永久吸収の 上限回数（cap）。強化個体は base の 種別と 枠・倍率を 共有。人間（イベント戦）は 対象外
// 有効ボーナス = min(蓄積値, 装備・バフ・捕食補正前の 基礎値)。蓄積は セーブに のこし、成長で 有効上限が ひろがる
DATA.predAbsorb = {
  slime:  { add: { hp: 2 },  cap: 20 }, rat:    { add: { agi: 1 }, cap: 10 }, bat:    { add: { agi: 1 }, cap: 10 },
  shroom: { add: { mp: 1 },  cap: 10 }, goblin: { add: { str: 1 }, cap: 10 }, boar:   { add: { hp: 5 },  cap: 10 },
  wolf:   { add: { agi: 2 }, cap: 10 }, mirage: { add: { luk: 3 }, cap: 5 },  hob:    { add: { str: 3 }, cap: 5 },
  skel:   { add: { vit: 2 }, cap: 10 }, mage:   { add: { mag: 2 }, cap: 10 }, leader: { add: { str: 5, vit: 3 }, cap: 1 },
};
DATA.predStats = ['hp', 'mp', 'str', 'vit', 'agi', 'mag', 'luk'];
// 第6節（データ構造のみ）: 種別の 基準Lv → 基本吸収量の 倍率（第1章の まものは すべて ×1）。残り123種の 値は 各章で 設計
DATA.predLvMul = [[1, 1], [20, 2], [50, 5], [100, 10], [200, 20], [400, 40], [600, 60], [800, 100]];
// 第2節: 捕食熟練度（種別ごとの 捕食成功回数）。閾値と 威力倍率。攻撃技の 基礎威力(mul)に 1回だけ かける
// （確率・固定ダメージ・耐性・回復・HP/MP吸収率・経験値・即死には かけない）。段階名 evo は 未設計のため 空（もとの 技名を つかう）
DATA.predMastery = { need: [1, 3, 5, 10, 20, 50], power: [1, 1.2, 1.5, 1.8, 2.0, 2.5], evo: {} };
DATA.predAtkTypes = ['multi', 'drain', 'poison', 'crit', 'charge']; // 熟練倍率の 対象（mul を もつ 物理攻撃技）

// ---------- 神匠の そざい ----------
DATA.materials = {
  ore:    { name: 'てっこうせき' },
  slimeC: { name: 'スライム核',   from: 'slime' },  ratC:  { name: '巨鼠の爪',   from: 'rat' },
  batF:   { name: '吸血牙',       from: 'bat' },    spore: { name: '猛毒胞子',   from: 'shroom' },
  gobF:   { name: 'ゴブの牙',     from: 'goblin' }, bone:  { name: '不死の骨',   from: 'skel' },
  manaC:  { name: '魔力結晶',     from: 'mage' },   hardS: { name: '硬質魔石',   from: 'golem' },
  soul:   { name: '神竜の魂',     from: 'dragon' },
  boarT:  { name: 'イノシシの牙', from: 'boar' },   wolfF: { name: 'ウルフの毛皮', from: 'wolf' },
  phantom:{ name: '幻影の核',     from: 'mirage' }, hobH:  { name: 'ゴブの角',     from: 'hob' },
  leadB:  { name: 'ゴブの大角',   from: 'leader' }, // 旧名: ゴブリンの牙・鬼の角・統率の徽章（内部ID gobF / hobH / leadB と セーブは そのまま。#yh6lnp）
  // 「統率の象徴」は 将来の ユニーク魔物 専用の 名前として 予約（今回は 実装しない）。ゴブの王角（ゴブリンキング）も 今回は 追加しない
};
DATA.matDrop = { own: 0.5, ore: 0.5 }; // まものごとの そざい / てっこうせき の ドロップ率
// きょうか: +1ごとに 基本性能 +10%（+5=1.5ばい, +10=2.0ばい）。せいこう率 100%。
DATA.enh = {
  mulPer: 0.1,
  // t = きょうか後の 段階。#stxw5g: +1〜+5 は 費用 半額（てっこうせき・ゴールド）
  cost(t) { const c = { ore: Math.ceil(t / 2), mon: t >= 6 ? t - 5 : 0, gold: 10 * t * t }; if (t <= 5) { c.ore = Math.ceil(c.ore / 2); c.gold = Math.floor(c.gold / 2); } return c; },
  refund: 0.5, // ぶんかい(#u88tot): 投入した てっこうせき・そざいの 半分（切りすて）だけ かえす。原品は のこる・ゴールド返還なし・本体由来の ほうしゅうなし
};

// ---------- 処理 ----------
const Cheat = {
  id() { return Game.S && Game.S.cheat && Game.S.cheat.id; },
  is(id) { return this.id() === id; },
  def() { return DATA.cheats[this.id()]; },
  st() { return Game.S.cheat; },
  // 効果: いまの段階 以下で いちばん 新しい 定義（重ねがけしない）
  eff(key, s = Game.S) {
    const c = s && s.cheat, d = c && DATA.cheats[c.id]; if (!d) return undefined;
    let v; for (const g of DATA.cheatStages) { if (g > c.stage) break; const e = d.stages[g] && d.stages[g].eff; if (e && e[key] !== undefined) v = e[key]; }
    return v;
  },
  nextStage() { const c = this.st(), d = this.def(); if (!d) return null; const g = DATA.cheatStages.find(x => x > c.stage); return g ? { g, ...d.stages[g] } : null; },
  progress(key) {
    const S = Game.S, c = S.cheat, k = c.counters;
    if (key === 'lv') return S.lv;
    if (key === 'kinds') return k.distinctKills.length;
    if (key === 'kills') return k.kills;
    if (key === 'bossKinds') return k.distinctKills.filter(id => DATA.monsters[id] && DATA.monsters[id].boss).length;
    if (key === 'skills') return c.learnedSkills.length;
    if (key === 'enhKinds') return c.enhancedKinds.length;
    if (key === 'enhSteps') return c.enhSteps || 0;
    return 0;
  },
  needList() { const n = this.nextStage(); if (!n) return []; return Object.keys(n.need || {}).map(k => ({ k, label: DATA.needLabel[k] || k, have: this.progress(k), need: n.need[k] })); },
  canEvolve() { const n = this.nextStage(); return !!(n && !n.sealed && this.needList().every(r => r.have >= r.need)); },
  evolve() {
    if (!this.canEvolve()) return false;
    const c = this.st(); c.stage = this.nextStage().g;
    if (this.is('growth')) this.grantPoints();
    return true;
  },
  // ---- 超成長
  // 戦闘EXPの 最終ばいりつ = max(1, 恩恵固有, パッシブ, そうび)（growth_system_design v2・重ねがけしない）。秘薬は 未実装
  expInfo() {
    const c = [[1, '']];
    if (this.is('growth')) c.push([this.eff('expMul') || 1, this.def().name]);
    if (this.is('predator')) for (const k of this.st().learnedPassives || []) { const p = DATA.predPassives[k]; if (p && p.expMul) c.push([p.expMul, p.name]); }
    if (typeof P !== 'undefined' && P.acc() === 'exp15') c.push([1.5, DATA.items.ring.name]);
    if (typeof Affix !== 'undefined') for (const a of Affix.equipped()) if (a.e === 'expBoost') c.push([Affix.value(a), DATA.affixEffects.expBoost.name]); // 特殊効果「成長促進」も 候補の 1つ（かさならない）
    return c.reduce((a, b) => (b[0] > a[0] ? b : a));
  },
  expMul() { return this.expInfo()[0]; },
  grantPoints() { // Lv2 以降の 1レベルごとに +2（さかのぼり・二重付与なし: ptLv まで 付与ずみ）
    const c = this.st(), per = this.is('growth') ? (this.eff('pointsPerLv') || 0) : 0; if (!per) return 0;
    let got = 0; if (c.ptLv < 1) c.ptLv = 1;
    while (c.ptLv < Game.S.lv) { c.ptLv++; c.allocatedPoints += per; got += per; }
    return got;
  },
  allocate(k) { const c = this.st(); if (c.allocatedPoints <= 0 || !(k in c.allocated)) return false; c.allocatedPoints--; c.allocated[k]++; return true; },
  // ---- 捕食者
  slots() { return this.is('predator') ? (this.eff('slots') || 0) : 0; },
  baseOf(monId) { const m = DATA.monsters[monId]; return (m && m.base) || monId; }, // 強化個体 → もとの まもの
  skillFor(monId) { const b = this.baseOf(monId); return Object.keys(DATA.predSkills).find(k => DATA.predSkills[k].from === b); },
  passiveFor(monId) { const b = this.baseOf(monId); return Object.keys(DATA.predPassives).find(k => DATA.predPassives[k].from === b); },
  // ---- 捕食者強化 v1.0
  predDef(b) { return DATA.predAbsorb[b]; },
  predCountOf(b, s = Game.S) { const p = s && s.cheat && s.cheat.predCount; return (p && p[b]) || 0; },
  predLvMul(b) { const m = DATA.monsters[b], lv = (m && m.lv) || 1; let r = 1; for (const [l, k] of DATA.predLvMul) if (lv >= l) r = k; return r; },
  // 蓄積値（上限回数までの 成功ぶん）。s を わたせば セーブの 移行中でも つかえる
  predBonus(s = Game.S) {
    const out = {}; for (const k of DATA.predStats) out[k] = 0;
    const c = s && s.cheat; if (!c || c.id !== 'predator' || !c.predCount) return out;
    for (const b in c.predCount) { const d = DATA.predAbsorb[b]; if (!d) continue; const n = Math.min(c.predCount[b] || 0, d.cap), mul = this.predLvMul(b); for (const k in d.add) out[k] += d.add[k] * mul * n; }
    return out;
  },
  // 有効ボーナス = min(蓄積, 補正前の 基礎値 raw)
  predEff(k, raw, s = Game.S) { const c = s && s.cheat; if (!c || c.id !== 'predator') return 0; return Math.max(0, Math.min(this.predBonus(s)[k] || 0, raw)); },
  predEffAll() { const out = {}; for (const k of DATA.predStats) out[k] = this.predEff(k, P.statRaw(k)); return out; },
  tierOf(n) { let t = 0; DATA.predMastery.need.forEach((x, i) => { if (n >= x) t = i + 1; }); return t; },
  masteryPower(t) { return t > 0 ? DATA.predMastery.power[t - 1] : 1; },
  // 技の 熟練倍率（攻撃技のみ）。同じ技を 複数種から 得る ときは いちばん 高い 種別の 倍率を 1回だけ（かけあわせない）
  masteryMul(sk) {
    const k = DATA.predSkills[sk]; if (!k || !this.is('predator') || !DATA.predAtkTypes.includes(k.type)) return 1;
    const srcs = Object.keys(DATA.predAbsorb).concat(Object.keys(DATA.monsters)).filter((b, i, a) => a.indexOf(b) === i && this.skillFor(b) === sk && this.baseOf(b) === b);
    return Math.max(1, ...srcs.map(b => this.masteryPower(this.tierOf(this.predCountOf(b)))));
  },
  isNormalMon(id) { const m = DATA.monsters[id], b = DATA.monsters[this.baseOf(id)]; return !!m && !m.boss && !m.rare && !m.human && !m.event && !(b && (b.boss || b.rare)); },
  // 戦闘勝利時の 捕食判定（1撃破 1回）。成功で 熟練度＋永久吸収＋（未習得なら）技/パッシブ習得を 同じ 判定で 処理
  predate(monId) {
    if (!this.is('predator')) return null;
    const m = DATA.monsters[monId]; if (!m || m.human || m.event) return null; // 人間（イベント戦）は 対象外
    const c = this.st(), b = this.baseOf(monId), pa = this.passiveFor(monId), sk = pa ? null : this.skillFor(monId);
    c.predCount = c.predCount || {}; c.predGuar = c.predGuar || [];
    const learned = pa ? c.learnedPassives.includes(pa) : (!sk || c.learnedSkills.includes(sk));
    let pity = false;
    if (!learned) { const a = c.counters.captureAttempts; a[monId] = (a[monId] || 0) + 1; pity = a[monId] >= (this.eff('pity') || 5); } // 天井（従来の 習得制約）は 未習得の あいだだけ
    const normal = this.isNormalMon(monId), first = normal && !c.predGuar.includes(b);
    if (first) c.predGuar.push(b); // 初回保証は 通常魔物の 種別ごとに 1回（ボス・希少には ひろげない）
    const firstSlime = monId === 'slime' && !c.unlockFlags.firstSlime; if (monId === 'slime') c.unlockFlags.firstSlime = true;
    const ok = first || firstSlime || pity || rnd() < (this.eff('rate') || 0);
    if (!ok) return { ok: false, b };
    const before = c.predCount[b] || 0, n = before + 1; c.predCount[b] = n;
    const d = this.predDef(b), absorbed = d && n <= d.cap ? Object.fromEntries(Object.entries(d.add).map(([k, v]) => [k, v * this.predLvMul(b)])) : null;
    const t0 = this.tierOf(before), t1 = this.tierOf(n);
    const r = { ok: true, b, first, n, absorbed, capped: !!d && n > d.cap, capNow: !!d && n === d.cap, tierUp: t1 > t0 && t1 > 1, tier: t1 };
    if (pa && !learned) { c.learnedPassives.push(pa); r.passive = pa; }
    if (sk && !learned) { c.learnedSkills.push(sk); if (c.equippedSkills.length < this.slots()) c.equippedSkills.push(sk); r.skill = sk; }
    return r;
  },
  tryLearn(monId) { const r = this.predate(monId); return r && r.ok ? (r.passive ? { passive: r.passive } : (r.skill || null)) : null; }, // 旧API（互換）
  // 第4節: 与えた ダメージ（実際の 敵HP減少量）からの HP吸収率。既存の 吸収（きゅうけつ）と あわせて 共通上限15%
  hpDrainRate(skillRate = 0) { if (!this.is('predator')) return 0; return Math.max(0, Math.min(DATA.cheatCaps.drainRate - skillRate, this.eff('hpDrain') || 0)); },
  mpWinRate() { return this.is('predator') ? (this.eff('mpWin') || 0) : 0; },
  setSkill(sk, replaceIdx) {
    const c = this.st(); if (!c.learnedSkills.includes(sk)) return false;
    const i = c.equippedSkills.indexOf(sk); if (i >= 0) { c.equippedSkills.splice(i, 1); return true; } // はずす
    if (c.equippedSkills.length < this.slots()) { c.equippedSkills.push(sk); return true; }
    if (replaceIdx != null && c.equippedSkills[replaceIdx]) { c.equippedSkills[replaceIdx] = sk; return true; }
    return false;
  },
  battleSkills() { return this.is('predator') ? this.st().equippedSkills.filter(k => DATA.predSkills[k]) : []; },
  // ---- 神匠
  enhOf(id) { const e = Game.S.cheat.enh; return (e && e[id]) || 0; },
  enhMax() { return this.is('godsmith') ? (this.eff('enhMax') || 0) : 0; },
  // 基本性能 × きょうか倍率（基本性能だけに かける・切りすて）。enh>=1 かつ base>0 なら 1段階ごとに 最低+1 は 必ず あがる
  eqMul(base, n) { return n <= 0 || base <= 0 ? base : Math.max(base + n, Math.floor(base * (1 + n * DATA.enh.mulPer))); },
  eqVal(id, key) { if (!id) return 0; return this.eqMul(DATA.items[id][key] || 0, this.enhOf(id)); },
  itemName(id) { const n = this.enhOf(id); return DATA.items[id].name + (n ? '+' + n : ''); }, // 基底IDの 表示名（きょうか値は 基底IDごと）
  // v25-07: 個体の 表示名（ガルドで つけた なまえ＝個体ごと・表示だけ）
  unitName(u) { const id = Unit.baseOf(u); if (!id) return ''; const n = this.enhOf(id), nm = typeof Affix !== 'undefined' && Affix.nameOf(u); return (nm || DATA.items[id].name) + (n ? '+' + n : ''); },
  mat(k) { return this.st().mats[k] || 0; },
  addMat(k, n = 1) { const m = this.st().mats; m[k] = Math.min(999, (m[k] || 0) + n); },
  // v25-07: 汎用の まもの素材（保護素材 hobH / leadB / phantom は ふくめない＝汎用きょうかで 消費しない・ぶんかいで 生成しない）
  monMats() { return Object.keys(DATA.materials).filter(k => k !== 'ore' && !Affix.isProtectedMat(k) && this.mat(k) > 0).sort((a, b) => this.mat(b) - this.mat(a)); },
  // 素材の 価値順（FORGE 販売価格。値段の ない 素材は 最後）: ぶんかいの 返却は 安い順
  matValue(k) { const p = DATA.matShop[k]; return typeof p === 'number' ? p : 1e9; },
  monTotal() { return this.monMats().reduce((s, k) => s + this.mat(k), 0); },
  enhCost(id) { return DATA.enh.cost(this.enhOf(id) + 1); },
  canEnhance(id) {
    if (!id || !this.is('godsmith')) return 'no';
    if (this.enhOf(id) >= this.enhMax()) return 'max';
    const c = this.enhCost(id);
    if (this.mat('ore') < c.ore || this.monTotal() < c.mon) return 'mats';
    if (Game.S.gold < c.gold) return 'gold';
    return 'ok';
  },
  enhance(id) { // 成功率 100%
    if (this.canEnhance(id) !== 'ok') return false;
    const c = this.enhCost(id), st = this.st();
    // v25-07: 実際に 消費した 汎用素材を 基底IDごとに 記録（ぶんかい返却の 上限・種類の もと）
    st.enhMat = st.enhMat || {}; const rec = st.enhMat[id] = st.enhMat[id] || {};
    st.mats.ore -= c.ore; for (let n = c.mon; n > 0; n--) { const k = this.monMats()[0]; st.mats[k]--; rec[k] = (rec[k] || 0) + 1; }
    Game.S.gold -= c.gold;
    st.enh[id] = this.enhOf(id) + 1;
    // 累計きょうか段階: その そうびで はじめて とどいた 段階だけ 数える（ぶんかい→さいきょうか では ふえない）
    st.enhPeak = st.enhPeak || {}; if (st.enh[id] > (st.enhPeak[id] || 0)) { st.enhPeak[id] = st.enh[id]; st.enhSteps = (st.enhSteps || 0) + 1; }
    if (!st.enhancedKinds.includes(id)) st.enhancedKinds.push(id);
    return true;
  },
  invested(id) { let ore = 0, mon = 0; for (let t = 1; t <= this.enhOf(id); t++) { const c = DATA.enh.cost(t); ore += c.ore; mon += c.mon; } return { ore, mon }; },
  canDismantle() { return this.is('godsmith') && !!this.eff('dismantle'); },
  // #u88tot: ぶんかい＝原品(そうび)は けさない。きょうかを +0に もどし、いままでに 投入した てっこうせき・そざいの 回収率ぶん(DATA.enh.refund)だけ かえす。ゴールド返還なし。
  // 本体(ねだん)由来の 素材ほうしゅうは なし。未きょうかの そうびは ぶんかい できない。
  dismantleYield(id) { const inv = this.invested(id); return { ore: Math.floor(inv.ore * DATA.enh.refund), mon: Math.floor(inv.mon * DATA.enh.refund) }; },
  isEquipped(id) { return Object.values(Game.S.eq).includes(id); },
  copies(id) { return Game.S.inv.filter(e => e.id === id).length + Object.values(Game.S.eq).filter(v => v === id).length; },
  canDismantleItem(id) { return !!id && this.canDismantle() && !!DATA.items[id] && ['weapon', 'armor'].includes(DATA.items[id].kind) && this.enhOf(id) > 0 && this.copies(id) > 0; },
  // ぶんかいできる そうび: もちもの＋そうび中の きょうずみ ぶき・ぼうぐ（IDごと 1つ）
  dismantleList() { const ids = []; for (const id of [...Game.S.inv.map(e => e.id), ...Object.values(Game.S.eq)]) if (id && !ids.includes(id) && this.canDismantleItem(id)) ids.push(id); return ids; },
  dismantle(id) { // 原品・個数・そうび状態は そのまま。きょうか値だけ 0に もどす（enhPeak / enhSteps / enhancedKinds は のこす＝再きょうかで 進化条件を ふやせない）
    if (!this.canDismantleItem(id)) return null;
    const y = this.dismantleYield(id);
    const st = this.st(), back = this.dismantleMats(id, y.mon);
    delete st.enh[id]; if (st.enhMat) delete st.enhMat[id]; if (y.ore) this.addMat('ore', y.ore);
    for (const k in back) this.addMat(k, back[k]);
    y.mats = back; return y;
  },
  // v25-07 経済閉路: 返す まもの素材は「その基底IDに 実際に 投入した 汎用素材」から 安い順に 返却数ぶん。
  // 旧セーブ（記録なし・不足）は いちばん安い 汎用素材（スライム核）で うめる。保護素材は けっして 生成しない
  dismantleMats(id, n) {
    const rec = (this.st().enhMat || {})[id] || {}, out = {};
    const ks = Object.keys(rec).filter(k => DATA.materials[k] && !Affix.isProtectedMat(k)).sort((a, b) => this.matValue(a) - this.matValue(b));
    for (const k of ks) { if (n <= 0) break; const t = Math.min(n, rec[k]); if (t > 0) { out[k] = t; n -= t; } }
    if (n > 0) out.slimeC = (out.slimeC || 0) + n;
    return out;
  },
  bestMonMatFor() { return 'slimeC'; }, // v25-07: 旧API（返却は dismantleMats）
  starter() { // 転生直後の 支給（1回だけ）
    if (!this.is('godsmith') || this.st().unlockFlags.starter) return null;
    const s = this.eff('starter') || {}; for (const k in s) this.addMat(k, s[k]);
    this.st().unlockFlags.starter = true; return s;
  },
  // ---- せんとう勝利時（どの恩恵でも 数える）
  onKill(monId) {
    const k = this.st().counters; k.kills++; if (!k.distinctKills.includes(monId)) k.distinctKills.push(monId);
  },
  dropMats(monId) { // 神匠のみ
    if (!this.is('godsmith')) return [];
    const b = this.baseOf(monId), out = [], own = Object.keys(DATA.materials).find(k => DATA.materials[k].from === b);
    if (own && rnd() < DATA.matDrop.own) { this.addMat(own); out.push(own); }
    if (rnd() < DATA.matDrop.ore) { this.addMat('ore'); out.push('ore'); }
    return out;
  },
  // 状態の 欠けを おぎなう（migrateSave / 新規）
  normalize(c) {
    const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), arr = v => (Array.isArray(v) ? v : []);
    const num = (v, d) => (typeof v === 'number' && isFinite(v) && v >= 0 ? Math.floor(v) : d);
    if (DATA.cheatAlias[c.id]) c.id = DATA.cheatAlias[c.id];
    c.mats = obj(c.mats); for (const k in c.mats) { if (!DATA.materials[k]) delete c.mats[k]; else c.mats[k] = Math.min(999, num(c.mats[k], 0)); }
    c.enh = obj(c.enh); for (const k in c.enh) { if (!DATA.items[k] || !['weapon', 'armor'].includes(DATA.items[k].kind)) delete c.enh[k]; else c.enh[k] = Math.min(30, num(c.enh[k], 0)); }
    c.enhancedKinds = arr(c.enhancedKinds).filter(k => DATA.items[k]);
    c.learnedSkills = c.learnedSkills.filter(k => DATA.predSkills[k]);
    c.equippedSkills = c.equippedSkills.filter(k => c.learnedSkills.includes(k)).filter((k, i, a) => a.indexOf(k) === i);
    c.ptLv = num(c.ptLv, 1);
    c.learnedPassives = arr(c.learnedPassives).filter(k => DATA.predPassives[k]);
    // v5: 捕食者強化 v1.0（種別ごとの 捕食成功回数・初回保証の 使用ずみ種別）。旧セーブは 0から（過去の 撃破数は 捕食成功と みなさない）
    c.predCount = obj(c.predCount); for (const k in c.predCount) { if (!DATA.monsters[k] || this.baseOf(k) !== k) delete c.predCount[k]; else c.predCount[k] = Math.min(9999, num(c.predCount[k], 0)); }
    c.predGuar = arr(c.predGuar).filter((k, i, a) => typeof k === 'string' && DATA.monsters[k] && a.indexOf(k) === i);
    c.counters.predHp = num(c.counters.predHp, 0); c.counters.predMp = num(c.counters.predMp, 0);
    // v4: 累計きょうか段階（enhSteps）と そうびごとの 最高到達（enhPeak）。旧セーブは いまの きょうか値から 復元
    c.enhPeak = obj(c.enhPeak); for (const k in c.enhPeak) { if (!DATA.items[k]) delete c.enhPeak[k]; else c.enhPeak[k] = Math.min(30, num(c.enhPeak[k], 0)); }
    for (const k in c.enh) if ((c.enhPeak[k] || 0) < c.enh[k]) c.enhPeak[k] = c.enh[k];
    const peakSum = Object.values(c.enhPeak).reduce((a, b) => a + b, 0);
    c.enhSteps = Math.max(num(c.enhSteps, 0), peakSum);
    // 特殊効果付与（affix / eqNames）: v5 の まま 追加。旧セーブは 空から
    if (typeof Affix !== 'undefined') Affix.normalize(c);
    // v25-07: きょうかで 投入した 汎用素材の 記録（基底IDごと）。旧セーブは 空（ぶんかいは 最安素材で 返す）
    c.enhMat = obj(c.enhMat); for (const k in c.enhMat) { if (!c.enh[k]) { delete c.enhMat[k]; continue; } const r = obj(c.enhMat[k]), o = {}; for (const m in r) if (DATA.materials[m] && m !== 'ore' && !(typeof Affix !== 'undefined' && Affix.isProtectedMat(m))) { const v = num(r[m], 0); if (v > 0) o[m] = Math.min(9999, v); } c.enhMat[k] = o; }
    return c;
  },
};
