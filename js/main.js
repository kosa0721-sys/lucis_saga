// ===== タイトル・なまえ入力・オープニング・エンディング・メインループ =====
'use strict';
const Title = {
  sel: 0, t: 0, art: null,
  // タイトルCG（読みこみ失敗・オフライン未キャッシュ時は 従来の コード描画タイトルに 自動で もどる）
  loadArt() {
    const a = DATA.title.art; if (!a || this.art) return;
    const im = new Image(); im.onload = () => { im.ok = true; }; im.onerror = () => { im.ok = false; }; im.src = a.src; this.art = im;
  },
  get artReady() { return !!(this.art && this.art.ok); },
  enabled(i) { return i !== 1 || !!loadSave(); },
  enter() { Game.mode = 'title'; this.loadArt(); CG.preload(DATA.introScenes); CG.preload([DATA.ch1EndScene]); this.sel = loadSave() ? 1 : 0; this.t = 0; Audio8.play('title'); },
  update() {
    this.t++;
    const b = Input.take(); if (!b) return;
    const n = DATA.title.items.length;
    if (b === 'up' || b === 'down') {
      let s = this.sel; for (let k = 0; k < n; k++) { s = (s + (b === 'up' ? n - 1 : 1)) % n; if (this.enabled(s)) break; }
      if (s !== this.sel) { this.sel = s; Audio8.sfx('cursor'); }
    }
    if (b === 'A' || b === 'start') {
      if (!this.enabled(this.sel)) { Audio8.sfx('bump'); return; }
      Audio8.sfx('ok');
      if (this.sel === 0) runScript(() => startNew());
      else if (this.sel === 1) runScript(() => continueGame());
      else runScript(() => Settings.run());
    }
    if (b === 'select') toggleMute();
  },
  drawMenu(x, y, w, h, rowH) {
    drawWin(x, y, w, h);
    DATA.title.items.forEach((it, i) => drawText(it, x + 12, y + 4 + i * rowH, this.enabled(i) ? 3 : 2));
    if (!Game.busy) ctx.drawImage(SPR.cursor, x + 5, y + 4 + this.sel * rowH);
  },
  draw() {
    if (this.artReady) {
      // 背景の CG は CSS（#screen.titleArt）で 2倍精細に 表示。キャンバスは 透明にして 実UIだけ 描く。
      ctx.clearRect(0, 0, W, H);
      const m = DATA.title.art.menu; this.drawMenu(m.x, m.y, m.w, m.h, m.rowH);
      if (Audio8.muted) { drawWin(112, 0, 48, 16); drawText('おと：オフ', 115, 4, 2); }
      return;
    }
    fillScreen(0);
    // 予備: コード描画の タイトル（CG が 読めないとき）
    ctx.fillStyle = PAL[1]; for (let x = 0; x < W; x++) { const h = 14 + Math.round(6 * Math.sin(x / 13) + 4 * Math.sin(x / 5.3)); ctx.fillRect(x, 96 - h, 1, h); }
    ctx.fillStyle = PAL[2]; ctx.fillRect(0, 96, W, 2);
    ctx.drawImage(SPR.sword, 72, 44);
    const t1 = DATA.title.main, sc = textW(t1) * 3 <= 150 ? 3 : 2, tx = Math.round(80 - textW(t1) * sc / 2);
    drawText(t1, tx + 1, 11, 2, sc); drawText(t1, tx, 10, 3, sc);
    const t2 = DATA.title.sub; drawText(t2, Math.round(80 - textW(t2) / 2), 34, 3);
    this.drawMenu(48, 100, 64, 38, 10);
    drawText('2026 KOSABURO   ' + (Audio8.muted ? 'おと：オフ' : ''), 4, 138 - 4, 2);
  },
};
// ---------- せってい（最小実装: おとの オン/オフ のみ。ほかの項目は 段階2以降） ----------
const Settings = {
  async run() {
    let sel = 0;
    for (;;) {
      const i = await menu({ items: [{ label: 'おと', right: Audio8.muted ? 'オフ' : 'オン' }, 'もどる'], x: 40, y: 40, w: 80, title: 'せってい', sel });
      if (i < 0 || i === 1) return;
      sel = i; Audio8.setMute(!Audio8.muted);
      if (!Audio8.muted) Audio8.play('title');
    }
  },
};

