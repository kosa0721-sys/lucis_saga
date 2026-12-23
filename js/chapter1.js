// ===== 第1章「冒険者への道」: マップ・NPC・イベント・まもの・アイテム・お店・依頼（#stxw5g 暫定値） =====
// 台本: docs/prologue_script.md v1（#mq5a46）/ docs/chapter1_scenario_draft.md v1（#zm44t1）
// 第1章の 台詞・進行は Crosswalk scenario/drafts/chapter1_scenario_v2.0.md v5（#qmr333・編集稿 v2.4）に そろえた（プロローグは 変更なし）
// マップ: docs/chapter1_map_design.md v1（#vl1m1o）… 文字列は js/ch1_maps.js（tools/ch1_maps.py で生成）
// 数値: docs/chapter1_balance_design.md v1（#aqenoy）・docs/growth_system_design.md v2（#fn86tz）＋ #stxw5g の 暫定値
'use strict';

// ---------- 進行（S.story.step） ----------
// 0 転生直後 → 1 モーラン会話 → 2 スライム初勝利 → 3 リリィ救出 → 4 F登録 → 5 初級依頼 達成 → 6 デク・ノウ・ボウ三連戦＋ゼノ（v2.4 C06）
// → 7 洞窟調査 受注 → 8 ホブゴブリン撃破＋痕跡調査 → 9 バルトルへ 報告 → 10 スタンピード防衛中 → 11 防衛成功 → 12 D昇格・章クリア（自由探索）
DATA.ch1 = {
  expMul: 1.5,            // 第1章の 基礎戦闘EXP ×1.5（#stxw5g）
  innPrice: 10,
  // v2.4 C06 ギルドの 三連戦（イベント戦闘）: 各ゴブリン相当。全勝時のみ ゴブリン3体分の EXP と 合計100G を 一括付与
  dnb: { list: ['deku', 'nou', 'bou'], expOf: 'goblin', gold: 100 },
  // デク・ノウ・ボウの スプライト: ユーザー提供の 原画 2枚から 切り出し（tools/gfx_extract.py → js/gfx_approved.js の chars/charSteps/mons の deku・nou・bou）。
  // map: マップ用の キー（SPR.npcd_<キー>）。null に すると スタンピード／クリア後の 配置を 出さない（preview は テスト専用）
  // battle: 戦闘用の キー（SPR.mon_<キー>）
  dnbArt: { map: { deku: 'deku', nou: 'nou', bou: 'bou' }, battle: { deku: 'deku', nou: 'nou', bou: 'bou' }, preview: false },
  // C06 ギルド内の 配置（マス座標）。出口ワープは (8,12)。直前マス (8,11) で 三連戦が 自動開始。
  // 初期: 左側で デクとノウが 同じ行、ボウは デクの真下（y=10 の x=4 は 床。x=2,3,12,13 は 家具で 通れない）。ゼノは 右側。
  // 包囲: 主人公の 左・上・右。戦闘後の ゼノは ノウの右＝ボウの上 (9,10)。点線は 目安で、移動は 直交1マスずつ。
  dnbGuild: {
    trigger: [8, 11],
    exit: [8, 12],
    home: {
      dekuG: [4, 9, 'down', 'deku'],
      nouG: [5, 9, 'down', 'nou'],
      bouG: [4, 10, 'down', 'bou'],
    },
    zenoHome: [12, 9, 'left'],
    ring: {
      dekuG: [7, 11, 'right'], // 左
      nouG: [8, 10, 'down'],   // 上
      bouG: [9, 11, 'left'],   // 右
    },
    zenoNear: [9, 10, 'left'], // ノウの右、ボウの上
    paths: {
      // ノウは東から南。デクは y=10 の 机・椅子（x=2,3）を 西に 避けてから 出口側を東へ。この2本は 重ならない。
      nouG: [[6, 9], [7, 9], [8, 9], [8, 10]],
      dekuG: [[3, 9], [2, 9], [1, 9], [1, 10], [1, 11], [2, 11], [3, 11], [4, 11], [5, 11], [6, 11], [7, 11]],
      // ボウは 2人が 着いてから。ノウ(8,10)・デク(7,11)・主人公(8,11)を 通らない。
      bouG: [[5, 10], [6, 10], [6, 9], [7, 9], [8, 9], [9, 9], [9, 10], [9, 11]],
    },
    back: {
      nouG: [[8, 9], [7, 9], [6, 9], [5, 9]],
      // (4,10)は ボウの 初期位置なので、デクが 先に 抜けてから ボウが 戻る。
      dekuG: [[6, 11], [5, 11], [4, 11], [4, 10], [4, 9]],
      bouG: [[9, 10], [8, 10], [7, 10], [6, 10], [5, 10], [4, 10]],
    },
    zenoGo: [[11, 9], [10, 9], [9, 9], [9, 10]],
    zenoBack: [[9, 9], [10, 9], [11, 9], [12, 9]],
  },
  // 依頼（クエスト固定EXPの 合計 200）: 報酬は 完了フラグと 同時に 1回だけ（再読込・再報告で 二重に もらえない）
  quests: {
    herb:  { name: 'やくそう さいしゅ', need: 3, exp: 30, gold: 40, desc: 'もりで やくそうを 3つ あつめる' },
    slime: { name: 'スライム とうばつ', need: 3, exp: 30, gold: 40, desc: 'スライムを 3たい たおす' },
    cave:  { name: 'わすれのどうくつ ちょうさ', exp: 60, gold: 120, desc: 'どうくつ さいおくの いじょうを しらべる' },
    stamp: { name: 'スタンピード ぼうえい', exp: 80, gold: 200, desc: 'リーフむらを まもりぬく' },
  },
  // スタンピード防衛戦: 通常敵 → ゴブリン群 → ホブゴブリン → ゴブリンリーダー（HP/MP 持ちこし・波の あいだに じゅんび可）
  waves: [
    { name: 'だい1は', list: ['rat', 'bat', 'shroom'] },
    { name: 'だい2は', list: ['goblin', 'goblin', 'goblinE'] },
    { name: 'だい3は', list: ['hob'] },
    { name: 'さいごの なみ', list: ['leader'] },
  ],
};
const ST = () => Game.S.story;
const STEP = () => (Game.S && Game.S.story ? Game.S.story.step : 0);

