#!/usr/bin/env python3
"""汎用村人・町人 12種の マップスプライト（共通素材）を 承認原画 2枚から 生成する。

  python3 tools/common_npc_extract.py   # assets/characters/npc/common_npc_rows.json を 再生成
  （つづけて python3 tools/gfx_extract.py で js/gfx_approved.js に 取りこむ）

出典（Crosswalk lucissaga・指示 #wctzw8・仕様 docs/common_npc_sprite_design.md #sc2drg・寸法基準 #gy56em）:
  assets/characters/npc/villagers_reference_approved.png   v1 #xs7wvm sha256 df2b3e96…
  assets/characters/npc/townspeople_reference_approved.png v1 #mgxsqd sha256 ca8c09f7…
  各 6行（人物）× 8列（正面立ち/正面歩き/左立ち/左歩き/右立ち/右歩き/背面立ち/背面歩き）。原画は 変更しない。
加工（再描画・描き足し・縦横別拡縮 なし）:
  1) 切り出し: アルファ >= 128 の 連結成分（1コマ 1成分・48成分/枚）をそのまま 1コマとする。アルファ < 128 の 半透明の ふち（残留色）は 透明。
  2) 緑4階調: 原画の 各ピクセルを ゲームの PAL（#9bbc0f/#8bac0f/#306230/#0f380f）の いちばん 近い 色（RGB 距離）へ。
  3) 等比縮小: 縦横 同じ 倍率 s の 正方ブロック（補間なし）。ブロック内 多数決、輪郭色(3)が 45%以上なら 3（gfx_extract.dnb_grid の 等比ブロック縮小。暗色優先の しきい値は 主要キャラの CH_BIAS 0.45。
     デク/ノウ/ボウの 0.2 だと 原画の 太い 輪郭が 顔を つぶすため）。
     倍率は 方向ごと: その方向の 立ちコマの 高さ = 仕様の 正面立ち 目標高さ。歩きコマは 同じ方向の 立ちと 同じ 倍率。
  4) 枠: 12種ごとに 8コマ 共通の 枠（幅は 偶数・最小 16×20）。各コマを 横中央・下端（足元）に そろえる＝足元中央アンカー。
出力: 素材ID → {chars: 4方向 立ち, charSteps: 4方向 歩き}（'0'〜'3' = PAL、'.' = 透明）。NPC 個体（名前・会話・座標・向き）とは 分離。
"""
import json, os, sys, hashlib
sys.dont_write_bytecode = True
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gfx_extract as GX

A = GX.A
SHEETS = [
    ('characters/npc/villagers_reference_approved.png', '#xs7wvm', 'df2b3e96c588b4e7dd6a61fa61cda7ccc0338b16a4805d5cae052e41969133a0', [
        ('villager_male', '村人 男', 14, 21), ('villager_female', '村人 女', 14, 20), ('villager_old_male', '村人 老人', 14, 18),
        ('villager_old_female', '村人 老女', 14, 17), ('villager_boy', '村人 男子', 11, 15), ('villager_girl', '村人 女子', 12, 15)]),
    ('characters/npc/townspeople_reference_approved.png', '#mgxsqd', 'ca8c09f7d601162ec47eb9f15d23683271abeda99a95da7983fa20db591de35f', [
        ('townsman_male', '町人 男', 15, 21), ('townsman_female', '町人 女', 14, 20), ('townsman_merchant', '町人 商人', 16, 21),
        ('townsman_housewife', '町人 主婦', 15, 20), ('townsman_boy', '町人 男子', 11, 15), ('townsman_girl', '町人 女子', 12, 15)]),
]
COLS = [('down', 'stand'), ('down', 'walk'), ('left', 'stand'), ('left', 'walk'), ('right', 'stand'), ('right', 'walk'), ('up', 'stand'), ('up', 'walk')]
DIRS = ('down', 'left', 'right', 'up')
ALPHA_TH = 128
BIAS = GX.CH_BIAS   # 0.45（主要キャラ #ej56fn の 既存処理と 同じ 暗色優先）
OUT_JSON = 'characters/npc/common_npc_rows.json'
PAL = np.array(GX.PAL, float)

def pal_levels(rgb):
    d = ((rgb[..., None, :].astype(float) - PAL[None, None]) ** 2).sum(-1)
    return d.argmin(-1)   # 0=明 … 3=暗

