#!/usr/bin/env python3
"""LUCIS SAGA 第1章 建物外観（リーフ村・エルム）: python3 tools/buildings_gen.py [--preview]  →  js/gfx_buildings.js

承認済みの 建物デザイン（#ygz3x4 タイルセット v1.0 の「建物（外観・主要施設）」8種 と 同系の 村の建物ピクセルアート）を
緑4階調・16x16 グリッドの 既存フットプリント（ch1_maps.py の R/H/D 矩形）へ 描きおこす。
  - マップ配列・当たり判定・入口（D）座標は 一切 かえない（ch1_maps.py から 矩形を 読むだけ）
  - 建物ごとの 役割アイコン: ギルド=剣エンブレム / 宿屋=ベッド / 道具屋=瓶 / 武器屋=剣 / 防具屋=盾 / 鍛冶屋=金床 / 村長の家=旗章
  - 色: 0=いちばん明るい … 3=いちばん暗い（PAL と おなじ）、-1=透明（ゲーム側で 草地の うえに 合成）
"""
import json, os, sys
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import ch1_maps  # noqa: E402  （import だけでは js を 書きださない）

T = 16
KIND = {'leaf_elder': 'chief', 'leaf_house': 'house', 'leaf_home': 'house', 'leaf_shop': 'item',
        'elm_guild': 'guild', 'elm_inn': 'inn', 'elm_weapon': 'weapon', 'elm_armor': 'armor',
        'elm_smith': 'smith', 'elm_item': 'item', 'elm_house': 'house', 'elm_house2': 'house'}
ROOF = {'house': 'gable', 'chief': 'gable', 'weapon': 'gable', 'armor': 'gable',
        'inn': 'brick', 'item': 'brick', 'smith': 'brick', 'guild': 'scale'}

def footprint(m, door):
    """とびら（D）を ふくむ R/H/D の 連結矩形"""
    dx, dy = door; B = set('RHD')
    x0 = dx
    while x0 - 1 >= 0 and m.get(x0 - 1, dy) in B: x0 -= 1
    x1 = dx
    while x1 + 1 < m.w and m.get(x1 + 1, dy) in B: x1 += 1
    y0 = dy
    while y0 - 1 >= 0 and m.get(dx, y0 - 1) in B: y0 -= 1
    assert dy == y0 + (dy - y0) and all(m.get(x, y) in B for x in range(x0, x1 + 1) for y in range(y0, dy + 1)), (door, x0, x1, y0)
    assert m.get(dx, dy) == 'D' and (dy + 1 >= m.h or m.get(dx, dy + 1) not in B)
    return x0, y0, x1 - x0 + 1, dy - y0 + 1