async function startNew() {
  if (loadSave()) {
    await say(['まえの ぼうけんのしょは', 'きえてしまいます。', 'よろしいですか？'], { keep: true });
    if (await choose(['はい', 'いいえ']) !== 0) return;
  }
  await fadeOut();
  const name = await NameEntry.run();
  Game.S = newState(name);
  await Prologue.run();
  await ChapterCard.run();
  // CH1-01 リーフ村: モーランの まえで めざめる
  Game.mode = 'field'; loadMap('leaf', 6, 7, 'up');
  await fadeIn();
  saveGame(true);
  await DATA.events.c1_start(G);
}
// ---------- 章タイトル（CHAPTER 01 冒険者への道） ----------
const ChapterCard = {
  lines: [], async run(lines) {
    const T = DATA.chapterTitle;
    this.lines = lines || [T.no, '', T.name];
    Game.mode = 'chcard'; Audio8.play(null); await fadeIn(); Input.clear();
    for (let i = 0; i < (TURBO ? 1 : 150); i++) { const b = Input.take(); if (b === 'A' || b === 'start') break; await wait(1); }
    await fadeOut();
  },
  draw() { fillScreen(3); this.lines.forEach((l, i) => drawText(l, Math.round(80 - textW(l) / 2), 60 - this.lines.length * 6 + i * 14, i === 0 ? 1 : 0)); },
};
// ---------- 第1章 章末イベントCG（章クリア画面の まえ。表示方式・画面比率・2行窓は プロローグCGと同じ） ----------
const ChapterEndCG = {
  scene: null,
  get artReady() { return !!(this.scene && CG.ready(this.scene)); },
  async run() {
    const S = Game.S, sc = DATA.ch1EndScene;
    if (!sc || S.flags.c1_endcg) return;              // 1回だけ（旧セーブ・再ロードでは 再生しない）
    CG.preload([sc]);
    for (let i = 0; i < 180 && !CG.ready(sc); i++) await wait(1); // 読めなければ CG なしで 章クリアへ（代わりの絵は つくらない）
    if (!CG.ready(sc)) return;
    S.flags.c1_endcg = true;                          // 章クリア画面の saveGame(true) で 保存される
    Game.busy = true; // warp のあとは busy が 戻っているので、フェード中の A で NPC 会話窓が 開かないよう とじる（イベント終了で 戻る）
    UI.stack = []; await fadeOut();
    UI.stack = []; Game.mode = 'chend'; this.scene = sc; Input.clear();
    await fadeIn();
    await wait(40); Input.clear();                    // セリフ窓を出す前に 絵だけを 見せる
    await say(sc.script, { lines: 2, y: H - 32 }); // 心の声 2行を 1つの 2行窓（下 32px・プロローグと同じ）に 同時に 出す
    await fadeOut(); this.scene = null;
  },
  draw() { ctx.clearRect(0, 0, W, H); }, // 絵は CSS 背景（#screen.cgArt）に 320x288 で 表示
};
// ---------- 第1章 クリア（D昇格のあと）→ 自由探索 ----------
const ChapterClear = {
  lines: [], async run() {
    const S = Game.S; UI.stack = [];
    Audio8.play(null); await fadeOut();
    Game.mode = 'chclear'; Audio8.play('ending'); Audio8.sfx('fanfare');
    const ch = DATA.cheats[S.cheat.id];
    // v2.4 C10【表示】第1章「冒険者への道」完。自由探索へ。次章「王国に潜む影」。
    this.lines = ['CHAPTER 01  CLEAR', '第1章「冒険者への道」完', '', `ランク ${S.story.rank || 'D'}  レベル ${S.lv}`, `${ch ? ch.name + ' Lv' + S.cheat.stage : ''}`, `たおした かず ${S.kills}`, `プレイじかん ${fmtTime(S.c1ClearTime || S.time)}`, '', '自由探索へ', '次章「王国に潜む影」'];
    await fadeIn(); await wait(30); Input.clear();
    for (;;) { const b = Input.take(); if (b === 'A' || b === 'start' || TURBO) break; await wait(1); }
    await fadeOut();
    Game.mode = 'field'; Audio8.play(Game.map.bgm); saveGame(true);
    await fadeIn();
    await say(['ぼうけんのしょに きろくしました。', 'このまま じゆうに', 'ぼうけんを つづけられます。']);
  },
  draw() { fillScreen(3); this.lines.forEach((l, i) => drawText(l, Math.round(80 - textW(l) / 2), 72 - this.lines.length * 6 + i * 12, i === 0 ? 1 : 0)); },
};
async function continueGame() {
  const s = loadSave(); if (!s) return;
  await fadeOut();
  Game.S = Object.assign(newState(s.name), s);
  Game.mode = 'field'; loadMap(s.map, s.x, s.y, s.dir);
  await fadeIn();
  await say(['ぼうけんを さいかいします。']);
  if (typeof C1 !== 'undefined' && C1.dnbReady && C1.dnbReady()) await DATA.events.c1_dnb(G);
}

