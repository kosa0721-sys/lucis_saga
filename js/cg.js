// ===== イベントCG（160x96・DMG 4色） =====
// 場面の流れ（DATA.introScenes）と絵を分けてある。
// 本番のCG画像ができたら DATA.introScenes[i].img に 160x96 の PNG パスを入れるだけで差し替わる。
// 画像が無い・読み込み失敗のときは、ここのコード生成ドット絵（SPR['cg_' + key]）を使う。
'use strict';
const CG = {
  W: 160, H: 96,
  imgs: {},
  // 外部画像の先読み（失敗しても止まらない）
  preload(scenes) {
    (scenes || []).forEach(sc => {
      if (!sc.img || this.imgs[sc.img]) return;
      const im = new Image(); im.onload = () => { im.ok = true; }; im.onerror = () => { im.ok = false; };
      im.src = sc.img; this.imgs[sc.img] = im;
    });
  },
  // 外部画像（全画面 320x288）が 読めているか
  ready(sc) { const im = sc && sc.img && this.imgs[sc.img]; return !!(im && im.ok); },
  get(sc) {
    if (!sc) return null;
    const im = sc.img && this.imgs[sc.img];
    if (im && im.ok) return im;
    return SPR['cg_' + sc.cg] || null;
  },
  draw(sc, x = 0, y = 0) {
    const c = this.get(sc); if (!c) return;
    ctx.drawImage(c, 0, 0, c.width, c.height, x, y, this.W, this.H);
  },
};

// ---------- 共通パーツ ----------
function cgSparkle(r, x, y, c, s = 2) { // ＋型のきらめき
  for (let i = -s; i <= s; i++) { r.px(x + i, y, c); r.px(x, y + i, c); }
  if (s >= 3) { r.px(x - 1, y - 1, c); r.px(x + 1, y - 1, c); r.px(x - 1, y + 1, c); r.px(x + 1, y + 1, c); }
}
function cgStar(cx, cy, n, R, rIn, rot = 0) { // 星形ポリゴン
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? rIn : R; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return pts;
}
function cgSkyline(r, y0, y1, seed, c, win) { // 夜のビル街
  const rnd = seeded(seed); let x = 0;
  while (x < r.w) {
    const w = 8 + Math.floor(rnd() * 12), h = y0 + Math.floor(rnd() * (y1 - y0));
    r.rect(x, h, w, r.h - h, c);
    for (let yy = h + 3; yy < r.h - 2; yy += 4) for (let xx = x + 2; xx < x + w - 2; xx += 3) if (rnd() < 0.35) r.px(xx, yy, win);
    x += w + (rnd() < 0.3 ? 1 : 0);
  }
}

