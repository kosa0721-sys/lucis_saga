// ===== LUCIS SAGA（ルーチスサーガ） : ゲームデータ（ドットクエストを土台に拡張） =====
// マップ・モンスター・アイテム・じゅもん・会話・イベントはすべてここ。
// 長編化するときは、このファイルに追加していくだけで広げられる作り。
'use strict';
const DATA = {};

DATA.title = { main: 'LUCIS SAGA', sub: '～三つの神の恩恵～', version: '0.1',
  // 承認済みタイトルCG（原画 assets/title_screen_approved.png 1323x1189 / sha256 c63eb552…）を
  // 320x288・緑4階調に変換した assets/title_320.png を 画面いっぱいに表示（方式B・2倍精細）。
  // 原画の見本メニュー（はじめから/つづきから/せってい）の範囲だけ 実UIの窓で 上書きする。
  // 原画の窓: x721-1202, y797-1077 → 160x144 座標 x87-145, y96-130
  art: { src: 'assets/title_320.png?v=21', menu: { x: 86, y: 95, w: 61, h: 37, rowH: 10 } },
  items: ['はじめから', 'つづきから', 'せってい'],
};

// ---------- 女神の恩恵（チート能力） ----------
// 定義・数値・進化条件は js/cheats.js（DATA.cheats / DATA.predSkills / DATA.materials / DATA.enh）に 1か所で まとめている。

// ---------- 転生プロローグ（正式台本 docs/prologue_script.md v1・#mq5a46 / 承認CG4枚を 再利用） ----------
// cg: js/cg.js の SPR['cg_' + cg]。img: 承認済み オープニングCG（Crosswalk #symdt9・320x288 緑4階調）。表示順は 固定: 残業 → 事故 → 女神 → 転生。
// script: 1要素 = 1ページの セリフ（{name} = 主人公の なまえ）。オブジェクトは 演出（sfx / flash / bgm）。
// select: 'cheat' = この場面の セリフのあと 恩恵えらび（SCENE 06）。7会話シーン と CG4枚は 独立（SCENE 01→CG1, 02→CG2, 03〜06→CG3, 07→CG4）。
// 文字は 画像に 焼き込まず、セリフ・選択肢・カーソルは ゲーム側の UI で 描く。画像が 読めないときは js/cg.js の コード描画CG に もどる。
DATA.introScenes = [
  { id: 's01', cg: 'office',  img: 'assets/opening/01_overtime_320.png?v=21', bgm: null, script: ["上司「悪いけど、この資料、明日の朝までに仕上げておいてくれ」", "{name}「……分かりました」", "上司「いつも助かるよ。それじゃ、お先に」", "（上司が立ち去る）", "{name}「……いつも助かる、か」", "{name}「その言葉、もう何年聞いてきたんだろうな」", "{name}「気が付けば、俺も50歳か……」", "{name}「若い頃は、もっと色々なことをやりたかったはずなんだけどな」", "{name}「旅行も、趣味も……時間ができたらって、ずっと後回しにして」", "{name}「結局、何もできてないじゃないか」", "（時計を見る）", "{name}「……帰るか」", "{name}「明日も仕事だ」"] },
  { id: 's02', cg: 'truck',   img: 'assets/opening/02_truck_accident_320.png?v=21', bgm: null, script: ["{name}「腹減ったな……」", "{name}「コンビニで何か買って帰るか」", "{name}「しかし、毎日同じことの繰り返しだな」", "{name}「朝起きて、仕事に行って、帰って寝る」", "{name}「人生って、こんなものだったっけ……」", "（青信号、横断歩道を渡り始める）", "{name}「もし、もう一度人生をやり直せるなら……」", "{name}「今度は、もう少し自分のために生きてみたいな」", "（クラクション）", "{name}「……え？」", "（近づくヘッドライト、ブレーキ音）", "{name}「うわっ――！」", {"sfx": "crit", "flash": true}, "（衝突音）", "{name}（心の声）「……あれ？」", "{name}（心の声）「身体が……動かない……」", "{name}（心の声）「そうか……俺、轢かれたのか……」", "{name}（心の声）「こんなところで……終わりなのか……？」", "{name}（心の声）「まだ……やりたいこと……あったのにな……」"] },
  { id: 's03', cg: 'goddess', img: 'assets/opening/03_goddess_320.png?v=21', bgm: 'shrine', script: ["？？？「……目を覚ましてください」", "？？？「私の声が聞こえますか？」", "{name}「……ん？」", "{name}「ここは……病院？」", "{name}「いや……どこだ、ここは？」", "？？？「ここは、あなたが生きていた世界とは異なる場所です」", "{name}「……あなたは？」", "ルーチェ「私はルーチェ」", "ルーチェ「あなた方の言葉で表すなら……女神、といったところでしょうか」", "{name}「女神……？」", "{name}「ちょっと待ってください。俺は確か、トラックに……」", "ルーチェ「はい。残念ながら、あなたの元の世界での人生は終わりを迎えました」", "{name}「……やっぱり、そうなんですね」", "{name}「案外、あっけないもんだな……」", "（沈黙）", "ルーチェ「後悔していますか？」", "{name}「……そうですね」", "{name}「もっと好きなことをやっておけばよかったとは思います」", "{name}「いつか時間ができたら、なんて思ってたら……人生が終わっちまった」", "ルーチェ「では、もし……」", "ルーチェ「もう一度、人生を始めることができるとしたら？」", "{name}「……え？」", "ルーチェ「私が見守る世界があります」", "ルーチェ「剣と魔法が存在し、人々と様々な生命が暮らす世界です」", "ルーチェ「あなたには、その世界で新しい人生を歩んでいただきたいのです」", "{name}「ちょっと待てよ……」", "{name}「それって、いわゆる異世界転生ってやつですか？」", "ルーチェ「ふふっ。あなたの世界では、そのように呼ばれているのですね」", "{name}「まさか自分がそんなことになるとはな……」", "{name}「それで、何か使命があるんですか？」", "{name}「魔王を倒せとか、世界を救えとか、そういうことですか？」", "ルーチェ「いいえ。あなたの生き方を、私が決めるつもりはありません」", "ルーチェ「冒険者になるもよし。商人になるもよし。静かに暮らすもよし」", "ルーチェ「新しい人生を、あなた自身の意思で歩んでください」", "{name}「……随分と自由なんですね」", "ルーチェ「ただし、元の世界とは異なり、魔物も存在する危険な世界です」", "ルーチェ「そこで、あなたに一つだけ、特別な力を授けましょう」", "（三つの光）", "ルーチェ「これらは、私の権能の一部」", "ルーチェ「あなたは、この中から一つだけ選ぶことができます」", "超成長・生命の権能「常識を超える速度で成長し、やがて生命の限界すら超越する力」", "捕食者・進化の権能「倒した魔物の能力を取り込み、自らの力として進化させる力」", "神匠・創造の権能「物質に宿る力を引き出し、やがて神の武具さえ創造する力」", "{name}「なるほど……チート能力ってわけか」", "{name}「どれも捨てがたいな……」", "ルーチェ「どの力にも、無限の可能性があります」", "ルーチェ「その可能性を引き出せるかどうかは、あなた次第です」", "ルーチェ「さあ、あなたはどの恩恵を望みますか？」"], select: 'cheat',
    after: ['ルーチェ「{cheat}を選ぶのですね」'], branch: {"growth": "生命の限界を超え、あなたがどこまで成長するのか……楽しみにしています。", "predator": "この世界に生きる無数の生命。その力が、あなたに新たな可能性をもたらすでしょう。", "godsmith": "いつか、私でさえ想像できないものを、あなたは生み出すかもしれませんね。"} },
  { id: 's04', cg: 'rebirth', img: 'assets/opening/04_reincarnation_320.png?v=21', bgm: 'shrine', script: ["ルーチェ「それでは、最後にもう一つ」", "ルーチェ「新しい世界では、あなたに15歳の身体を用意しました」", "{name}「……15歳！？」", "{name}「ちょっと若すぎないか？」", "ルーチェ「長い人生を、もう一度楽しんでいただきたいと思いまして」", "{name}「ははっ……そうか」", "{name}「50歳から15歳か。悪くないな」", "{name}「そういえば、女神様」", "{name}「俺は、何かお礼をしなくていいんですか？」", "ルーチェ「必要ありません」", "ルーチェ「ただ……あなたが新しい世界で、どのような人生を歩むのか」", "ルーチェ「私も、少し楽しみにしているのです」", "{name}「そうですか……ありがとうございます」", "{name}「今度こそ、後悔しない人生にします」", "ルーチェ「ええ」", "ルーチェ「あなたの新しい人生に、祝福がありますように」", "（{name}が光に包まれる）", "ルーチェ（{name}が消えた後）「……どうか、あなたの選択が」", "ルーチェ（{name}が消えた後）「この世界に、新たな未来をもたらしますように」"] },
];
DATA.chapterTitle = { no: 'CHAPTER 01', name: '冒険者への道' };