// ---------- なまえ入力 ----------
const NameEntry = {
  rows: ['あいうえおかきくけこ', 'さしすせそたちつてと', 'なにぬねのはひふへほ', 'まみむめもやゆよわん', 'らりるれろをゃゅょっ', 'ぁぃぅぇぉ゛゜ー  '],
  run() { // 主人公の なまえ（5もじ・空なら ゆうしゃ）
    return new Promise(async res => {
      const w = this.widget({}, name => res(name || 'ゆうしゃ'));
      Game.mode = 'name'; UI.push(w);
      await fadeIn();
    });
  },
  // そうびの なまえ（ガルドの 特殊効果付与）: 画面モード・フェードは かえない。空で おわれば ''（なまえを つけない）
  input(o = {}) { return new Promise(res => UI.push(this.widget(o, res))); },
  widget(o, done) {
    const max = o.max || 5, title = o.title || 'なまえを いれてください';
    const st = { name: o.init || '', x: 0, y: 0, done: false };
    const N = 6; // 最終行 = けす / おわり
    const w = {
      update(b) {
        if (!b) return;
        if (b === 'up') st.y = (st.y + N) % (N + 1); else if (b === 'down') st.y = (st.y + 1) % (N + 1);
        else if (b === 'left') st.x = (st.x + 9) % 10; else if (b === 'right') st.x = (st.x + 1) % 10;
        else if (b === 'B') { st.name = [...st.name].slice(0, -1).join(''); Audio8.sfx('cancel'); return; }
        else if (b === 'start') { st.y = N; st.x = 5; return; }
        else if (b === 'A') {
          if (st.y === N) { if (st.x < 5) { st.name = [...st.name].slice(0, -1).join(''); Audio8.sfx('cancel'); } else { Audio8.sfx('ok'); finish(); } return; }
          const c = NameEntry.rows[st.y][st.x]; if (c === ' ') return;
          if (c === '゛' || c === '゜') { const arr = [...st.name]; if (!arr.length) return; const last = arr.pop(); const comb = (last + (c === '゛' ? '\u3099' : '\u309A')).normalize('NFC'); if ([...comb].length === 1) { arr.push(comb); st.name = arr.join(''); Audio8.sfx('cursor'); } else Audio8.sfx('bump'); return; }
          if ([...st.name].length >= max) { Audio8.sfx('bump'); return; }
          st.name += c; Audio8.sfx('cursor'); return;
        } else return;
        Audio8.sfx('cursor');
      },
      draw() {
        fillScreen(0);
        drawText(title, 8, 6);
        const bw = Math.max(80, max * 8 + 32), bx = Math.round(80 - bw / 2);
        drawWin(bx, 16, bw, 22); drawText(st.name, bx + 8, 23);
        for (let i = [...st.name].length; i < max; i++) ctx.fillRect(bx + 8 + i * 8 + 1, 31, 6, 1);
        NameEntry.rows.forEach((r, y) => [...r].forEach((c, x) => drawText(c, 12 + x * 14, 46 + y * 13)));
        drawText('けす', 24, 128); drawText('おわり', 96, 128);
        if (st.y < N) ctx.drawImage(SPR.cursor, 12 + st.x * 14 - 6, 46 + st.y * 13);
        else ctx.drawImage(SPR.cursor, st.x < 5 ? 16 : 88, 128);
      },
    };
    const finish = () => { UI.remove(w); done(st.name); };
    return w;
  },
};
// ---------- 転生プロローグ（DATA.introScenes の 4場面 + 女神の恩恵えらび） ----------
const Prologue = {
  scene: null,
  SEEN_KEY: 'lucis-saga-prologue-seen',
  async run() {
    await fadeOut();
    Game.mode = 'prologue'; Audio8.play(null);
    CG.preload(DATA.introScenes);
    // 2周目いこうは スキップ可能（恩恵えらび・確認は 省略しない）
    let skip = false;
    try { if (localStorage.getItem(this.SEEN_KEY)) { this.scene = null; await fadeIn(); skip = (await menu({ items: ['プロローグを みる', 'スキップする'], x: 24, y: 52, w: 112, title: 'プロローグ', cancel: false })) === 1; await fadeOut(); } } catch (e) { /* localStorage が つかえない */ }
    for (const sc of DATA.introScenes) {
      if (skip && !sc.select) continue;
      this.scene = sc; Audio8.play(sc.bgm || null); Input.clear();
      await fadeIn();
      await wait(40); Input.clear(); // セリフ窓を出す前に 絵だけを 見せる
      if (!skip) for (const line of sc.script || sc.text || []) {
        if (typeof line === 'object') { if (line.sfx) Audio8.sfx(line.sfx); if (line.flash) this.flash = 18; if (line.bgm !== undefined) Audio8.play(line.bgm); await wait(20); continue; } // 事故: 明るい色が 1回 ひろがって すっと 消える（点滅なし）
        await say([line], this.sayOpts());
      }
      if (sc.select === 'cheat') {
        await CheatSelect.run();
        const ch = DATA.cheats[Game.S.cheat.id];
        if (sc.after) for (const l of sc.after) await say([l.replace(/\{cheat\}/g, ch.name)], this.sayOpts());
        if (sc.branch && sc.branch[ch.id]) await say([`ルーチェ「${sc.branch[ch.id]}」`], this.sayOpts());
        Audio8.sfx('fanfare'); await say(['神の恩恵を獲得しました', `―― ${ch.name}（${ch.alias}）`], this.sayOpts());
        if (Game.S.cheat.id === 'godsmith') await say(['（めがみから てっこうせき×3を', 'さずかった！）'], this.sayOpts());
      }
      await fadeOut();
    }
    this.scene = null;
    try { localStorage.setItem(this.SEEN_KEY, '1'); } catch (e) { /* なにもしない */ }
  },
  flash: 0,
  get artReady() { return !!(this.scene && CG.ready(this.scene)); },
  // 全画面CGのときは 2行窓（下 32px）で 絵を なるべく かくさない。予備CG（160x96）のときは 従来の 3行窓。
  sayOpts() { return this.artReady ? { lines: 2, y: H - 32 } : {}; },
  draw() {
    if (this.artReady) ctx.clearRect(0, 0, W, H); // 絵は CSS 背景（#screen.cgArt）に 320x288 で 表示
    else { fillScreen(3); if (this.scene) CG.draw(this.scene, 0, 0); }
    if (this.flash > 0) { ctx.globalAlpha = Math.min(1, this.flash / 12); ctx.fillStyle = PAL[0]; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; this.flash--; }
  },
};
// ---------- 女神の恩恵えらび（3つ から 1つ） ----------
const CheatSelect = {
  async run() {
    const ids = DATA.cheatOrder.filter(k => DATA.cheats[k]);
    let sel = 0;
    for (;;) {
      let cur = sel;
      const info = panel(() => {
        const c = DATA.cheats[ids[cur]];
        drawWin(0, 60, W, 84);
        drawText(`${c.name}（${c.alias}）`, 8, 68);
        drawText(c.kana, 8, 80, 2);
        c.lines.forEach((l, i) => drawText(l, 8, 96 + i * 12));
        drawText('A：けってい', 152 - textW('A：けってい'), 126, 2);
      });
      const i = await menu({ items: ids.map(k => ({ label: DATA.cheats[k].name, right: DATA.cheats[k].alias })), x: 0, y: 0, w: W, h: 60, rowH: 12,
        title: 'めがみの おんけい', sel, cancel: false, onMove: s => { cur = s; } });
      UI.remove(info);
      sel = i;
      const c = DATA.cheats[ids[i]];
      await say([`${c.name}（${c.alias}）`, c.lines[0], 'これで よいですか？'], { keep: true });
      const yes = await choose(['はい', 'いいえ']);
      if (yes === 0) {
        const st = Game.S.cheat; st.id = c.id; st.stage = 1;
        Cheat.starter(); // 神匠: てっこうせき×3 を 支給（1回だけ）
        Audio8.sfx('level');
        return c.id;
      }
      // いいえ / B → もういちど くらべる
    }
  },
};
const Intro = { // 旧オープニング（ドットクエスト）。いまは つかっていない

  async run() {
    await fadeOut();
    Game.mode = 'intro'; Audio8.play('shrine');
    for (const page of DATA.intro) {
      this.lines = page.map(fmt); await fadeIn(); Input.clear();
      for (let i = 0; i < (TURBO ? 1 : 150); i++) { const b = Input.take(); if (b === 'A' || b === 'start') break; await wait(1); }
      await fadeOut();
    }
    this.lines = [];
  },
  draw() { fillScreen(3); (this.lines || []).forEach((l, i) => drawText(l, Math.round(80 - textW(l) / 2), 52 + i * 14, 0)); },
};
const Ending = {
  lines: [], async run() {
    const S = Game.S;
    S.flags.cleared = true; if (!S.clearTime) S.clearTime = S.time;
    UI.stack = [];
    Audio8.play(null); await fadeOut();
    Game.mode = 'ending'; Audio8.play('ending'); Audio8.sfx('fanfare');
    for (const page of DATA.endingText) {
      this.lines = page.map(fmt); await fadeIn(); Input.clear();
      for (let i = 0; i < (TURBO ? 1 : 240); i++) { const b = Input.take(); if (b === 'A') break; await wait(1); }
      await fadeOut();
    }
    this.lines = ['～ おわり ～', '', `クリアタイム ${fmtTime(S.clearTime)}`, `レベル ${S.lv}  たおした かず ${S.kills}`, '', 'THANK YOU FOR PLAYING!'];
    await fadeIn(); await wait(30); Input.clear();
    for (;;) { const b = Input.take(); if (b === 'A' || b === 'start' || TURBO) break; await wait(1); }
    await fadeOut();
    Game.mode = 'field'; Audio8.play(Game.map.bgm); saveGame(true);
    await fadeIn();
    await say(['ぼうけんのしょに きろくしました。', 'このまま たびを つづけられます。']);
  },
  draw() { fillScreen(3); this.lines.forEach((l, i) => drawText(l, Math.round(80 - textW(l) / 2), 72 - this.lines.length * 6 + i * 13, 0)); },
};

