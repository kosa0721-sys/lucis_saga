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
      20: { need: { lv: 20, kills: 100, bossKinds: 1 }, eff: { expMul: 5 }, desc: 'けいけんち×5' },
      30: { need: { lv: 30 }, sealed: true, desc: '（ふういん）' },
      40: { need: { lv: 40 }, sealed: true, desc: '（ふういん）' },
      50: { need: { lv: 50 }, sealed: true, desc: '（ふういん）' },
      60: { need: { lv: 60 }, sealed: true, eff: { maxLv: 150 }, desc: 'レベルじょうげん 150' },
    } },
  predator: { id: 'predator', name: '捕食者', kana: 'ほしょくしゃ', alias: 'プレデター',
    lines: ['まものの わざを おぼえる', 'わざと たいせいで たたかう'],
    stages: {
      1:  { eff: { rate: 0.25, slots: 3, pity: 5 }, desc: 'ほしょく25%・わざ3わく' },
      10: { need: { lv: 10, skills: 5 }, eff: { rate: 0.40, slots: 4 }, desc: 'ほしょく40%・わざ4わく' },
      20: { need: { lv: 20 }, sealed: true, desc: '（ふういん）' }, 30: { need: { lv: 30 }, sealed: true, desc: '（ふういん）' },
      40: { need: { lv: 40 }, sealed: true, desc: '（ふういん）' }, 50: { need: { lv: 50 }, sealed: true, desc: '（ふういん）' },
      60: { need: { lv: 60 }, sealed: true, desc: '（ふういん）' },
    } },
  godsmith: { id: 'godsmith', name: '神匠', kana: 'しんしょう', alias: 'ゴッドスミス',
    lines: ['そうびを +10まで きょうか', 'さいきょうの ぶぐで たたかう'],
    stages: {
      1:  { eff: { enhMax: 10, starter: { ore: 3 } }, desc: 'そうび きょうか +10まで' },
      10: { need: { lv: 10, enhKinds: 5 }, eff: { dismantle: true }, desc: 'そうびを ぶんかいできる' },
      20: { need: { lv: 20 }, sealed: true, eff: { enhMax: 20 }, desc: '（ふういん）' },
      30: { need: { lv: 30 }, sealed: true, eff: { enhMax: 30 }, desc: '（ふういん）' },
      40: { need: { lv: 40 }, sealed: true, desc: '（ふういん）' }, 50: { need: { lv: 50 }, sealed: true, desc: '（ふういん）' },
      60: { need: { lv: 60 }, sealed: true, desc: '（ふういん）' },
    } },
};
// 共通の 上限ルール
DATA.cheatCaps = { drainRate: 0.15, reduceMax: 0.40, critMax: 0.50, endurePerBattle: 1 };
DATA.needLabel = { lv: 'Lv', kinds: 'たおした しゅるい', kills: 'たおした かず', bossKinds: 'ボス', skills: 'おぼえた わざ', enhKinds: 'きょうかした そうび' };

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
};
// ---------- 神匠の そざい ----------
DATA.materials = {
  ore:    { name: 'てっこうせき' },
  slimeC: { name: 'スライム核',   from: 'slime' },  ratC:  { name: '巨鼠の爪',   from: 'rat' },
  batF:   { name: '吸血牙',       from: 'bat' },    spore: { name: '猛毒胞子',   from: 'shroom' },
  gobF:   { name: 'ゴブリンの牙', from: 'goblin' }, bone:  { name: '不死の骨',   from: 'skel' },
  manaC:  { name: '魔力結晶',     from: 'mage' },   hardS: { name: '硬質魔石',   from: 'golem' },
  soul:   { name: '神竜の魂',     from: 'dragon' },
};
DATA.matDrop = { own: 0.5, ore: 0.5 }; // まものごとの そざい / てっこうせき の ドロップ率
// きょうか: +1ごとに 基本性能 +10%（+5=1.5ばい, +10=2.0ばい）。せいこう率 100%。
DATA.enh = {
  mulPer: 0.1,
  cost(t) { return { ore: Math.ceil(t / 2), mon: t >= 6 ? t - 5 : 0, gold: 10 * t * t }; }, // t = きょうか後の 段階
  refund: 0.5, // ぶんかい: 投入した てっこうせき・そざいの 半分（切りすて）＋ 100G以上の そうびは てっこうせき1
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
  expMul() { return this.is('growth') ? (this.eff('expMul') || 1) : 1; },
  grantPoints() { // Lv2 以降の 1レベルごとに +2（さかのぼり・二重付与なし: ptLv まで 付与ずみ）
    const c = this.st(), per = this.is('growth') ? (this.eff('pointsPerLv') || 0) : 0; if (!per) return 0;
    let got = 0; if (c.ptLv < 1) c.ptLv = 1;
    while (c.ptLv < Game.S.lv) { c.ptLv++; c.allocatedPoints += per; got += per; }
    return got;
  },
  allocate(k) { const c = this.st(); if (c.allocatedPoints <= 0 || !(k in c.allocated)) return false; c.allocatedPoints--; c.allocated[k]++; return true; },
  // ---- 捕食者
  slots() { return this.is('predator') ? (this.eff('slots') || 0) : 0; },
  skillFor(monId) { return Object.keys(DATA.predSkills).find(k => DATA.predSkills[k].from === monId); },
  tryLearn(monId) { // 戦闘勝利時。おぼえたら スキルID
    if (!this.is('predator')) return null;
    const c = this.st(), sk = this.skillFor(monId); if (!sk || c.learnedSkills.includes(sk)) return null;
    const a = c.counters.captureAttempts; a[monId] = (a[monId] || 0) + 1;
    const first = monId === 'slime' && !c.unlockFlags.firstSlime; // 最初の スライムは 確定
    const ok = first || a[monId] >= (this.eff('pity') || 5) || rnd() < (this.eff('rate') || 0);
    if (monId === 'slime') c.unlockFlags.firstSlime = true;
    if (!ok) return null;
    c.learnedSkills.push(sk);
    if (c.equippedSkills.length < this.slots()) c.equippedSkills.push(sk);
    return sk;
  },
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
  itemName(id) { const n = this.enhOf(id); return DATA.items[id].name + (n ? '+' + n : ''); },
  mat(k) { return this.st().mats[k] || 0; },
  addMat(k, n = 1) { const m = this.st().mats; m[k] = Math.min(999, (m[k] || 0) + n); },
  monMats() { return Object.keys(DATA.materials).filter(k => k !== 'ore' && this.mat(k) > 0).sort((a, b) => this.mat(b) - this.mat(a)); },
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
    st.mats.ore -= c.ore; for (let n = c.mon; n > 0; n--) { const k = this.monMats()[0]; st.mats[k]--; }
    Game.S.gold -= c.gold;
    st.enh[id] = this.enhOf(id) + 1;
    if (!st.enhancedKinds.includes(id)) st.enhancedKinds.push(id);
    return true;
  },
  invested(id) { let ore = 0, mon = 0; for (let t = 1; t <= this.enhOf(id); t++) { const c = DATA.enh.cost(t); ore += c.ore; mon += c.mon; } return { ore, mon }; },
  canDismantle() { return this.is('godsmith') && !!this.eff('dismantle'); },
  dismantleYield(id, lastCopy) {
    const inv = lastCopy ? this.invested(id) : { ore: 0, mon: 0 };
    return { ore: Math.floor(inv.ore * DATA.enh.refund) + (DATA.items[id].price >= 100 ? 1 : 0), mon: Math.floor(inv.mon * DATA.enh.refund), resetEnh: lastCopy && this.enhOf(id) > 0 };
  },
  copies(id) { return Game.S.inv.filter(e => e.id === id).length + Object.values(Game.S.eq).filter(v => v === id).length; },
  dismantle(id) { // バッグの そうび（そうび中は 不可）
    if (!this.canDismantle() || !Game.S.inv.some(e => e.id === id) || !['weapon', 'armor'].includes(DATA.items[id].kind)) return null;
    const y = this.dismantleYield(id, this.copies(id) === 1);
    Bag.remove(id); this.addMat('ore', y.ore); if (y.mon) this.addMat(this.bestMonMatFor(), y.mon);
    if (y.resetEnh) delete this.st().enh[id];
    return y;
  },
  bestMonMatFor() { return this.monMats()[0] || 'slimeC'; },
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
    const out = [], own = Object.keys(DATA.materials).find(k => DATA.materials[k].from === monId);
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
    return c;
  },
};
