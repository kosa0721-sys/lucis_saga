#!/usr/bin/env python3
"""LUCIS SAGA 建物スプライト: 承認原画 assets/maps/buildings_reference_approved.png（Crosswalk #psba2d,
sha256 482c9f75…35ea3）から 8棟を そのまま 切り出す。  python3 tools/buildings_cut.py

許可された 加工だけを 行う（描き直し・変形・横伸ばしは しない）:
  1) 切り出し（建物ごとの 矩形）  → assets/buildings/src/<name>.png（原寸・原色、背景のみ透過）
  2) 背景透過（画像の ふちから つながる 背景色だけを 透明に）
  3) 4階調化（既存 PAL へ 輝度で 割りあて。中間色は 作らない）
  4) 等倍率の 縮小 1/SCALE（縦横 同じ 倍率。各 SCALE×SCALE ブロックの 最頻ラベル＝エリアモード。平滑化なし）
     → assets/buildings/<name>.png（PAL 4色 + 透明）
"""
import json, os, hashlib
import numpy as np
from PIL import Image
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, 'assets/maps/buildings_reference_approved.png')
SHA = '482c9f757bce1c9d5c4eddfa9773a08d2f135d1cff66c591f25f1b7f76535ea3'
SCALE = 4
PAL = [(0x9b, 0xbc, 0x0f), (0x8b, 0xac, 0x0f), (0x30, 0x62, 0x30), (0x0f, 0x38, 0x0f)]   # js/sprites.js と 同じ（0 明るい → 3 暗い）
BG = np.array([1, 25, 14])
TH = (200, 135, 55)          # 輝度しきい値: >200→0, >135→1, >55→2, それ以下→3
# 原画の 配置（上段: 民家・ギルド・宿屋 / 中段: 道具屋・武器屋・防具屋 / 下段: 鍛冶屋・村長の家）を 囲む 探索セル
CELLS = {'house': (0, 100, 335, 470), 'guild': (335, 100, 740, 470), 'inn': (740, 100, 1122, 470),
         'item_shop': (0, 480, 375, 880), 'weapon_shop': (375, 480, 735, 880), 'armor_shop': (735, 480, 1122, 880),
         'smithy': (0, 890, 550, 1300), 'elder_house': (550, 890, 1122, 1300)}

def labels(rgb):
    """背景（ふちから つながる 背景色）= -1、ほかは 輝度で 0..3"""
    d = np.abs(rgb - BG).sum(2)
    bgc = d <= 12
    lab, _ = ndimage.label(bgc)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    lum = 0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]
    L = np.full(lum.shape, 3, np.int8)
    L[lum > TH[2]] = 2; L[lum > TH[1]] = 1; L[lum > TH[0]] = 0
    L[bg] = -1
    return L

def downscale(L):
    h, w = L.shape; H, W = -(-h // SCALE), -(-w // SCALE)
    P = np.full((H * SCALE, W * SCALE), -1, np.int8); P[:h, :w] = L
    B = P.reshape(H, SCALE, W, SCALE).transpose(0, 2, 1, 3).reshape(H, W, SCALE * SCALE)
    out = np.full((H, W), -1, np.int8)
    for y in range(H):
        for x in range(W):
            v = B[y, x]; n_t = (v < 0).sum()
            if n_t * 2 >= v.size: continue
            cnt = np.bincount(v[v >= 0], minlength=4)
            out[y, x] = 3 - int(np.argmax(cnt[::-1]))      # 最頻。同数なら 暗い方（輪郭を 残す）
    return out

def to_img(L):
    a = np.zeros(L.shape + (4,), np.uint8)
    for i, c in enumerate(PAL): a[L == i] = c + (255,)
    return Image.fromarray(a, 'RGBA')

def main():
    raw = open(SRC, 'rb').read(); assert hashlib.sha256(raw).hexdigest() == SHA, 'original sha mismatch'
    im = Image.open(SRC).convert('RGB'); A = np.asarray(im).astype(int)
    meta = {'source': 'assets/maps/buildings_reference_approved.png', 'sha256': SHA, 'source_size': im.size, 'scale': f'1/{SCALE}', 'buildings': {}}
    for k, (cx0, cy0, cx1, cy1) in CELLS.items():
        cell = A[cy0:cy1, cx0:cx1]; Lc = labels(cell)
        ys, xs = np.where(ndimage.binary_opening(Lc >= 0, iterations=1))
        x0, y0, x1, y1 = cx0 + xs.min(), cy0 + ys.min(), cx0 + xs.max() + 1, cy0 + ys.max() + 1
        # 4px の 倍数へ 透明で そろえる（中心は うごかさない）
        w = -(-(x1 - x0) // SCALE) * SCALE; h = -(-(y1 - y0) // SCALE) * SCALE
        x0 -= (w - (x1 - x0)) // 2; y0 -= (h - (y1 - y0)); x1, y1 = x0 + w, y0 + h   # 下端（地面）を 基準に
        crop = A[y0:y1, x0:x1]; L = labels(crop)
        src = np.dstack([crop.astype(np.uint8), np.where(L >= 0, 255, 0).astype(np.uint8)])
        Image.fromarray(src, 'RGBA').save(os.path.join(ROOT, f'assets/buildings/src/{k}.png'))
        S = downscale(L); img = to_img(S); img.save(os.path.join(ROOT, f'assets/buildings/{k}.png'))
        meta['buildings'][k] = {'crop': [int(x0), int(y0), int(x1), int(y1)], 'src_size': [int(w), int(h)], 'size': list(img.size)}
        print(k, 'crop', (x0, y0, x1, y1), 'src', (w, h), '->', img.size)
    json.dump(meta, open(os.path.join(ROOT, 'assets/buildings/buildings.json'), 'w'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main()
