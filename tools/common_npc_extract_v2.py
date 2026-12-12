#!/usr/bin/env python3
"""汎用村人・町人 12種 改善版（v2・比較用の 代替案）。v1（common_npc_rows.json・承認済み寸法）は 変更しない。

  python3 tools/common_npc_extract_v2.py   # assets/characters/npc/common_npc_rows_v2.json（ゲームは 読まない）

寸法・外形・足元は v1 と 1px も 変えない: v1 と 同じ 倍率・同じ ブロック格子で 縮小し、不透明マスクが v1 と 一致する ことを assert する。
変えるのは 各ピクセルの 階調だけ（すべて 承認原画の ピクセルから 計算・手置きなし・再描画なし）:
  A) 輪郭・特徴 優先の 暗色判定（領域別しきい値）
     - 原画の 暗色ピクセル（輝度 < DARK_L）の 割合 fd で 判定。
     - 外形の ふち（透明に 接する 出力ピクセル）: fd >= T_EDGE で 3（輪郭が とぎれない）。
     - 特徴: 原画で 外形の 輪郭に つながらない 小さな 暗色成分（目・口・まゆ・髪の すじ・飾りの ふち 等、面積 < FEAT_AREA）の ピクセルが
       ブロックの T_FEAT 以上 → 3（目が 消えない）。
     - それ以外（内側）: fd >= T_IN で 3。
  B) 暗色以外の ブロックは ブロック内 平均輝度を 3段に 量子化。しきい値は 12種 共通で、主人公・リリィ・モーラン・エレナの
     階調比（0/1/2 の 割合）に あわせて 分位点から 決める（ヒストグラム整合）。
"""
import json, os, sys
sys.dont_write_bytecode = True
import numpy as np
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gfx_extract as GX
import common_npc_extract as C1

P = dict(DARK_L=float(os.environ.get('DARK_L', 62)), T_EDGE=float(os.environ.get('T_EDGE', 0.3)), T_FEAT=float(os.environ.get('T_FEAT', 0.18)),
         T_IN=float(os.environ.get('T_IN', 0.75)), FEAT_AREA=float(os.environ.get('FEAT_AREA', 0.012)), LIGHT_L=float(os.environ.get('LIGHT_L', 158)),
         MODE=os.environ.get('MODE', 'class'))
OUT_JSON = os.environ.get('V2_OUT', GX.A('characters/npc/common_npc_rows_v2.json'))
REF = ('hero', 'lily', 'moran', 'elena')

def lumi(rgb): return rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114

def feat_mask(c):
    L = lumi(c['rgb'].astype(float)); m = c['m']
    dark = (L < P['DARK_L']) & m
    edge = m & ~ndimage.binary_erosion(m, iterations=2)          # 外形の ふち（原画）
    lab, n = ndimage.label(dark)
    if n == 0: return dark, np.zeros_like(dark)
    sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    touch = ndimage.maximum(edge.astype(int), lab, range(1, n + 1))
    small = [i + 1 for i in range(n) if touch[i] == 0 and sz[i] < P['FEAT_AREA'] * m.sum()]
    return dark, np.isin(lab, small)

def blocks(c, s):
    """C1.render と 同じ 格子（dnb_grid）で ブロックごとの 統計を とる。"""
    m = c['m']; h, w = m.shape; k = 1.0 / s; W, H = 64, 48; anchor_x, bottom = w / 2, h
    L = lumi(c['rgb'].astype(float)); dark, feat = feat_mask(c)
    st = np.full((H, W, 5), np.nan); light = (L >= P['LIGHT_L']) & m
    for y in range(H):
        y1 = int(round(bottom - (H - 1 - y) * k)); y0 = int(round(bottom - (H - y) * k))
        for x in range(W):
            x0 = int(round(anchor_x + (x - W / 2) * k)); x1 = int(round(anchor_x + (x + 1 - W / 2) * k))
            if y1 <= 0 or x1 <= 0 or y0 >= h or x0 >= w: continue
            yy0, yy1, xx0, xx1 = max(0, y0), min(h, y1), max(0, x0), min(w, x1)
            al = m[yy0:yy1, xx0:xx1]
            if al.sum() < 0.5 * (y1 - y0) * (x1 - x0): continue
            n = al.sum()
            st[y, x] = (dark[yy0:yy1, xx0:xx1][al].sum() / n, feat[yy0:yy1, xx0:xx1][al].sum() / n, L[yy0:yy1, xx0:xx1][al].mean(), 1, light[yy0:yy1, xx0:xx1][al].sum() / n)
    return st

def classify_dark(st):
    op = ~np.isnan(st[..., 3])
    edge = op & ~ndimage.binary_erosion(op)                       # 出力の ふち
    fd, ff = np.nan_to_num(st[..., 0]), np.nan_to_num(st[..., 1])
    d = op & ((edge & (fd >= P['T_EDGE'])) | (ff >= P['T_FEAT']) | (fd >= P['T_IN']))
    return op, d

