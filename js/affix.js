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

const Affix = {
  // ---- データ・テンプレート
  slotOf(id) { const k = id && DATA.items[id] && DATA.items[id].kind; return k === 'weapon' || k === 'armor' ? k : null; },
  pick(mat, id) { const r = DATA.affixRecipes[mat], sl = this.slotOf(id); if (!r || !sl) return null; const [e, t] = r[sl]; return { e, t: t || 0, m: mat }; },
  value(a) { const d = DATA.affixEffects[a.e]; return d.tiers ? d.tiers[a.t - 1] : d.v; },
  fmtV(a) { const d = DATA.affixEffects[a.e], v = this.value(a); return d.unit === 'mul' ? String(v) : Math.round(v * 100) + (d.unit === 'pt' ? 'ポイント' : '%'); },
  tpl(s, a, extra = {}) { const d = DATA.affixEffects[a.e], o = Object.assign({ name: d.name, tier: DATA.affixText.roman[a.t] || '', v: this.fmtV(a) }, extra);
    return s.replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m)); },
  label(a) { return a ? this.tpl(DATA.affixText.label, a) : DATA.affixText.none; },
  desc(a) { return a ? this.tpl(DATA.affixEffects[a.e].desc, a) : ''; },
  appraise(a) { return a ? this.tpl(DATA.affixText.appraise, a, { label: this.label(a), desc: this.desc(a) }) : DATA.affixText.none; },
  resultLines(id, a) { return DATA.affixText.result.map(s => this.tpl(s, a, { item: Cheat.itemName(id), label: this.label(a), desc: this.desc(a) })); },
  // ---- 状態
  of(id, s = Game.S) { const c = s && s.cheat; return (c && c.affix && id && c.affix[id]) || null; },
  canUnlock() { return Cheat.is('godsmith') && Game.S.cheat.stage >= DATA.affixUnlockStage; },
  unlocked(s = Game.S) { const c = s && s.cheat; return !!(c && c.id === 'godsmith' && c.unlockFlags && c.unlockFlags.affix); },
  unlock() { if (!this.canUnlock() || this.unlocked()) return false; Game.S.cheat.unlockFlags.affix = true; return true; }, // 1回だけ
  // そうび中の ぶき・ぼうぐの 効果（そうびの 種類と 効果の 対象が あう ものだけ）
  equipped(s = Game.S) {
    const out = []; if (!s || !s.cheat || !s.eq) return out;
    for (const sl of ['weapon', 'armor']) { const id = s.eq[sl], a = this.of(id, s); if (a && this.slotOf(id) === sl && DATA.affixEffects[a.e]) out.push(a); }
    return out;
  },
  has(e, s = Game.S) { return this.equipped(s).some(a => a.e === e); },
  sum(e, s = Game.S) { return this.equipped(s).filter(a => a.e === e).reduce((x, a) => x + this.value(a), 0); },
  // ---- 付与（成功率 100%・装備ロストなし・強化値は そのまま）
  check(id, mat) {
    if (!this.unlocked()) return 'locked';
    const r = DATA.affixRecipes[mat], a = this.pick(mat, id); if (!r || !a) return 'slot';
    if (!Cheat.copies(id)) return 'slot';
    const cur = this.of(id); if (cur && cur.e === a.e && cur.t === a.t) return 'same'; // 同じ 効果の 重ねがけ・二重払いを ふせぐ
    if (Cheat.mat(mat) < r.need) return 'mats';
    if (Game.S.gold < r.gold) return 'gold';
    return 'ok';
  },
  // 原子性: 検証が すべて とおった あとで、素材・ゴールド・効果を 同期で まとめて 反映（途中で 例外が でたら もとに もどす）
  apply(id, mat) {
    const why = this.check(id, mat); if (why !== 'ok') return { ok: false, why };
    const S = Game.S, c = S.cheat, r = DATA.affixRecipes[mat], a = this.pick(mat, id);
    const snap = { m: c.mats[mat], g: S.gold, prev: c.affix[id] };
    try {
      c.mats[mat] -= r.need; S.gold -= r.gold; c.affix[id] = a;
      if (c.mats[mat] < 0 || S.gold < 0) throw new Error('affix: negative');
    } catch (e) { c.mats[mat] = snap.m; S.gold = snap.g; if (snap.prev) c.affix[id] = snap.prev; else delete c.affix[id]; console.warn(e); return { ok: false, why: 'error' }; }
    return { ok: true, a, prev: snap.prev || null };
  },
  // 結果プレビュー用: 一時的に 効果を さしかえて 能力を はかる（同期・かならず もとに もどす）
  withAffix(id, a, fn) {
    const c = Game.S.cheat, had = Object.prototype.hasOwnProperty.call(c.affix, id), prev = c.affix[id];
    try { if (a) c.affix[id] = a; else delete c.affix[id]; return fn(); } finally { if (had) c.affix[id] = prev; else delete c.affix[id]; }
  },
  STAT: { might: ['こうげき', () => P.atk()], defUp: ['ぼうぎょ', () => P.def()], agiUp: ['すばやさ', () => P.agi()], magUp: ['まりょく', () => P.mag()], hpUp: ['さいだいHP', () => P.maxhp()],
    critUp: ['かいしん', () => Math.round(P.critRate() * 100) + '%'], evadeUp: ['かいひ', () => Math.round(P.evadeRate() * 100) + '%'] },
  previewStat(id, a) {
    const st = this.STAT[a.e] || (this.of(id) && this.STAT[this.of(id).e]); if (!st) return '';
    if (!Cheat.isEquipped(id)) return '（そうびすると はつどう）';
    const b = this.withAffix(id, this.of(id), st[1]), n = this.withAffix(id, a, st[1]);
    return st[0] + ' ' + b + '→' + n;
  },
  // ---- なまえ（表示だけ）
  nameOf(id, s = Game.S) { const c = s && s.cheat, n = c && c.eqNames && c.eqNames[id]; return typeof n === 'string' && n ? n : null; },
  setName(id, name) { const c = Game.S.cheat; if (!this.slotOf(id)) return false; const n = [...String(name || '')].slice(0, DATA.affixNameMax).join(''); if (n) c.eqNames[id] = n; else delete c.eqNames[id]; return true; },
  // ---- セーブの 補正（セーブ形式 v5 の まま 追加フィールド。旧セーブは 空から）
  normalize(c) {
    const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    c.affix = obj(c.affix);
    for (const id in c.affix) {
      const a = c.affix[id], sl = this.slotOf(id), r = a && DATA.affixRecipes[a.m], p = r && sl && r[sl];
      if (!p || p[0] !== a.e || (p[1] || 0) !== (a.t | 0)) delete c.affix[id]; else c.affix[id] = { e: a.e, t: p[1] || 0, m: a.m };
    }
    c.eqNames = obj(c.eqNames);
    for (const id in c.eqNames) { const n = c.eqNames[id]; if (!this.slotOf(id) || typeof n !== 'string' || !n) delete c.eqNames[id]; else c.eqNames[id] = [...n].slice(0, DATA.affixNameMax).join(''); }
    c.unlockFlags = obj(c.unlockFlags); if (c.unlockFlags.affix !== undefined) c.unlockFlags.affix = !!c.unlockFlags.affix;
    return c;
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
  // つけられる そうび: そうび中 → もちもの の じゅん（IDごと 1つ）
  candidates() { const S = Game.S, ids = []; for (const id of [S.eq.weapon, S.eq.armor, ...S.inv.map(e => e.id)]) if (Affix.slotOf(id) && !ids.includes(id)) ids.push(id); return ids; },
  pickEquip(title) {
    const list = this.candidates(); let cur = 0;
    const dp = panel(() => { drawWin(0, 100, W, 44); const id = list[cur]; if (!id) return; const a = Affix.of(id);
      drawText((Affix.slotOf(id) === 'weapon' ? 'ぶき' : 'ぼうぐ') + (Cheat.isEquipped(id) ? '（そうびちゅう）' : ''), 8, 106, 2);
      drawText(Affix.label(a), 8, 118); if (a) drawText(Affix.desc(a), 8, 130, 2); });
    return menu({ items: list.map(id => ({ label: Cheat.itemName(id), right: (Affix.of(id) ? '◆' : '') + (Cheat.isEquipped(id) ? 'E' : '') })), x: 0, y: 0, w: W, maxRows: 6, title, onMove: k => { cur = k; } })
      .then(i => { UI.remove(dp); return i < 0 ? null : list[i]; });
  },
  async service(G) {
    for (;;) {
      if (!this.candidates().length) { await G.say(['ガルド「まずは そうびを', 'もってきてくれ。」']); return; }
      const id = await this.pickEquip('どれに つける？'); if (!id) return;
      await this.pickMat(G, id);
    }
  },
  async pickMat(G, id) {
    const ks = DATA.affixOrder; let sel = 0;
    for (;;) {
      let cur = sel;
      const dp = panel(() => { drawWin(0, 96, W, 48); const m = ks[cur], r = DATA.affixRecipes[m], a = Affix.pick(m, id); if (!a) return;
        drawText(Affix.label(a), 8, 102); const g = Game.S.gold + 'G'; drawText(g, 152 - textW(g), 102, 2);
        drawText(Affix.desc(a), 8, 114, 2); drawText(`ひつよう ${r.need}こ ${r.gold}G`, 8, 126); });
      const i = await menu({ items: ks.map(m => ({ label: DATA.materials[m].name, right: Cheat.mat(m) + '/' + DATA.affixRecipes[m].need, disabled: Cheat.mat(m) < DATA.affixRecipes[m].need })),
        x: 0, y: 0, w: W, maxRows: 6, title: Cheat.itemName(id), sel, allowDisabled: true, onMove: k => { cur = k; } });
      UI.remove(dp);
      if (i < 0) return; sel = i;
      const m = ks[i], why = Affix.check(id, m);
      if (why !== 'ok') { Audio8.sfx('bump'); await G.say([{ mats: 'そざいが たりない。', gold: 'ゴールドが たりない。', same: 'もう その こうかが ついている。' }[why] || 'いまは つけられない。']); continue; }
      if (await this.preview(G, id, m)) return;
    }
  },
  // 結果プレビュー → 確認 →（きしょうな そざいは もう1回 確認）→ 付与 → 結果 → 命名（任意・入力なしで おわれる）
  async preview(G, id, m) {
    const r = DATA.affixRecipes[m], a = Affix.pick(m, id), cur = Affix.of(id), stat = Affix.previewStat(id, a);
    const pp = panel(() => {
      drawWin(0, 0, W, 94);
      drawText('プレビュー', 8, 4); drawText('せいこう100%', 152 - textW('せいこう100%'), 4, 2);
      drawText(Cheat.itemName(id), 8, 15);
      drawText('いま：' + Affix.label(cur), 8, 26, cur ? 3 : 2);
      drawText('あと：' + Affix.label(a), 8, 37);
      drawText(Affix.desc(a), 8, 48, 2);
      if (stat) drawText(stat, 8, 59);
      drawText(`ひつよう：${DATA.materials[m].name}×${r.need} ${r.gold}G`, 8, 70);
      drawText('そうび・きょうかちは のこる', 8, 81, 2);
    });
    if (cur) await G.say(['（いまの こうかは', 'うわがき される）']);
    await G.say(this.askLines(Affix.label(a) + 'を', 'つけますか？'), { keep: true });
    if (await G.choose(['はい', 'いいえ'], { x: 112, y: 100 }) !== 0) { UI.remove(pp); return false; }
    if (r.rare) {
      await G.say(['きしょうな そざいです。'].concat(this.askLines(DATA.materials[m].name + 'を', 'つかいますか？')), { keep: true });
      if (await G.choose(['はい', 'いいえ'], { x: 112, y: 100 }) !== 0) { UI.remove(pp); return false; }
    }
    const res = Affix.apply(id, m);
    UI.remove(pp);
    if (!res.ok) { Audio8.sfx('bump'); await G.say(['いまは つけられない。']); return false; }
    G.sfx('level');
    await G.say(Affix.resultLines(id, a));
    await this.nameFlow(G, id, true);
    return true;
  },
  // はい／いいえ の 選択窓（x=112）に 文字が かからないよう、1行に 入らない ときは 「〜を」「〜ますか？」の 2行に 分ける
  ASK_MAX_X: 112 - 8 - 2,
  askLines(head, tail) { const one = head + ' ' + tail; return textW(one) <= this.ASK_MAX_X ? [one] : [head, tail]; },
  async nameFlow(G, id, ask) {
    if (ask) {
      await G.say(['そうびに なまえを つけますか？', '（つけなくても よい）'], { keep: true });
      if (await G.choose(['つける', 'つけない']) !== 0) return;
    }
    const n = await NameEntry.input({ title: 'そうびの なまえ（' + DATA.affixNameMax + 'もじまで）', max: DATA.affixNameMax, init: Affix.nameOf(id) || '' });
    if (!n) { await G.say(['なまえは そのままに した。']); return; }
    Affix.setName(id, n); Audio8.sfx('ok'); await G.say([`「${Cheat.itemName(id)}」に なった！`]);
  },
  async rename(G) {
    if (!this.candidates().length) { await G.say(['ガルド「まずは そうびを', 'もってきてくれ。」']); return; }
    const id = await this.pickEquip('なまえを つける'); if (!id) return;
    const c = await menu({ items: ['なまえを かえる', { label: 'もとに もどす', disabled: !Affix.nameOf(id) }, 'やめる'], x: 40, y: 40, w: 112 });
    if (c === 0) await this.nameFlow(G, id, false);
    if (c === 1) { Affix.setName(id, ''); Audio8.sfx('ok'); await G.say([`「${Cheat.itemName(id)}」に もどした。`]); }
  },
};
