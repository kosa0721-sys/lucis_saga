// ===== タイトル・なまえ入力・オープニング・エンディング・メインループ =====
'use strict';
const Title = {
  sel: 0, t: 0,
  enter() { Game.mode = 'title'; this.sel = loadSave() ? 1 : 0; this.t = 0; Audio8.play('title'); },
  update() {
    this.t++;
    const b = Input.take(); if (!b) return;
    const has = !!loadSave();
    if (b === 'up' || b === 'down') { if (has) { this.sel ^= 1; Audio8.sfx('cursor'); } }
    if (b === 'A' || b === 'start') {
      Audio8.sfx('ok');
      if (this.sel === 1 && has) runScript(() => continueGame());
      else runScript(() => startNew());
    }
    if (b === 'select') toggleMute();
  },
  draw() {
    fillScreen(0);
    // 背景の山なみ
    ctx.fillStyle = PAL[1]; for (let x = 0; x < W; x++) { const h = 14 + Math.round(6 * Math.sin(x / 13) + 4 * Math.sin(x / 5.3)); ctx.fillRect(x, 96 - h, 1, h); }
    ctx.fillStyle = PAL[2]; ctx.fillRect(0, 96, W, 2);
    ctx.drawImage(SPR.sword, 72, 44);
    // タイトルロゴ（半角は 3倍、全角が まじるときは 2倍 に自動で切りかえ）
    const t1 = DATA.title.main, sc = textW(t1) * 3 <= 150 ? 3 : 2, tx = Math.round(80 - textW(t1) * sc / 2);
    drawText(t1, tx + 1, 11, 2, sc); drawText(t1, tx, 10, 3, sc);
    const t2 = DATA.title.sub; drawText(t2, Math.round(80 - textW(t2) / 2), 34, 3);
    const has = !!loadSave();
    drawText('はじめから', 56, 106, 3); drawText('つづきから', 56, 118, has ? 3 : 1);
    if (!Game.busy) ctx.drawImage(SPR.cursor, 48, 106 + this.sel * 12);
    drawText('2026 KOSABURO   ' + (Audio8.muted ? 'おと：オフ' : ''), 4, 134, 2);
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
  Game.mode = 'field'; loadMap('town', 9, 4, 'up');
  await fadeIn();
  saveGame(true);
  await DATA.talks.elder(G);
}
async function continueGame() {
  const s = loadSave(); if (!s) return;
  await fadeOut();
  Game.S = Object.assign(newState(s.name), s);
  Game.mode = 'field'; loadMap(s.map, s.x, s.y, s.dir);
  await fadeIn();
  await say(['ぼうけんを さいかいします。']);
}

// ---------- なまえ入力 ----------
const NameEntry = {
  rows: ['あいうえおかきくけこ', 'さしすせそたちつてと', 'なにぬねのはひふへほ', 'まみむめもやゆよわん', 'らりるれろをゃゅょっ', 'ぁぃぅぇぉ゛゜ー  '],
  run() {
    return new Promise(async res => {
      const st = { name: '', x: 0, y: 0, done: false };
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
            if ([...st.name].length >= 5) { Audio8.sfx('bump'); return; }
            st.name += c; Audio8.sfx('cursor'); return;
          } else return;
          Audio8.sfx('cursor');
        },
        draw() {
          fillScreen(0);
          drawText('なまえを いれてください', 8, 6);
          drawWin(40, 16, 80, 22); drawText(st.name, 48, 23);
          for (let i = [...st.name].length; i < 5; i++) ctx.fillRect(48 + i * 8 + 1, 31, 6, 1);
          NameEntry.rows.forEach((r, y) => [...r].forEach((c, x) => drawText(c, 12 + x * 14, 46 + y * 13)));
          drawText('けす', 24, 128); drawText('おわり', 96, 128);
          if (st.y < N) ctx.drawImage(SPR.cursor, 12 + st.x * 14 - 6, 46 + st.y * 13);
          else ctx.drawImage(SPR.cursor, st.x < 5 ? 16 : 88, 128);
        },
      };
      const finish = () => { UI.remove(w); res(st.name || 'ゆうしゃ'); };
      Game.mode = 'name'; UI.push(w);
      await fadeIn();
    });
  },
};
// ---------- 転生プロローグ（DATA.introScenes の 4場面 + 女神の恩恵えらび） ----------
const Prologue = {
  scene: null,
  async run() {
    await fadeOut();
    Game.mode = 'prologue'; Audio8.play(null);
    CG.preload(DATA.introScenes);
    for (const sc of DATA.introScenes) {
      this.scene = sc; Audio8.play(sc.bgm || null); Input.clear();
      await fadeIn();
      if (sc.sfx) Audio8.sfx(sc.sfx);
      await say(sc.text);
      if (sc.select === 'cheat') {
        await CheatSelect.run();
        const ch = DATA.cheats[Game.S.cheat.id];
        if (sc.after) await say(sc.after.map(l => l.replace(/\{cheat\}/g, ch.name)));
      }
      await fadeOut();
    }
    this.scene = null;
  },
  draw() { fillScreen(3); if (this.scene) CG.draw(this.scene, 0, 0); },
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
let lastT = 0, acc = 0, timeAcc = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (!lastT) lastT = t; let dt = t - lastT; lastT = t; if (dt > 250) dt = 250;
  acc += dt;
  let steps = 0;
  while (acc >= 1000 / 60 && steps < 5) { acc -= 1000 / 60; step(); steps++; }
  if (steps) render();
}
function step() {
  Game.frame++; Input.frame(); tickTimers();
  if (Game.S && (Game.mode === 'field' || Game.mode === 'battle')) { timeAcc++; if (timeAcc >= 60) { timeAcc = 0; Game.S.time++; } }
  if (Game.shake > 0) Game.shake--;
  if (UI.active) UI.update();
  else if (Game.mode === 'title' && !Game.busy) Title.update();
  else if (Game.mode === 'field') fieldUpdate();
  else if (Game.mode === 'battle' || Game.mode === 'intro' || Game.mode === 'ending' || Game.mode === 'prologue') { /* スクリプトが入力を読む */ }
  else Input.clear();
  if (toastT > 0) toastT--;
}
function render() {
  if (Game.mode === 'title') Title.draw();
  else if (Game.mode === 'field') fieldDraw();
  else if (Game.mode === 'battle' && Battle.B) Battle.draw();
  else if (Game.mode === 'intro') Intro.draw();
  else if (Game.mode === 'prologue') Prologue.draw();
  else if (Game.mode === 'ending') Ending.draw();
  else if (Game.mode === 'name') fillScreen(0);
  else fillScreen(0);
  UI.draw();
  if (toastT > 0) { const w = textW(toastMsg) + 12; drawWin(W - w, 0, w, 16); drawText(toastMsg, W - w + 6, 4); }
  postFx();
}