// ---------- レベル・成長 ----------
// growth_system_design.md v2 / chapter1_balance_design.md v1（#aqenoy）: 全恩恵 共通 Lv999。
// 次のLvまでの 必要EXP = floor(10 + 4L + 1.2L²)（L = いまのLv）。累計は Lv1 からの 和。
// n = Lv-1: HP=floor(20+7n+0.08n²) MP=4+3n STR=floor(6+2.6n) VIT=floor(4+2.1n) AGI=5+2n MAG=floor(3+1.8n) LUK=floor(3+1.2n)
// （旧: Lv1〜99 ドットクエスト式 ＋ 超成長 段階60 で Lv150 は 廃止。セーブv4 で 経験値を 新しい表に あわせて 移行）
DATA.maxLevel = 999; DATA.normalMaxLevel = 999;
DATA.expNext = L => Math.floor(10 + 4 * L + 1.2 * L * L);
DATA.levelStat = (lv) => {
  const n = lv - 1;
  return {
    hp: Math.floor(20 + 7 * n + 0.08 * n * n),
    mp: 4 + 3 * n,
    str: Math.floor(6 + 2.6 * n),
    vit: Math.floor(4 + 2.1 * n),
    agi: 5 + 2 * n,
    mag: Math.floor(3 + 1.8 * n),
    luk: Math.floor(3 + 1.2 * n),
  };
};
DATA.levels = (() => {
  const L = [null]; let cum = 0;
  for (let lv = 1; lv <= DATA.maxLevel; lv++) { if (lv > 1) cum += DATA.expNext(lv - 1); L.push(Object.assign({ exp: cum }, DATA.levelStat(lv))); }
  return L;
})();

// ---------- じゅもん ----------
// type: heal / attack / return   field: フィールドで使えるか  battle: せんとうで使えるか
DATA.spells = {
  heal:  { name: 'ヒール',   mp: 3, lv: 2, type: 'heal',   power: [22, 28], field: true,  battle: true,  desc: 'HPを すこし かいふく' },
  fire:  { name: 'ファイア', mp: 3, lv: 3, type: 'attack', elem: 'fire', power: [12, 17], field: false, battle: true, desc: 'ほのおで こうげき' },
  ret:   { name: 'リターン', mp: 5, lv: 5, type: 'return', field: true,  battle: false, desc: 'はじまりのむらへ もどる' },
  thunder:{ name: 'サンダー', mp: 6, lv: 7, type: 'attack', elem: 'thunder', power: [30, 38], field: false, battle: true, desc: 'いかずちで こうげき' },
  heal2: { name: 'ハイヒール', mp: 7, lv: 9, type: 'heal', power: [75, 90], field: true, battle: true, desc: 'HPを おおきく かいふく' },
};