# ---------------------------------------------------------------- 小さな 描画ライブラリ
class G:
    def __init__(s, w, h): s.w, s.h = w, h; s.g = [[-1] * w for _ in range(h)]
    def px(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.g[y][x] = c
    def get(s, x, y): return s.g[y][x] if 0 <= x < s.w and 0 <= y < s.h else -1
    def rect(s, x, y, w, h, c):
        for j in range(h):
            for i in range(w): s.px(x + i, y + j, c)
    def box(s, x, y, w, h, fill, edge=3):
        s.rect(x, y, w, h, edge); s.rect(x + 1, y + 1, w - 2, h - 2, fill)
    def pat(s, x, y, rows, skip='.'):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch != skip: s.px(x + i, y + j, int(ch))
    def rows(s): return [''.join('.' if v < 0 else str(v) for v in r) for r in s.g]

# ---------------------------------------------------------------- 看板アイコン（明るい 0 の 絵・暗い 3 の ふち。看板の 地は 3）
ICON = {
    # 宿屋: ベッド（左に まくら・ヘッドボード、右へ 毛布）
    'bed': ["0..........",
            "0..........",
            "0.00.......",
            "0.00000000.",
            "00000000000",
            "0222222222 0".replace(' ', ''),
            "0.........0"],
    # 道具屋: 瓶（コルク・首・まるい 胴）
    'bottle': ["...222...",
               "..00000..",
               "...0.0...",
               "...0.0...",
               "..0...0..",
               ".0.....0.",
               "0.......0",
               "002222200",
               "020222220",
               "022222220",
               ".0222220.",
               "..00000.."],
    # 武器屋: 剣（ななめ）
    'sword': ["........000",
              ".......0000",
              "......000.0",
              ".....000...",
              "....000....",
              "0..000.....",
              ".0000......",
              "..00.......",
              ".0.00......",
              "0...0......"],
    # 防具屋: 盾（十字の 紋）
    'shield': ["000000000",
               "000020000",
               "000020000",
               "022222220",
               "000020000",
               "000020000",
               ".0000000.",
               "..00000..",
               "...000..."],
    # 鍛冶屋: 金床（横から見た シルエット。角は 左、台は 広く、看板の 暗い 地を 残して 形が 読める）
    'anvil': ["....000000..",
              "00000000000.",
              ".0000000000.",
              "....00000...",
              "....02220...",
              "....00000...",
              "...0000000..",
              "..000000000.",
              ".00000000000"],
}
# ギルド: 交差した 2本の 剣（エンブレム・大きめ）
GUILD_EMBLEM = ["3333333333333333333",
                "3000333333333330003",
                "3300033333333300033",
                "3330003333333000333",
                "3333000333330003333",
                "3333300033300033333",
                "3333330003000333333",
                "3333333000003333333",
                "3333333300033333333",
                "3333333000003333333",
                "3333330003000333333",
                "3302300033300032033",
                "3330200333330020333",
                "3302020333332020233",
                "3023302333332033203",
                ".33333333333333333.",
                "...3333333333333..."]   # 盾形の 暗い 地に 明るい 交差剣（つかは 2）
# 村長の家: 旗章（つばめ尾の バナー・葉の 紋）
BANNER = ["3333333333333",
          ".30000000003.",
          ".30000300003.",
          ".30003330003.",
          ".30033333003.",
          ".30003330003.",
          ".30000300003.",
          ".30000300003.",
          ".30000000003.",
          ".30022222003.",
          ".30000000003.",
          ".3000303000 3".replace(' ', ''),
          ".30033.33003.",
          ".3033...3303.",
          ".333.....333."]

def plaque(g, cx, y, icon):
    rows = ICON[icon]; iw, ih = max(len(r) for r in rows), len(rows)
    w, h = iw + 6, ih + 6; x = cx - w // 2
    g.box(x, y, w, h, 3, 3)                     # そと わく（いちばん 暗い）
    g.rect(x + 1, y + 1, w - 2, 1, 1); g.rect(x + 1, y + h - 2, w - 2, 1, 2)
    g.rect(x + 1, y + 1, 1, h - 2, 1); g.rect(x + w - 2, y + 1, 1, h - 2, 2)   # ふちの 立体（左上 明るい・右下 くらい）
    g.pat(x + 3, y + 3, rows)
    return x, y, w, h

def window(g, x, y, w=10, h=9):
    g.box(x, y, w, h, 2, 3)
    g.rect(x + 1, y + 1, w - 2, 1, 1)                       # 上の 光
    g.rect(x + w // 2, y + 1, 1, h - 2, 0); g.rect(x + 1, y + h // 2, w - 2, 1, 0)   # 十字の さん
    g.rect(x - 1, y + h, w + 2, 1, 3); g.rect(x, y + h - 1, w, 1, 1)               # まどわく 下の 台

def door(g, x, bottom):
    """12x15 の アーチ扉（両開き・取っ手）。bottom = 最下段 y"""
    w, h = 12, 15; y = bottom - h + 1
    g.rect(x + 2, y, w - 4, 1, 3); g.rect(x + 1, y + 1, w - 2, 1, 3); g.rect(x, y + 2, w, h - 2, 3)   # アーチの そと わく
    g.rect(x + 3, y + 1, w - 6, 1, 1); g.rect(x + 2, y + 2, w - 4, 1, 1); g.rect(x + 1, y + 3, w - 2, h - 3, 2)  # 木の 板
    for i in (3, 8): g.rect(x + i, y + 4, 1, h - 5, 3)       # 板の すじ
    g.rect(x + 5, y + 2, 2, h - 2, 3)                        # 両開きの あわせ目
    g.px(x + 4, y + 9, 0); g.px(x + 7, y + 9, 0)             # 取っ手（明るく 目立たせる）
    g.rect(x - 1, bottom, w + 2, 1, 1); g.px(x - 1, bottom, 3); g.px(x + w, bottom, 3)   # 戸口の 石段（明るい）
    return y

def wall(g, top, bottom, x0, x1):
    """しっくい壁（明るい 0）＋ 石の 点・角柱・土台"""
    g.rect(x0, top, x1 - x0 + 1, bottom - top + 1, 0)
    for y in range(top + 2, bottom - 2):
        for x in range(x0 + 3, x1 - 2):
            if (x * 7 + y * 13) % 23 == 0: g.px(x, y, 1)
    g.rect(x0, top, x1 - x0 + 1, 1, 3); g.rect(x0, top + 1, x1 - x0 + 1, 1, 2)   # のき下の かげ
    for xx in (x0, x1): g.rect(xx, top, 1, bottom - top + 1, 3)
    g.rect(x0 + 1, top + 1, 2, bottom - top - 1, 1); g.rect(x1 - 2, top + 1, 2, bottom - top - 1, 2)   # 角柱
    g.rect(x0 + 1, top + 1, 1, bottom - top - 1, 2); g.rect(x1 - 1, top + 1, 1, bottom - top - 1, 3)
    g.rect(x0, bottom - 2, x1 - x0 + 1, 2, 2); g.rect(x0, bottom, x1 - x0 + 1, 1, 3)   # 石の 土台
    for x in range(x0 + 2, x1 - 1, 5): g.px(x, bottom - 2, 3)
    for x in range(x0 + 4, x1 - 1, 5): g.px(x, bottom - 1, 3)

# ---------------------------------------------------------------- 屋根
def roof_hip(g, top, eave, style, fill=1):
    """台形の 寄棟屋根: brick=レンガ瓦（宿屋・道具屋・鍛冶屋） / scale=うろこ瓦（ギルド）"""
    W = g.w; rh = eave - top
    for y in range(top, eave + 1):
        k = (eave - y) * 0.55
        xl, xr = int(round(k)), W - 1 - int(round(k))
        for x in range(xl, xr + 1):
            yy, xx = y - top, x
            if style == 'brick':
                course = yy // 4; r = yy % 4; off = 4 if course % 2 else 0
                c = fill
                if r == 0: c = 0 if (xx + off) % 8 != 7 else 2
                elif (xx + off) % 8 == 7: c = 2
                if r == 3: c = 2 if fill == 1 else 3
            else:
                course = yy // 4; r = yy % 4; off = 3 if course % 2 else 0; m = (xx + off) % 6
                motif = ["111111", "011110", "211112", "322223"]
                c = int(motif[r][m])
            g.px(x, y, c)
        g.px(xl, y, 3); g.px(xr, y, 3)
        if xl + 1 <= xr: g.px(xl + 1, y, 2 if style == 'brick' else 2)
    k = int(round(rh * 0.55)); g.rect(k, top, W - 2 * k, 1, 3); g.rect(k + 1, top + 1, W - 2 * k - 2, 1, 0)   # むね
    g.rect(0, eave, W, 1, 3)                                                                                 # のき先

def roof_gable(g, top, eave, band=12):
    """切妻（正面に 三角の 妻壁）: Λ の 帯を 左は 明るく・右は くらく"""
    W = g.w; cx = (W - 1) / 2; half = W / 2
    y_edge = eave - band + 2
    tri = []
    for x in range(W):
        yt = top + int(round(abs(x - cx) / half * (y_edge - top)))
        for y in range(yt, min(yt + band, eave + 1)):
            d = y - yt; left = x < cx
            if d == 0: c = 3
            elif d == 1: c = 0
            elif d >= band - 1 or y == eave: c = 3
            elif d == band - 2: c = 2
            else:
                c = 1 if left else 2
                if (d - 1) % 3 == 0: c = 2 if left else 3        # 瓦の 段
                elif (d - 2) % 3 == 1 and (x + (d // 3) * 4) % 8 == 0: c = 2 if left else 3
                elif (d - 2) % 3 == 0 and left and x % 2 == 0: c = 0   # 段の 光
            g.px(x, y, c)
        tri.append(min(yt + band, eave + 1))
    return tri   # 各列の 妻壁（明るい）が はじまる y

def gable_face(g, tri, eave):
    for x, yb in enumerate(tri):
        for y in range(yb, eave + 1):
            g.px(x, y, 0)
        if yb <= eave: g.px(x, yb, 2)          # 破風の した かげ

# ---------------------------------------------------------------- 建物 1棟
def facade(kind, w, h, door_col):
    W, H = w * T, h * T; g = G(W, H)
    wh = (24 if ROOF[kind] == 'gable' else 26) if h == 3 else 30   # 壁の 高さ（ドア 15px ＋ 看板 の 余白）
    eave = H - wh                              # 壁の 上端 y
    top = 1
    dcx = door_col * T + 8                     # とびらの 中心 x
    # 壁（屋根に かくれる ぶんも ふくめ 先に）
    wall(g, eave, H - 1, 0, W - 1)
    style = ROOF[kind]
    if style == 'gable':
        tri = roof_gable(g, top, eave)
        gable_face(g, tri, eave)
        wall_top_line = eave
        # 妻壁の 内がわ（屋根より した）を 壁と つなぐ: のき線は 両はしの 帯の 下だけ
        for x in range(W):
            if tri[x] <= eave: g.px(x, eave, 0 if 2 < x < W - 3 else 3)
        g.px(0, eave, 3); g.px(W - 1, eave, 3)
    else:
        roof_hip(g, top, eave, style, fill=2 if kind == 'smith' else 1)
    # 煙突（鍛冶屋）
    if kind == 'smith':
        cx0 = W - 26
        g.box(cx0, 1, 9, 13, 2, 3); g.rect(cx0 - 1, 0, 11, 3, 3); g.rect(cx0, 1, 9, 1, 2)
        g.rect(cx0 + 1, 3, 1, 10, 1)
        for (bx, by) in ((cx0 + 3, 5), (cx0 + 6, 8), (cx0 + 3, 11)): g.rect(bx, by, 2, 1, 3)
    # まど
    for j in range(w):
        if (j - door_col) % 2 == 1:
            cx = j * T + 8
            window(g, cx - 5, eave + (6 if h == 3 else 9))
    # とびら（D タイルの 中）
    door(g, door_col * T + 2, H - 1)
    # 役割の しるし
    if kind in ('inn', 'item', 'weapon', 'armor', 'smith'):
        icon = {'inn': 'bed', 'item': 'bottle', 'weapon': 'sword', 'armor': 'shield', 'smith': 'anvil'}[kind]
        ih = len(ICON[icon]) + 6
        plaque(g, dcx, max(eave - ih + 10, top + 4), icon)
    elif kind == 'chief':
        bx = int(round((W - 1) / 2)) - 6
        g.rect(bx - 2, eave - 12, 17, 1, 3); g.rect(bx - 2, eave - 13, 17, 1, 2)   # 旗ざお
        g.pat(bx, eave - 11, BANNER)
    elif kind == 'house':
        cx = int(round((W - 1) / 2))
        y0 = eave - 9
        g.box(cx - 4, y0, 8, 7, 2, 3); g.rect(cx - 3, y0 + 1, 6, 1, 1); g.rect(cx, y0 + 1, 1, 5, 0); g.rect(cx - 3, y0 + 3, 6, 1, 0)
    elif kind == 'guild':
        # 入口の 上に 小さな 妻（ドーマー）と 剣エンブレム
        dw = 41; x0 = dcx - dw // 2; ytop = top + 1
        for y in range(ytop, eave + 1):
            k = int(round((y - ytop) * 0.75)); xl, xr = dcx - k, dcx + k
            if xr - xl < 2: xl, xr = dcx - 1, dcx + 1
            xl, xr = max(xl, x0), min(xr, x0 + dw - 1)
            for x in range(xl, xr + 1): g.px(x, y, 0)
            for t in (0, 1, 2):
                c = (3, 2, 2)[t]; g.px(xl + t, y, c); g.px(xr - t, y, c)
        g.rect(x0, eave, dw, 1, 3)
        ex = dcx - 9; ey = eave - 18
        g.pat(ex, ey, GUILD_EMBLEM)
    return g

def main():
    out = {'facades': {}, 'place': {}}
    for mp in ('leaf', 'elm'):
        m = ch1_maps.maps[mp]; out['place'][mp] = []
        for bid, d in ch1_maps.info['doors'][mp].items():
            x, y, w, h = footprint(m, tuple(d)); kind = KIND[bid]
            key = f'{kind}_{w}x{h}_d{d[0] - x}'
            if key not in out['facades']: out['facades'][key] = facade(kind, w, h, d[0] - x).rows()
            out['place'][mp].append({'id': bid, 'kind': kind, 'x': x, 'y': y, 'w': w, 'h': h, 'door': list(d), 'key': key})
    p = os.path.join(ROOT, 'js', 'gfx_buildings.js')
    with open(p, 'w', encoding='utf-8') as f:
        f.write('// ===== 第1章 建物外観（tools/buildings_gen.py で 自動生成・手で 直さない） =====\n')
        f.write('// 承認済み 建物デザイン（#ygz3x4 建物8種 / 村の建物ピクセルアート）を 既存フットプリントへ。当たり判定・入口は ch1_maps.js の まま。\n')
        f.write("// '0'〜'3' = PAL（0 明るい → 3 暗い）、'.' = 透明（草地に 合成）。buildBuildingGfx()（sprites.js）が SPR.bld へ 変換する。\n")
        f.write("'use strict';\nconst GFX_BUILDINGS = ")
        f.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('],"', '],\n"'))
        f.write(';\n')
    print(p, os.path.getsize(p), 'bytes')
    for mp, L in out['place'].items():
        for b in L: print(mp, b)
    if '--preview' in sys.argv:
        from PIL import Image
        PAL = [(0x9b, 0xbc, 0x0f), (0x8b, 0xac, 0x0f), (0x30, 0x62, 0x30), (0x0f, 0x38, 0x0f)]
        keys = list(out['facades']); Wt = max(len(out['facades'][k][0]) for k in keys) + 8
        Ht = sum(len(out['facades'][k]) + 8 for k in keys)
        im = Image.new('RGB', (Wt, Ht), (60, 60, 60)); y = 4
        for k in keys:
            rows = out['facades'][k]
            for j, r in enumerate(rows):
                for i, ch in enumerate(r):
                    if ch != '.': im.putpixel((4 + i, y + j), PAL[int(ch)])
            y += len(rows) + 8
        os.makedirs('/workspace/building_work', exist_ok=True)
        im.resize((im.width * 4, im.height * 4), Image.NEAREST).save('/workspace/building_work/facades_preview.png')
        print('preview', keys)

if __name__ == '__main__':
    main()