def sheet_cells(rel, sha):
    raw = open(A(rel), 'rb').read()
    assert hashlib.sha256(raw).hexdigest() == sha, rel + ' sha256 mismatch'
    im = np.asarray(Image.open(A(rel)).convert('RGBA')).astype(int)
    m = im[..., 3] >= ALPHA_TH
    lab, n = ndimage.label(m)
    assert n == 48, (rel, n)
    objs = ndimage.find_objects(lab)
    items = sorted(range(1, n + 1), key=lambda i: (objs[i - 1][0].start + objs[i - 1][0].stop) / 2)
    grid = []
    for r in range(6):
        row = sorted(items[r * 8:(r + 1) * 8], key=lambda i: objs[i - 1][1].start)
        ys = [objs[i - 1][0] for i in row]
        assert max(s.start for s in ys) < min(s.stop for s in ys), (rel, 'row', r)   # 同じ行の コマは 縦に かさなる
        grid.append(row)
    cells = {}
    for r, row in enumerate(grid):
        for c, i in enumerate(row):
            sy, sx = objs[i - 1]
            y0, y1, x0, x1 = sy.start, sy.stop, sx.start, sx.stop
            cells[(r, c)] = dict(rgb=im[y0:y1, x0:x1, :3], m=(lab[y0:y1, x0:x1] == i), abs=(int(x0), int(y0), int(x1), int(y1)),
                                 holes=int(ndimage.binary_fill_holes(lab[y0:y1, x0:x1] == i).sum() - (lab[y0:y1, x0:x1] == i).sum()))
    return cells

def bbox(g):
    ys, xs = np.where(g >= 0); return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1

def render(c, s):
    h, w = c['m'].shape
    g, lost = GX.dnb_grid(pal_levels(c['rgb']), c['m'], s, w / 2, h, 64, 48, BIAS)
    assert lost == 0
    x0, y0, x1, y1 = bbox(g); return g[y0:y1, x0:x1]

def fit(c, th):
    s0 = th / c['m'].shape[0]
    for s in sorted(np.linspace(s0 * 0.93, s0 * 1.07, 281), key=lambda v: abs(v - s0)):
        g = render(c, s)
        if g.shape[0] == th: return g, float(s)
    raise RuntimeError('fit fail')

def build():
    out, info = {}, {}
    for rel, fid, sha, people in SHEETS:
        cells = sheet_cells(rel, sha)
        for r, (pid, jp, tw, th) in enumerate(people):
            fr, inf = {}, dict(name=jp, source=rel, file_id=fid, row=r + 1, target=(tw, th), dirs={})
            for d in DIRS:
                cs = cells[(r, COLS.index((d, 'stand')))]; cw = cells[(r, COLS.index((d, 'walk')))]
                gs, s = fit(cs, th); gw = render(cw, s)
                fr[(d, 'stand')] = gs; fr[(d, 'walk')] = gw
                inf['dirs'][d] = dict(scale=round(s, 5), scale_exact=s, src_stand=cs['abs'], src_walk=cw['abs'],
                                      src_stand_wh=(cs['abs'][2] - cs['abs'][0], cs['abs'][3] - cs['abs'][1]),
                                      src_walk_wh=(cw['abs'][2] - cw['abs'][0], cw['abs'][3] - cw['abs'][1]),
                                      stand=(gs.shape[1], gs.shape[0]), walk=(gw.shape[1], gw.shape[0]), holes=(cs['holes'], cw['holes']))
            W = max(16, max(g.shape[1] for g in fr.values())); W += W % 2
            H = max(20, max(g.shape[0] for g in fr.values()))
            frames = {}
            for k, g in fr.items():
                h, w = g.shape; F = np.full((H, W), -1, int); ox = (W - w) // 2; F[H - h:, ox:ox + w] = g; frames[k] = F
                assert set(np.unique(F)) <= {-1, 0, 1, 2, 3}
            inf['frame'] = (W, H)
            out[pid] = {'chars': {d: GX.rows(frames[(d, 'stand')]) for d in DIRS}, 'charSteps': {d: GX.rows(frames[(d, 'walk')]) for d in DIRS}}
            info[pid] = inf
    return out, info

if __name__ == '__main__':
    out, info = build()
    with open(A(OUT_JSON), 'w', encoding='utf-8') as f: json.dump(out, f, ensure_ascii=False, indent=0)
    with open(os.environ.get('NPC_INFO', '/tmp/common_npc_info.json'), 'w', encoding='utf-8') as f: json.dump(info, f, ensure_ascii=False, indent=1)
    for pid, inf in info.items():
        dd = inf['dirs']
        print(f"{pid:20s} tgt{inf['target']} frame{inf['frame']} " + ' '.join(f"{d[0]}:{dd[d]['stand'][0]}x{dd[d]['stand'][1]}/{dd[d]['walk'][0]}x{dd[d]['walk'][1]}@{dd[d]['scale']:.4f}" for d in DIRS))