// ---------- アイテム ----------
// kind: use(しょうもうひん) / weapon / armor / acc(どうぐスロット) / key(だいじなもの)
DATA.items = {
  herb:    { name: 'やくそう',       kind: 'use', price: 8,  effect: { heal: [28, 34] }, desc: 'HPを 30ほど かいふく' },
  antidote:{ name: 'どくけしそう',   kind: 'use', price: 10, effect: { cure: 'poison' }, desc: 'どくを なおす' },
  ether:   { name: 'まほうのみず',   kind: 'use', price: 30, effect: { mp: [14, 18] }, desc: 'MPを 15ほど かいふく' },
  wing:    { name: 'もどりのはね',   kind: 'use', price: 20, effect: { ret: true }, field: true, battle: false, desc: 'はじまりのむらへ もどる' },
  // ぶき
  club:    { name: 'こんぼう',       kind: 'weapon', price: 10,  atk: 2,  desc: 'こうげき+2' },
  bronze:  { name: 'どうのつるぎ',   kind: 'weapon', price: 100, atk: 7,  desc: 'こうげき+7' },
  steel:   { name: 'はがねのけん',   kind: 'weapon', price: 380, atk: 14, desc: 'こうげき+14' },
  // ぼうぐ
  cloth:   { name: 'ぬののふく',     kind: 'armor', price: 10,  def: 2,  desc: 'ぼうぎょ+2' },
  leather: { name: 'かわのよろい',   kind: 'armor', price: 70,  def: 6,  desc: 'ぼうぎょ+6' },
  chain:   { name: 'くさりかたびら', kind: 'armor', price: 300, def: 11, desc: 'ぼうぎょ+11' },
  iron:    { name: 'てつのよろい',   kind: 'armor', price: 480, def: 16, desc: 'ぼうぎょ+16' },
  // どうぐ（そうびできる アクセサリー：1つだけ）
  lifering:{ name: 'いのちのゆびわ', kind: 'acc', price: 400, acc: 'regen', desc: 'あるくと HPが かいふく' },
  boots:   { name: 'はやてのくつ',   kind: 'acc', price: 300, acc: 'speed', desc: 'すばやさ+10・にげやすい' },
  amulet:  { name: 'どくよけのおまもり', kind: 'acc', price: 150, acc: 'poisonguard', desc: 'どくに ならない' },
  coin:    { name: 'こううんのコイン', kind: 'acc', price: 360, acc: 'luck', desc: 'ドロップと ゴールドが ふえる' },
  // だいじなもの
  torch:   { name: 'たいまつ',       kind: 'key', price: 0, desc: 'くらやみを てらす' },
  orb:     { name: 'ひかりのたま',   kind: 'key', price: 0, desc: 'むらの たから' },
};
DATA.accEffects = { regen: 'あるくと HPかいふく', speed: 'すばやさ+10', poisonguard: 'どくを ふせぐ', luck: 'ドロップ・ゴールドUP' };

// ---------- モンスター ----------
// actions: w=出やすさ  type: attack / spell / poison / breath / guard
DATA.monsters = {
  slime:  { name: 'スライム',     hp: 7,  atk: 7,  def: 2,  agi: 3,  exp: 3,  gold: 3,  spr: 'slime',
            actions: [{ type: 'attack', w: 1 }], drop: { item: 'herb', rate: 1 / 8 } },
  rat:    { name: 'ジャイアントラット',   hp: 10, atk: 9,  def: 3,  agi: 6,  exp: 4,  gold: 4,  spr: 'rat',
            actions: [{ type: 'attack', w: 1 }], drop: { item: 'herb', rate: 1 / 8 } },
  bat:    { name: 'バット',   hp: 9,  atk: 10, def: 4,  agi: 13, exp: 5,  gold: 4,  spr: 'bat',
            actions: [{ type: 'attack', w: 1 }], drop: { item: 'boots', rate: 1 / 24 } },
  shroom: { name: '毒キノコ',     hp: 16, atk: 12, def: 6,  agi: 4,  exp: 9,  gold: 8,  spr: 'shroom', weak: { fire: 1.5 },
            actions: [{ type: 'attack', w: 3 }, { type: 'poison', w: 2, msg: 'どくのこなを まきちらした！' }], drop: { item: 'antidote', rate: 1 / 5 } },
  goblin: { name: 'ゴブリン',     hp: 24, atk: 16, def: 8,  agi: 8,  exp: 14, gold: 14, spr: 'goblin',
            actions: [{ type: 'attack', w: 1 }], drop: { item: 'coin', rate: 1 / 20 } },
  skel:   { name: '骸骨兵', hp: 32, atk: 21, def: 14, agi: 9,  exp: 22, gold: 18, spr: 'skel', weak: { fire: 1.5 },
            actions: [{ type: 'attack', w: 1 }], drop: { item: 'herb', rate: 1 / 5 } },
  mage:   { name: '魔道士',     hp: 26, atk: 14, def: 10, agi: 11, exp: 25, gold: 24, spr: 'mage',
            actions: [{ type: 'attack', w: 2 }, { type: 'spell', w: 2, name: 'ファイア', power: [10, 14] }], drop: { item: 'ether', rate: 1 / 6 } },
  golem:  { name: 'ゴーレム', hp: 55, atk: 27, def: 22, agi: 3, exp: 40, gold: 30, spr: 'golem', weak: { fire: 0.5 },
            actions: [{ type: 'attack', w: 3 }, { type: 'guard', w: 1, msg: 'みを かためている！' }], drop: { item: 'lifering', rate: 1 / 12 } },
  dragon: { name: 'エピックドラゴン', hp: 170, atk: 36, def: 20, agi: 12, exp: 300, gold: 0, spr: 'dragon', boss: true,
            actions: [{ type: 'attack', w: 4 }, { type: 'breath', w: 3, name: 'やみのほのお', power: [18, 24] }, { type: 'attack2', w: 1, msg: 'するどい ツメで 2かい こうげき！' }] },
};

