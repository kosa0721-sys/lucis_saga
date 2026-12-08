#!/usr/bin/env python3
"""承認済みグラフィック（Crosswalk lucissaga）→ ゲーム内 緑4階調ドット（js/gfx_approved.js）を 生成する。

  python3 tools/gfx_extract.py            # js/gfx_approved.js を 再生成
  python3 tools/gfx_extract.py --preview  # /tmp/gfx_preview/*.png も 書き出す

入力（すべて assets/ 配下・承認原画そのまま）:
  assets/characters/chapter1_sprites_approved.png        (#ej56fn) 主要キャラ8人 × 正面/左/右/背面
  assets/maps/tileset_reference_approved.png             (#ygz3x4) 第1章 マップ用タイルセット v1.0
  assets/monsters/chapter1_new_monsters_reference_approved.png (#oz8fmh) 第1章 新規魔物5種
出力: '0'〜'3'（PAL の 0=明るい → 3=暗い）と '.'（透明）の 文字列ドット。ゲームは 起動時に Raster へ 変換する。
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda p: os.path.join(ROOT, 'assets', p)
PREVIEW = '--preview' in sys.argv
PAL = [(0x9b, 0xbc, 0x0f), (0x8b, 0xac, 0x0f), (0x30, 0x62, 0x30), (0x0f, 0x38, 0x0f)]

def lum(a):
    return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114

# ---------------------------------------------------------------- 共通: ブロック縮小
def downsample(levels, alpha, W, H, dark_bias=0.34, alpha_th=0.5):
    """levels: int 配列(0..3), alpha: bool 配列。W×H へ。各ブロックで 不透明率 < alpha_th は 透明。
    暗色(3)が dark_bias 以上なら 3（輪郭・目を のこす）、それ以外は 多数決。"""
    h, w = levels.shape
    out = np.full((H, W), -1, int)
    for y in range(H):
        y0, y1 = int(round(y * h / H)), max(int(round((y + 1) * h / H)), int(round(y * h / H)) + 1)
        for x in range(W):
            x0, x1 = int(round(x * w / W)), max(int(round((x + 1) * w / W)), int(round(x * w / W)) + 1)
            al = alpha[y0:y1, x0:x1]
            if al.mean() < alpha_th: continue
            lv = levels[y0:y1, x0:x1][al]
            cnt = np.bincount(lv, minlength=4) / max(1, lv.size)
            out[y, x] = 3 if cnt[3] >= dark_bias else int(cnt.argmax())
    return out

def despeckle(g, keep=(3,)):
    # 4近傍が すべて 同じ 別の色の 1px ノイズを ならす（輪郭色・透明は のこす）
    H, W = g.shape; o = g.copy()
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            v = g[y, x]
            if v < 0: continue
            nb = [g[y - 1, x], g[y + 1, x], g[y, x - 1], g[y, x + 1]]
            if nb[0] >= 0 and all(n == nb[0] for n in nb) and nb[0] != v and (v not in keep or nb[0] == 3):
                o[y, x] = nb[0]
    return o

def outline(g, c=3):
    H, W = g.shape; add = []
    for y in range(H):
        for x in range(W):
            if g[y, x] != -1: continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < W and 0 <= yy < H and g[yy, xx] not in (-1, c): add.append((y, x)); break
    for y, x in add: g[y, x] = c
    return g

def rows(g):
    return [''.join('.' if v < 0 else str(v) for v in r) for r in g]

def to_img(g, k=1):
    H, W = g.shape; im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); px = im.load()
    for y in range(H):
        for x in range(W):
            if g[y, x] >= 0: px[x, y] = PAL[g[y, x]] + (255,)
    return im.resize((W * k, H * k), Image.NEAREST)

# ---------------------------------------------------------------- キャラ（#ej56fn）
CHAR_COLS = ['hero', 'elena', 'baltor', 'lily', 'gard', 'zeno', 'moran', 'luce']  # 主人公/ギルド受付嬢/ギルドマスター/救出された少女/武具屋の店主/ベテラン冒険者/村長/女神
CHAR_ROWS = [('down', 380, 552), ('left', 548, 708), ('right', 704, 864), ('up', 860, 1020)]
CH_W, CH_H = 16, int(os.environ.get('CH_H', 20))
CH_BIAS = float(os.environ.get('CH_BIAS', 0.45))
CH_MED = int(os.environ.get('CH_MED', 3))

def char_levels(rgb, fg=None):
    f = rgb.astype(float)
    if CH_MED: f = np.stack([ndimage.median_filter(f[..., i], size=CH_MED) for i in range(3)], -1)
    L = lum(f)
    t = [float(v) for v in os.environ.get('CH_T', '45,95,150').split(',')]
    lv = np.where(L < t[0], 3, np.where(L < t[1], 2, np.where(L < t[2], 1, 0)))
    # 金髪・金の かざり（明るく 黄色い）は 肌・白と 区別して 1 に
    yellow = (L >= t[2]) & ((f.max(-1) - f[..., 2]) > 105)
    return np.where(yellow, 1, lv)

def resample_lanczos(crop, fgc, W, H):
    # RGB を Lanczos で 縮小（輪郭・目が のこりやすい）→ 輝度で 4階調。透明は 面積率 0.5
    rgb = crop.astype(float).copy()
    if fgc.any(): rgb[~fgc] = rgb[fgc].mean(0)
    im = Image.fromarray(rgb.clip(0, 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)
    al = np.asarray(Image.fromarray((fgc * 255).astype(np.uint8)).resize((W, H), Image.BOX)) >= 128
    L = lum(np.asarray(im).astype(float))
    t = [float(v) for v in os.environ.get('CH_T', '45,95,150').split(',')]
    lv = np.where(L < t[0], 3, np.where(L < t[1], 2, np.where(L < t[2], 1, 0)))
    return np.where(al, lv, -1)

def extract_chars():
    im = np.asarray(Image.open(A('characters/chapter1_sprites_approved.png')).convert('RGB')).astype(int)
    white = im.min(axis=2) >= 215
    out = {}
    for ci, name in enumerate(CHAR_COLS):
        cx0, cx1 = 8 + ci * 191, 8 + (ci + 1) * 191
        out[name] = {}
        for d, y0, y1 in CHAR_ROWS:
            sub = im[y0:y1, cx0:cx1]; wsub = white[y0:y1, cx0:cx1]
            # 外側の 白だけ 透明に（縁から つながる 白）
            lab, n = ndimage.label(wsub)
            border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
            bg = np.isin(lab, list(border))
            fg = ~bg
            # いちばん 大きい 前景 成分（となりの キャラの はみ出し・ノイズを すてる）
            lab2, n2 = ndimage.label(ndimage.binary_closing(fg, iterations=2))
            if n2 == 0: continue
            big = np.argmax(ndimage.sum(np.ones_like(lab2), lab2, range(1, n2 + 1))) + 1
            fg = fg & (lab2 == big)
            ys, xs = np.where(fg); by0, by1, bx0, bx1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            crop, fgc = sub[by0:by1, bx0:bx1], fg[by0:by1, bx0:bx1]
            # 高さ CH_H-1（輪郭1px ぶん 余白）に あわせ、横は 比率で（最大 CH_W-2）
            hh = CH_H - 1; ww = min(CH_W - 2, max(8, int(round((bx1 - bx0) * hh / (by1 - by0)))))
            if os.environ.get('CH_MODE', 'mode') == 'lanczos':
                g = resample_lanczos(crop, fgc, ww, hh)
            else:
                g = downsample(char_levels(crop), fgc, ww, hh, dark_bias=CH_BIAS)
            G = np.full((CH_H, CH_W), -1, int); ox = (CH_W - ww) // 2
            G[CH_H - hh:, ox:ox + ww] = despeckle(g)
            outline(G)
            out[name][d] = G
    return out

# ---------------------------------------------------------------- 4階調（承認シートの 描画色 → PAL 番号）
TS_LEVEL_C = np.array([[0, 27, 7], [8, 102, 33], [171, 211, 45], [230, 243, 143]], float)  # シート凡例の 4色の 実測値（#0f380f/#306230/#8bac0f/#9bbc0f・暗→明）
def ts_levels(rgb):
    d = ((rgb[..., None, :].astype(float) - TS_LEVEL_C[None, None]) ** 2).sum(-1)
    return 3 - d.argmin(-1)   # 0=明 … 3=暗

# ---------------------------------------------------------------- 新規魔物（#oz8fmh）
# 承認シートの 各パネルの 戦闘背景を のぞいて 魔物だけを 切りだす。target_h = 戦闘画面での 高さ(px)
# パネル内側の 明るい領域の 外接矩形から さらに 内側へ 3px/2px よせる処理を しない もの（作業枠を そのまま 使う）
NO_PANEL_INSET = ('hob', 'leader')
MONS = {  # name: (panel box x0,y0,x1,y1 in source, target_h)
    'boar':   ((300, 110, 860, 320), 40),
    'wolf':   ((925, 110, 1490, 320), 42),
    'mirage': ((20, 640, 600, 870), 30),
    'hob':    ((650, 596, 936, 781), 52),   # 作業枠: 頭（耳・頭頂）まで 入る。ゴーレムと 同じ 高さ 52
    'leader': ((1205, 588, 1492, 781), 52), # 作業枠: 王冠と 剣先まで 入る。ゴーレムと 同じ 高さ 52
}
def mon_levels(rgb):
    return ts_levels(rgb)

def extract_monsters():
    im = np.asarray(Image.open(A('monsters/chapter1_new_monsters_reference_approved.png')).convert('RGB')).astype(int)
    out = {}
    for name, ((x0, y0, x1, y1), th) in MONS.items():
        pan = im[y0:y1, x0:x1]
        Lp = lum(pan.astype(float))
        # パネル内の 戦闘背景（明るい ひろい 領域）の 外接矩形 = 絵の 領域
        lb, nb = ndimage.label(Lp > 150)
        bi = np.argmax(ndimage.sum(np.ones_like(lb), lb, range(1, nb + 1))) + 1
        yy, xx = np.where(lb == bi)
        ay0, ay1, ax0, ax1 = yy.min() + 3, yy.max() - 2, xx.min() + 3, xx.max() - 2
        if name in NO_PANEL_INSET:   # 作業枠を そのまま 使う（内側へ よせる 3px/2px で 頭・足元が 欠けるため）
            ay0, ay1, ax0, ax1 = 0, pan.shape[0], 0, pan.shape[1]
        sub = pan[ay0:ay1, ax0:ax1]
        L = lum(sub.astype(float))
        # 背景（明るい 黄緑のベタ＋点々）: 明るく 彩度の ある 色。魔物は 暗い 輪郭で かこまれている
        bgc = (L > 150)
        lab, n = ndimage.label(bgc)
        border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        bg = np.isin(lab, list(border))
        fg = ~bg
        fg = ndimage.binary_opening(fg, iterations=1)
        lab2, n2 = ndimage.label(ndimage.binary_closing(fg, iterations=3))
        sizes = ndimage.sum(np.ones_like(lab2), lab2, range(1, n2 + 1))
        keep = [i + 1 for i, s in enumerate(sizes) if s >= max(sizes) * (0.004 if name == 'mirage' else 0.02)]
        fg = fg & np.isin(lab2, keep)
        fg = ndimage.binary_fill_holes(fg)
        ys, xs = np.where(fg); by0, by1, bx0, bx1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        crop, fgc = sub[by0:by1, bx0:bx1], fg[by0:by1, bx0:bx1]
        hh = th - 2; ww = int(round((bx1 - bx0) * hh / (by1 - by0)))
        g = downsample(mon_levels(crop), fgc, ww, hh, dark_bias=0.42)
        G = np.full((hh + 2, ww + 2), -1, int); G[1:-1, 1:-1] = g
        outline(G)
        out[name] = G
    return out

# ---------------------------------------------------------------- タイル（#ygz3x4）
def tile_from(im, box, transparent_bg=False, inset=0):
    x0, y0, x1, y1 = box
    sub = im[y0 + inset:y1 - inset, x0 + inset:x1 - inset]
    lv = ts_levels(sub)
    if transparent_bg:
        # パネル地（ほぼ黒の 深緑）を 縁から 塗りつぶして 透明に
        dark = lum(sub.astype(float)) < 40
        lab, n = ndimage.label(dark)
        border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        alpha = ~np.isin(lab, list(border))
    else:
        alpha = np.ones(lv.shape, bool)
    return lv, alpha

# 各タイルの 切りだし（原寸 1448x1086 の 座標）
#  full : 枠ぴったりの 16x16 地形タイル（method: detail=細線を のこす / major=多数決 / light=明るい線を のこす）
#  obj  : 透過オブジェクト。枠内の パネル地（黒緑）を 縁から 透明化 → 外接矩形 → fit px に 収めて base の 上に 合成
#  patch: 建物の 一部（x0,y0,x1,y1 を そのまま 16x16 へ）。外側の パネル地は 透明 → base（草地）に 合成
FULL = {
    'grass': (29, 157, 102, 231, 'grass'), 'grass2': (116, 157, 187, 230, 'detail'), 'flower': (199, 157, 270, 230, 'detail'),
    'path': (282, 159, 353, 230, 'detail'), 'pathEdge': (365, 157, 435, 230, 'detail'), 'pathStone': (28, 272, 102, 346, 'detail'),
    'water': (281, 273, 353, 347, 'light'), 'water2': (365, 273, 436, 347, 'light'), 'shore': (28, 387, 104, 463, 'detail'),
    'cliffTop': (281, 388, 353, 462, 'detail'), 'cliffBot': (365, 388, 436, 429, 'detail'),
    'stairsUp': (28, 506, 103, 564, 'detail'), 'stairsDown': (115, 505, 188, 564, 'detail'), 'mountain': (198, 505, 271, 565, 'detail'),
    'rock': (282, 505, 353, 564, 'detail'), 'caveFloorTS': (365, 505, 436, 564, 'detail'),
    'floor': (484, 563, 548, 622, 'grass'), 'floorStone': (563, 563, 629, 622, 'detail'), 'wall': (722, 563, 785, 622, 'detail'),
    'window': (800, 563, 862, 622, 'detail'), 'door': (878, 563, 945, 622, 'detail'),
    'rockWall': (995, 688, 1060, 750, 'detail'), 'cfloor': (1288, 689, 1347, 749, 'detail'), 'cfloor2': (1361, 689, 1421, 749, 'detail'),
    'forestFloor': (478, 924, 547, 994, 'detail'), 'pathTown': (640, 923, 707, 994, 'detail'), 'plaza': (718, 923, 787, 993, 'detail'),
    'rune': (878, 924, 945, 993, 'light'),
}
OBJ = {  # name: (x0,y0,x1,y1, base, fit_w, fit_h)
    'tree': (474, 140, 556, 222, 'grass', 16, 16), 'treeSmall': (556, 145, 636, 222, 'grass', 16, 16), 'pine': (640, 140, 712, 222, 'grass', 15, 16),
    'bush': (716, 160, 795, 222, 'grass', 16, 13), 'tallgrass': (555, 385, 632, 460, 'grass', 15, 13), 'lushgrass': (636, 385, 714, 460, 'grass', 16, 13),
    'shortgrass': (478, 385, 552, 460, 'grass', 13, 10), 'stump': (796, 280, 866, 350, 'grass', 14, 12), 'rockS': (478, 280, 548, 350, 'grass', 13, 12),
    'well': (28, 650, 88, 722, 'grass', 15, 15), 'sign': (104, 650, 168, 722, 'grass', 15, 14), 'fenceH': (172, 650, 236, 722, 'grass', 16, 12),
    'chest': (24, 752, 92, 816, 'grass', 15, 13), 'chestOpen': (102, 752, 172, 816, 'grass', 15, 13),
    'herbspot': (155, 918, 212, 980, 'grass', 15, 15), 'saveCrystal': (24, 912, 84, 982, 'grass', 15, 16),
    'bed': (484, 650, 548, 722, 'floor', 15, 16), 'table': (556, 650, 628, 722, 'floor', 16, 13), 'chair': (636, 650, 706, 722, 'floor', 12, 14),
    'shelf': (716, 650, 790, 722, 'floor', 16, 16), 'cupboard': (796, 650, 866, 722, 'floor', 16, 15), 'counterObj': (872, 650, 950, 722, 'floor', 16, 13),
    'rug': (478, 762, 552, 820, 'floor', 16, 13), 'pot': (556, 762, 628, 820, 'floor', 13, 13), 'plant': (716, 752, 790, 820, 'floor', 13, 15),
    'anvil': (1068, 512, 1130, 548, 'floor', 15, 11), 'boardIn': (104, 650, 168, 722, 'floor', 15, 14),
    'orevein': (1284, 778, 1352, 836, 'rock', 15, 13), 'rubble': (1065, 778, 1130, 836, 'rock', 15, 12), 'crystal': (870, 380, 948, 460, 'cfloor', 14, 15),
}
PATCH = {  # 建物（民家 #ygz3x4 の 壁・扉 / 宿屋の 屋根）
    'hwallL': (999, 222, 1035, 258), 'hwallR': (1065, 222, 1101, 258), 'hwallWin': (1004, 222, 1040, 258), 'hdoor': (1033, 226, 1069, 262),
    # 屋根: 冒険者ギルドの うろこ瓦（左右の はしは 屋根の ななめ線ごと）
    'roofTopL': (1128, 159, 1156, 187), 'roofTopC': (1137, 159, 1163, 187), 'roofTopR': (1236, 159, 1264, 187),
    'roofMidL': (1128, 167, 1156, 195), 'roofMidC': (1137, 167, 1163, 195), 'roofMidR': (1236, 167, 1264, 195),
    'roofEaveL': (1128, 181, 1156, 209), 'roofEaveC': (1137, 181, 1163, 209), 'roofEaveR': (1236, 181, 1264, 209),
}

def detail_sample(lv, alpha, W, H, th=0.18):
    # 細い 草・線を のこす: ブロック内で th 以上ある いちばん 暗い 階調を 採用（なければ 多数決）
    h, w = lv.shape; out = np.full((H, W), -1, int)
    for y in range(H):
        y0, y1 = int(y * h / H), max(int((y + 1) * h / H), int(y * h / H) + 1)
        for x in range(W):
            x0, x1 = int(x * w / W), max(int((x + 1) * w / W), int(x * w / W) + 1)
            a = alpha[y0:y1, x0:x1]
            if a.mean() < 0.5: continue
            c = np.bincount(lv[y0:y1, x0:x1][a], minlength=4) / max(1, a.sum())
            v = int(c.argmax())
            for k in (3, 2):
                if k > v and c[k] >= th: v = k; break
            out[y, x] = v
    return out

def method_sample(lv, al, W, H, m):
    if m == 'grass': return detail_sample(lv, al, W, H, th=0.32)   # ベースの 草地は 草を まばらに（画面が うるさく ならない ように）
    if m == 'major': return downsample(lv, al, W, H, dark_bias=0.6)
    if m == 'light':
        inv = 3 - lv; g = detail_sample(inv, al, W, H, th=0.2); return np.where(g >= 0, 3 - g, -1)
    return detail_sample(lv, al, W, H)

def dark_alpha(sub):
    dark = lum(sub.astype(float)) < 40
    lab, n = ndimage.label(dark)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return ~np.isin(lab, list(border))

def compose(base, g):
    o = base.copy(); o[g >= 0] = g[g >= 0]; return o

def extract_tiles():
    im = np.asarray(Image.open(A('maps/tileset_reference_approved.png')).convert('RGB')).astype(int)
    out = {}
    for name, (x0, y0, x1, y1, m) in FULL.items():
        sub = im[y0 + 3:y1 - 3, x0 + 3:x1 - 3]   # 枠の 黒緑ふち（2〜3px）を のぞく
        out[name] = method_sample(ts_levels(sub), np.ones(sub.shape[:2], bool), 16, 16, m)
    # 見やすさ調整（緑4階調の 中で 役割を はっきり させる）
    remap = lambda g, m: np.vectorize(lambda v: m.get(int(v), int(v)))(g)
    out['path'] = remap(out['path'], {1: 0, 2: 1, 3: 1})           # 土の 道: 明るい 地＋うすい 点（草地と 区別）
    out['floor'] = remap(out['floor'], {3: 2, 2: 1})         # 室内の 床板: 線を うすく（画面が うるさく ならない）
    out['rock'] = remap(out['rock'], {0: 2, 1: 2, 2: 3})      # 洞窟の 岩かべ: 暗く（床との 区別）
    for name, (x0, y0, x1, y1, base, fw, fh) in OBJ.items():
        sub = im[y0:y1, x0:x1]; al = dark_alpha(sub)
        # ラベル文字など 小さな 成分を すてる
        lab, n = ndimage.label(al)
        if n > 1:
            sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); keep = [k + 1 for k, v in enumerate(sz) if v >= sz.max() * 0.03]
            al = np.isin(lab, keep)
        ys, xs = np.where(al); by0, by1, bx0, bx1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        crop, ac = sub[by0:by1, bx0:bx1], al[by0:by1, bx0:bx1]
        k = min(fw / (bx1 - bx0), fh / (by1 - by0)); ww, hh = max(3, round((bx1 - bx0) * k)), max(3, round((by1 - by0) * k))
        g = detail_sample(ts_levels(crop), ac, ww, hh, th=0.3)
        G = np.full((16, 16), -1, int); ww, hh = min(ww, 16), min(hh, 16); ox = (16 - ww) // 2; oy = 16 - hh - (1 if hh < 15 else 0)
        G[oy:oy + hh, ox:ox + ww] = g[:hh, :ww]; outline(G)
        out[name] = compose(out[base], G)
    for name, (x0, y0, x1, y1) in PATCH.items():
        sub = im[y0:y1, x0:x1]; al = dark_alpha(sub) if name.startswith('roof') else np.ones(sub.shape[:2], bool)
        g = detail_sample(ts_levels(sub), al, 16, 16, th=0.28)
        out[name] = compose(out['grass'], g)
    # 窓なし壁: 窓あき壁の 窓まわりを 壁色で ぬる
    w = out['hwallWin'].copy(); w[4:14, 3:13] = np.bincount(w[2:4].ravel(), minlength=4).argmax(); out['hwallPlain'] = w
    # 採取後の 薬草ポイント: 草の 根もとだけ のこす
    hd = out['grass'].copy(); hd[11:16] = out['herbspot'][11:16]; out['herbspotDone'] = hd
    # 掘ったあとの 鉱脈 = がれき
    out['oreveinDone'] = out['rubble']
    # 洞窟の 宝箱（床の 上）
    for k in ('chest', 'chestOpen'):
        x0, y0, x1, y1, base, fw, fh = OBJ[k]
        out[k + 'Cave'] = np.where(out[k] != out['grass'], out[k], out['cfloor'])
    # いずみ: 洞窟の 床に 水面を 楕円で
    sp = out['cfloor'].copy()
    for y in range(16):
        for x in range(16):
            d = ((x - 7.5) / 7.2) ** 2 + ((y - 7.5) / 6.2) ** 2
            if d <= 1: sp[y, x] = out['water'][y, x]
            elif d <= 1.35: sp[y, x] = 3
    out['spring'] = sp
    return out

def main():
    chars = extract_chars(); mons = extract_monsters(); tiles = extract_tiles()
    if PREVIEW:
        os.makedirs('/tmp/gfx_preview', exist_ok=True)
        sheet = Image.new("RGBA", (CH_W * 4 * 8 + 70, CH_H + 8), PAL[0] + (255,))
        for ci, n in enumerate(CHAR_COLS):
            for di, d in enumerate(['down', 'left', 'right', 'up']):
                if d in chars[n]: sheet.alpha_composite(to_img(chars[n][d]), (ci * (CH_W * 4 + 8) + di * CH_W, 4))
        sheet.resize((sheet.width * 6, sheet.height * 6), Image.NEAREST).save('/tmp/gfx_preview/chars.png')
        x = 4; ms = Image.new('RGBA', (420, 80), PAL[0] + (255,))
        for n, g in mons.items(): ms.alpha_composite(to_img(g), (x, 76 - g.shape[0])); x += g.shape[1] + 6
        ms.resize((ms.width * 3, ms.height * 3), Image.NEAREST).save('/tmp/gfx_preview/mons.png')
        names = list(tiles); cols = 16
        ts = Image.new('RGBA', (20 * cols + 4, 20 * ((len(names) + cols - 1) // cols) + 4), (40, 40, 40, 255))
        for i, n in enumerate(names): ts.alpha_composite(to_img(tiles[n]), (4 + (i % cols) * 20, 4 + (i // cols) * 20))
        print(' '.join(f'{i}:{n}' for i, n in enumerate(names)))
        ts.resize((ts.width * 6, ts.height * 6), Image.NEAREST).save('/tmp/gfx_preview/tiles.png')
    data = {'chars': {n: {d: rows(g) for d, g in v.items()} for n, v in chars.items()},
            'mons': {n: rows(g) for n, g in mons.items()},
            'tiles': {n: rows(g) for n, g in tiles.items()}}
    return data

HOBMAP = ((620, 640, 1180, 870),)

def extract_hobmap():
    # マップ上の ホブゴブリン（16x20）: 承認 戦闘絵を そのまま 縮小
    MONS['hob_map'] = (HOBMAP[0], 20)   # マップ用は 従来の 枠の まま（戦闘用 hob の 作業枠とは 別）
    m = extract_monsters()['hob_map']; del MONS['hob_map']
    # 横に 長いので 中央（からだ）だけ 16px に 切る
    h, w = m.shape
    if w > 16:
        x0 = max(0, min(w - 16, w // 2 - 5)); m = m[:, x0:x0 + 16].copy()
    G = np.full((20, 16), -1, int); G[20 - m.shape[0]:, :m.shape[1]] = m[:20]
    return outline(G)

def write_js(d):
    path = os.path.join(ROOT, 'js', 'gfx_approved.js')
    with open(path, 'w', encoding='utf-8') as f:
        f.write('// ===== 承認済みグラフィック（tools/gfx_extract.py で 自動生成・手で 直さない） =====\n')
        f.write('// 出典: Crosswalk lucissaga  #ej56fn キャラ8人 / #ygz3x4 マップ用タイルセット v1.0 / #oz8fmh 第1章 新規魔物5種\n')
        f.write("// '0'〜'3' = PAL（0 明るい → 3 暗い）、'.' = 透明。buildApprovedGfx()（sprites.js）が 起動時に SPR へ 変換する。\n")
        f.write("'use strict';\nconst GFX_APPROVED = ")
        f.write(json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('],"', '],\n"'))
        f.write(';\n')
    return path

if __name__ == '__main__':
    d = main()
    d['chars']['hobmap'] = {'down': rows(extract_hobmap())}
    p = write_js(d)
    print({k: len(v) for k, v in d.items()}, p, os.path.getsize(p), 'bytes')
    print({n: (len(r), len(r[0])) for n, r in d['mons'].items()})