def ref_share():
    s = open(os.path.join(GX.ROOT, 'js', 'gfx_approved.js'), encoding='utf-8').read(); D = json.loads(s[s.index('= {') + 2: s.rindex(';')])
    c = np.zeros(4)
    for k in REF:
        for kind in ('chars', 'charSteps'):
            for dd in C1.DIRS:
                t = ''.join(D[kind][k][dd]); c += [t.count(str(i)) for i in range(4)]
    return c / c.sum()

def build():
    v1 = json.load(open(GX.A(C1.OUT_JSON), encoding='utf-8'))
    info = json.load(open(os.environ.get('NPC_INFO', '/workspace/lucis_saga_npc_review/sizes.json'), encoding='utf-8'))
    tmp = {}
    for rel, fid, sha, people in C1.SHEETS:
        cells = C1.sheet_cells(rel, sha)
        for r, (pid, jp, tw, th) in enumerate(people):
            for d in C1.DIRS:
                s = info[pid]['dirs'][d]['scale_exact']
                for kind, col in (('chars', (d, 'stand')), ('charSteps', (d, 'walk'))):
                    st = blocks(cells[(r, C1.COLS.index(col))], s)
                    op, dk = classify_dark(st)
                    ys, xs = np.where(op); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
                    tmp[(pid, kind, d)] = (st[y0:y1, x0:x1], op[y0:y1, x0:x1], dk[y0:y1, x0:x1])
    # 明るさの しきい値（12種 共通・既存4人の 0/1/2 比に あわせる）
    ref = ref_share(); nd = ref[:3] / ref[:3].sum()      # 0, 1, 2 の 目標比（暗色以外の 中で）
    allst = np.concatenate([t[0][t[1] & ~t[2]] for t in tmp.values()])
    lum = allst[:, 2]
    if P['MODE'] == 'mean':
        # 平均輝度の 分位点で 3段（ヒストグラム整合）
        t12 = np.quantile(lum, nd[2]); t01 = np.quantile(lum, nd[2] + nd[1]); T = dict(kind='mean', t12=t12, t01=t01)
    else:
        # 領域別: 原画で 明色が 多い ブロック → 0/1、中間色が 多い ブロック → 1/2（肌・明るい服が 2 に ならない、髪・服の 影が 0 に ならない）。
        # 各グループ内の 平均輝度の 分位点で、全体の 0 と 2 の 割合を 既存4人に あわせる
        nondark = 1 - allst[:, 0]; isL = allst[:, 4] >= (nondark - allst[:, 4])
        nL, n = isL.sum(), len(lum)
        q0 = min(1.0, nd[0] * n / max(1, nL)); q2 = min(1.0, nd[2] * n / max(1, n - nL))
        tA = np.quantile(lum[isL], 1 - q0); tB = np.quantile(lum[~isL], q2); T = dict(kind='class', tA=tA, tB=tB)
    def tone(st):
        Lm = st[..., 2]
        if T['kind'] == 'mean': return np.where(Lm < T['t12'], 2, np.where(Lm < T['t01'], 1, 0))
        nondark = 1 - st[..., 0]; isL = st[..., 4] >= (nondark - st[..., 4])
        return np.where(isL, np.where(Lm >= T['tA'], 0, 1), np.where(Lm < T['tB'], 2, 1))
    out = {}
    for (pid, kind, d), (st, op, dk) in tmp.items():
        g = np.where(op, np.where(dk, 3, tone(np.nan_to_num(st))), -1)
        F1 = np.array([[-1 if ch == '.' else int(ch) for ch in row] for row in v1[pid][kind][d]])
        Hh, Ww = F1.shape; h, w = g.shape; F = np.full((Hh, Ww), -1, int); ox = (Ww - w) // 2; F[Hh - h:, ox:ox + w] = g
        assert np.array_equal(F >= 0, F1 >= 0), (pid, kind, d)   # 外形・寸法・足元が v1 と 同一
        out.setdefault(pid, {'chars': {}, 'charSteps': {}})[kind][d] = GX.rows(F)
    return out, dict(T={k: (float(v) if not isinstance(v, str) else v) for k, v in T.items()}, ref=ref.tolist(), params=P)

if __name__ == '__main__':
    out, meta = build()
    with open(OUT_JSON, 'w', encoding='utf-8') as f: json.dump(out, f, ensure_ascii=False, indent=0)
    c = np.zeros(4)
    for v in out.values():
        for kind in v:
            for d in v[kind]: t = ''.join(v[kind][d]); c += [t.count(str(i)) for i in range(4)]
    print('params', meta['params'], 'thresholds', meta['T'])
    print('REF', [round(100 * x, 1) for x in meta['ref']], 'V2', [round(100 * x, 1) for x in c / c.sum()])