// ---------- テスト用フック ----------
window.__test = {
  state() {
    const S = Game.S, p = Game.p;
    return { mode: Game.mode, busy: Game.busy, ui: UI.stack.length, map: Game.mapId, x: p && p.x, y: p && p.y, dir: p && p.dir, moving: p && p.moving,
      S: S && JSON.parse(JSON.stringify(S)), atk: S && P.atk(), def: S && P.def(), agi: S && P.agi(), maxhp: S && P.maxhp(),
      scene: Prologue.scene && Prologue.scene.id,
      mag: S && P.mag(), luk: S && P.luk(), maxLv: S && P.maxLv(),
      battle: Battle.B && { id: Battle.B.id, name: Battle.B.m.name, hp: Battle.B.hp, defend: !!Battle.B.defend, log: Battle.B.log.slice() },
      msg: Game.lastMsg && UI.stack.includes(Game.lastMsg) ? Game.lastMsg.pages.flat().join('/') : null,
      menu: (UI.top() && UI.top().items) ? UI.top().items.map(i => i.label) : null, sel: UI.top() && UI.top().sel, bgm: Audio8.current, save: !!loadSave(), npcs: Game.npcs ? Game.npcs.filter(n => !npcGone(n)).map(n => n.def.id) : [], fade: FADE };
  },
  press(b) { Input.tap(b); }, hold(b) { Input.press(b); }, release(b) { Input.release(b); },
  turbo(on = true) { TURBO = on; }, seed(n) { rngState = n >>> 0; },
  noEnc(on = true) { Game.encOff = on; },
  warp(map, x, y, dir = 'down') { loadMap(map, x, y, dir); Game.mode = 'field'; },
  set(o) { Object.assign(Game.S, o); }, flag(k, v = true) { Game.S.flags[k] = v; },
  give(id, n = 1) { return Bag.add(id, n); },
  encounter(id) { runScript(() => Battle.start(id)); },
  forceEncounter() { const t = DATA.tiles[tileAt(Game.p.x, Game.p.y)]; const k = Game.map.encounter && Game.map.encounter(Game.p.x, Game.p.y, t); return k; },
  save() { return saveGame(false); }, load: loadSave, wipe() { localStorage.removeItem(SAVE_KEY); }, migrate: migrateSave, saveKey: SAVE_KEY,
  enemyHp(v) { if (Battle.B) Battle.B.hp = v; },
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