// ---------- まもの（第1章 12種＋強化個体）: 魔物生成式から 再生成 ----------
// 実効Lv=floor(基準Lv×個体倍率), n=実効Lv-1: HP=12+5n+0.004n² ATK=7+2.8n DEF=2+2n AGI=3+2n MAG=3+1.8n → タイプ・階級補正 → 最後に floor
DATA.monGen = {
  type: { balance: [1, 1, 1, 1, 1], attack: [1, 1.4, 0.8, 1, 0.6], defense: [1.4, 0.85, 1.6, 0.5, 0.6], fast: [0.75, 1.1, 0.65, 1.6, 0.8], magic: [0.75, 0.6, 0.7, 1, 1.6], tough: [1.8, 0.9, 1.2, 0.65, 0.8] },
  rank: { normal: [1, 1, 1], strong: [1.5, 1.15, 1.1], mid: [2.5, 1.3, 1.2], boss: [4, 1.5, 1.3], legend: [6, 1.7, 1.5], myth: [10, 2, 1.8] },
  indiv: { normal: 1, elite: 1.2, mutant: 1.5, rabid: 2, calamity: 3 },
  make(lv, type, rank = 'normal', indiv = 'normal') {
    const L = Math.min(999, Math.floor(lv * this.indiv[indiv])), n = L - 1, t = this.type[type], r = this.rank[rank];
    const b = { hp: 12 + 5 * n + 0.004 * n * n, atk: 7 + 2.8 * n, def: 2 + 2 * n, agi: 3 + 2 * n, mag: 3 + 1.8 * n };
    return { lv: L, hp: Math.floor(b.hp * t[0] * r[0]), atk: Math.floor(b.atk * t[1] * r[1]), def: Math.floor(b.def * t[2] * r[2]), agi: Math.floor(b.agi * t[3]), mag: Math.floor(b.mag * t[4]), mtype: type, rank };
  },
};
(() => {
  const M = DATA.monsters, g = (lv, ty, rk, iv) => DATA.monGen.make(lv, ty, rk, iv);
  // exp/gold は 基礎値（exp は 戦闘時に 第1章×1.5 → 恩恵/指輪の ばいりつ → 最後に 1回 切りすて）
  const set = (id, o) => { M[id] = Object.assign(M[id] || {}, o, { ch: 1 }); };
  set('slime',  Object.assign(g(1, 'balance'), { exp: 4, gold: 3 }));
  set('rat',    Object.assign(g(2, 'attack'), { exp: 5, gold: 4 }));
  set('bat',    Object.assign(g(3, 'fast'), { exp: 6, gold: 5 }));
  set('shroom', Object.assign(g(4, 'balance'), { exp: 8, gold: 7 }));
  set('goblin', Object.assign(g(5, 'balance'), { exp: 10, gold: 10 }));
  set('goblinE', Object.assign(g(5, 'balance', 'normal', 'elite'), { name: '強化ゴブリン', base: 'goblin', exp: 14, gold: 14, spr: 'goblinE', actions: [{ type: 'attack', w: 3 }, { type: 'attack2', w: 1, msg: 'れんぞくで おそいかかった！' }], drop: { item: 'herb', rate: 1 / 4 } }));
  set('boar',   Object.assign(g(7, 'attack', 'strong'), { name: 'ワイルドボア', exp: 22, gold: 18, spr: 'boar', actions: [{ type: 'attack', w: 3 }, { type: 'charge', w: 1, msg: 'もうれつな いきおいで とっしんしてきた！', mul: 1.4 }], drop: { item: 'herb', rate: 1 / 3 } }));
  set('wolf',   Object.assign(g(8, 'fast'), { name: 'ウルフ', exp: 16, gold: 12, spr: 'wolf', actions: [{ type: 'attack', w: 3 }, { type: 'attack2', w: 1, msg: 'すばやく 2かい かみついた！' }], drop: { item: 'antidote', rate: 1 / 5 } }));
  // ミラージュスライム（特殊・希少）: かたくて すばやく、すぐ にげる。経験値が おおい
  set('mirage', { name: 'ミラージュスライム', lv: 8, mtype: 'special', rank: 'rare', hp: 10, atk: 12, def: 60, agi: 44, mag: 10, exp: 80, gold: 8, spr: 'mirage', flee: 0.35, rare: true, actions: [{ type: 'attack', w: 1 }], drop: { item: 'ether', rate: 1 / 2 } });
  // ホブゴブリン（中ボス）: HPは 設計書の 式どおり・ATK は #stxw5g 暫定 34
  set('hob',    Object.assign(g(10, 'attack', 'mid'), { name: 'ホブゴブリン', atk: 34, exp: 70, gold: 80, spr: 'hob', boss: true, actions: [{ type: 'attack', w: 4 }, { type: 'charge', w: 1, msg: 'こんぼうを おおきく ふりかぶった！', mul: 1.5 }, { type: 'guard', w: 1, msg: 'みがまえている！' }] }));
  set('skel',   Object.assign(g(12, 'defense'), { exp: 22, gold: 18 }));
  // デク・ノウ・ボウ（v2.4 C06 イベント戦闘・人間）: 各ゴブリン相当（数値は ゴブリンと 同じ）。報酬は イベント側で 一括（戦闘ごとには 出さない）
  // スプライトは ユーザー提供 原画からの 切り出し（DATA.ch1.dnbArt.battle。ゴブリン等の 流用は しない）
  for (const [id, name] of [['deku', 'デク'], ['nou', 'ノウ'], ['bou', 'ボウ']]) {
    const gb = M.goblin;
    set(id, { name, human: true, event: true, lv: gb.lv, hp: gb.hp, atk: gb.atk, def: gb.def, agi: gb.agi, mag: gb.mag, mtype: gb.mtype, rank: gb.rank, exp: 0, gold: 0, spr: (DATA.ch1.dnbArt.battle || {})[id] || null, actions: [{ type: 'attack', w: 1 }] });
  }
  set('mage',   Object.assign(g(14, 'magic'), { exp: 24, gold: 22, actions: [{ type: 'attack', w: 2 }, { type: 'spell', w: 2, name: 'ファイア', power: [16, 22] }] }));
  // ゴブリンリーダー（ボス）: HPは 式どおり・ATK は #stxw5g 暫定 46
  set('leader', Object.assign(g(15, 'balance', 'boss'), { name: 'ゴブリンリーダー', atk: 46, exp: 200, gold: 200, spr: 'leader', boss: true, actions: [{ type: 'attack', w: 4 }, { type: 'attack2', w: 1, msg: 'おおなたを 2かい ふるった！' }, { type: 'charge', w: 1, msg: 'ゴブリンたちを けしかけた！', mul: 1.3 }] }));
})();

// ---------- アイテム（第1章 追加） ----------
Object.assign(DATA.items, {
  iron_sw: { name: 'てつのつるぎ', kind: 'weapon', price: 220, atk: 11, desc: 'こうげき+11' },
  ring:    { name: '修練の指輪', kind: 'acc', price: 0, acc: 'exp15', nosell: true, desc: 'せんとうEXP×1.5（かさならない）' },
  gcard:   { name: 'ギルドカード', kind: 'key', price: 0, desc: 'ぼうけんしゃの あかし' },
  letter:  { name: '推薦状', kind: 'key', price: 0, desc: 'おうとへの すいせんじょう' },
  bstone:  { name: '黒い魔石', kind: 'key', price: 0, desc: 'まっくろな なぞの ませき' },
});
DATA.items.wing.desc = 'さいごに やすんだ まちへ もどる';
DATA.spells.ret.desc = 'さいごに やすんだ まちへ もどる';
DATA.accEffects.exp15 = 'せんとうEXP×1.5';

// ---------- エンカウント ----------
Object.assign(DATA.encounters, {
  forestW:  { rate: 1 / 16, list: [['slime', 6], ['rat', 4], ['bat', 1]] },
  forestE:  { rate: 1 / 13, list: [['rat', 3], ['bat', 3], ['shroom', 3], ['goblin', 2], ['mirage', 0.4]] },
  forestS:  { rate: 1 / 11, list: [['goblin', 3], ['wolf', 3], ['boar', 2], ['shroom', 1], ['mirage', 0.4]] },
  caveB1:   { rate: 1 / 13, list: [['bat', 3], ['shroom', 3], ['goblin', 4], ['mirage', 0.3]] },
  caveB2:   { rate: 1 / 12, list: [['goblin', 3], ['goblinE', 2], ['skel', 2], ['wolf', 1]] },
  caveB3:   { rate: 1 / 11, list: [['goblinE', 3], ['skel', 3], ['mage', 2]] },
});

// ---------- タイル（第1章 追加） ----------
Object.assign(DATA.tiles, {
  'R': { spr: 'roof', pass: false }, 'H': { spr: 'hwall', pass: false }, 'D': { spr: 'hdoor', pass: true },
  'h': { spr: 'herbspot', pass: false, act: 'herb' }, 'm': { spr: 'orevein', pass: false, act: 'ore' },
  'B': { spr: 'board', pass: false, act: 'board' }, 'l': { spr: 'table', pass: false }, 'Y': { spr: 'anvil', pass: false, act: 'anvil' },
  'u': { spr: 'rug', pass: true }, 'Z': { spr: 'rune', pass: false, act: 'rune' },
  // リーフ村・エルムの 内装に 追加した 家具（すべて 通行不可・見た目は js/gfx_n2.js）
  'E': { spr: 'n2c_fireplace', pass: false }, 'L': { spr: 'n2c_table', pass: false }, 'J': { spr: 'n2c_chair', pass: false },
  'O': { spr: 'n2c_pot', pass: false }, 'Q': { spr: 'n2c_bottle', pass: false }, 'G': { spr: 'n2c_plant', pass: false }, 'K': { spr: 'n2c_cupboard', pass: false },
});