// ---------- 01: 残業つづきの サラリーマン ----------
function cgOffice() {
  const r = new Raster(160, 96);
  r.rect(0, 0, 160, 96, 1);                          // かべ
  for (let y = 4; y < 66; y += 8) r.line(0, y, 159, y, 1); // （かべの模様は控えめ）
  // 窓（左）: 夜空・三日月・ビル
  const win = new Raster(56, 48); win.rect(0, 0, 56, 48, 3);
  cgSkyline(win, 22, 38, 7, 2, 1);
  win.ell(14, 10, 6, 6, 0); win.ell(17, 8, 5.5, 5.5, 3);   // 三日月
  [[30, 6], [44, 12], [38, 3], [6, 22]].forEach(([x, y]) => win.px(x, y, 1));
  r.rect(4, 6, 60, 52, 3); r.rect(6, 8, 56, 48, 2);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 56; x++) { const v = win.get(x, y); if (v >= 0) r.px(6 + x, 8 + y, v); }
  r.rect(33, 8, 2, 48, 3); r.rect(6, 31, 56, 2, 3);  // 窓わく
  r.rect(4, 56, 60, 3, 2);                           // 窓台
  // かべ時計（右上）: 2じ すぎ
  r.ell(136, 20, 12, 12, 3); r.ell(136, 20, 10, 10, 0);
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; r.px(Math.round(136 + Math.sin(a) * 8), Math.round(20 - Math.cos(a) * 8), k % 3 ? 1 : 3); }
  r.line(136, 20, 136, 12, 3); r.line(136, 20, 141, 17, 3, 2); r.px(136, 20, 2);
  // 机
  r.rect(0, 66, 160, 30, 2); r.line(0, 66, 159, 66, 3); r.line(0, 67, 159, 67, 1);
  for (let x = 8; x < 160; x += 22) r.line(x, 74, x + 10, 74, 3);
  // 書類の山（左）
  for (let i = 0; i < 7; i++) { const y = 62 - i * 3, dx = (i % 2) * 2 - 1; r.rect(14 + dx, y, 28, 3, 3); r.rect(15 + dx, y, 26, 2, 0); }
  r.rect(18, 40, 20, 3, 3); r.rect(19, 40, 18, 2, 0);
  // マグカップ（右）と ゆげ
  r.rect(132, 54, 12, 13, 3); r.rect(133, 55, 10, 11, 0); r.rect(133, 55, 10, 2, 2);
  r.ell(146, 60, 3, 4, 3); r.ell(146, 60, 1.5, 2.2, 1);
  r.line(135, 50, 137, 46, 0); r.line(137, 46, 135, 42, 0); r.line(140, 50, 142, 45, 0);
  // サラリーマン（50さい・スーツ・つかれた顔で うなだれる）
  const m = new Raster(160, 96);
  m.poly([[46, 68], [50, 52], [60, 45], [86, 45], [96, 52], [100, 68]], 3);        // 肩・スーツ
  m.poly([[66, 45], [73, 58], [80, 45]], 0); m.line(73, 49, 73, 60, 2, 2);          // シャツのえり・ネクタイ（ゆるんでいる）
  m.rect(70, 47, 6, 2, 0);
  m.rect(68, 40, 10, 6, 0);                                                           // 首
  m.ell(73, 33, 10, 11, 0);                                                           // 顔（すこし うつむき）
  m.poly([[62, 32], [63, 24], [70, 20], [80, 21], [85, 27], [85, 32], [81, 26], [72, 25], [66, 28]], 3); // 髪（うすい）
  [[68, 23], [75, 22], [82, 26]].forEach(([x, y]) => m.px(x, y, 1));                   // しらが
  m.rect(62, 31, 2, 5, 0); m.rect(84, 31, 2, 5, 0);                                   // 耳
  m.line(66, 32, 70, 33, 3); m.line(76, 33, 80, 32, 3);                               // たれた目
  m.line(66, 35, 69, 35, 1); m.line(77, 35, 80, 35, 1);                               // 目の下のくま
  m.px(72, 37, 2); m.line(70, 41, 76, 41, 3); m.px(69, 42, 3); m.px(77, 42, 3);       // 鼻・への字口
  m.line(65, 29, 69, 30, 3); m.line(77, 30, 81, 29, 3);                               // まゆ
  m.rect(48, 60, 22, 6, 3); m.rect(80, 60, 20, 6, 3);                                 // 腕
  m.rect(66, 61, 6, 5, 0); m.rect(78, 61, 6, 5, 0);                                   // 手
  m.outline(3);
  for (let i = 0; i < m.g.length; i++) if (m.g[i] >= 0) r.g[i] = m.g[i];
  // あせ
  r.px(87, 24, 0); r.px(88, 25, 0); r.px(88, 26, 0); r.px(87, 26, 3);
  // ノートPC（右手前・背面がこちら、画面の光が 顔に あたる）
  r.poly([[96, 66], [128, 66], [126, 42], [98, 42]], 3);
  r.poly([[98, 64], [126, 64], [124, 44], [100, 44]], 2);
  r.ell(112, 54, 3, 3, 1);
  r.line(97, 41, 125, 41, 0);                                                         // 画面の光（ふち）
  r.rect(92, 66, 40, 2, 3);
  return r.canvas();
}

