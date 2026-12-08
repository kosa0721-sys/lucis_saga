#!/usr/bin/env python3
"""LUCIS SAGA リーフ村・エルム／12施設内装の 新グラフィック（n2_*）を js/gfx_n2.js に 埋めこむ: python3 tools/gfx_n2.py

入力: assets/tiles_n2/terrain/*.png（16x16 不透過）・assets/tiles_n2/objects/*.png（16x16 透過）
      どちらも 承認原画 #ygz3x4 v1 tileset_reference_approved.png から 加工ずみ（再加工しない）。
      切り出し座標・加工方法・タイル文字の 対応は docs/asset_mapping_leaf_elm.md / .csv。
      地形 = 正方形切り出し → 最近傍・単一倍率 → 4階調。家具 = 輪郭保護つき ブロック多数決 → 4階調。
      floor_exit = 採用床の 左右端 1px を #0F380F（ユーザー指示 2026-12-08・graphics_workflow の 例外）。
出力: js/gfx_n2.js（'0'〜'3' = PAL・'.' = 透明）。sprites.js の buildN2Gfx() が 起動時に SPR.n2_* へ 変換する。
"""
import json, os
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '..')
PAL = [(0x9b, 0xbc, 0x0f), (0x8b, 0xac, 0x0f), (0x30, 0x62, 0x30), (0x0f, 0x38, 0x0f)]
TERRAIN = ['grass', 'grass2', 'flower', 'path', 'pathTown', 'plaza', 'floor', 'wall', 'floor_exit']
OBJECTS = ['fireplace', 'table', 'chair', 'pot', 'bottle', 'plant', 'cupboard', 'well']

def rows(path, opaque):
    im = Image.open(path).convert('RGBA'); assert im.size == (16, 16), (path, im.size)
    out = []
    for y in range(16):
        s = ''
        for x in range(16):
            r, g, b, a = im.getpixel((x, y))
            if a == 0:
                assert not opaque, (path, x, y); s += '.'; continue
            s += str(PAL.index((r, g, b)))           # 4階調 以外の 色が あれば ここで 止まる
        out.append(s)
    return out

if __name__ == '__main__':
    d = os.path.join(ROOT, 'assets', 'tiles_n2')
    G = {'tiles': {k: rows(os.path.join(d, 'terrain', k + '.png'), True) for k in TERRAIN},
         'objs': {k: rows(os.path.join(d, 'objects', k + '.png'), False) for k in OBJECTS}}
    js = ['// ===== リーフ村・エルム／12施設内装の 新グラフィック n2_*（tools/gfx_n2.py で 自動生成・手で 直さない） =====',
          '// 出典: #ygz3x4 v1 tileset_reference_approved.png。座標・加工方法の 対応は docs/asset_mapping_leaf_elm.md',
          "// '0'〜'3' = PAL（0 明るい → 3 暗い）、'.' = 透明。buildN2Gfx()（sprites.js）が 起動時に SPR.n2_* へ 変換する。",
          "'use strict';",
          'const GFX_N2 = ' + json.dumps(G, ensure_ascii=False, separators=(',', ':')).replace('],"', '],\n"') + ';']
    open(os.path.join(ROOT, 'js', 'gfx_n2.js'), 'w').write('\n'.join(js) + '\n')
    print('tiles', len(G['tiles']), 'objs', len(G['objs']))