// ---------- マップ ----------
(() => {
  const R = DATA.ch1Rows, D = DATA.ch1Doors.doors, IN = DATA.ch1Doors.inner;
  // 旧ドットクエストの マップ（はじまりのむら 等）は 消さずに のこす（旧テスト・旧セーブの 読みこみ用）。新しい 冒険からは 行かない
  for (const k of ['world', 'town', 'shrine', 'cave1', 'cave2']) if (DATA.maps[k]) DATA.maps[k].legacy = true;
  const pair = (outMap, inMap, name, bgm, extra = {}) => {
    const [ox, oy] = D[outMap][inMap], [ix, iy] = IN[inMap] || IN.elm_house;   // elm_house2 は 専用の 行配列（ch1_maps.py）
    DATA.maps[inMap] = Object.assign({ name, bgm, fill: 'W', safe: true, rows: R[inMap] || R.elm_house, warps: [{ x: ix, y: iy, to: outMap, tx: ox, ty: oy + 1, dir: 'down' }], npcs: [] }, extra);
    (DATA.maps[outMap].warps = DATA.maps[outMap].warps || []).push({ x: ox, y: oy, to: inMap, tx: ix, ty: iy - 1, dir: 'up' });
  };
  DATA.maps.leaf = { name: 'リーフ村', bgm: 'town', fill: 'T', safe: true, rows: R.leaf, buildings: DATA.ch1Buildings.leaf, warps: [
      { x: 11, y: 23, to: 'forest', tx: 5, ty: 1, dir: 'down' }],
    npcs: [
      { id: 'moran', x: 6, y: 6, spr: 'moran', talk: 'moran', show: S => S.story.step < 10 || S.story.step >= 11 },
      // v2.4 C09/C11: デク・ノウ・ボウ（南側入口の 東よこ。通路 x=10〜12・ゼノ(11,20)の 四方・南口ワープを ふさがない）。
      // 防衛中(step10)は 弱音、防衛後(step11〜)は C11 の 会話。三連戦の 勝敗に かかわらず 登場。後ろ向き（dir: 'up'）
      ...[['dekuL', 14, 'deku'], ['nouL', 15, 'nou'], ['bouL', 16, 'bou']].map(([id, x, who]) => ({ id, x, y: 21, spr: (DATA.ch1.dnbArt.map || {})[who] || null, pendingArt: true, dir: 'up', talk: who + 'Leaf', show: S => S.story.step >= 10 && C1.dnbVisible() })),
      { id: 'moranD', x: 13, y: 19, spr: 'moran', talk: 'moranDefense', show: S => S.story.step === 10 },
      { id: 'zenoD', x: 11, y: 20, spr: 'zeno', talk: 'zenoDefense', show: S => S.story.step === 10 },
      { id: 'lily', x: 9, y: 11, spr: 'lily', move: true, talk: 'lilyVillage', show: S => S.story.step >= 3 },
      { id: 'lwoman', x: 15, y: 7, spr: 'villager_female', move: true, talk: 'leafWoman' },
      { id: 'lboy', x: 7, y: 19, spr: 'villager_boy', move: true, talk: 'leafBoy' },
      { id: 'loldman', x: 19, y: 11, spr: 'villager_old_male', talk: 'leafOldman' },
      // 汎用村人 6種（承認済み・docs/common_npc_sprites_v1.md）。防衛（step10）は モーランが 村の者を 家の中へ 避難させるので 出さない。
      // 立ち位置は 道・出入口・井戸の 前（話しかけ マス）を ふさがない 場所。move は ひろい 草地の ±2 マスだけ。
      { id: 'cvMale', x: 13, y: 11, dir: 'right', spr: 'villager_male', talk: 'cvMale', show: S => S.story.step !== 10 },
      { id: 'cvFemale', x: 19, y: 5, dir: 'left', spr: 'villager_female', talk: 'cvFemale', show: S => S.story.step !== 10 },
      { id: 'cvOldMale', x: 2, y: 8, dir: 'right', spr: 'villager_old_male', talk: 'cvOldMale', show: S => S.story.step !== 10 },
      { id: 'cvOldFemale', x: 8, y: 15, dir: 'down', spr: 'villager_old_female', talk: 'cvOldFemale', show: S => S.story.step !== 10 },
      { id: 'cvBoy', x: 3, y: 20, spr: 'villager_boy', move: true, talk: 'cvBoy', show: S => S.story.step !== 10 },
      { id: 'cvGirl', x: 20, y: 19, spr: 'villager_girl', move: true, talk: 'cvGirl', show: S => S.story.step !== 10 },
    ],
    signs: [{ x: 10, y: 21, text: ['「リーフ村」', 'みなみ：リーフの森', '（もりを ぬけると 商業都市エルム）'] }] };
  pair('leaf', 'leaf_home', 'かりずまい', 'town', { restBed: true, npcs: [], signs: [] });
  pair('leaf', 'leaf_elder', 'そんちょうの いえ', 'town', { npcs: [{ id: 'mwife', x: 5, y: 3, spr: 'villager_female', talk: 'moranWife' }] });
  pair('leaf', 'leaf_house', 'みんか', 'town', { npcs: [{ id: 'lman', x: 3, y: 3, spr: 'villager_male', move: true, talk: 'leafMan' }] });
  pair('leaf', 'leaf_shop', 'リーフ村の どうぐや', 'town', { npcs: [{ id: 'lshop', x: 3, y: 2, spr: 'merchant', talk: 'leafShop' }] });

  DATA.maps.forest = { name: 'リーフの森', bgm: 'field', fill: 'T', rows: R.forest,
    encounter: (x, y) => (y >= 23 ? 'forestS' : (x < 16 && y < 18 ? 'forestW' : 'forestE')),
    warps: [
      { x: 5, y: 0, to: 'leaf', tx: 11, ty: 22, dir: 'up' },
      { x: 34, y: 0, to: 'elm', tx: 20, ty: 30, dir: 'up', cond: S => S.story.step >= 3, needMsg: ['（もりの おくから', 'だれかの こえが きこえる……', 'このまま すすむわけには いかない）'] },
    ],
    triggers: [
      { x: 1, y: 6, w: 14, h: 1, event: 'c1_slime', unless: 'c1_slime' },
      { x: 31, y: 16, w: 6, h: 1, event: 'c1_lily', unless: 'c1_lily' },
    ],
    chests: [
      { x: 14, y: 6, flag: 'c1fc1', item: 'herb' }, { x: 37, y: 31, flag: 'c1fc2', item: 'ether' },
      { x: 8, y: 27, flag: 'c1fc3', item: 'leather' }, { x: 20, y: 36, flag: 'c1fc4', gold: 120 },
    ],
    herbs: [[3, 5], [12, 4], [2, 12], [13, 13], [7, 15]],
    npcs: [{ id: 'lilyF', x: 35, y: 20, spr: 'lily', talk: 'lilyForest', unless: 'c1_lily' }] };

  DATA.maps.elm = { name: '商業都市エルム', bgm: 'town', fill: 'T', safe: true, rows: R.elm, buildings: DATA.ch1Buildings.elm,
    warps: [
      { x: 20, y: 31, to: 'forest', tx: 34, ty: 1, dir: 'down' },
      { x: 0, y: 16, to: 'wcave1', tx: 14, ty: 26, dir: 'up', cond: S => S.story.step >= 7, needMsg: ['もんばん「にしは わすれのどうくつ。', 'ギルドの ちょうさいらいが', 'ないと とおせないぞ」'] },
      { x: 39, y: 16, to: null, cond: () => false, needMsg: S => (S.story.step >= 12 ? ['もんばん「グラン街道（だい2しょう）は', 'まだ じゅんびちゅうだ。', 'また こんど きてくれ」'] : ['もんばん「グラン街道は', 'まものが ふえて ふうさちゅうだ」']) },
      { x: 20, y: 0, to: null, cond: () => false, needMsg: ['もんばん「きたの もんは', 'いまは とじている」'] },
    ],
    npcs: [
      { id: 'egate', x: 1, y: 15, spr: 'guard', talk: 'elmGateW' },
      { id: 'eman', x: 23, y: 18, spr: 'townsman_male', move: true, talk: 'elmMan' },
      { id: 'ewoman', x: 15, y: 9, spr: 'townsman_female', move: true, talk: 'elmWoman' },
      { id: 'eboy', x: 25, y: 29, spr: 'townsman_boy', move: true, talk: 'elmBoy', keepOut: [[26, 29], [26, 30]] },
      // 汎用町人 6種（承認済み・docs/common_npc_sprites_v1.md）。広場・建物の まわりの 草地。通路・門・出入口・看板／井戸の 前は あける。
      { id: 'ctMerchant', x: 24, y: 15, dir: 'left', spr: 'townsman_merchant', talk: 'ctMerchant' },
      { id: 'ctMale', x: 27, y: 7, dir: 'right', spr: 'townsman_male', talk: 'ctMale' },
      { id: 'ctFemale', x: 12, y: 8, dir: 'down', spr: 'townsman_female', talk: 'ctFemale' },
      { id: 'ctHousewife', x: 17, y: 27, dir: 'left', spr: 'townsman_housewife', talk: 'ctHousewife' },
      { id: 'ctBoy', x: 27, y: 21, spr: 'townsman_boy', move: true, talk: 'ctBoy' },
      { id: 'ctGirl', x: 12, y: 21, spr: 'townsman_girl', move: true, talk: 'ctGirl' },
    ],
    signs: [{ x: 22, y: 13, text: ['「商業都市エルム」', 'ほくせい：ぼうけんしゃギルド', 'ほくとう：やどや  にし：ぶきや', 'ひがし：ぼうぐや  なんせい：かじや', 'なんとう：どうぐや'] }] };
  pair('elm', 'elm_guild', 'ぼうけんしゃギルド', 'shrine', { npcs: [
    { id: 'elena', x: 8, y: 6, spr: 'elena', talk: 'elena' },
    { id: 'gstaff', x: 8, y: 5, spr: 'man', talk: 'guildStaff', show: S => !S.flags.c1_baltorOpen },
    { id: 'baltor', x: 8, y: 2, spr: 'baltor', talk: 'baltor' },
    { id: 'buyer', x: 13, y: 6, spr: 'merchant', talk: 'buyer' },
    { id: 'zeno', x: DATA.ch1.dnbGuild.zenoHome[0], y: DATA.ch1.dnbGuild.zenoHome[1], dir: DATA.ch1.dnbGuild.zenoHome[2], spr: 'zeno', talk: 'zeno', show: S => S.story.step !== 10 },
    { id: 'gadv', x: 11, y: 10, spr: 'guard', move: true, talk: 'guildAdv' },
    // デク・ノウ・ボウ: ギルド初訪問（step<10）から 室内に いる。防衛（step10〜）は リーフ村側へ 移るので ここでは 出さない。
    ...Object.entries(DATA.ch1.dnbGuild.home).map(([id, [x, y, dir, who]]) => ({
      id, x, y, dir, spr: (DATA.ch1.dnbArt.map || {})[who] || null, talk: 'dnbGuild',
      show: S => S.story.step < 10 && C1.dnbVisible(),
    })),
  ] });
  pair('elm', 'elm_inn', 'エルムの やどや', 'town', { npcs: [{ id: 'innk', x: 3, y: 2, spr: 'man', talk: 'elmInn' }] });
  pair('elm', 'elm_weapon', 'エルムの ぶきや', 'town', { npcs: [{ id: 'wshop', x: 3, y: 2, spr: 'merchant', talk: 'elmWeapon' }] });
  pair('elm', 'elm_armor', 'エルムの ぼうぐや', 'town', { npcs: [{ id: 'ashop', x: 3, y: 2, spr: 'merchant', talk: 'elmArmor' }] });
  pair('elm', 'elm_smith', 'ガルドの かじや', 'town', { npcs: [{ id: 'gard', x: 4, y: 2, spr: 'gard', talk: 'gard' }] });
  pair('elm', 'elm_item', 'エルムの どうぐや', 'town', { npcs: [{ id: 'ishop', x: 3, y: 2, spr: 'merchant', talk: 'elmItem' }] });
  pair('elm', 'elm_house', 'みんか', 'town', { npcs: [{ id: 'eh1', x: 3, y: 2, spr: 'townsman_male', talk: 'elmHouse1' }] });
  pair('elm', 'elm_house2', 'みんか', 'town', { npcs: [{ id: 'eh2', x: 4, y: 3, spr: 'townsman_female', move: true, talk: 'elmHouse2' }] });

  DATA.maps.wcave1 = { name: 'わすれのどうくつ B1', bgm: 'cave', fill: '#', cave: true, rows: R.cave1, encounter: () => 'caveB1',
    warps: [{ x: 14, y: 27, to: 'elm', tx: 1, ty: 16, dir: 'right' }, { x: 3, y: 1, to: 'wcave2', tx: 28, ty: 29, dir: 'up' }],
    chests: [{ x: 25, y: 1, flag: 'c1b1a', item: 'ether' }, { x: 1, y: 25, flag: 'c1b1b', gold: 150 }],
    ores: [[8, 4], [24, 20]], npcs: [] };
  DATA.maps.wcave2 = { name: 'わすれのどうくつ B2', bgm: 'cave', fill: '#', cave: true, rows: R.cave2, encounter: () => 'caveB2',
    warps: [{ x: 28, y: 30, to: 'wcave1', tx: 3, ty: 2, dir: 'down' }, { x: 3, y: 1, to: 'wcave3', tx: 12, ty: 21, dir: 'up' }],
    chests: [{ x: 29, y: 1, flag: 'c1b2a', item: 'iron_sw' }, { x: 1, y: 29, flag: 'c1b2b', item: 'chain' }, { x: 17, y: 1, flag: 'c1b2c', item: 'herb' }],
    springs: [{ x: 15, y: 15 }], npcs: [] };
  DATA.maps.wcave3 = { name: 'わすれのどうくつ B3', bgm: 'cave', fill: '#', cave: true, dark: false, rows: R.cave3, encounter: (x, y) => (y >= 9 ? 'caveB3' : null),
    warps: [{ x: 12, y: 22, to: 'wcave2', tx: 3, ty: 2, dir: 'down' }],
    chests: [{ x: 2, y: 9, flag: 'c1b3a', item: 'ether' }, { x: 21, y: 9, flag: 'c1b3b', gold: 200 }],
    triggers: [{ x: 11, y: 8, w: 3, h: 1, event: 'c1_hob', unless: 'c1_hob' }],
    npcs: [{ id: 'hobN', x: 12, y: 4, spr: 'hobmap', talk: 'hobNpc', unless: 'c1_hob' }] };
})();