// ---------- エンカウント表 ----------
DATA.encounters = {
  south:  { rate: 1 / 18, list: [['slime', 5], ['rat', 4], ['bat', 1]] },
  southF: { rate: 1 / 10, list: [['rat', 2], ['bat', 3], ['shroom', 3]] },
  north:  { rate: 1 / 14, list: [['shroom', 3], ['bat', 2], ['goblin', 4]] },
  northF: { rate: 1 / 9,  list: [['shroom', 2], ['goblin', 5], ['bat', 1]] },
  cave1:  { rate: 1 / 13, list: [['goblin', 3], ['skel', 3], ['mage', 2], ['bat', 1]] },
  cave2:  { rate: 1 / 12, list: [['skel', 3], ['mage', 3], ['golem', 2]] },
};

// ---------- タイル ----------
// pass: 歩ける / enc: エンカウント倍率
DATA.tiles = {
  '.': { spr: 'grass', pass: true },
  ',': { spr: 'grass2', pass: true },
  'F': { spr: 'forest', pass: true, forest: true },
  '^': { spr: 'mountain', pass: false },
  '~': { spr: 'water', pass: false },
  '=': { spr: 'bridge', pass: true },
  ':': { spr: 'path', pass: true },
  'V': { spr: 'village', pass: true },
  'C': { spr: 'caveIcon', pass: true },
  'S': { spr: 'shrineIcon', pass: true },
  'T': { spr: 'tree', pass: false },
  'W': { spr: 'wall', pass: false },
  'f': { spr: 'floor', pass: true },
  'd': { spr: 'door', pass: true },
  'c': { spr: 'counter', pass: false, counter: true },
  'b': { spr: 'bed', pass: false },
  'k': { spr: 'shelf', pass: false },
  'w': { spr: 'well', pass: false },
  '*': { spr: 'flower', pass: true },
  'o': { spr: 'sign', pass: false },
  '#': { spr: 'rock', pass: false },
  'g': { spr: 'cfloor', pass: true },
  '<': { spr: 'stairsUp', pass: true },
  '>': { spr: 'stairsDown', pass: true },
  'X': { spr: 'chest', pass: false },
  'p': { spr: 'spring', pass: false },
  'a': { spr: 'altar', pass: false },
  'P': { spr: 'pedestal', pass: false },
};

// ---------- マップ ----------
DATA.maps = {};
DATA.maps.world = {
  name: 'みどりのくに', bgm: 'field', fill: '^',
  rows: [
    '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
    '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
    '^^^^^^^^^^^^^^^^^^^C^^^^^^^^^^^^^^^^^^^^',
    '^^^^^^^^^^^^^^^^^^.:.^^^^^^^^^^^^^^^^^^^',
    '^^^^^^^^^^^^^^^FF..:..FF^^^^^^^^^^^^^^^^',
    '^^^^^^^^^^^^FFFF...:...FFFF^^^^^^^^^^^^^',
    '^^^^^^^^^^FFFFF....:....FFFFF^^^^^^^^^^^',
    '^^^^^^^^FFFFFF.....:.....FFFFFF^^^^^^^^^',
    '^^^^^^^FFFFFF..,...:......FFFFFF^^^^^^^^',
    '^^^^^^FFFFF........:.....,..FFFFF^^^^^^^',
    '^^^^^FFFF..........:..........FFFF^^^^^^',
    '^^^^^FF.....,......:............FF^^^^^^',
    '^^^^...............:...............^^^^^',
    '^^^~~~~~~~~~~~~~~~~=~~~~~~~~~~~~~~~~~^^^',
    '^^^~~~~~~~~~~~~~~~~=~~~~~~~~~~~~~~~~~^^^',
    '^^^................:................^^^^',
    '^^^................:.....FFFFFF.....^^^^',
    '^^.......FFF.......:....FFFFFFFF.....^^^',
    '^^......FFFFF......:...FFFF,,FFFF....^^^',
    '^^......FFFF.......:::::::::::::::S..^^^',
    '^^.......FF........:...FFFF,,FFFF....^^^',
    '^^.......,.........:....FFFFFFFF.....^^^',
    '^^.................:.....FFFFFF......^^^',
    '^^~~~..............:................^^^^',
    '^^~~~~.............V.......,........^^^^',
    '^^~~~~~..........................~~~^^^^',
    '^^~~~~~~~.....................~~~~~~^^^^',
    '^^^~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^^^^',
    '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
    '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
  ],
  // y座標でエリアを分ける（川より北は てごわい）
  encounter: (x, y, t) => (y <= 12 ? (t.forest ? 'northF' : 'north') : (t.forest ? 'southF' : 'south')),
  warps: [
    { x: 19, y: 24, to: 'town', tx: 9, ty: 16, dir: 'up' },
    { x: 34, y: 19, to: 'shrine', tx: 4, ty: 7, dir: 'up' },
    { x: 19, y: 2, to: 'cave1', tx: 5, ty: 18, dir: 'up', need: 'torch', needMsg: ['どうくつの なかは まっくらで', 'なにも みえない……', 'あかりが ひつようだ。'] },
  ],
  npcs: [],
};

