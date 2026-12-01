// ===== ピコピコ音（WebAudio） =====
'use strict';
const Audio8 = (() => {
  let ctx = null, master = null, muted = localStorage.getItem('lucis-saga-mute') === '1';
  let cur = null, timer = null, nextT = 0, step = 0, seq = null;
  const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const freq = n => { const m = /^([A-G]#?)(\d)$/.exec(n); if (!m) return 0; return 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12); };
  function parse(str) { // ['C5','-','r'] → [{f, len}]
    const t = str.trim().split(/\s+/), out = [];
    for (const s of t) { if (s === '-' && out.length) out[out.length - 1].len++; else out.push({ f: s === 'r' || s === '-' ? 0 : freq(s), len: 1 }); }
    return out;
  }
  // ドラム譜: 'k'=キック 's'=スネア 'h'=ハイハット 'c'=クラッシュ, 'r'/'-'=休み（1マス1打）
  function parseDrum(str) { return str.trim().split(/\s+/).map(c => ({ d: 'kshc'.includes(c) ? c : 0, len: 1 })); }
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.18; master.connect(ctx.destination);
      if (cur) { const c = cur; cur = null; play(c); }
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function tone(f, t, dur, type = 'square', vol = 0.5) {
    if (!ctx || !f) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  let noiseBuf = null;
  function noise(t, dur, vol, hp, lp) { // ざらざらノイズ（ドラム用）
    if (!ctx) return;
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); let last = f;
    if (lp) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; f.connect(l); last = l; }
    last.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  function drum(d, t, vol) {
    if (d === 'k') { // 三角波を 150→45Hz に落として ドスッ
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.08);
      g.gain.setValueAtTime(vol * 2.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.12);
    } else if (d === 's') noise(t, 0.09, vol * 1.4, 1500, 7000);
    else if (d === 'h') noise(t, 0.03, vol * 0.7, 7000);
    else if (d === 'c') noise(t, 0.45, vol * 1.0, 4000);
  }
  function schedule() {
    if (!ctx || !seq) return;
    while (nextT < ctx.currentTime + 0.25) {
      const beat = 60 / seq.tempo / 2;
      for (const tr of seq.tracks) {
        const pos = step % tr.total; let acc = 0;
        for (const n of tr.notes) { if (acc === pos) { if (tr.type === 'drum') { if (n.d) drum(n.d, nextT, tr.vol); } else tone(n.f, nextT, n.len * beat * 0.9, tr.type, tr.vol); break; } acc += n.len; if (acc > pos) break; }
      }
      nextT += beat; step++;
    }
  }
  function play(name) {
    if (cur === name) return; cur = name; stopSeq();
    if (!name || !DATA.bgm[name] || !ctx) return;
    const b = DATA.bgm[name];
    const mk = (s, type, vol) => { const notes = parse(s); return { notes, total: notes.reduce((a, n) => a + n.len, 0), type, vol }; };
    seq = { tempo: b.tempo, tracks: [mk(b.lead, 'square', 0.22), mk(b.bass, 'triangle', 0.5)] };
    if (b.harm) seq.tracks.push(mk(b.harm, 'square', 0.09)); // 任意: ハモリ・対旋律（小さめの矩形波）
    if (b.drum) { const d = parseDrum(b.drum); seq.tracks.push({ notes: d, total: d.length, type: 'drum', vol: 0.12 }); } // 任意: ノイズドラム
    step = 0; nextT = ctx.currentTime + 0.05; timer = setInterval(schedule, 60); schedule();
  }
  function stopSeq() { if (timer) clearInterval(timer); timer = null; seq = null; }
  const SFX = {
    cursor: [[1200, 0, 0.04]], ok: [[880, 0, 0.05], [1320, 0.05, 0.07]], cancel: [[660, 0, 0.05], [440, 0.05, 0.07]],
    hit: [[220, 0, 0.06, 'sawtooth'], [110, 0.05, 0.1, 'sawtooth']], hurt: [[150, 0, 0.08, 'sawtooth'], [90, 0.07, 0.15, 'sawtooth']],
    crit: [[900, 0, 0.05], [300, 0.05, 0.1, 'sawtooth'], [150, 0.1, 0.15, 'sawtooth']],
    magic: [[600, 0, 0.06], [800, 0.06, 0.06], [1000, 0.12, 0.06], [1300, 0.18, 0.1]],
    heal: [[660, 0, 0.08], [880, 0.08, 0.08], [1320, 0.16, 0.16]],
    item: [[784, 0, 0.1], [988, 0.1, 0.1], [1175, 0.2, 0.1], [1568, 0.3, 0.25]],
    level: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.3], [784, 0.66, 0.1], [1047, 0.76, 0.4]],
    fanfare: [[523, 0, 0.15], [523, 0.15, 0.1], [523, 0.25, 0.1], [698, 0.35, 0.5], [784, 0.9, 0.2], [698, 1.1, 0.15], [784, 1.25, 0.6]],
    run: [[500, 0, 0.05], [400, 0.05, 0.05], [300, 0.1, 0.05], [200, 0.15, 0.08]],
    encounter: [[880, 0, 0.06], [660, 0.06, 0.06], [880, 0.12, 0.06], [660, 0.18, 0.06], [440, 0.24, 0.15]],
    stairs: [[300, 0, 0.06], [250, 0.08, 0.06], [200, 0.16, 0.08]], door: [[400, 0, 0.05], [600, 0.05, 0.08]],
    win: [[784, 0, 0.1], [784, 0.12, 0.1], [784, 0.24, 0.1], [1047, 0.36, 0.4]],
    die: [[440, 0, 0.2], [415, 0.2, 0.2], [392, 0.4, 0.2], [370, 0.6, 0.5]],
    bump: [[120, 0, 0.05]], poison: [[200, 0, 0.05, 'sawtooth'], [180, 0.06, 0.05, 'sawtooth']],
  };
  function sfx(name) {
    if (!ctx || muted) return; const s = SFX[name]; if (!s) return; const t = ctx.currentTime;
    s.forEach(([f, d, len, type]) => tone(f, t + d, len, type || 'square', 0.35));
  }
  function setMute(m) { muted = m; localStorage.setItem('lucis-saga-mute', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.18; }
  return { unlock, play, sfx, setMute, get muted() { return muted; }, get current() { return cur; } };
})();