// ---------- お店 ----------
Object.assign(DATA.shops, {
  leaf:   { greet: 'いらっしゃい！ リーフ村の どうぐやだよ。', items: ['herb', 'antidote', 'wing'] },
  elmItem:{ greet: 'エルムの どうぐやへ ようこそ！', items: ['herb', 'antidote', 'ether', 'wing'] },
  elmWeapon: { greet: 'ぶきなら まかせな！', items: ['club', 'bronze', 'iron_sw', 'steel'] },
  elmArmor:  { greet: 'みを まもる そなえは だいじだよ。', items: ['cloth', 'leather', 'chain', 'iron'] },
});

// ---------- 小さな 共通処理 ----------
// 第1章 章末イベントCG（承認原画 chapter1_ending_approved.png → プロローグCGと同じ規則で 320x288・緑4階調）
DATA.ch1EndScene = { id: 'c1_end', img: 'assets/scenes/chapter1_ending_320.png?v=21', script: ['（さて……次は', 'どんな冒険が待っているんだろうな）'] };

const C1 = {
  step(n) { const s = ST(); if (s.step < n) s.step = n; for (let i = 1; i <= s.step; i++) Game.S.flags['c1s' + i] = true; },
  // 依頼の 報酬: 完了フラグと 報酬を 1度に 書いて すぐ 保存（二重取得の 防止）
  async reward(id) {
    const q = DATA.ch1.quests[id], s = ST();
    if (s.got[id]) return false;
    s.got[id] = true; s.q[id] = 2; G.addGold(q.gold); Game.S.questExp = (Game.S.questExp || 0) + q.exp;
    Game.S.exp += q.exp; G.saveAuto(); G.sfx('fanfare');
    await G.say([`いらい「${q.name}」 たっせい！`, `ほうしゅう ${q.gold}ゴールドと`, `けいけんち ${q.exp}を てにいれた！`]);
    await G.levelUpField();
    return true;
  },
  // デク・ノウ・ボウの マップ配置を 出すか（マップ用スプライトが ある とき。preview は 検証専用）
  dnbVisible() { const a = DATA.ch1.dnbArt; return !!(a.map || a.preview); },
  // 出口直前で 三連戦を 始めるか。セーブ項目は 増やさない（step5 かつ c1_dnb 未了）。
  dnbLock: false, dnbCommit: false,
  _dnbRun: false,
  dnbReady() {
    if (this._dnbRun || this.dnbLock) return false;
    const t = DATA.ch1.dnbGuild.trigger, S = Game.S;
    return Game.mapId === 'elm_guild' && Game.p && Game.p.x === t[0] && Game.p.y === t[1] && STEP() === 5 && (!(S && S.flags && S.flags.c1_dnb) || this.dnbMid());
  },
  // v25-07 R1: 戦闘結果・報酬・回復を 中間保存した 状態（story.dnb.mid）。step6 は まだ 立てない。ロード時は 戦闘・報酬を くりかえさず 事後台詞の 先頭から 再開
  dnbMid() { const d = Game.S && Game.S.story && Game.S.story.dnb, f = Game.S && Game.S.flags; return !!(d && d.mid && f && f.c1_dnb); },
  count(id) { const s = ST(); if (id === 'herb') return s.herbPicked - (s.qBase.herb || 0); if (id === 'slime') return s.slimeKills - (s.qBase.slime || 0); return 0; },
};