DATA.maps.town = {
  name: 'はじまりのむら', bgm: 'town', fill: 'T', safe: true,
  rows: [
    'TTTTTTTTTTTTTTTTTTTT',
    'T*....WWWWWWWW....*T',
    'T.....WffffffW..T..T',
    'T..T..WffffffW.....T',
    'T.....WffffffW.....T',
    'T.....WWWdWWWW..*..T',
    'T*...*...:.....*...T',
    'TWWWWWW..:...WWWWWWT',
    'TWbfbfW..:...WkkkkWT',
    'TWffffW..:...WffffWT',
    'TWfcccW..:...WcccfWT',
    'TWffffW..:...WffffWT',
    'TWWWdWW..:...WWdWWWT',
    'T...:::::::::::::..T',
    'T*.T.....:...o...*.T',
    'T....w...:.........T',
    'T..*.....:......T..T',
    'TTTTTTTTT:TTTTTTTTTT',
  ],
  warps: [{ x: 9, y: 17, to: 'world', tx: 19, ty: 24, dir: 'down' }],
  npcs: [
    { id: 'elder', x: 9, y: 2, spr: 'elder', talk: 'elder' },
    { id: 'inn', x: 4, y: 9, spr: 'man', talk: 'inn' },
    { id: 'shop', x: 15, y: 9, spr: 'merchant', talk: 'shop' },
    { id: 'woman', x: 4, y: 14, spr: 'woman', move: true, talk: 'woman' },
    { id: 'boy', x: 16, y: 3, spr: 'boy', move: true, talk: 'boy' },
    { id: 'guard', x: 11, y: 16, spr: 'guard', talk: 'guard' },
    { id: 'oldman', x: 6, y: 15, spr: 'oldman', talk: 'oldman' },
    { id: 'girl', x: 11, y: 4, spr: 'woman', move: true, talk: 'girl' },
  ],
  signs: [{ x: 13, y: 14, text: ['「はじまりのむら」', 'きた：くらやみのどうくつ', 'ひがし：せんにんの ほこら'] }],
};

DATA.maps.shrine = {
  name: 'せんにんの ほこら', bgm: 'shrine', fill: 'W', safe: true,
  rows: [
    'WWWWWWWWWW',
    'WffffffffW',
    'WfaffffafW',
    'WffffffffW',
    'WffffffffW',
    'WffffffffW',
    'WffffffffW',
    'WffffffffW',
    'WWWWdWWWWW',
  ],
  warps: [{ x: 4, y: 8, to: 'world', tx: 34, ty: 19, dir: 'down' }],
  npcs: [{ id: 'hermit', x: 4, y: 2, spr: 'hermit', talk: 'hermit' }],
};

DATA.maps.cave1 = {
  name: 'くらやみのどうくつ B1', bgm: 'cave', fill: '#', dark: true, encounter: () => 'cave1',
  rows: [
    '########################',
    '#gggg#######gggggggggg##',
    '#gXgg#######g########g##',
    '#gggg#ggggggggggggg#gg##',
    '##g###g#######g###g#g###',
    '##g###g#gggggggg#gg#gg##',
    '##gggggg#######g#g##gg##',
    '######g#ggggg#g#g#gggg##',
    '#gggggg#g###g#ggg#g#####',
    '#g#####g#gXg#####g#gg###',
    '#g#gggggg#g#######ggg###',
    '#g#g#####gg#gggggggg####',
    '#ggg#ggggg###g######g###',
    '###g#g####gggggggg#gg###',
    '#ggg#gggg##g###g>g#g####',
    '#g####g#gg#g###ggg#gg###',
    '#g##ggg##gggggg###ggg###',
    '#ggggggg#g####gggggg####',
    '#####<##################',
    '########################',
  ],
  warps: [
    { x: 5, y: 18, to: 'world', tx: 19, ty: 2, dir: 'down' },
    { x: 16, y: 14, to: 'cave2', tx: 2, ty: 16, dir: 'right' },
  ],
  chests: [
    { x: 2, y: 2, flag: 'c1a', item: 'ether' },
    { x: 10, y: 9, flag: 'c1b', item: 'iron' },
  ],
  npcs: [],
};

DATA.maps.cave2 = {
  name: 'くらやみのどうくつ B2', bgm: 'cave', fill: '#', dark: true, encounter: () => 'cave2',
  rows: [
    '######################',
    '#######gggggggg#######',
    '#######ggggPggg#######',
    '#######gggggggg#######',
    '##########ggg#########',
    '#gggggg###ggg###gggXg#',
    '#gXggg#####g####ggggg#',
    '#ggggg#gggggggggggggg#',
    '###g###g#######g###g##',
    '#ggggggg#gggggg#ggggg#',
    '#g######g#####g#g#####',
    '#g#ggggggg#ggg#g#gggg#',
    '#g#g#####g#gpg#ggg##g#',
    '#ggg#ggggg#ggg#####gg#',
    '#####g###g#g#gg####g##',
    '#ggggg#gggggggg#ggg#g#',
    '#g<ggggg####g##gggggg#',
    '######################',
  ],
  warps: [{ x: 2, y: 16, to: 'cave1', tx: 16, ty: 14, dir: 'left' }],
  chests: [
    { x: 2, y: 6, flag: 'c2a', item: 'lifering' },
    { x: 19, y: 5, flag: 'c2b', gold: 200 },
  ],
  springs: [{ x: 12, y: 12 }],
  // ボスの部屋の入り口
  triggers: [{ x: 10, y: 4, w: 3, h: 1, event: 'boss', unless: 'bossDown' }],
  npcs: [{ id: 'dragon', x: 10, y: 1, spr: 'dragonMap', big: true, talk: 'dragon', unless: 'bossDown' }],
  pedestal: { x: 11, y: 2 },
};

// ---------- お店 ----------
DATA.shops = {
  town: { greet: 'いらっしゃい！ なんの ようだい？', items: ['herb', 'antidote', 'ether', 'wing', 'bronze', 'steel', 'leather', 'chain', 'amulet'] },
};
DATA.innPrice = 8;