// ---------- 02: 夜の交差点・トラックの光（ショッキング表現なし） ----------
function cgTruck() {
  const r = new Raster(160, 96);
  r.rect(0, 0, 160, 96, 3);
  cgSkyline(r, 14, 40, 21, 2, 1);
  [[12, 6], [40, 3], [70, 9], [128, 4]].forEach(([x, y]) => r.px(x, y, 1));
  // 道路と横断歩道
  r.rect(0, 62, 160, 34, 3); r.line(0, 62, 159, 62, 2);
  for (let i = 0; i < 9; i++) r.poly([[i * 18 - 4, 94], [i * 18 + 8, 94], [i * 18 + 12, 70], [i * 18 + 2, 70]], 2);
  // ライトの光（左へ のびる）
  r.poly([[118, 70], [0, 46], [0, 94], [118, 80]], 1);
  // トラック（右・正面より）
  r.rect(110, 22, 50, 54, 3);
  r.rect(112, 24, 48, 22, 1); r.line(112, 34, 159, 34, 2);       // 荷台
  r.rect(112, 48, 46, 26, 2);                                     // キャブ
  r.rect(116, 50, 38, 10, 3); r.line(118, 51, 124, 59, 1); r.line(122, 51, 128, 59, 1); // 窓と反射
  for (let y = 64; y < 72; y += 2) r.line(126, y, 144, y, 3);    // グリル
  r.ell(119, 67, 5, 4, 0); r.ell(153, 67, 5, 4, 0);               // ヘッドライト
  r.rect(112, 74, 48, 4, 3); r.ell(120, 80, 6, 5, 3); r.ell(150, 80, 6, 5, 3);
  r.ell(120, 80, 2, 2, 2); r.ell(150, 80, 2, 2, 2);
  // まぶしい フラッシュ（星形）
  r.poly(cgStar(70, 52, 8, 34, 14, 0.2), 1);
  r.poly(cgStar(70, 52, 8, 24, 10, 0.6), 0);
  r.ell(70, 52, 9, 9, 0);
  cgSparkle(r, 100, 24, 0, 3); cgSparkle(r, 42, 22, 1, 2); cgSparkle(r, 96, 84, 0, 2);
  // はねとばされる 男（シルエット・左）
  const m = new Raster(160, 96);
  m.ell(30, 38, 5, 5, 3);                                         // 頭
  m.line(31, 44, 24, 60, 3, 6);                                   // 胴（スーツ）
  m.line(33, 46, 44, 38, 3, 3); m.line(28, 46, 18, 36, 3, 3);    // 両腕（ばんざい）
  m.line(24, 60, 14, 70, 3, 4); m.line(25, 60, 34, 72, 3, 4);    // 両足
  m.rect(48, 22, 9, 6, 3); m.line(50, 21, 54, 21, 3);            // とんでいく かばん
  m.outline(0);
  for (let i = 0; i < m.g.length; i++) if (m.g[i] >= 0) r.g[i] = m.g[i];
  // 動きの線
  r.line(6, 30, 14, 34, 1); r.line(4, 42, 12, 44, 1); r.line(6, 54, 12, 54, 1);
  return r.canvas();
}

// ---------- 03: 光の女神 ----------
function cgGoddess() {
  const r = new Raster(160, 96);
  r.rect(0, 0, 160, 96, 3);
  r.ell(80, 40, 66, 60, 2); r.ell(80, 38, 50, 46, 1);
  for (let y = 0; y < 96; y++) for (let x = 0; x < 160; x++) { const dx = (x + .5 - 80) / 40, dy = (y + .5 - 36) / 38; if (dx * dx + dy * dy < 1 && (x + y) % 2 === 0) r.px(x, y, 0); }
  // 光の筋
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + 0.26; r.line(80 + Math.cos(a) * 50, 38 + Math.sin(a) * 46, 80 + Math.cos(a) * 62, 38 + Math.sin(a) * 56, 1); }
  // 翼（左右対称）
  const wing = new Raster(160, 96);
  wing.poly([[76, 34], [56, 18], [30, 12], [22, 20], [30, 26], [20, 32], [30, 38], [22, 46], [36, 48], [50, 52], [74, 46]], 0);
  for (let i = 0; i < 4; i++) wing.line(70 - i * 2, 40, 30 + i * 2, 18 + i * 8, 1);
  for (let y = 0; y < 96; y++) for (let x = 0; x < 80; x++) { const v = wing.get(x, y); if (v >= 0) { wing.px(159 - x, y, v); } }
  wing.outline(2);
  for (let i = 0; i < wing.g.length; i++) if (wing.g[i] >= 0) r.g[i] = wing.g[i];
  const fig = new Raster(160, 96);
  // 流れる髪
  fig.poly([[72, 18], [66, 30], [64, 50], [70, 56], [72, 40]], 1);
  fig.poly([[88, 18], [94, 30], [96, 50], [90, 56], [88, 40]], 1);
  // ドレス
  fig.poly([[74, 28], [86, 28], [92, 50], [104, 96], [56, 96], [68, 50]], 0);
  for (const [x0, x1] of [[76, 70], [80, 80], [84, 92]]) fig.line(x0, 40, x1, 95, 1);
  fig.line(73, 40, 87, 40, 2);                                                         // 帯
  // 広げた腕
  fig.line(74, 31, 58, 42, 0, 2); fig.line(86, 31, 102, 42, 0, 2);
  fig.ell(57, 43, 2, 2, 0); fig.ell(103, 43, 2, 2, 0);
  // 頭・顔・輪
  fig.ell(80, 21, 6, 7, 0); fig.poly([[73, 20], [80, 13], [87, 20], [84, 16], [76, 16]], 1);
  fig.px(77, 22, 3); fig.px(83, 22, 3); fig.px(76, 21, 2); fig.px(84, 21, 2); fig.line(79, 26, 81, 26, 2);
  const halo = new Raster(160, 96); halo.ell(80, 8, 10, 3, 0); halo.ell(80, 8, 7, 1.5, -1);
  for (let y = 6; y <= 10; y++) for (let x = 72; x <= 88; x++) if (Math.abs((x + .5 - 80) / 7) ** 2 + Math.abs((y + .5 - 8) / 1.5) ** 2 <= 1) halo.g[y * 160 + x] = -1;
  halo.outline(2);
  fig.outline(2);
  for (let i = 0; i < fig.g.length; i++) if (fig.g[i] >= 0) r.g[i] = fig.g[i];
  for (let i = 0; i < halo.g.length; i++) if (halo.g[i] >= 0) r.g[i] = halo.g[i];
  // きらめき
  [[20, 8, 2], [140, 10, 3], [130, 64, 2], [150, 40, 2], [10, 52, 2], [114, 86, 2], [48, 70, 1]].forEach(([x, y, s]) => cgSparkle(r, x, y, 0, s));
  // 見上げる 男（うしろすがた・左下）
  const m = new Raster(160, 96);
  m.ell(24, 72, 7, 8, 3); m.ell(24, 96, 20, 15, 3);
  m.outline(1);
  for (let i = 0; i < m.g.length; i++) if (m.g[i] >= 0) r.g[i] = m.g[i];
  r.line(19, 66, 27, 64, 2);                                     // 髪の つや
  return r.canvas();
}