// ---------- 会話 ----------
Object.assign(DATA.talks, {
  // ===== リーフ村 =====
  async moran(G) {
    const st = STEP();
    if (st === 0) return DATA.events.c1_start(G);
    if (st >= 12) { await G.say(['モーラン「村の外れで', '倒れていたお前さんが、', '今では村の英雄とはなあ」']); await G.say(['モーラン「ここはいつでも、', 'お前さんの帰ってくる', '場所じゃよ」']); return; }
    if (st >= 11) { await G.say(['モーラン「むらを すくってくれて', 'ほんとうに ありがとう」']); return; }
    if (st < 3) { await G.say(['モーラン「みなみの もりを ぬけると', '商業都市エルムじゃ。', 'ぼうけんしゃギルドが あるぞ」']); await G.say(['「つかれたら じぶんの いえで', 'やすむと よい。ただじゃよ」']); return; }
    await G.say(['モーラン「リリィを たすけてくれて', 'ありがとう。エルムでの くらしは', 'どうじゃな？」']);
  },
  async moranWife(G) { await G.say(['「うちの ひとは むらの そんちょう。', 'おせっかいだけど いい ひとよ」']); },
  async moranDefense(G) { await G.say(['モーラン「村の者は', '家の中へ避難させた！', '頼んだぞ！」']); },
  // v2.4 C09（防衛中の 弱音）／ C11（防衛成功後）: 任意会話。防衛戦の 開始条件には しない
  async dekuLeaf(G) { if (STEP() >= 11) { await G.say(['デク「あいつ……', '本当に新人なのか？」']); return; } await G.say(['デク「な、なんて魔物の数だ……」']); await G.say(['デク「こんなの', '相手にできるわけねえ！」']); },
  async nouLeaf(G) { if (STEP() >= 11) { await G.say(['ノウ「俺たち、とんでもない奴に', 'ケンカ売っちまったんじゃ……」']); return; } await G.say(['ノウ「聞いてねえぞ……！」']); await G.say(['ノウ「こんな依頼、', '受けるんじゃなかった……」']); },
  async bouLeaf(G) { if (STEP() >= 11) { await G.say(['ボウ「今度会ったら、', '謝っといた方が', 'いいんじゃねえか？」']); return; } await G.say(['ボウ「もうおしまいだ……」']); await G.say(['ボウ「俺、まだ死にたくねえよ……」']); },
  async lilyVillage(G) {
    const st = STEP();
    if (st >= 12) { await G.say(['リリィ「お兄ちゃん、', '王都に行くの？」']); await G.say(['リリィ「私も大きくなったら', '冒険者になる！」']); await G.say(['リリィ「絶対、また', '会いに来てね！」']); return; }
    if (st >= 11) { await G.say(['リリィ「お兄ちゃん かっこよかった！', 'わたしも おおきくなったら', 'ぼうけんしゃに なる！」']); return; }
    if (st === 10) { await G.say(['リリィ「こわい……でも', 'お兄ちゃんが いるから だいじょうぶ！」']); return; }
    if (st < 4) { await G.say(['リリィ「お兄ちゃん、冒険者なの？', 'エルムの街に 行ってみたら？」']); return; }
    await G.say(['リリィ「ギルドに とうろく したの？', 'すごーい！」']);
  },
  async lilyForest(G) { await DATA.events.c1_lily(G); },
  async leafWoman(G) { await G.say(['「みなみの もりには', 'やくそうが はえているわ。', 'しらべると とれるの」']); },
  async leafBoy(G) { await G.say(['「STARTで メニュー！', 'SELECTで おとの オン・オフ！', 'いえの ベッドで やすめるよ」']); },
  async leafOldman(G) {
    if (STEP() >= 9) { await G.say(['「ちかごろ まものが', 'やけに さわがしい……', 'いやな よかんが するのう」']); return; }
    await G.say(['「この せかいは めがみ ルーチェさまが', 'みまもって おられるそうじゃ」']);
  },
  async leafMan(G) { await G.say(['「エルムは にぎやかな まちだ。', 'ぶきやも ぼうぐやも あるぞ」']); },
  // 汎用村人（リーフ村）: 世界観に そった 短い 立ち話
  async cvMale(G) { await G.say(['「いどの みずは つめたくて', 'うまいぞ。はたらいた あとは', 'とくに たまらんな」']); },
  async cvFemale(G) { await G.say(['「リーフ村は しずかで', 'いい ところでしょう？', 'ゆっくり していってね」']); },
  async cvOldMale(G) { await G.say(['「モーランどのは むかしから', 'この 村の たよれる', 'そんちょうじゃ」']); },
  async cvOldFemale(G) { await G.say(['「あたたかい スープは', 'からだも こころも', 'げんきに してくれるよ」']); },
  async cvBoy(G) { await G.say(['「ぼく、もりの いりぐちまで', 'いった ことが あるんだ！', 'ナイショだよ？」']); },
  async cvGirl(G) { await G.say(['「おはなを あつめて', 'かんむりを つくるの！', 'ほら、きれいでしょ？」']); },
  async leafShop(G) { await G.shop('leaf'); },
  async zenoDefense(G) { await DATA.events.c1_defense(G); },

  // ===== エルム =====
  async elmGateW(G) {
    if (STEP() >= 7) { await G.say(['もんばん「わすれのどうくつは', 'にしの もんの さきだ。', 'きをつけてな」']); return; }
    await G.say(['もんばん「にしの もんの さきは', 'わすれのどうくつ。ギルドの', 'きょかが ないと とおせない」']);
  },
  async elmMan(G) { await G.say(['「ギルドの エレナさんは', 'しんせつな うけつけだよ」']); },
  async elmWoman(G) { await G.say(['「ガルドさんの かじやは', 'なんせいよ。うでは たしかね」']); },
  async elmBoy(G) { await G.say(['「やどやで やすむと', 'HPも MPも かいふくするよ！」']); },
  async elmHouse1(G) { await G.say(['「グラン街道の むこうに', 'おうとが あるそうじゃ」']); },
  async elmHouse2(G) { await G.say(['「さいきん まものが ふえて', 'こわいわねえ……」']); },
  // 汎用町人（エルム）: 世界観に そった 短い 立ち話
  async ctMerchant(G) { await G.say(['「エルムは ひとも ものも', 'あつまる まちさ。', 'ゆっくり みていきな」']); },
  async ctMale(G) { await G.say(['「ギルドの ぼうけんしゃは', 'たのもしいよな。', 'おれも わかければなあ……」']); },
  async ctFemale(G) { await G.say(['「ギルドが あるから', 'いろんな ところから', 'ひとが あつまるのよ」']); },
  async ctHousewife(G) { await G.say(['「もりには おそろしい', 'まものが いるそうよ。', 'こどもだけでは いかせられないわ」']); },
  async ctBoy(G) { await G.say(['「おれ、おおきく なったら', 'ギルドで いちばん', 'つよい ぼうけんしゃに なる！」']); },
  async ctGirl(G) { await G.say(['「やどやの ごはんは', 'あったかくて おいしいんだよ！」']); },
  async elmInn(G) {
    const price = DATA.ch1.innPrice;
    await G.say(['「エルムの やどやへ ようこそ。', `ひとばん ${price}ゴールドです。`, 'おとまりに なりますか？」'], { keep: true });
    if (await G.choose(['はい', 'いいえ']) !== 0) { await G.say(['「またの おこしを」']); return; }
    if (G.gold() < price) { await G.say(['「ゴールドが たりないようですね」']); return; }
    G.addGold(-price); await G.say(['「ごゆっくり どうぞ」']); await G.sleep(); await G.say(['HPと MPが かいふくした！']);
  },
  async elmWeapon(G) { await G.shop('elmWeapon'); },
  async elmArmor(G) { await G.shop('elmArmor'); },
  async elmItem(G) { await G.shop('elmItem'); },
  async gard(G) {
    const st = STEP();
    if (st >= 12) await G.say(['ガルド「あの まっくろな ませき……', 'しらべがいが ありそうだぜ」']);
    else if (st >= 4) await G.say(['ガルド「冒険者か。', '自分に合った武器を', '使い込むことだな」']);
    else await G.say(['ガルド「おう、かじやの ガルドだ。', 'ぶきの ことなら なんでも きけ」']);
    if (Cheat.is('godsmith')) {
      // 特殊効果付与（第1章 先行試作）: 神匠 Lv10 以上で はじめて たずねると 説明イベント → サービス解放（1回だけ）
      if (Affix.canUnlock() && !Affix.unlocked()) await AffixUI.intro(G);
      if (Affix.unlocked()) {
        for (;;) {
          await G.say(['ガルド「きょうは なにの ようだ？」'], { keep: true });
          // v25-07 #utgewt / #jobocf: 付与・解除・素材購入・素材鑑定（無料）・神匠について を 追加（既存の なまえ・てっこうせき は 維持）
          const opts = ['とくしゅこうか', 'こうかを はずす', 'そざいを かう', 'そざいかんてい', 'しんしょうについて', 'なまえを つける', 'てっこうせき', 'やめる'];
          const mw = Math.max(...opts.map(textW)) + 24;
          const i = await menu({ items: opts, x: W - mw, y: 0, w: mw, cancel: true, maxRows: 6 }); closeKept();
          const c = i < 0 ? opts.length - 1 : i;
          if (c === 0) await AffixUI.service(G);
          else if (c === 1) await AffixUI.removeFlow(G);
          else if (c === 2) await AffixUI.buyFlow(G);
          else if (c === 3) await AffixUI.appraise(G);
          else if (c === 4) await AffixUI.about(G);
          else if (c === 5) await AffixUI.rename(G);
          else if (c === 6) await this.gardOre(G);
          else break;
        }
        return;
      }
      await this.gardOre(G);
    }
  },
  async gardOre(G) {
    {
      await G.say(['ガルド「ほう……お前、', '不思議な力を持ってるな。', '鉄鉱石なら、1個25Gで譲るぜ」'], { keep: true });
      for (;;) {
        const c = await G.choose(['かう', 'やめる']); if (c !== 0) break;
        if (G.gold() < 25) { await G.say(['ガルド「ゴールドが たりねえな」']); break; }
        if (Cheat.mat('ore') >= DATA.matMax) { await G.say(['てっこうせきは もう もちきれない。']); break; }
        // v25-07 R4: 購入は 原子保存（保存失敗なら もとに もどして 通知）
        const res = G.txn(() => { if (G.gold() < 25 || Cheat.mat('ore') >= DATA.matMax) return { ok: false, why: 'gold' }; G.addGold(-25); Cheat.addMat('ore', 1); return { ok: true }; });
        if (!res.ok) { if (res.why === 'save') { await Txn.failMsg(G); continue; } break; }
        G.sfx('item');
        await G.say([`てっこうせきを てにいれた！（${Cheat.mat('ore')}こ）`, 'まだ かう？'], { keep: true });
      }
    }
  },
  // ===== ギルド =====
  async guildStaff(G) { await G.say(['しょくいん「おくは ギルドマスターの', 'へやです。いまは とおせません」']); },
  async buyer(G) { await G.say(['「そざい かいとり まどぐちです。', 'いらない ものを かいとりますよ」']); await Shop.sellOnly(); },
  async dnbGuild() { /* 三連戦前の 立ち話は ない。C06 の 台詞は 出口の イベントだけ */ },
  async guildAdv(G) {
    const st = STEP();
    if (st >= 12) { await G.say(['「スタンピードを とめた しんじんって', 'おまえか！ たいしたもんだ」']); return; }
    await G.say(['「いらいは うけつけで うけて、', 'おわったら うけつけに ほうこくだ」']);
  },
  async zeno(G) {
    const st = STEP();
    if (st < 5) { await G.say(['ゼノ「……しんいりか。', 'まずは しょきゅう いらいでも', 'こなしてこい」']); return; }
    if (st >= 12) { await G.say(['ゼノ「やるじゃねえか。', 'おまえが いて たすかったぜ」']); return; }
    if (st >= 7 && st < 9) { await G.say(['ゼノ「どうくつは そこが ふかい。', 'やくそうは おおめに もっていけ」']); return; }
    await G.say(['ゼノ「……むりは するなよ」']);
  },
  async baltor(G) {
    const st = STEP();
    if (st === 8 && G.flag('c1_baltorOpen')) return DATA.events.c1_report(G);
    // v25-01（CHRONICLE R3）: 防衛成功（step11 保存）の あと、昇格前に 再読込すると 進行手段が なかった → バルトルから 昇格イベントを 再開
    if (st === 11) return DATA.events.c1_promote(G);
    if (st >= 12) { await G.say(['バルトル「おうとでも その ちからを', 'ぞんぶんに ふるってくれ」']); return; }
    await G.say(['バルトル「ギルドマスターの バルトルだ。', 'しっかり はげめよ」']);
  },
  async elena(G) {
    const st = STEP(), s = ST();
    if (st < 3) { await G.say(['エレナ「ぼうけんしゃギルドへ ようこそ」']); return; }
    if (st === 3) return DATA.events.c1_register(G);
    if (st === 4) {
      if (!s.q.herb && !s.q.slime) {
        await G.say(['エレナ「まずは薬草採取や', 'スライム討伐がおすすめです」']);
        await G.say(['エレナ「薬草を3つ集める依頼と、', 'スライムを3体倒す依頼が', 'あります」']);
        s.q.herb = 1; s.q.slime = 1; s.qBase.herb = 0; s.qBase.slime = s.slimeKills; // やくそうは うけるまえに とった ぶんも かぞえる（とりつくしで つまない）
        // v25-01: cf120cb 以来 上の 行の コメントに 巻き込まれて saveAuto と 効果音が 無効だった（依頼 受注が 自動セーブされない）→ 別行に 戻す
        G.saveAuto(); G.sfx('item');
        await G.say(['いらいを うけた！', '（どちらも もりで たっせいできる）']);
        return;
      }
      let any = false;
      for (const id of ['herb', 'slime']) if (s.q[id] === 1 && C1.count(id) >= DATA.ch1.quests[id].need) { any = true; await C1.reward(id); }
      if (s.q.herb === 2 && s.q.slime === 2) {
        C1.step(5); G.saveAuto();
        await G.say(['エレナ「お疲れさまでした！', '初めての依頼達成ですね」']);
        await G.say(['エレナ「この調子なら、', 'ランクアップも早そうですね。', '頑張ってください！」']);
        return; // v2.4 C06: 三連戦は 出口直前のマスに 着いてから 始まる
      }
      if (!any) await G.say(['エレナ「いらいの しんちょく：', `やくそう ${Math.min(3, C1.count('herb'))}/3  スライム ${Math.min(3, C1.count('slime'))}/3`, 'がんばってくださいね」']);
      return;
    }
    // step5（両方の 報告ずみ・三連戦 未了。旧セーブも 同じ）は 出口直前まで ふつうに 話せる
    if (st === 6) return DATA.events.c1_caveQuest(G);
    if (st === 7) { await G.say(['エレナ「わすれのどうくつは', 'にしの もんの さきです。', 'さいおくを しらべてきてください」']); return; }
    if (st === 8) {
      if (!s.got.cave) {
        await G.say(['エレナ「おかえりなさい！', 'えっ、あの洞窟に', 'ホブゴブリンが！？」']);
        await G.say(['エレナ「早く討伐依頼を', '出さないと……えっ？」']);
        await G.say(['エレナ「あなたが、', '一人で倒したんですか？」']);
        await G.say(['エレナ「ホブゴブリンは', 'C級の魔物ですよ……！', 'それに、異常な魔力まで……」']);
        await C1.reward('cave');
        G.setFlag('c1_baltorOpen'); G.saveAuto();
        await G.say(['エレナ「すみません。マスターに', '直接ご報告をお願いします。', '奥の部屋へどうぞ」']);
        return;
      }
      await G.say(['エレナ「おくの へやで', 'マスターが おまちです」']); return;
    }
    if (st === 10) { await G.say(['エレナ「リーフ村へ いそいで！', 'ゼノさんが さきに むかっています！」']); return; }
    if (st >= 12) { await G.say(['エレナ「Dランク おめでとうございます！', 'ギルド いちどうで おうえんしています」']); return; }
    await G.say(['エレナ「ごようけんは？」']);
  },
  async hobNpc(G) { await DATA.events.c1_hob(G); },
});