// ---------- 会話・イベント ----------
// G は ゲーム側の API（say / choose / give / flag / battle など）
DATA.talks = {
  async elder(G) {
    if (G.flag('cleared')) { await G.say(['ありがとう {name}よ。', 'むらは すっかり', 'あかるさを とりもどした。']); await G.say(['……じつは とおい くにでも', 'やみが ひろがっていると きく。', 'いつか ちからを かしてくれ。']); return; }
    if (G.has('orb')) { await G.event('ending'); return; }
    if (!G.flag('quest')) {
      await G.say(['おお {name}よ。', 'よくぞ きてくれた。']);
      await G.say(['ゆうべ むらの たから', '「ひかりのたま」が', 'まものに うばわれてしまった。']);
      await G.say(['まものは きたの', 'くらやみのどうくつへ', 'にげこんだそうじゃ。']);
      await G.say(['ひかりが きえて むらの まわりにも', 'まものが うろつきだした……', 'どうか たまを とりもどしてくれ！']);
      await G.say(['すくないが これを つかってくれ。']);
      G.setFlag('quest'); G.addGold(120);
      G.sfx('item');
      await G.say(['{name}は 120ゴールドを', 'うけとった！']);
      await G.say(['どうくつは まっくらじゃ。', 'ひがしの ほこらに すむ', 'せんにんを たずねるがよい。']);
      return;
    }
    if (!G.flag('torch')) { await G.say(['ひがしの ほこらの せんにんなら', 'あかりを もっておるはずじゃ。', 'みちに そって ひがしへ ゆけ。']); return; }
    await G.say(['きたの どうくつは', 'はしを わたった さきじゃ。', 'たのんだぞ {name}よ。']);
  },
  async inn(G) {
    const price = DATA.innPrice;
    await G.say(['たびびとの やどやへ ようこそ。', `ひとばん ${price}ゴールドですが`, 'おとまりに なりますか？'], { keep: true });
    const c = await G.choose(['はい', 'いいえ']);
    if (c !== 0) { await G.say(['またの おこしを', 'おまちしております。']); return; }
    if (G.gold() < price) { await G.say(['おや ゴールドが', 'たりないようですね。']); return; }
    G.addGold(-price);
    await G.say(['それでは ごゆっくり', 'おやすみください。']);
    await G.sleep();
    await G.say(['おはようございます。', 'HPと MPが かいふくしました。', 'いってらっしゃいませ。']);
  },
  async shop(G) { await G.shop('town'); },
  async woman(G) { await G.say(['やどやで やすむと', 'HPも MPも ぜんぶ', 'かいふくするわよ。']); },
  async girl(G) {
    if (G.flag('bossDown')) { await G.say(['どうくつの ほうから', 'まぶしい ひかりが みえたの！']); return; }
    await G.say(['レベルが あがると', 'じゅもんを おぼえるんだって。', 'ファイアは キノコに よくきくの。']);
  },
  async boy(G) { await G.say(['STARTボタンで メニュー！', 'セーブも できるよ。', 'SELECTで おとの オン・オフ！']); },
  async guard(G) {
    if (!G.flag('quest')) { await G.say(['そんちょうさまが', 'おまちだぞ。きたの いえだ。']); return; }
    await G.say(['みなみの そうげんは', 'よわい まものばかりだが', 'かわの きたは てごわいぞ。']);
    await G.say(['もりの なかは まものが', 'でやすいから きをつけろ。']);
  },
  async oldman(G) { await G.say(['毒キノコの どくには', 'こまったもんじゃ。', 'どくよけの おまもりが あれば……']); },
  async hermit(G) {
    if (!G.flag('torch')) {
      await G.say(['ほっほっ わしは', 'ほこらの せんにんじゃ。']);
      await G.say(['くらやみのどうくつへ', 'ゆくのか？ ならば', 'この あかりを もってゆけ。']);
      G.setFlag('torch'); G.addItem('torch');
      G.sfx('item');
      await G.say(['{name}は たいまつを', 'てにいれた！']);
      await G.say(['どうくつの おくには', 'やみの りゅうが ひそむ。', 'じゅうぶん きたえてから ゆくのじゃ。']);
      await G.say(['ゴーレムには ほのおが', 'ききにくい。おぼえておけ。']);
    }
    await G.say(['つかれたら いのりを', 'ささげていくがよい。', 'いのりますか？'], { keep: true });
    const c = await G.choose(['はい', 'いいえ']);
    if (c === 0) { G.fullHeal(); G.sfx('heal'); await G.say(['ふしぎな ちからに つつまれ', 'HPと MPが かいふくした！']); }
    else await G.say(['きをつけてゆくのじゃぞ。']);
  },
  async dragon(G) { await G.event('boss'); },
};

DATA.events = {
  async boss(G) {
    if (G.flag('bossDown')) return;
    G.bgm(null);
    await G.say(['グオオオオ……！'], { shake: true });
    await G.say(['「ひかりのたまを', 'とりかえしに きたか', 'ちいさき ものよ。」']);
    await G.say(['「この たまの ちからで', 'せかいを やみに', 'そめてくれるわ！」']);
    const r = await G.battle('dragon');
    if (r === 'win') {
      G.setFlag('bossDown'); G.saveAuto();
      await G.say(['エピックドラゴンは', 'やみに とけて きえた……']);
      await G.say(['おくの だいざで', 'なにかが ひかっている。']);
    }
  },
  async pedestal(G) {
    if (!G.flag('bossDown')) return;
    if (G.has('orb')) { await G.say(['からっぽの だいざだ。']); return; }
    G.addItem('orb'); G.sfx('fanfare');
    await G.say(['{name}は', 'ひかりのたまを とりもどした！']);
    await G.say(['むらへ もどって', 'そんちょうに', 'ほうこくしよう。']);
  },
  async ending(G) {
    await G.say(['おお……！ それは まさしく', 'ひかりのたま！']);
    await G.say(['ありがとう {name}よ。', 'これで むらに へいわが もどる。']);
    await G.ending();
  },
};

