// ===== せんとう（ドラクエ風コマンドバトル・1たい1） =====
'use strict';
const Battle = {
  B: null,
  CMDS: ['たたかう', 'じゅもん', 'ぼうぎょ', 'どうぐ', 'にげる'],
  async start(id, opts = {}) {
    const m = DATA.monsters[id];
    const prevMode = Game.mode;
    Audio8.play(null); Audio8.sfx('encounter');
    await fadeOut();
    this.B = { id, m, hp: m.hp, log: [], typing: null, eshake: 0, eshakeMax: 0, sink: 0, guard: false, shake: 0, spr: SPR['mon_' + m.spr] || SPR['mon_' + id], over: false, noRun: !!opts.noRun, event: !!opts.event, buff: 0 };
    Game.S.battles = (Game.S.battles || 0) + 1;
    Game.mode = 'battle';
    Audio8.play(m.boss ? 'boss' : 'battle');
    await fadeIn();
    let result;
    try { result = await this.loop(); } catch (e) { console.error(e); result = 'run'; }
    UI.stack = [];
    if (result === 'lose' && opts.event) { await this.eventLose(prevMode); return 'lose'; } // イベント戦闘: 全滅処理なし（HP・MP は イベント側で 回復）
    if (result === 'lose') { await this.defeat(); return 'lose'; }
    await fadeOut();
    Game.mode = prevMode === 'battle' ? 'field' : prevMode; this.B = null; Game.noEnc = 4;
    if (result === 'fled') result = 'run';
    Audio8.play(Game.map.bgm);
    await fadeIn();
    return result;
  },
  async log(text, waitF = 22) {
    const B = this.B;
    for (const line of wrapText(fmt(text), 144)) {
      B.log.push(line); if (B.log.length > 3) B.log.shift();
      (B.hist || (B.hist = [])).push(line); if (B.hist.length > 60) B.hist.shift(); // テスト・デバッグ用の 履歴
      B.typing = { n: 0, len: [...line].length };
      while (B.typing.n < B.typing.len) { B.typing.n += TURBO ? 99 : 2; if (Input.take() === 'A') B.typing.n = B.typing.len; await wait(1); }
      B.typing = null;
    }
    for (let i = 0; i < waitF && !TURBO; i++) { if (Input.take() === 'A') break; await wait(1); }
  },
  clearLog() { this.B.log = []; },
  async command() {
    const B = this.B;
    for (;;) {
      this.clearLog();
      // 160x144: コマンド 5つ（左 72px・8px間隔）／ 敵の名前（右 88px・全角9文字まで 1行）
      const nameP = panel(() => { drawWin(72, 96, 88, 48); const nm = [...B.m.name]; drawText(nm.slice(0, 9).join(''), 78, 104); if (nm.length > 9) drawText(nm.slice(9).join(''), 78, 116); drawText('HP ' + (B.hp > B.m.hp / 2 ? 'げんき' : B.hp > B.m.hp / 5 ? 'よわっている' : 'ひんし'), 78, 130, 2); });
      const c = await menu({ items: Battle.CMDS, x: 0, y: 96, w: 72, h: 48, cols: 1, rowH: 8, padTop: 4, sel: B.lastCmd || 0, cancel: false });
      UI.remove(nameP);
      B.lastCmd = c;
      if (c === 0) return { type: 'attack' };
      if (c === 2) return { type: 'defend' };
      if (c === 4) return { type: 'run' };
      if (c === 1) {
        // じゅもん ＋ 捕食技（◆つき）を 1つの リストで（160x144 に おさまるよう 5行で スクロール）
        const list = P.spells().filter(k => DATA.spells[k].battle).map(k => ({ kind: 'spell', id: k, d: DATA.spells[k] }))
          .concat(Cheat.battleSkills().map(k => ({ kind: 'skill', id: k, d: DATA.predSkills[k] })));
        if (!list.length) { await this.log('まだ じゅもんを おぼえていない。', 30); continue; }
        const rows = Math.min(5, list.length), hh = rows * 10 + 12;
        const i = await menu({ items: list.map(o => ({ label: (o.kind === 'skill' ? '◆' : '') + o.d.name, right: String(o.d.mp), disabled: Game.S.mp < o.d.mp })), x: 40, y: Math.min(84, 144 - hh), w: 120, rowH: 10, maxRows: 5, allowDisabled: true });
        if (i < 0) continue;
        const o = list[i];
        if (Game.S.mp < o.d.mp) { await this.log('MPが たりない！', 30); continue; }
        if (o.kind === 'skill' && o.d.type === 'endure' && (B.endure || B.endureUsed)) { await this.log('その わざは この せんとうでは もう つかえない。', 30); continue; }
        return { type: o.kind, id: o.id };
      }
      if (c === 3) {
        const list = invItems(it => it.kind === 'use' || it.kind === 'key');
        if (!list.length) { await this.log('なにも もっていない。', 30); continue; }
        const i = await menu({ items: list.map(o => itemLabel(o.e)), x: 48, y: 84, w: 112, rowH: 10, maxRows: 5 });
        if (i < 0) continue;
        const it = DATA.items[list[i].e.id];
        if (it.kind !== 'use' || it.battle === false) { await this.log('それは いま つかえない。', 30); continue; }
        return { type: 'item', id: list[i].e.id };
      }
    }
  },
  // 新物理式（chapter1_balance_design v1・#stxw5g 採用）: max(1, floor(ATK²/(ATK+DEF)×R))、R=0.7〜0.9。最低1ダメージ保証
  dmgPhys(atk, def) {
    atk = Math.max(1, atk); def = Math.max(0, def);
    return Math.max(1, Math.floor(atk * atk / (atk + def) * (0.7 + rnd() * 0.2)));
  },
  // 会心: 防御を むしして ATK×(0.9〜1.1)
  dmgCrit(atk, mul = 1) { return Math.max(1, Math.floor(Math.max(1, atk) * (0.9 + rnd() * 0.2) * mul)); },
  patk() { return Math.floor(P.atk() * (this.B && this.B.buff > 0 ? (this.B.buffMul || 1) : 1)); },
  // 敵の ぼうぎょ（物理）: ぼうぎょ中 ×2・特殊効果 防御破壊（3ターン 20%ダウン）・貫通（20%むし）。効果が なければ 従来と おなじ 値
  edef() {
    const B = this.B; let d = B.m.def * (B.guard ? 2 : 1);
    if (B.defBreak > 0) d *= 1 - DATA.affixEffects.armorBreak.down;
    const pi = Affix.sum('pierce'); if (pi > 0) d *= 1 - pi;
    return d;
  },
  // たたかう の 1ヒット（mul=双撃などの 倍率）。会心・防御計算は 従来どおり。強打は つうじょうこうげきの ダメージに かける
  // noCrit: 追撃の 追加打（契約 #jobocf: 独立会心なし・再帰なし・追加効果なし）
  async normalHit(mul = 1, noCrit = false) {
    const B = this.B; let d;
    if (!noCrit && rnd() < P.critRate()) { Audio8.sfx('crit'); await this.log('かいしんの いちげき！', 6); d = this.dmgCrit(this.patk()); }
    else d = this.dmgPhys(this.patk(), this.edef());
    const pw = Affix.sum('power'); if (mul !== 1 || pw > 0) d = Math.max(1, Math.floor(d * mul * (1 + pw)));
    if (d <= 0) { await this.log(`ミス！ ${B.m.name}に ダメージを あたえられない！`); return; }
    await this.hitEnemy(d);
    await this.log(`${B.m.name}に ${d}ポイントの ダメージ！`);
  },
  // 武器の 特殊効果（たたかう 1回に 1度だけ）。追撃の ヒットからは ここを よばない＝追加攻撃が 追加攻撃を よぶ 再帰は おきない
  async weaponAfter() {
    const B = this.B, E = DATA.affixEffects;
    // 毒撃: 1行動1抽選。既存の 免疫（poisonImmune）が 優先・耐性（poisonResist）は 最終確率を 半減。第1章の まものには どちらも 未設定（新規免疫は 追加しない）
    const pp = B.m.poisonImmune ? 0 : Affix.sum('poisonHit') * (B.m.poisonResist ? 0.5 : 1);
    if (B.hp > 0 && Affix.has('poisonHit') && !B.epoison && pp > 0 && rnd() < pp) { B.epoison = true; Audio8.sfx('poison'); await this.log(`${B.m.name}は どくに おかされた！`); }
    if (B.hp > 0 && Affix.has('armorBreak') && rnd() < E.armorBreak.v) { B.defBreak = E.armorBreak.turns; B.defBreakNew = true; await this.log(`${B.m.name}の ぼうぎょが さがった！`, 8); }
    if (B.hp > 0 && Affix.has('magicBlade') && Math.floor(P.mag() * Affix.sum('magicBlade')) > 0) { const d = Math.floor(P.mag() * Affix.sum('magicBlade')); Audio8.sfx('magic'); await this.log('まほうけんが はつどう！', 6); await this.hitEnemy(d); await this.log(`${B.m.name}に ${d}ポイントの ダメージ！`); }
    if (B.hp > 0 && Affix.has('pursuit') && rnd() < Affix.sum('pursuit')) { B.pursuits = (B.pursuits || 0) + 1; await this.log('ついげき！', 6); await this.normalHit(1, true); }
  },
  async hitEnemy(d) {
    const B = this.B; B.hp = Math.max(0, B.hp - d); Audio8.sfx('hit'); B.eshake = 12; B.eshakeMax = Math.max(B.eshakeMax || 0, 12); await wait(14);
  },
  // 被ダメージ: てっぺき（けいげん 最大40%）→ ふしのしゅうねん（1せんとう1かい HP1で たえる）。実際の ダメージを かえす
  async hurtPlayer(d) {
    const S = Game.S, B = this.B;
    if (B.wall > 0 && d > 0) d = Math.max(1, d - Math.floor(d * Math.min(DATA.cheatCaps.reduceMax, B.wallRate || 0)));
    if (d >= S.hp && B.endure && !B.endureUsed) { d = S.hp - 1; B.endure = false; B.endureUsed = true; B.endured = true; }
    S.hp = Math.max(0, S.hp - d); Audio8.sfx('hurt'); B.shake = 12; await wait(14);
    return d;
  },
  async hurtLog(d) {
    d = await this.hurtPlayer(d); await this.log(`{name}は ${d}ポイントの ダメージを うけた！`);
    if (this.B.endured) { this.B.endured = false; await this.log('{name}は ふしのしゅうねんで ふみとどまった！'); }
  },
  // 捕食者強化 v1.0 第4節: 1行動ぶんの 実ダメージ（敵HPの 実際の 減少量・オーバーキル除外）から 1回だけ HP吸収。
  // 複数ヒットは 合計して 1回・どく（持続）と 吸収由来の 追加効果は 対象外。きゅうけつ（15%）と あわせて 共通上限15%。イベント戦（人間）では 発動しない
  async playerAct(cmd) {
    const B = this.B, S = Game.S, hp0 = B.hp;
    await this.playerAct0(cmd);
    const dealt = hp0 - B.hp;
    if (!(dealt > 0) || B.event || B.m.human) return;
    // 捕食者の 吸収率 pr ＋ 特殊効果 生命吸収（武器・たたかう のみ）ar を 合算し 共通上限15%で 1回だけ floor（v25-07 契約 #jobocf）
    const sk = cmd.type === 'skill' && DATA.predSkills[cmd.id];
    const pr = Cheat.is('predator') ? Cheat.hpDrainRate(sk && sk.type === 'drain' ? DATA.cheatCaps.drainRate : 0) : 0;
    const ar = cmd.type === 'attack' && Affix.has('drain') ? Math.max(0, Math.min(DATA.cheatCaps.drainRate - pr, Affix.sum('drain'))) : 0;
    const rate = Math.min(DATA.cheatCaps.drainRate, pr + ar), v = Math.floor(dealt * rate + 1e-9), b = S.hp;
    if (v > 0 && S.hp > 0) {
      S.hp = Math.min(P.maxhp(), S.hp + v);
      if (S.hp > b) {
        if (pr > 0) { S.cheat.counters.predHp += Math.min(S.hp - b, Math.floor(dealt * pr + 1e-9)); await this.log(`せいめいを ${S.hp - b} すいとった！`, 8); }
        else await this.log(`HPを ${S.hp - b} すいとった！`, 8);
      }
    }
  },
  async playerAct0(cmd) {
    const B = this.B, S = Game.S;
    if (cmd.type === 'attack') {
      await this.log(`{name}の こうげき！`, 6);
      if (rnd() < 1 / 32) { await this.log(`${B.m.name}は ひらりと みをかわした！`); return; }
      if (Affix.has('twin')) { const tw = DATA.affixEffects.twin; for (let n = 0; n < tw.hits && B.hp > 0; n++) await this.normalHit(tw.v); } // 双撃: 70%×2回
      else await this.normalHit(1);
      await this.weaponAfter();
    } else if (cmd.type === 'spell') {
      const sp = DATA.spells[cmd.id]; S.mp -= sp.mp;
      Audio8.sfx('magic');
      await this.log(`{name}は ${sp.name}を となえた！`, 10);
      if (sp.type === 'heal') { const v = Math.floor(rint(...sp.power) * P.spellMul()), b = S.hp; S.hp = Math.min(P.maxhp(), S.hp + v); Audio8.sfx('heal'); await this.log(`HPが ${S.hp - b} かいふくした！`); }
      else if (sp.type === 'attack') {
        const mul = (B.m.weak && B.m.weak[sp.elem]) || 1;
        const d = Math.max(1, Math.floor(rint(...sp.power) * mul * P.spellMul()));
        await this.hitEnemy(d);
        if (mul > 1) await this.log('こうかは ばつぐんだ！', 6);
        if (mul < 1) await this.log('あまり きいていない……', 6);
        await this.log(`${B.m.name}に ${d}ポイントの ダメージ！`);
      }
    } else if (cmd.type === 'skill') {
      await this.useSkill(cmd.id);
    } else if (cmd.type === 'item') {
      const r = await useItem(cmd.id, true);
      for (const m of r.msgs) await this.log(m, 10);
    }
  },
  // ---- 捕食技
  async useSkill(id) {
    const B = this.B, S = Game.S, k = DATA.predSkills[id], caps = DATA.cheatCaps;
    S.mp -= k.mp; Audio8.sfx('magic');
    await this.log(`{name}の ${k.name}！`, 10);
    const mm = Cheat.masteryMul(id); // 捕食熟練度の 威力倍率（攻撃技の 基礎威力 mul に 1回だけ）
    const phys = mul => { const d = this.dmgPhys(this.patk(), this.edef()); return d > 0 ? Math.max(1, Math.floor(d * mul * mm)) : 0; };
    const hit = async d => { if (d <= 0) { await this.log(`ミス！ ${B.m.name}に ダメージを あたえられない！`); return 0; } const real = Math.min(d, B.hp); await this.hitEnemy(d); await this.log(`${B.m.name}に ${d}ポイントの ダメージ！`); return real; };
    if (k.type === 'heal') {
      const v = Math.floor(P.maxhp() * k.rate + P.mag() * k.magMul), b = S.hp; S.hp = Math.min(P.maxhp(), S.hp + v); Audio8.sfx('heal');
      await this.log(`HPが ${S.hp - b} かいふくした！`);
    } else if (k.type === 'multi') {
      for (let n = 0; n < k.hits && B.hp > 0; n++) await hit(phys(k.mul));
    } else if (k.type === 'drain') {
      const real = await hit(phys(k.mul));
      const v = Math.floor(real * caps.drainRate), b = S.hp; S.hp = Math.min(P.maxhp(), S.hp + v); B.lastDrain = { dealt: real, healed: S.hp - b };
      if (S.hp > b) { Audio8.sfx('heal'); await this.log(`HPを ${S.hp - b} すいとった！`); }
    } else if (k.type === 'poison') {
      await hit(phys(k.mul));
      if (B.hp > 0) { if (B.epoison) await this.log(`${B.m.name}は すでに どくに おかされている。`); else { B.epoison = true; Audio8.sfx('poison'); await this.log(`${B.m.name}は どくに おかされた！`); } }
    } else if (k.type === 'crit') {
      if (rnd() < Math.min(caps.critMax, k.crit)) { Audio8.sfx('crit'); await this.log('かいしんの いちげき！', 6); await hit(this.dmgCrit(this.patk(), k.mul * mm)); }
      else await hit(phys(k.mul));
    } else if (k.type === 'endure') {
      B.endure = true; await this.log('{name}は しゅうねんを まとった！（1かいだけ たえる）');
    } else if (k.type === 'mpdrain') {
      await hit(Math.max(1, rint(...k.power) + Math.floor(P.mag() / 4)));
      const b = S.mp; S.mp = Math.min(P.maxmp(), S.mp + rint(...k.mpGain)); if (S.mp > b) await this.log(`MPが ${S.mp - b} かいふくした！`);
    } else if (k.type === 'wall') {
      B.wall = k.turns; B.wallRate = Math.min(caps.reduceMax, k.reduce); await this.log(`{name}は てっぺきの かまえ！（${k.turns}ターン）`);
    } else if (k.type === 'breath') {
      await hit(Math.max(1, Math.floor(rint(...k.power) * P.spellMul())));
    } else if (k.type === 'charge') { // もうしん: 1.6ばい・はんどう（与えた ダメージの 1わり、HPは 1のこる）
      const real = await hit(phys(k.mul));
      const rc = Math.min(S.hp - 1, Math.floor(real * k.recoil)); if (rc > 0) { S.hp -= rc; Audio8.sfx('hurt'); await this.log(`はんどうで {name}は ${rc}の ダメージ！`); }
    } else if (k.type === 'buff') { // とうそつのさけび: こうげき ばいりつ（重ねがけ なし・ターンを 更新）
      B.buff = k.turns; B.buffMul = k.atkMul; await this.log(`{name}の こうげきりょくが あがった！（${k.turns}ターン）`);
    }
  },
  async enemyAct() {
    const B = this.B, S = Game.S, m = B.m; B.guard = false;
    const act = pickW(m.actions.map(a => [a, a.w]));
    const half = d => (B.defend && d > 0 ? Math.max(1, Math.floor(d / 2)) : d); // ぼうぎょ中は 半分
    const attack = async () => {
      if (rnd() < P.evadeRate()) { await this.log(`{name}は ひらりと みをかわした！`); return; }
      const d = half(this.dmgPhys(m.atk, P.def()));
      if (d <= 0) { await this.log('ミス！ ダメージを うけない！'); return; }
      await this.hurtLog(d);
    };
    if (m.flee && rnd() < m.flee) { await this.log(`${m.name}は にげだした！`, 10); B.fled = true; return; }
    if (act.type === 'attack') { await this.log(`${m.name}の こうげき！`, 6); await attack(); }
    else if (act.type === 'charge') {
      await this.log(`${m.name}は ${act.msg}`, 8);
      if (rnd() < P.evadeRate()) { await this.log(`{name}は ひらりと みをかわした！`); return; }
      await this.hurtLog(half(Math.max(1, Math.floor(this.dmgPhys(m.atk, P.def()) * (act.mul || 1.4)))));
    }
    else if (act.type === 'attack2') { await this.log(`${m.name}は ${act.msg}`, 6); await attack(); if (S.hp > 0) await attack(); }
    else if (act.type === 'spell') { Audio8.sfx('magic'); await this.log(`${m.name}は ${act.name}を となえた！`, 10); await this.hurtLog(half(rint(...act.power))); }
    else if (act.type === 'breath') { await this.log(`${m.name}は ${act.name}を はいた！`, 10); await this.hurtLog(half(rint(...act.power))); }
    else if (act.type === 'poison') {
      await this.log(`${m.name}は ${act.msg}`, 8);
      if (P.acc() === 'poisonguard') await this.log('どくよけのおまもりが {name}を まもった！');
      else if (S.poison) await attack();
      else if (Affix.has('poisonRes') && rnd() < Affix.sum('poisonRes')) await this.log('{name}は どくを ふせいだ！'); // 特殊効果 毒耐性
      else { S.poison = true; Audio8.sfx('poison'); await this.log('{name}は どくに おかされた！'); }
    } else if (act.type === 'guard') { B.guard = true; await this.log(`${m.name}は ${act.msg}`); }
  },
  async loop() {
    const B = this.B, S = Game.S, m = B.m;
    await this.log(`${m.name}が あらわれた！`, 30);
    if (!m.boss && !B.event && rnd() < 0.08) { await this.log(`${m.name}は まだ こちらに きづいていない！`, 20); B.surprise = true; }
    for (;;) {
      const cmd = await this.command();
      this.clearLog();
      if (cmd.type === 'run' && (B.noRun)) { await this.log('この たたかいからは にげられない！', 20); await this.enemyAct(); if (B.fled) return 'fled'; if (S.hp <= 0) return 'lose'; continue; }
      if (cmd.type === 'run') {
        await this.log('{name}は にげだした！', 8);
        const chance = m.boss || B.noRun ? 0 : Math.min(0.95, 0.35 + (P.agi() - m.agi) * 0.04 + (P.acc() === 'speed' ? 0.25 : 0) + (B.surprise ? 1 : 0));
        if (rnd() < chance) { Audio8.sfx('run'); await wait(10); return 'run'; }
        await this.log(m.boss ? 'しかし まわりこまれてしまった！' : 'しかし にげられなかった！', 10);
        await this.enemyAct(); if (B.fled) return 'fled'; if (S.hp <= 0) return 'lose';
      } else if (cmd.type === 'run' && B.noRun) {
        // （ここには こない）
      } else if (cmd.type === 'defend') {
        // ぼうぎょ: すばやさに 関係なく すぐ 身がまえる → この ターンの 敵の ダメージ 半分
        B.defend = true; B.surprise = false;
        await this.log('{name}は みを まもっている！', 10);
        await this.enemyAct(); if (B.fled) return 'fled'; if (S.hp <= 0) return 'lose';
      } else {
        const pFirst = B.surprise || P.agi() * (0.6 + rnd() * 0.4) >= m.agi * (0.6 + rnd() * 0.4);
        B.surprise = false;
        if (pFirst) {
          await this.playerAct(cmd); if (B.hp <= 0) return this.win();
          await this.enemyAct(); if (B.fled) return 'fled'; if (S.hp <= 0) return 'lose';
        } else {
          await this.enemyAct(); if (B.fled) return 'fled'; if (S.hp <= 0) return 'lose';
          await this.playerAct(cmd); if (B.hp <= 0) return this.win();
        }
      }
      // ターンの終わり
      B.defend = false;
      if (B.buff > 0) { B.buff--; if (!B.buff) await this.log('こうげきりょくが もとに もどった。', 10); }
      if (B.wall > 0) { B.wall--; if (!B.wall) await this.log('てっぺきの かまえが とけた。', 10); }
      if (B.defBreakNew) B.defBreakNew = false; // 発動した 行動の ターンは 数えない＝つぎの 3回の 行動機会（更新のみ・重ねがけなし）
      else if (B.defBreak > 0) { B.defBreak--; if (!B.defBreak) await this.log(`${m.name}の ぼうぎょが もとに もどった。`, 10); }
      if (B.epoison && B.hp > 0) { const d = Math.max(1, Math.floor(m.hp * DATA.predSkills.spore.tick)); await this.hitEnemy(d); await this.log(`どくで ${m.name}に ${d}ポイントの ダメージ！`, 10); if (B.hp <= 0) return this.win(); }
      if (S.poison && S.hp > 0) { const d = rint(1, 3); S.hp = Math.max(1, S.hp - d); Audio8.sfx('poison'); await this.log(`どくで {name}は ${d}ポイントの ダメージ！`, 10); }
      if (P.acc() === 'regen' && S.hp > 0 && S.hp < P.maxhp()) { S.hp = Math.min(P.maxhp(), S.hp + 2); }
      if (Affix.has('regen') && S.hp > 0 && S.hp < P.maxhp() && Math.floor(P.maxhp() * Affix.sum('regen')) > 0) { const b = S.hp; S.hp = Math.min(P.maxhp(), S.hp + Math.floor(P.maxhp() * Affix.sum('regen'))); await this.log(`じこさいせいで HPが ${S.hp - b} かいふく`, 8); }
    }
  },
  async win() {
    const B = this.B, S = Game.S, m = B.m;
    Audio8.play(null);
    for (let i = 0; i < 16; i++) { B.sink = i / 16; await wait(2); }
    B.sink = 1; B.over = true;
    Audio8.sfx('win');
    await this.log(`${m.name}を たおした！`, 20);
    // イベント戦闘（v2.4 C06 デク・ノウ・ボウ）: 報酬は イベント側で 全勝時に 一括。たおした かず・捕食・そざい・ドロップは なし
    if (B.event) { await this.waitA(); return 'win'; }
    S.kills++; Cheat.onKill(B.id);
    // 超成長: せんとうの けいけんち だけ ×3（段階20で ×5・重ねがけなし）。ゴールド・ドロップには かけない
    // 戦闘EXP = floor(基礎 × 第1章1.5 × 最終ばいりつ)（最終ばいりつ = max(1, 恩恵, パッシブ, 修練の指輪)・最後に 1回 切りすて）
    const [xm, xsrc] = Cheat.expInfo(), chm = m.ch ? DATA.ch1.expMul : 1, ex = Math.floor(m.exp * chm * xm);
    if (ex) { S.exp += ex; await this.log(`けいけんち ${ex}ポイントを かくとく！`, 16); if (xm > 1) await this.log(Cheat.is('growth') && xsrc === Cheat.def().name ? `（超成長の おんけい ×${xm}）` : `（${xsrc} ×${xm}）`, 10); }
    if (S.story && B.id === 'slime') S.story.slimeKills++;
    let gold = m.gold; if (P.acc() === 'luck') gold = Math.ceil(gold * 1.25);
    if (gold) { G.addGold(gold); await this.log(`${gold}ゴールドを てにいれた！`, 16); }
    if (m.drop) {
      const rate = Math.min(1, m.drop.rate * (P.acc() === 'luck' ? 2 : 1) * P.dropMul());
      if (rnd() < rate) {
        const it = DATA.items[m.drop.item];
        await this.log(`${m.name}は ${it.name}を おとしていった！`, 10);
        if (Bag.add(m.drop.item)) { Audio8.sfx('item'); await this.log(`{name}は ${it.name}を てにいれた！`, 16); if (it.kind === 'acc') await this.log('（そうび → どうぐ で そうびできる）', 16); }
        else await this.log('しかし もちものが いっぱいだ……', 16);
      }
    }
    // 特殊効果 戦闘回復（防具）: 正規の 魔物戦の 勝利時に 1回
    if (Affix.has('winHeal') && !B.m.human && S.hp > 0 && S.hp < P.maxhp() && Math.floor(P.maxhp() * Affix.sum('winHeal')) > 0) { const b = S.hp; S.hp = Math.min(P.maxhp(), S.hp + Math.floor(P.maxhp() * Affix.sum('winHeal'))); Audio8.sfx('heal'); await this.log(`せんとうかいふくで HPが ${S.hp - b} かいふく`, 10); }
    // 神匠: まものの そざい
    for (const k of Cheat.dropMats(B.id)) await this.log(`${DATA.materials[k].name}を てにいれた！`, 10);
    // 捕食者（強化 v1.0）: 1撃破 1判定。成功で 熟練度＋永久吸収＋（未習得なら）わざ／パッシブ
    const pr = Cheat.predate(B.id);
    if (pr && pr.ok) {
      Audio8.sfx('magic'); await this.log(`${m.name}を ほしょくした！`, 10);
      if (pr.first) await this.log('（はじめての ほしょく：かくてい）', 10);
      const SJ = { hp: 'さいだいHP', mp: 'さいだいMP', str: 'ちから', vit: 'みのまもり', agi: 'すばやさ', mag: 'まりょく', luk: 'こううん' };
      if (pr.absorbed) await this.log(Object.entries(pr.absorbed).map(([k, v]) => `${SJ[k]}+${v}`).join('・') + ' えいきゅうに きゅうしゅう！', 12);
      if (pr.capNow) await this.log(`（${m.name}の きゅうしゅうは じょうげん）`, 10);
      if (pr.tierUp) { const sk2 = Cheat.skillFor(pr.b), atk = sk2 && DATA.predAtkTypes.includes(DATA.predSkills[sk2].type); await this.log(`じゅくれんど ${pr.tier}に あがった！` + (atk ? `（${DATA.predSkills[sk2].name} ${Math.round(Cheat.masteryPower(pr.tier) * 100)}%）` : ''), 12); }
      if (pr.passive) { await this.log(`パッシブ「${DATA.predPassives[pr.passive].name}」を えた！`, 20); await this.log('（せんとうEXP×1.5・かさならない）', 16); }
      const sk = pr.skill;
      if (sk) { await this.log(`${DATA.predSkills[sk].name}を おぼえた！`, 20); if (Game.S.cheat.equippedSkills.includes(sk)) await this.log('（じゅもんで ◆わざとして つかえる）', 16); else await this.log('（わくが いっぱい：おんけいで いれかえ）', 16); }
    }
    // 第4節: 勝利時 MP回復（段階20 以降・正規の 魔物戦のみ・1回・最大MPまで）
    { const r = Cheat.mpWinRate(); if (r > 0 && !m.human) { const v = Math.floor(P.maxmp() * r), b = S.mp; S.mp = Math.min(P.maxmp(), S.mp + v); if (S.mp > b) { S.cheat.counters.predMp += S.mp - b; await this.log(`まりょくを ${S.mp - b} とりこんだ！`, 10); } } }
    await this.levelUp();
    await this.waitA();
    return 'win';
  },
  async levelUp() {
    const S = Game.S, L = DATA.levels;
    while (S.lv < P.maxLv() && L[S.lv + 1] && S.exp >= L[S.lv + 1].exp) {
      const a = L[S.lv], b = L[S.lv + 1]; S.lv++;
      Audio8.sfx('level');
      await this.log(`{name}は レベル${S.lv}に あがった！`, 40);
      const st = [['ちから', 'str'], ['みのまもり', 'vit'], ['すばやさ', 'agi'], ['まりょく', 'mag'], ['こううん', 'luk'], ['さいだいHP', 'hp'], ['さいだいMP', 'mp']];
      for (const [nm, k] of st) if (b[k] > a[k]) await this.log(`${nm}が ${b[k] - a[k]} あがった！`, 10);
      S.hp += b.hp - a.hp; S.mp += b.mp - a.mp;
      for (const k in DATA.spells) if (DATA.spells[k].lv === S.lv) { Audio8.sfx('magic'); await this.log(`${DATA.spells[k].name}の じゅもんを おぼえた！`, 30); }
      const pt = Cheat.grantPoints(); if (pt) await this.log(`ふりわけポイント +${pt}（おんけい で ふりわけ）`, 16);
    }
  },
  async waitA() { if (TURBO) return; for (let i = 0; i < 240; i++) { const b = Input.take(); if (b === 'A' || b === 'B') break; await wait(1); } },
  async eventLose(prevMode) {
    Audio8.play(null); Audio8.sfx('die');
    await this.log('{name}は たおれてしまった……', 60);
    await fadeOut(); UI.stack = [];
    Game.mode = prevMode === 'battle' ? 'field' : prevMode; this.B = null; Game.noEnc = 4;
    Audio8.play(Game.map.bgm);
    await fadeIn();
  },
  async defeat() {
    const S = Game.S;
    Audio8.play(null); Audio8.sfx('die');
    await this.log('{name}は ちからつきた……', 60);
    await fadeOut(); await wait(30);
    UI.stack = [];
    Game.mode = 'field'; this.B = null;
    S.hp = P.maxhp(); S.mp = P.maxmp(); S.poison = false; S.gold = Math.floor(S.gold / 2); S.deaths = (S.deaths || 0) + 1;
    const legacy = Game.map && Game.map.legacy;
    if (legacy) { loadMap('town', 4, 11, 'up'); }
    else { const r = respawnPoint(); loadMap(r.map, r.x, r.y, 'down'); }
    saveGame(true);
    await fadeIn();
    if (legacy) {
      await say(['……きがつくと やどやに いた。']);
      await say(['「おきゃくさん だいじょうぶ？', 'むらの ひとが あなたを', 'はこんできたんですよ。」']);
    } else {
      await say(['……きがつくと', 'さいごに やすんだ ばしょに いた。']);
      await say(['（だれかが ここまで', 'はこんでくれた らしい……）']);
    }
    await say(['（もっていた ゴールドが', 'はんぶんに なってしまった……）']);
  },
  draw() {
    const B = this.B, S = Game.S;
    const sx = B.shake > 0 ? ((B.shake & 4) ? 2 : -2) : 0; if (B.shake > 0) B.shake--;
    ctx.save(); ctx.translate(sx, 0);
    fillScreen(0);
    // 背景
    const cave = Game.map && (Game.map.dark || Game.map.cave);
    ctx.fillStyle = PAL[1];
    for (let x = 0; x < W; x += 8) for (let y = 70; y < 96; y += 6) ctx.fillRect(x + (Math.floor(y / 6) % 2) * 4, y, cave ? 3 : 2, 1); // 整数座標（にじみ防止）
    ctx.fillRect(0, 68, W, 1);
    // 敵
    const spr = B.spr;
    if (spr && B.sink < 1) {
      const x = Math.round(80 - spr.width / 2) + (B.eshake > 0 ? ((B.eshake & 4) ? 2 : -2) : 0), base = 94, h = Math.round(spr.height * (1 - B.sink));
      const y = base - spr.height;
      if (h > 0) ctx.drawImage(spr, 0, 0, spr.width, h, x, y + (spr.height - h), spr.width, h);
    }
    if (B.eshake > 0) B.eshake--;
    // ステータス
    drawWin(0, 0, W, 28);
    drawText(S.name, 7, 6); drawText('Lv' + S.lv, 56, 6); if (S.poison) drawText('どく', 120, 6, 2);
    drawText('HP ' + S.hp + '/' + P.maxhp(), 7, 16, S.hp <= P.maxhp() / 4 ? 2 : 3); drawText('MP ' + S.mp + '/' + P.maxmp(), 84, 16);
    // メッセージ
    drawWin(0, 96, W, 48);
    B.log.forEach((ln, i) => { let s = ln; if (B.typing && i === B.log.length - 1) s = [...ln].slice(0, B.typing.n).join(''); drawText(s, 8, 104 + i * 12); });
    ctx.restore();
  },
};