// ---------- タイルを しらべる ----------
DATA.tileActs = {
  async board(G) {
    const s = ST(), lines = ['【いらい けいじばん】'];
    for (const id in DATA.ch1.quests) { const q = DATA.ch1.quests[id], v = s.q[id] || 0; if (!v) continue; lines.push(`${v === 2 ? '◆' : '・'}${q.name}${v === 2 ? '（たっせい）' : ''}`); }
    if (lines.length === 1) lines.push('（うけている いらいは ない）', 'うけつけで いらいを うけよう');
    await G.say(lines);
  },
  async herb(G, x, y) {
    const s = ST(), key = `${Game.mapId}:${x},${y}`;
    if (s.herbSpots.includes(key)) { await G.say(['もう とりつくした。']); return; }
    if (Bag.full() && !Bag.count('herb')) { await G.say(['もちものが いっぱいだ。']); return; }
    s.herbSpots.push(key); s.herbPicked++; Bag.add('herb'); G.sfx('item');
    await G.say(['やくそうを みつけた！', `{name}は やくそうを てにいれた！`]);
    if (s.q.herb === 1) await G.say([`（やくそう さいしゅ ${Math.min(3, C1.count('herb'))}/3）`]);
  },
  async ore(G, x, y) {
    const s = ST(), key = `${Game.mapId}:${x},${y}`;
    if (s.oreSpots.includes(key)) { await G.say(['もう ほりつくした。']); return; }
    s.oreSpots.push(key); G.sfx('item');
    if (Cheat.is('godsmith')) { Cheat.addMat('ore', 2); await G.say(['こうせきを ほりだした！', 'てっこうせきを 2こ てにいれた！']); }
    else { G.addGold(30); await G.say(['こうせきを ほりだした！', 'うって 30ゴールドに なった。']); }
  },
  async anvil(G) { await G.say(['つかいこまれた かなとこだ。']); },
  async rune(G) { await DATA.events.c1_rune(G); },
  async bed(G) {
    await G.say(['ベッドで やすみますか？'], { keep: true });
    if (await G.choose(['はい', 'いいえ']) !== 0) return;
    await G.sleep(); await G.say(['ぐっすり ねむった。', 'HPと MPが かいふくした！', '（ぼうけんのしょに きろくした）']);
  },
};