DATA.intro = [
  ['ここは みどりのくに。', 'ひかりのたまに まもられた', 'しずかな くに。'],
  ['ある よる、', 'やみの りゅうが あらわれ', 'たまを うばいさった……'],
  ['ひかりを うしなった くにに', 'まものが あふれだす。'],
  ['いま、ひとりの わかものが', 'たびだとうとしていた――'],
];
DATA.endingText = [
  ['こうして みどりのくにに', 'ひかりが もどった。'],
  ['むらびとたちは', '{name}を たたえ', 'ゆうしゃと よんだ。'],
  ['しかし とおい ちの はてで', 'あらたな やみが', 'うごめきはじめていた……'],
  ['{name}の たびは', 'まだ はじまった', 'ばかりである――'],
];

// ---------- BGM（かんたんな ピコピコ音楽） ----------
// 1文字の音名 + オクターブ数字, '-'で伸ばす, 'r'は休符。1マス = 1拍の 1/2
// 任意トラック: harm=ハモリ(矩形波) drum=ノイズドラム(k s h c / 戦闘は kick+crash も可)。
// battle は ヘ短調（ハーモニックマイナー）の重厚なダークファンタジー戦闘曲。1マス=16分音符（tempo 256 = 128BPM、24小節ループ）。leadVoice/bassVoice は戦闘専用（他BGMは従来の square+triangle）。
DATA.bgm = {
  title: { tempo: 150, lead: 'E5 - G5 - C6 - B5 A5 G5 - E5 - D5 E5 F5 - G5 - - - E5 - G5 - C6 - D6 C6 B5 - G5 - A5 B5 C6 - - - - -', bass: 'C3 - - - G3 - - - A2 - - - E3 - - - F2 - - - G2 - - - C3 - G2 - C3 - - -' },
  town:  { tempo: 132, lead: 'G4 - E4 G4 C5 - B4 A4 G4 - E4 - D4 - - - F4 - A4 F4 D4 - E4 F4 G4 - - - r - - - G4 - E4 G4 C5 - D5 C5 B4 - G4 - A4 - B4 - C5 - - - G4 - E4 - C4 - - - r - - -', bass: 'C3 - G3 - C3 - G3 - G2 - D3 - G2 - D3 - F2 - C3 - F2 - C3 - G2 - D3 - G2 - D3 - C3 - G3 - A2 - E3 - F2 - C3 - G2 - D3 - C3 - G2 - C3 - - - - - - -' },
  field: { tempo: 144, lead: 'C5 - - G4 C5 D5 E5 - D5 C5 D5 - G4 - - - A4 - - F4 A4 C5 F5 - E5 D5 C5 - D5 - - - E5 - - C5 E5 G5 A5 - G5 F5 E5 - D5 - E5 F5 G5 - E5 - C5 - D5 - C5 - - - r - - -', bass: 'C3 - C3 - G2 - G2 - G2 - G2 - D3 - D3 - F2 - F2 - C3 - C3 - G2 - G2 - D3 - D3 - C3 - C3 - A2 - A2 - F2 - F2 - G2 - G2 - C3 - G2 - C3 - - - - - - -' },
  cave:  { tempo: 104, lead: 'A4 - - C5 B4 - - E4 F4 - E4 - D#4 - - - A4 - - C5 D5 - - E5 F5 - E5 - D5 - - -', bass: 'A2 - E3 - A2 - E3 - D3 - A2 - B2 - E2 - A2 - E3 - A2 - E3 - F2 - C3 - E2 - B2 -' },
  shrine:{ tempo: 96,  lead: 'E5 - - - D5 - - - C5 - - - B4 - - - A4 - - - B4 - C5 - D5 - - - - - - -', bass: 'A2 - - - G2 - - - F2 - - - E2 - - - D2 - - - E2 - - - A2 - - - - - - -' },
  battle:{ tempo: 256, leadVoice: 'leadfat', leadVol: 0.36, bassVoice: 'bassfat', bassVol: 0.68, harmVoice: 'harmfat', harmVol: 0.13, drumVoice: 'drumfat', drumVol: 0.22, lead: 'F3 r F3 r F3 G#3 C4 - F3 r F3 r F3 G#3 C4 - D#4 r r r D#3 G3 A#3 - C#4 r D#3 r D#3 G3 A#3 - C#3 r C#3 r C#3 F3 G#3 - C#3 r C#3 r C#3 F3 G#3 - B3 r r r C3 E3 G3 - A#3 r C3 r C3 E3 G3 - F3 r F3 r F3 C4 D#4 - F3 r F3 r F3 C4 D#4 - F4 r r r D#3 A#3 C#4 - D#4 r D#3 r D#3 A#3 C#4 - C#3 r C#3 r C#3 G#3 B3 - C#3 r C#3 r C#3 G#3 B3 - C#4 r r r C3 G3 A#3 - C4 r C3 r C3 G3 A#3 - G#3 - - - C4 - - - G#3 - F3 - D#3 - - - F3 - - - G#3 - - - F3 - D#3 - C#3 - - - C#4 - - - F3 - - - C#4 - C4 - A#3 - - - E4 - - - C4 - - - A#3 - G#3 - G3 - - - G#3 - - - C4 - - - F4 - D#4 - C4 - - - F4 - - - G#3 - - - C#4 - C4 - G#3 - - - E4 - G4 - A#3 - G#3 - G3 - E4 - C4 - - - C4 D#4 E4 F4 - - - - r r r r r r r r F3 r F3 r F3 G#3 C4 - F3 r F3 r F3 G#3 C4 - D#4 r r r D#3 G3 A#3 - C#4 r D#3 r D#3 G3 A#3 - C#3 r C#3 r C#3 F3 G#3 - C#3 r C#3 r C#3 F3 G#3 - B3 r r r C3 E3 G3 - A#3 r C3 r C3 E3 G3 - C#3 r C#3 r C#3 E3 G#3 r C#3 r C#3 r C#3 E3 G#3 B3 C3 r C3 r C3 E3 G3 r C3 r C3 r C3 E3 G3 C4 C3 r C3 r C3 E3 G3 r C3 r C3 r C3 E3 G3 C4 C3 D#3 E3 F3 G3 G#3 A#3 C4 D#4 E4 F4 G#4 F4 - - -', bass: 'F1 r F1 r F1 F2 C3 - F1 r F1 r F1 F2 C3 - F2 r r r D#1 D#2 A#2 - D#2 r D#1 r D#1 D#2 A#2 - C#1 r C#1 r C#1 C#2 G#2 - C#1 r C#1 r C#1 C#2 G#2 - C#2 r r r C2 C3 G3 - C3 r C2 r C2 C3 G3 - F1 r F1 r F1 F2 C3 - F1 r F1 r F1 F2 C3 - F2 r r r D#1 D#2 A#2 - D#2 r D#1 r D#1 D#2 A#2 - C#1 r C#1 r C#1 C#2 G#2 - C#1 r C#1 r C#1 C#2 G#2 - C#2 r r r C2 C3 G3 - C3 r C2 r C2 C3 G3 - F1 r F1 r F1 r F2 r F1 r F1 r F1 r F2 r C#1 r C#1 r C#1 r C#2 r C#1 r C#1 r C#1 r C#2 r A#1 r A#1 r A#1 r A#2 r A#1 r A#1 r A#1 r A#2 r C2 r C2 r C2 r C3 r C2 r C2 r C2 r C3 r F1 r F1 r F1 r F2 r F1 r F1 r F1 r F2 r C#1 r C#1 r C#1 r C#2 r C#1 r C#1 r C#1 r C#2 r C2 r C2 r C2 r C3 r C2 r C2 r C2 r C3 r C2 r C2 r C2 r C3 r C2 r C2 r C2 r C3 r F1 r F1 r F1 F2 C3 - F1 r F1 r F1 F2 C3 - F2 r r r D#1 D#2 A#2 - D#2 r D#1 r D#1 D#2 A#2 - C#1 r C#1 r C#1 C#2 G#2 - C#1 r C#1 r C#1 C#2 G#2 - C#2 r r r C2 C3 G3 - C3 r C2 r C2 C3 G3 - C#1 r C#1 r C#1 r C#1 r C#1 r C#1 r C#1 r C#1 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r C2 r', harm: 'C4 r C4 r C4 r r r C4 r C4 r C4 r r r r r r r A#3 r r r r r A#3 r A#3 r r r G#3 r G#3 r G#3 r r r G#3 r G#3 r G#3 r r r r r r r G3 r r r r r G3 r G3 r r r C4 - C4 - C4 - r r C4 - C4 - C4 - r r r r r r A#3 - r r r r A#3 - A#3 - r r G#3 - G#3 - G#3 - r r G#3 - G#3 - G#3 - r r r r r r G3 - r r r r G3 - G3 - r r r r C4 - r r G#3 - r r C4 - r r F3 - r r G#3 - r r F3 - r r G#3 - r r C#3 - r r F3 - r r C#3 - r r F3 - r r A#3 - r r G3 - r r E3 - r r G3 - r r C3 - r r C4 - r r G#3 - r r C4 - r r F3 - r r G#3 - r r F3 - r r G#3 - r r C#3 - r r G3 - r r E3 - r r G3 - r r C3 - r r G3 - r r E3 - r r G3 - r r C3 - C4 r C4 r C4 r r r C4 r C4 r C4 r r r r r r r A#3 r r r r r A#3 r A#3 r r r G#3 r G#3 r G#3 r r r G#3 r G#3 r G#3 r r r r r r r G3 r r r r r G3 r G3 r r r G#3 r G#3 r G#3 r r r G#3 r G#3 r G#3 r r r G3 r G3 r G3 r r r G3 r G3 r G3 r r r G3 r G3 r G3 r r r G3 r G3 r G3 r r r r r r r r r r r r r r r r r r r', drum: 'c r k r s r h r k r k r s r h r k r r r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r r r s r h r k r k r s r s s c r k r s r h r k r k r s r h r k r r r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r r r s r h r k r k r s r s s c r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r c r k r s r h r k r k r s r h r k r r r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r r r s r h r k r k r s r s s k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r h r k r k r s r s s s s s s s s s s s s s s s s s s' },
  boss:  { tempo: 184, lead: 'A4 C5 E5 A5 G#5 - E5 - F5 E5 D5 C5 B4 - G#4 - A4 C5 E5 A5 B5 - G#5 - A5 - - - E5 - - -', bass: 'A2 A2 A2 A2 E2 E2 E2 E2 F2 F2 F2 F2 E2 E2 E2 E2 A2 A2 A2 A2 E2 E2 E2 E2 A2 A2 E2 E2 A2 A2 A2 A2' },
  ending:{ tempo: 108, lead: 'C5 - E5 - G5 - - - F5 - E5 - D5 - - - E5 - C5 - A4 - - - B4 - C5 - D5 - - - C5 - E5 - G5 - - - A5 - G5 - F5 - - - E5 - D5 - C5 - B4 - C5 - - - - - - -', bass: 'C3 - G3 - C3 - G3 - G2 - D3 - G2 - D3 - A2 - E3 - A2 - E3 - G2 - D3 - G2 - D3 - C3 - G3 - C3 - G3 - F2 - C3 - F2 - C3 - G2 - D3 - G2 - D3 - C3 - G2 - C3 - - -' },
};