// ---------- メインループ ----------
let lastT = 0, acc = 0, timeAcc = 0, SPEED = 1; // SPEED: テスト用の 早送り（ふつうは 1）
function frame(t) {
  requestAnimationFrame(frame);
  if (!lastT) lastT = t; let dt = t - lastT; lastT = t; if (dt > 250) dt = 250;
  acc += dt * SPEED;
  let steps = 0;
  while (acc >= 1000 / 60 && steps < 5 * SPEED) { acc -= 1000 / 60; step(); steps++; }
  if (steps) render();
}
function step() {
  Game.frame++; Input.frame(); tickTimers();
  if (Game.S && (Game.mode === 'field' || Game.mode === 'battle')) { timeAcc++; if (timeAcc >= 60) { timeAcc = 0; Game.S.time++; } }
  if (Game.shake > 0) Game.shake--;
  if (UI.active) UI.update();
  else if (Game.mode === 'title' && !Game.busy) Title.update();
  else if (Game.mode === 'field') fieldUpdate();
  else if (Game.mode === 'battle' || Game.mode === 'intro' || Game.mode === 'ending' || Game.mode === 'prologue' || Game.mode === 'chcard' || Game.mode === 'chclear' || Game.mode === 'chend') { /* スクリプトが入力を読む */ }
  else Input.clear();
  if (toastT > 0) toastT--;
}
function render() {
  const titleArt = Game.mode === 'title' && Title.artReady;
  if (screen.classList.contains('titleArt') !== titleArt) screen.classList.toggle('titleArt', titleArt);
  const cg = Game.mode === 'prologue' && Prologue.artReady ? Prologue.scene.img : (Game.mode === 'chend' && ChapterEndCG.artReady ? ChapterEndCG.scene.img : '');
  if (screen.classList.contains('cgArt') !== !!cg) screen.classList.toggle('cgArt', !!cg);
  const art = titleArt ? DATA.title.art.src : cg, layer = document.getElementById('screenArt');
  if (layer && (layer.dataset.src || '') !== art) { layer.dataset.src = art; layer.style.backgroundImage = art ? `url(${art})` : ''; layer.style.backgroundColor = cg ? PAL[3] : ''; }
  if (Game.mode === 'title') Title.draw();
  else if (Game.mode === 'field') fieldDraw();
  else if (Game.mode === 'battle' && Battle.B) Battle.draw();
  else if (Game.mode === 'intro') Intro.draw();
  else if (Game.mode === 'prologue') Prologue.draw();
  else if (Game.mode === 'ending') Ending.draw();
  else if (Game.mode === 'chcard') ChapterCard.draw();
  else if (Game.mode === 'chclear') ChapterClear.draw();
  else if (Game.mode === 'chend') ChapterEndCG.draw();
  else if (Game.mode === 'name') fillScreen(0);
  else fillScreen(0);
  if (typeof FS5 !== 'undefined') FS5.beforeUI();
  UI.draw();
  if (toastT > 0) { const w = textW(toastMsg) + 12; drawWin(W - w, 0, w, 16); drawText(toastMsg, W - w + 6, 4); }
  postFx();
  if (typeof FS5 !== 'undefined') FS5.afterRender();
}