// ---------- イベント ----------
Object.assign(DATA.events, {
  // CH1-01 リーフ村: 目覚め・モーラン
  async c1_start(G) {
    await G.say(['（……ここは？）']);
    await G.say(['（本当に若返っている！）']);
    await G.say(['モーラン「おお、目が覚めたか。', 'ここはリーフ村という', '小さな村じゃよ」']);
    await G.say(['モーラン「わしは村長のモーラン。', '村の外れで倒れていたお前さんを、', 'ここへ運んできたんじゃ」']);
    await G.say(['モーラン「南西にある', '空き家を貸そう。疲れたら、', 'そこで休むとよい」']);
    await G.say(['モーラン「その棍棒と布の服は', '持っていくとよい。', '身を守る役には立つじゃろう」']);
    await G.say(['モーラン「南の森を抜けると', '商業都市エルムじゃ。', '冒険者ギルドもあるぞ」']);
    C1.step(1); G.saveAuto();
  },
  // CH1-02 スライム初勝利
  async c1_slime(G) {
    if (G.flag('c1_slime')) return;
    await G.say(['{name}「あれは……スライム？」']);
    await G.say(['{name}「せっかくもらった力だ。', '試してみるか！」']);
    const r = await G.battle('slime', { noRun: true });
    if (r !== 'win') return;
    G.setFlag('c1_slime'); C1.step(2); G.saveAuto();
    await G.say(['{name}「よし……！', 'この身体、動きが軽い！」']);
    await G.say(['（もりの ひがしの ほうから', 'なにか きこえた きがする……）']);
  },
  // CH1-03 リリィ救出
  async c1_lily(G) {
    if (G.flag('c1_lily')) return;
    if (!G.flag('c1_slime')) await DATA.events.c1_slime(G);
    if (!G.flag('c1_slime')) return;
    await G.say(['リリィ「誰か、助けて！」'], { shake: true });
    await G.say(['{name}「ゴブリン！？', '待ってろ、今助ける！」']);
    const r = await G.battle('goblin', { noRun: true });
    if (r !== 'win') return;
    G.setFlag('c1_lily'); C1.step(3); Bag.add('herb', 2); G.saveAuto();
    await G.say(['リリィ「ありがとう……！', 'お兄ちゃん、冒険者なの？」']);
    await G.say(['{name}「いや、違うけど……」']);
    await G.say(['リリィ「エルムの街に', '行ってみたら？', 'ギルドで登録できるよ！」']);
    await G.say(['リリィ「これ、お礼の薬草！', '私、村に帰るね」']);
    G.sfx('item'); await G.say(['{name}は やくそうを 2つ てにいれた！']);
    await G.say(['{name}「冒険者か……」']);
    await G.say(['（もりの きたひがしの みちから', 'エルムへ いけるように なった）']);
  },
  // CH1-04 ギルド登録（F）＋ 修練の指輪
  async c1_register(G) {
    await G.say(['エレナ「冒険者ギルドへ', 'ようこそ！', '受付のエレナです」']);
    await G.say(['エレナ「ご登録ですね。', '最初はFランクからとなります」']);
    Bag.add('gcard'); ST().rank = 'F'; G.sfx('fanfare');
    await G.say(['{name}は ギルドカードを うけとった！', '（ランク F）']);
    // v2.4 C04: 修練の指輪は 捕食者・神匠のみ（超成長には 支給しない）。すでに 持っている 指輪は けさない（処理は 別途 確認）
    if (!Cheat.is('growth')) {
      await G.say(['エレナ「こちらは新人冒険者への', '支給品、修練の指輪です。']);
      await G.say(['戦闘で得られる経験値が', '1.5倍になります」']);
      if (!G.has('ring')) Bag.add('ring');
      G.sfx('item'); await G.say(['{name}は 修練の指輪を てにいれた！']);
      if (Game.S.eq.acc !== 'ring') {
        await G.say(['いま そうび しますか？'], { keep: true });
        if (await G.choose(['はい', 'いいえ']) === 0) { equip('ring'); await G.say(['修練の指輪を そうびした！']); }
      }
    }
    await G.say(['{name}「今度は、自分の好きなように', '生きてみるか」']);
    C1.step(4); G.saveAuto();
    await G.say(['エレナ「さっそく依頼を受けますか？', '準備ができたら、もう一度', '話しかけてくださいね」']);
  },
  // CH1-06（v2.4 C06）先輩冒険者 デク・ノウ・ボウ との 三連戦 → ゼノ
  // 開始は ギルド出口の 直前マス（DATA.ch1.dnbGuild.trigger）。主人公の 位置は 動かさない。
  // NPC は 既存の 歩行（1マスずつ・途中フレームあり）だけで 動き、瞬間移動しない。
  // ・イベント戦闘: 通常の 全滅処理（ゴールド半減・復帰地点へ）を しない。にげられない
  // ・途中の 勝利報酬は 保留。全勝時のみ ゴブリン3体分の EXP（各戦を 既存ゴブリン戦と 同じ 補正・切りすてで 計算して 合算）と 合計100G
  // ・途中敗北: EXP・G とも 0、のこりの 戦闘と 3人の 戦闘後台詞を スキップして ゼノが とめに入る
  // ・おわりに 勝敗を 問わず HP・MP を 最大値まで 回復（状態異常の 回復は 未確定のため しない）
  // セーブ項目は 増やさない。step5 = 両方の 報告ずみ・未了（旧セーブも 出口直前から 再開）。c1_dnb と step6 以降は 再発しない。
  async c1_dnb(G) {
    const resume = C1.dnbMid();
    if (C1._dnbRun || STEP() !== 5 || (G.flag('c1_dnb') && !resume)) return;
    C1._dnbRun = true; C1.dnbLock = true;
    const lay = DATA.ch1.dnbGuild;
    let revert = false; // 保存不能で 明示的に 中断 → 最後の 永続状態へ 安全復帰（finally の あと）
    try {
      const avoid = new Set();
      const add = list => list.forEach(([x, y]) => avoid.add(x + ',' + y));
      Object.keys(lay.paths).forEach(id => add(lay.paths[id]));
      Object.keys(lay.back).forEach(id => add(lay.back[id]));
      add(lay.zenoGo); add(lay.zenoBack);
      avoid.add(lay.trigger[0] + ',' + lay.trigger[1]);
      avoid.add(lay.exit[0] + ',' + lay.exit[1]);
      await G.parkNpcs(avoid, ['dekuG', 'nouG', 'bouG', 'zeno']);
      // ノウとデクは 経路が 重ならないので 同時に。ボウは そのあと（2人の 経路を 横切るため）。
      await G.walkNpcs([{ id: 'nouG', path: lay.paths.nouG }, { id: 'dekuG', path: lay.paths.dekuG }]);
      await G.walkNpcs([{ id: 'bouG', path: lay.paths.bouG }]);
      for (const id of ['dekuG', 'nouG', 'bouG']) await G.walkTo(id, lay.ring[id][0], lay.ring[id][1]);
      for (const id of ['dekuG', 'nouG', 'bouG']) G.faceNpc(id, lay.ring[id][2]);
      await wait(40); // 囲んで こちらを 向いた 状態を 見せてから 会話
      const S = Game.S, cfg = DATA.ch1.dnb;
      let won = true, exp = 0, gold = 0, xm = 1, xsrc = '', aborted = false;
      const canRevert = () => typeof continueGame === 'function' && !!loadSave();
      const retry = async fn => { // R4: 保存に 失敗したら 変更前へ もどし、同じ 結果で 再試行（再戦・再付与なし）。いいえ＝明示的な 中断（false）
        for (;;) {
          let r; C1.dnbCommit = true; // この イベントの 確定保存だけが 保存できる（未確定状態の 自動保存は saveGame が 拒否）
          try { r = G.txn(fn); } finally { C1.dnbCommit = false; }
          if (r.ok) return true;
          if (r.why !== 'save') return false;
          await Txn.failMsg(G); await G.say(['もういちど ためしますか？', 'いいえ：きろくずみの', 'ところへ もどる'], { keep: true });
          if (await G.choose(['はい', 'いいえ'], { x: 112, y: 100 }) !== 0) return false;
        }
      };
      if (resume) { // 中間保存から 再開: 戦闘・報酬は くりかえさない。勝敗に 応じた 事後台詞の 先頭から
        const d = ST().dnb; won = !!d.won; exp = d.exp | 0; gold = d.gold | 0; [xm, xsrc] = Cheat.expInfo();
      } else {
      await G.say(['（受付を離れようとすると、', '3人の冒険者に囲まれた）']);
      await G.say(['デク「おい、ガキ！', 'ここがどこだか', '分かってんのか？」']);
      await G.say(['ノウ「新人のくせに、', 'エレナさんと楽しそうに', '話しやがって」']);
      await G.say(['ボウ「ギルドカードを置いて、', 'とっとと家に帰りな」']);
      await G.say(['{name}「悪いが、そういうわけには', 'いかないな」']);
      for (const id of cfg.list) {
        const r = await G.battle(id, { noRun: true, event: true });
        if (r !== 'win') { won = false; break; }
      }
      await wait(36); // 戦闘前の 包囲配置の まま マップへ 戻っている
      // v25-07 R1: 戦闘結果・報酬（全勝時のみ）・HP/MP 回復を 1回の 中間保存に まとめる（step6・完了は まだ）。保存成功後にだけ 報酬を 見せる
      if (won) {
        const gb = DATA.monsters[cfg.expOf]; [xm, xsrc] = Cheat.expInfo();
        const per = Math.floor(gb.exp * (gb.ch ? DATA.ch1.expMul : 1) * xm); // battle.js の 戦闘EXPと 同じ 式
        exp = per * cfg.list.length; gold = cfg.gold;
      }
      const okMid = await retry(() => {
        const lvs = []; // レベルアップは 中間保存の 時点で 確定（ロード時の EXP 補正で 取りこぼさない）。演出は あとで 見せる
        if (won) {
          S.exp += exp; G.addGold(gold);
          const L = DATA.levels;
          while (S.lv < P.maxLv() && L[S.lv + 1] && S.exp >= L[S.lv + 1].exp) { S.lv++; lvs.push({ lv: S.lv, pt: Cheat.grantPoints() | 0 }); }
        }
        G.setFlag('c1_dnb', won ? 'win' : 'lose'); ST().dnb = { won, exp, gold, mid: true, lvs };
        S.hp = P.maxhp(); S.mp = P.maxmp(); return { ok: true };
      });
      if (!okMid) { aborted = true; if (canRevert()) { revert = true; await G.say(['きろくが できないため', 'さいごに きろくした', 'ところへ もどります。']); } } // 中断: 戦闘結果は すてて 永続状態へ（報酬なし・フラグなし）
      }
      if (!aborted) {
      if (won) {
        G.sfx('fanfare');
        await G.say([`けいけんち ${exp}ポイントと`, `${gold}ゴールドを てにいれた！`].concat(xm > 1 ? [Cheat.is('growth') && xsrc === Cheat.def().name ? `（超成長の おんけい ×${xm}）` : `（${xsrc} ×${xm}）`] : []));
        for (const u of ((ST().dnb && ST().dnb.lvs) || [])) { // 確定ずみの レベルアップを 演出だけ 再生
          G.sfx('level'); await G.say([`{name}は レベル${u.lv}に あがった！`]);
          for (const k in DATA.spells) if (DATA.spells[k].lv === u.lv) await G.say([`${DATA.spells[k].name}の じゅもんを おぼえた！`]);
          if (u.pt) await G.say([`ふりわけポイント +${u.pt}`]);
        }
        await G.say(['デク「くそっ……このガキ、', 'なんて強さだ！」']);
        await G.say(['ボウ「このままじゃ', '済まさねえからな！」']);
      }
      await G.walkNpcs([{ id: 'zeno', path: lay.zenoGo }]);
      await G.walkTo('zeno', lay.zenoNear[0], lay.zenoNear[1]);
      G.faceNpc('zeno', lay.zenoNear[2]);
      await wait(28);
      await G.say(['？？？「お前ら、', 'いい加減にしねえか」']);
      await G.say(['（B級冒険者のゼノが現れ、', '3人は引き下がった）']);
      if (won) {
        await G.say(['ゼノ「新人か。', 'なかなか強いみたいだが、', 'いい気になるなよ」']);
        await G.say(['ゼノ「本物の魔物は、', 'こいつらみたいに', '甘くねえぞ」']);
      } else {
        await G.say(['ゼノ「新人か。無茶するなよ」']);
        await G.say(['ゼノ「本物の魔物が相手なら、', '命を落としかねねえぞ」']);
      }
      await G.say(['{name}「ご忠告ありがとうございます。', '気を付けます」']);
      await G.say(['（見た目は15歳、中身は50歳。', '若い頃の自分を', '見ているような気がした）']);
      await G.say(['ゼノ「……へっ。受付で', 'エレナが呼んでたぜ」']);
      }
      if (!revert) {
      await G.walkNpcs([{ id: 'zeno', path: lay.zenoBack }]);
      await G.walkTo('zeno', lay.zenoHome[0], lay.zenoHome[1]);
      G.resetNpcFacing('zeno');
      await G.walkNpcs([{ id: 'nouG', path: lay.back.nouG }, { id: 'dekuG', path: lay.back.dekuG }]);
      await G.walkNpcs([{ id: 'bouG', path: lay.back.bouG }]);
      for (const id of ['dekuG', 'nouG', 'bouG']) {
        const h = lay.home[id];
        await G.walkTo(id, h[0], h[1]);
        G.resetNpcFacing(id);
      }
      await wait(8);
      }
      // 全員 帰還後の 完了保存（step6・レベルアップ後も HP/MP 最大）。成功するまで 操作は 解除しない。いいえ＝中断 → 永続状態（中間）から 再開
      if (!aborted) {
        const okC = await retry(() => { S.hp = P.maxhp(); S.mp = P.maxmp(); if (ST().dnb) ST().dnb.mid = false; C1.step(6); return { ok: true }; });
        if (!okC && canRevert()) { revert = true; await G.say(['きろくが できないため', 'さいごに きろくした', 'ところへ もどります。']); }
      }
    } finally {
      for (const d of ['up', 'down', 'left', 'right']) Input.release(d);
      C1._dnbRun = false; C1.dnbLock = false; C1.dnbCommit = false;
    }
    if (revert) await continueGame(); // 最後の 永続状態を よみこみなおす（中間なら 事後演出から 再開・未保存の 結果は すてる）
  },
  // CH1-07 受注
  async c1_caveQuest(G) {
    await G.say(['エレナ「忘却の洞窟で、', '最近魔物が増えているという', '報告があります」']);
    await G.say(['エレナ「西の門の先です。', '最奥の様子を', '調べてきてもらえますか？」']);
    ST().q.cave = 1; C1.step(7); G.saveAuto(); G.sfx('item');
    await G.say(['いらい「わすれのどうくつ ちょうさ」を', 'うけた！（にしの もんが とおれる）']);
  },
  // CH1-07 ホブゴブリン
  async c1_hob(G) {
    if (G.flag('c1_hob')) return;
    await G.say(['{name}「どうしてこんな奴が、', 'ここにいるんだ？」']);
    await G.say(['ホブゴブリン「グオオオッ！」'], { shake: true });
    const r = await G.battle('hob', { noRun: true });
    if (r !== 'win') return;
    G.setFlag('c1_hob'); G.saveAuto();
    await G.say(['ホブゴブリンを たおした！', 'おくの ゆかで なにかが', 'あやしく ひかっている……']);
  },
  async c1_rune(G) {
    if (!G.flag('c1_hob')) { await G.say(['ぶきみな もようが ひかっている。']); return; }
    if (STEP() >= 8) { await G.say(['いじょうな まりょくの こんせきだ。', '（ギルドに ほうこくずみ）']); return; }
    await G.say(['ゆかに まほうじんの ような', 'こんせきが ある……', 'いじょうな まりょくを かんじる']);
    await G.say(['{name}「この魔力が、', '魔物を呼び寄せているのか？」']);
    await G.say(['{name}「ギルドに報告しよう」']);
    C1.step(8); G.saveAuto();
  },
  // CH1-08 バルトルへ報告 → CH1-09 緊急依頼
  async c1_report(G) {
    await G.say(['バルトル「ギルドマスターの', 'バルトルだ。', '報告は聞いている」']);
    await G.say(['バルトル「王国各地で、', '魔物の数が', '急激に増えている」']);
    await G.say(['バルトル「異常な魔力……', 'まさか、', 'スタンピードの前兆か？」']);
    C1.step(9); G.saveAuto();
    G.bgm(null);
    await G.say(['エレナ「マスター！', 'リーフ村方面から', '大量の魔物が！」'], { shake: true });
    await G.say(['ゼノ「おい、新人。手を貸せ！', 'スタンピードだ。下手すりゃ', '村がなくなっちまうぞ」']);
    await G.say(['{name}「俺を助けてくれた', '村のみんな……', '今度は俺が守る番だ」']);
    ST().q.stamp = 1; C1.step(10); G.saveAuto();
    G.bgm('shrine');
    await G.say(['いらい「スタンピード ぼうえい」を うけた！', 'すぐに リーフ村へ むかいますか？'], { keep: true });
    if (await G.choose(['はい', 'いいえ']) === 0) await G.warp('leaf', 11, 18, 'down');
    else await G.say(['エレナ「じゅんびが できたら', 'リーフ村の みなみ ぐちへ！」']);
  },
  // CH1-09 スタンピード防衛戦
  async c1_defense(G) {
    const s = ST(), W = DATA.ch1.waves;
    if (STEP() !== 10) return;
    // v25-01（CHRONICLE R3）: 全波 済み（wave>=4）で step10 の まま の セーブでも W[wave] を 参照しない（下の 防衛成功へ すすむ）
    if (s.wave && s.wave < W.length) await G.say([`ゼノ「つづきだ！ ${W[s.wave].name}が くるぞ！」`]);
    else if (s.wave) { /* 全波 済み: 台詞なしで 防衛成功へ */ }
    else {
      await G.say(['ゼノ「来たぞ！ 魔物の群れだ！', 'ここで食い止める！」']);
      await G.say(['ゼノ「俺は西側の魔物を', '食い止める！」']);
      await G.say(['ゼノ「お前は正面を頼む。', '無理だと思ったら、', 'すぐに退けよ！」']);
    }
    while (s.wave < W.length) {
      const wv = W[s.wave];
      await G.say([`― ${wv.name}（${s.wave + 1}/${W.length}） ―`]);
      for (let i = 0; i < wv.list.length; i++) {
        const r = await G.battle(wv.list[i], { noRun: true });
        if (r !== 'win') return; // まけ → 安全地点から さいちょうせん（クリアした なみは のこる）
      }
      s.wave++;
      // v2.4 C09: 第二波の あと リリィの 薬草（受け取りは 1回だけ）→ ゼノの 予告（第二波／第三波／最後の波）
      // v25-01（CHRONICLE R2）: 薬草と フラグを 先に 付与してから 保存（保存後に 付与すると、つぎの 保存前に 再読込した とき 薬草が 失われた）
      const lilyHerb = s.wave === 2 && !G.flag('c1_lilyHerb');
      if (lilyHerb) { G.setFlag('c1_lilyHerb'); Bag.add('herb', 3); }
      G.saveAuto();
      if (lilyHerb) { G.sfx('item'); await G.say(['リリィ「お兄ちゃん、これ使って！」', '{name}は やくそうを 3つ うけとった！']); }
      if (s.wave >= W.length) break;
      await G.say([['', 'ゼノ「第二波が来る！', 'ゼノ「第三波が来る！', 'ゼノ「最後の波だ！'][s.wave], '今のうちに準備しろ！」'], { keep: true });
      const c = await G.choose(['つぎへ', 'じゅんび', 'しりぞく']);
      if (c === 1) { await G.fieldMenu(); }
      if (c === 2) { await G.say(['ゼノ「よし、いったん さがれ。', 'もどったら こえを かけろ！」']); return; }
    }
    // 防衛成功
    Bag.add('bstone'); C1.step(11); G.saveAuto(); G.sfx('fanfare');
    await G.say(['ゴブリンリーダーを たおした！', 'まものの むれが にげていく……！']);
    await G.say(['ゴブリンリーダーの からだから', 'まっくろな ませきが', 'ころがりおちた。']);
    await G.say(['{name}は 黒い魔石を てにいれた！']);
    await G.say(['ゼノ「まじか……', '乗り切っちまったな！」']);
    await G.say(['ゼノ「よし、ギルドへ', '報告に戻るぞ」']);
    await DATA.events.c1_promote(G);
  },
  // CH1-10 D特別昇格・推薦状・黒い魔石 → 章クリア
  async c1_promote(G) {
    await G.warp('elm_guild', 8, 3, 'up');
    await G.say(['バルトル「よくやった！', 'リーフ村を守り抜いた', 'その働き、見事だ」']);
    await C1.reward('stamp');
    await G.say(['バルトル「特別に', 'Dランク冒険者へ', '昇格させる！」']);
    ST().rank = 'D'; G.sfx('fanfare'); await G.say(['ギルドカードが Dランクに なった！']);
    await G.say(['バルトル「それと……', '王都への推薦状を', '受け取ってほしい」']);
    if (!G.has('letter')) Bag.add('letter'); G.sfx('item'); await G.say(['{name}は 推薦状を うけとった！']);
    await G.say(['ガルド「その魔石、', '見せてくれるか。']);
    await G.say(['……こんな真っ黒な魔石は', '見たことがないな」']);
    await G.say(['ガルド「普通の魔石とは、', '明らかに何かが違う」']);
    await G.say(['ガルド「王都なら、', 'これについて分かる奴が', 'いるかもしれん」']);
    await G.say(['{name}「この世界には、', 'まだ知らないことが', 'たくさんありそうだな」']);
    const wasCleared = !!Game.S.flags.c1_clear; // 旧クリア済みセーブでは 章末CGを 再生しない
    C1.step(12); Game.S.flags.c1_clear = true; if (!Game.S.c1ClearTime) Game.S.c1ClearTime = Game.S.time; G.saveAuto();
    if (!wasCleared) await G.chapterEndCG(); // 章末イベントCG（保存のあと・章クリア画面の前）
    await G.chapterClear();
  },
});