// ---------- 04: 15さいの 少年に 転生 ----------
function cgRebirth() {
  const r = new Raster(160, 96);
  r.rect(0, 0, 160, 96, 2);
  // 遠くの森と草原
  for (let x = 0; x < 160; x += 6) r.ell(x + 3, 62, 5, 7, 3);
  r.rect(0, 62, 160, 34, 1);
  const rnd = seeded(5); for (let i = 0; i < 40; i++) { const x = Math.floor(rnd() * 160), y = 66 + Math.floor(rnd() * 28); r.px(x, y, 2); r.px(x + 1, y - 1, 2); }
  // 光の柱
  for (let y = 0; y < 92; y++) for (let x = 56; x < 104; x++) {
    const d = Math.abs(x + 0.5 - 80);
    if (d < 14) r.px(x, y, 0); else if (d < 19 && (x + y) % 2 === 0) r.px(x, y, 0); else if (d < 24 && (x % 2 === 0 && y % 2 === 0)) r.px(x, y, 0);
  }
  r.ell(80, 88, 30, 6, 0); r.ell(80, 88, 22, 4, 0);
  // 少年（ツンツン髪・チュニック・ブーツ）
  const b = new Raster(160, 96);
  b.poly([[68, 26], [70, 14], [74, 20], [76, 10], [80, 18], [84, 9], [86, 19], [91, 13], [92, 26]], 3); // ツンツン髪
  b.ell(80, 30, 9, 10, 1);                                       // 顔
  b.poly([[70, 26], [72, 20], [88, 20], [90, 26], [84, 23], [76, 23]], 3); // 前髪
  b.rect(75, 29, 2, 3, 3); b.rect(83, 29, 2, 3, 3); b.px(75, 29, 0); b.px(83, 29, 0); // 目
  b.line(77, 35, 83, 35, 3); b.px(77, 34, 3); b.px(83, 34, 3);  // にっこり
  b.rect(77, 40, 6, 3, 1);                                       // 首
  b.poly([[66, 44], [94, 44], [96, 66], [64, 66]], 2);           // チュニック
  b.line(80, 44, 80, 52, 3); b.rect(64, 60, 32, 3, 3); b.rect(78, 60, 4, 3, 1); // えり・ベルト
  b.line(66, 46, 56, 34, 2, 4); b.ell(55, 32, 3, 3, 1);          // 右うで（ガッツポーズ）
  b.line(94, 46, 100, 60, 2, 4); b.ell(101, 62, 3, 3, 1);       // 左うで
  b.rect(70, 66, 8, 12, 1); b.rect(82, 66, 8, 12, 1);            // ズボン
  b.rect(68, 78, 10, 8, 3); b.rect(82, 78, 10, 8, 3); b.rect(66, 84, 12, 3, 3); b.rect(82, 84, 12, 3, 3); // ブーツ
  b.outline(3);
  for (let i = 0; i < b.g.length; i++) if (b.g[i] >= 0) r.g[i] = b.g[i];
  // きらめき
  [[40, 14, 3], [122, 20, 3], [30, 44, 2], [132, 50, 2], [48, 74, 2], [114, 76, 2], [140, 8, 1], [18, 26, 1]].forEach(([x, y, s]) => cgSparkle(r, x, y, 0, s));
  [[72, 8, 1], [90, 4, 1]].forEach(([x, y, s]) => cgSparkle(r, x, y, 1, s));
  return r.canvas();
}

function buildCG() {
  SPR.cg_office = cgOffice(); SPR.cg_truck = cgTruck(); SPR.cg_goddess = cgGoddess(); SPR.cg_rebirth = cgRebirth();
}