// ---------- テスト用フック ----------
window.__test = {
  state() {
    const S = Game.S, p = Game.p;
    return { mode: Game.mode, busy: Game.busy, ui: UI.stack.length, map: Game.mapId, x: p && p.x, y: p && p.y, dir: p && p.dir, moving: p && p.moving,
      S: S && JSON.parse(JSON.stringify(S)), atk: S && P.atk(), def: S && P.def(), agi: S && P.agi(), maxhp: S && P.maxhp(),
      scene: Prologue.scene && Prologue.scene.id, endCg: ChapterEndCG.scene && ChapterEndCG.scene.id, endCgArt: ChapterEndCG.artReady, sceneArt: Prologue.artReady, cgBg: (document.getElementById('screenArt') || screen).style.backgroundImage, titleArt: Title.artReady, titleSel: Title.sel,
      mag: S && P.mag(), luk: S && P.luk(), maxLv: S && P.maxLv(), story: S && S.story ? JSON.parse(JSON.stringify(S.story)) : null, mapName: Game.map && Game.map.name,
      battle: Battle.B && { id: Battle.B.id, name: Battle.B.m.name, hp: Battle.B.hp, defend: !!Battle.B.defend, log: Battle.B.log.slice(), hist: (Battle.B.hist || []).slice() },
      msg: Game.lastMsg && UI.stack.includes(Game.lastMsg) ? Game.lastMsg.pages.flat().join('/') : null,
      frame: Game.frame, dnbLock: !!(typeof C1 !== 'undefined' && C1.dnbLock),
      npcPos: Game.npcs ? Game.npcs.filter(n => !npcGone(n)).map(n => ({ id: n.def.id, x: n.x, y: n.y, tx: n.tx, ty: n.ty, moving: !!n.moving, prog: n.prog | 0, dir: n.face || n.dir || n.def.dir || 'down' })) : [],
      menu: (UI.top() && UI.top().items) ? UI.top().items.map(i => i.label) : null, sel: UI.top() && UI.top().sel, bgm: Audio8.current, save: !!loadSave(), npcs: Game.npcs ? Game.npcs.filter(n => !npcGone(n)).map(n => n.def.id) : [], fade: FADE };
  },
  press(b) { Input.tap(b); }, hold(b) { Input.press(b); }, release(b) { Input.release(b); },
  turbo(on = true) { TURBO = on; }, speed(k = 1) { SPEED = Math.max(1, Math.min(16, k | 0)); }, seed(n) { rngState = n >>> 0; },
  noEnc(on = true) { Game.encOff = on; },
  warp(map, x, y, dir = 'down') { loadMap(map, x, y, dir); Game.mode = 'field'; },
  set(o) { Object.assign(Game.S, o); }, flag(k, v = true) { Game.S.flags[k] = v; },
  give(id, n = 1) { return Bag.add(id, n); },
  encounter(id) { runScript(() => Battle.start(id)); },
  forceEncounter() { const t = DATA.tiles[tileAt(Game.p.x, Game.p.y)]; const k = Game.map.encounter && Game.map.encounter(Game.p.x, Game.p.y, t); return k; },
  save() { return saveGame(false); }, load: loadSave, wipe() { localStorage.removeItem(SAVE_KEY); }, migrate: migrateSave, saveKey: SAVE_KEY,
  enemyHp(v) { if (Battle.B) Battle.B.hp = v; },
  // 第1章テスト用: マップの 歩ける タイル（NPC を のぞく）
  grid() { const m = Game.map; return { w: m.rows[0].length, h: m.rows.length, rows: m.rows, pass: m.rows.map((r, y) => [...r].map((c, x) => !!(DATA.tiles[c] && DATA.tiles[c].pass))), npcs: Game.npcs.filter(n => !npcGone(n)).map(n => [n.x, n.y, n.def.id]), warps: (m.warps || []).map(w => [w.x, w.y, w.to]) }; },
  levelFor(lv) { Game.S.lv = lv; Game.S.exp = DATA.levels[lv].exp; Game.S.hp = P.maxhp(); Game.S.mp = P.maxmp(); },
};

// ---------- 起動 ----------
(async function boot() {
  buildSprites(); buildCG(); buildDarkMask(); bindPad(); resize();
  await loadFont();
  Title.enter();
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { if (document.hidden && Game.S && Game.mode === 'field' && !Game.busy) saveGame(true); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
