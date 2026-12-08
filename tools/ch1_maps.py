#!/usr/bin/env python3
"""LUCIS SAGA 第1章マップ生成: python3 tools/ch1_maps.py  →  js/ch1_maps.js（文字列マップ）を書き出し、
寸法・ワープの往復・到達可能性（BFS）を検証する。マップ設計 docs/chapter1_map_design.md v1 の概念配置に準拠（16x16タイル）。"""
import json, random, sys, os
from collections import deque

PASS = set('.,F:=VCSfd*g<>Dqu')   # 歩けるタイル（js/data.js DATA.tiles と一致させる）
# 家具（通行不可・chapter1.js DATA.tiles に登録）: E 暖炉 / L 机 / J 椅子 / O 壺 / Q 瓶 / G 鉢植え / K 棚（docs/asset_mapping_leaf_elm.md）

class M:
    def __init__(s, w, h, fill):
        s.w, s.h = w, h; s.g = [[fill] * w for _ in range(h)]
    def set(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.g[y][x] = c
    def get(s, x, y): return s.g[y][x]
    def rect(s, x, y, w, h, c):
        for j in range(h):
            for i in range(w): s.set(x + i, y + j, c)
    def hline(s, x0, x1, y, c):
        for x in range(min(x0, x1), max(x0, x1) + 1): s.set(x, y, c)
    def vline(s, x, y0, y1, c):
        for y in range(min(y0, y1), max(y0, y1) + 1): s.set(x, y, c)
    def ell(s, cx, cy, rx, ry, c, only=None):
        for y in range(s.h):
            for x in range(s.w):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 and (only is None or s.g[y][x] in only): s.set(x, y, c)
    def house(s, x, y, w, door_dx, roof_h=2):
        """屋根(R) roof_h 行 + 正面のかべ(H) 1行。door_dx: 左端からの とびら位置（D）"""
        s.rect(x, y, w, roof_h, 'R'); s.hline(x, x + w - 1, y + roof_h, 'H'); s.set(x + door_dx, y + roof_h, 'D')
        s.__dict__.setdefault('houses', []).append((x, y, w, roof_h + 1))
        return (x + door_dx, y + roof_h)
    def rows(s): return [''.join(r) for r in s.g]

def room(w, h, door_x=None):
    m = M(w, h, 'W'); m.rect(1, 1, w - 2, h - 2, 'f')
    dx = door_x if door_x is not None else w // 2
    m.set(dx, h - 1, 'd'); return m, dx

maps, meta = {}, {}

# ================= リーフ村 24x24 =================
lv = M(24, 24, 'T')
lv.rect(1, 1, 22, 22, '.')
for (x, y) in [(2, 9), (20, 10), (3, 20), (19, 21), (8, 2), (6, 12)]: lv.set(x, y, ',')   # (15,12) は 通常の草（承認 t135u: 新グラフィック組み込み）
lv.vline(11, 5, 23, ':'); lv.hline(4, 18, 9, ':'); lv.hline(4, 18, 18, ':')
lv.vline(4, 5, 9, ':'); lv.vline(17, 5, 9, ':'); lv.vline(4, 17, 18, ':'); lv.vline(17, 17, 18, ':')
d_elder = lv.house(2, 2, 6, 2)        # 北西 村長宅（モーラン）
d_house = lv.house(15, 2, 6, 2)       # 北東 民家
d_home = lv.house(2, 14, 6, 2)        # 南西 主人公の仮住居
d_lshop = lv.house(15, 14, 6, 2)      # 南東 道具屋
lv.set(14, 11, 'w')                   # 中央東 井戸
for (x, y) in [(1, 1), (22, 1), (1, 12), (9, 5), (13, 21), (21, 13)]: lv.set(x, y, '*')
lv.set(10, 21, 'o')                   # 立て札
lv.set(12, 6, 'T'); lv.set(20, 7, 'T'); lv.set(7, 11, 'T')
for x in range(1, 23):
    if x not in (10, 11, 12): lv.set(x, 22, 'T')
lv.set(10, 22, '.'); lv.set(12, 22, '.')
lv.set(11, 23, ':')                   # 南出口 → 森
maps['leaf'] = lv

# ================= リーフの森 40x40 =================
fo = M(40, 40, 'T'); rnd = random.Random(1203)
for (cx, cy, rx, ry) in [(8, 8, 7, 7), (20, 10, 6, 4), (32, 8, 6, 6), (33, 19, 6, 5), (20, 21, 5, 6), (10, 24, 7, 5), (20, 32, 12, 6), (33, 31, 5, 5)]:
    fo.ell(cx, cy, rx, ry, '.')
for y in range(1, 39):
    for x in range(1, 39):
        if fo.get(x, y) == '.' and rnd.random() < 0.32: fo.set(x, y, 'F')
        elif fo.get(x, y) == 'T' and rnd.random() < 0.05 and 2 < x < 37 and 2 < y < 37: fo.set(x, y, 'F')
# 道（村→分岐→エルム／救出地点／奥）
fo.vline(5, 0, 10, ':'); fo.hline(5, 34, 10, ':'); fo.vline(34, 0, 10, ':')
fo.vline(34, 10, 17, ':'); fo.vline(20, 10, 30, ':'); fo.hline(10, 20, 24, ':'); fo.hline(20, 33, 30, ':')
fo.vline(10, 10, 24, ':')
for x in range(40): fo.set(x, 0, 'T'); fo.set(x, 39, 'T')
for y in range(40): fo.set(0, y, 'T'); fo.set(39, y, 'T')
for (x, y) in [(5, 0), (34, 0)]: fo.set(x, y, ':')
# 薬草の採取ポイント（h）: 西側に 5か所
herbs = [(3, 5), (12, 4), (2, 12), (13, 13), (7, 15)]
for (x, y) in herbs: fo.set(x, y, 'h')
# 救出地点（東）: リリィの いる 小さな 広場
fo.rect(31, 17, 6, 5, '.'); fo.set(35, 20, '.')
# たからばこ
fchests = [(14, 6, 'herb'), (37, 31, 'ether'), (8, 27, 'leather')]
for (x, y, _) in fchests: fo.set(x, y, 'X')
fo.set(20, 36, 'X')
maps['forest'] = fo

# ================= エルム 40x32 =================
el = M(40, 32, 'T')
el.rect(1, 1, 38, 30, '.')
el.vline(20, 0, 31, ':'); el.hline(0, 39, 16, ':')
el.rect(17, 14, 7, 5, ':'); el.set(20, 16, 'w'); el.set(20, 16, ':'); el.set(18, 15, 'w')  # 中央広場（井戸）
d_guild = el.house(4, 3, 12, 5, roof_h=3)     # 北西 ギルド（大きめ）
d_inn = el.house(25, 3, 9, 4)                 # 北東 宿屋
d_weap = el.house(2, 10, 7, 3)                # 西 武器屋
d_arm = el.house(30, 10, 7, 3)                # 東 防具屋
d_smith = el.house(3, 21, 8, 3)               # 南西 鍛冶屋（ガルド）
d_item = el.house(29, 21, 8, 3)               # 南東 道具屋
d_eh1 = el.house(12, 26, 6, 2)                # 南 民家
d_eh2 = el.house(24, 26, 6, 2)
for (x, y) in [(d_guild[0], 8), (d_inn[0], 7), (d_weap[0], 13), (d_arm[0], 13), (d_smith[0], 24), (d_item[0], 24), (d_eh1[0], 28), (d_eh2[0], 28)]:
    pass
# 戸口から 道へ つなぐ
el.vline(d_guild[0], d_guild[1] + 1, 16, ':'); el.vline(d_inn[0], d_inn[1] + 1, 16, ':')
el.vline(d_weap[0], d_weap[1] + 1, 16, ':'); el.vline(d_arm[0], d_arm[1] + 1, 16, ':')
el.hline(d_smith[0], d_item[0], 24, ':')
el.vline(d_eh1[0], d_eh1[1] + 1, 30, ':'); el.vline(d_eh2[0], d_eh2[1] + 1, 30, ':'); el.hline(d_eh1[0], d_eh2[0], 30, ':')
for (x, y) in [(2, 2), (37, 2), (2, 29), (37, 29), (17, 8), (23, 8), (14, 20), (26, 20)]: el.set(x, y, '*')
for (x, y) in [(36, 6), (12, 18), (27, 18), (1, 9), (38, 24)]: el.set(x, y, 'T')
el.set(22, 13, 'o')                    # 広場の 立て札
for (x, y) in [(20, 0), (20, 31), (0, 16), (39, 16)]: el.set(x, y, ':')
maps['elm'] = el

# ================= 室内 =================
def interior(name, w, h, deco):
    m, dx = room(w, h); deco(m); maps[name] = m; return (dx, h - 1)
def d_home_f(m): m.set(1, 1, 'b'); m.set(6, 1, 'k'); m.set(3, 2, 'u'); m.set(4, 2, 'u'); m.set(1, 4, 'L'); m.set(2, 4, 'J')
def d_elder_f(m): m.set(1, 1, 'k'); m.set(2, 1, 'k'); m.set(6, 1, 'b'); m.rect(3, 3, 2, 1, 'u'); m.set(3, 1, 'L'); m.set(4, 1, 'J')
def d_house_f(m): m.set(1, 1, 'b'); m.set(6, 1, 'k'); m.set(1, 2, 'E'); m.set(6, 4, 'L'); m.set(6, 5, 'J')
def d_shop_f(m): m.hline(2, 5, 3, 'c'); m.set(1, 1, 'k'); m.set(6, 1, 'k'); m.set(1, 2, 'O')
door = {}
door['leaf_home'] = interior('leaf_home', 8, 7, d_home_f)
door['leaf_elder'] = interior('leaf_elder', 8, 7, d_elder_f)
door['leaf_house'] = interior('leaf_house', 8, 7, d_house_f)
door['leaf_shop'] = interior('leaf_shop', 8, 7, d_shop_f)
def d_guild_f(m):
    # 北: バルトルの部屋（y1-3）/ y4: しきり（中央に とびら）/ 中央: 受付（エレナ）/ 西: 依頼掲示板 / 東: 素材買取 / 南: 休憩席（ゼノ）
    m.hline(1, 14, 4, 'W'); m.set(8, 4, 'd'); m.set(2, 1, 'k'); m.set(13, 1, 'k'); m.rect(7, 1, 3, 1, 'u')
    m.hline(6, 10, 7, 'c'); m.set(1, 6, 'B'); m.set(1, 7, 'B'); m.hline(12, 14, 7, 'c')
    m.set(3, 10, 'l'); m.set(12, 10, 'l'); m.set(5, 1, 'L'); m.set(2, 10, 'J'); m.set(13, 10, 'J')
door['elm_guild'] = interior('elm_guild', 16, 13, d_guild_f)
def d_inn_f(m): m.hline(2, 5, 3, 'c'); m.set(7, 1, 'b'); m.set(8, 1, 'b'); m.set(8, 4, 'b'); m.set(1, 1, 'K'); m.set(8, 5, 'G')
door['elm_inn'] = interior('elm_inn', 10, 7, d_inn_f)
def d_weap_f(m): m.hline(2, 5, 3, 'c'); m.set(1, 1, 'k'); m.set(6, 1, 'k')
door['elm_weapon'] = interior('elm_weapon', 8, 7, d_weap_f)
door['elm_armor'] = interior('elm_armor', 8, 7, d_weap_f)
def d_smith_f(m): m.hline(2, 6, 3, 'c'); m.set(1, 1, 'Y'); m.set(7, 1, 'k')
door['elm_smith'] = interior('elm_smith', 9, 7, d_smith_f)
def d_item_f(m): m.hline(2, 5, 3, 'c'); m.set(1, 1, 'k'); m.set(6, 1, 'k'); m.set(2, 1, 'K'); m.set(5, 1, 'Q')
door['elm_item'] = interior('elm_item', 8, 7, d_item_f)
def d_eh1_f(m): m.set(1, 1, 'b'); m.set(6, 1, 'k'); m.set(1, 2, 'E'); m.set(6, 3, 'L'); m.set(6, 4, 'J')
door['elm_house'] = interior('elm_house', 8, 7, d_eh1_f)
def d_eh2_f(m): m.set(1, 1, 'b'); m.set(6, 1, 'k'); m.set(1, 2, 'G'); m.set(6, 2, 'O'); m.set(1, 4, 'L')   # elm_house2 は 専用の 行配列（以前は elm_house と 共用）
door['elm_house2'] = interior('elm_house2', 8, 7, d_eh2_f)

# ================= 忘却の洞窟（迷路）=================
def maze(w, h, seed, loops=0.08):
    r = random.Random(seed); m = M(w, h, '#')
    cw, ch = (w - 1) // 2, (h - 1) // 2
    seen = set(); st = [(0, 0)]; seen.add((0, 0)); m.set(1, 1, 'g')
    while st:
        cx, cy = st[-1]; nb = [(cx + dx, cy + dy, dx, dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= cx + dx < cw and 0 <= cy + dy < ch and (cx + dx, cy + dy) not in seen]
        if not nb: st.pop(); continue
        nx, ny, dx, dy = r.choice(nb); seen.add((nx, ny)); st.append((nx, ny))
        m.set(1 + cx * 2 + dx, 1 + cy * 2 + dy, 'g'); m.set(1 + nx * 2, 1 + ny * 2, 'g')
    for y in range(2, h - 2):
        for x in range(2, w - 2):
            if m.get(x, y) == '#' and r.random() < loops:
                if (m.get(x - 1, y) == 'g' and m.get(x + 1, y) == 'g') or (m.get(x, y - 1) == 'g' and m.get(x, y + 1) == 'g'): m.set(x, y, 'g')
    return m
b1 = maze(28, 28, 71); b1.rect(11, 22, 7, 5, 'g'); b1.set(14, 27, 'g')   # 入口の 広間（南）
b1.set(14, 26, 'g')
b1.rect(1, 1, 5, 3, 'g'); b1.set(3, 1, '>')                               # 北西の おく → B2
for (x, y) in [(8, 4), (19, 9), (4, 17), (24, 20)]:
    if b1.get(x, y) == '#': b1.set(x, y, 'm')                              # 採掘ポイント（m）
b1.set(25, 1, 'X'); b1.set(25, 2, 'g'); b1.set(1, 25, 'X'); b1.set(2, 25, 'g')
maps['cave1'] = b1
b2 = maze(32, 32, 7202); b2.rect(26, 26, 5, 5, 'g'); b2.set(28, 30, '<')   # 南東: ← B1
b2.rect(1, 1, 5, 4, 'g'); b2.set(3, 1, '>')                                # 北西: → B3
b2.rect(13, 13, 5, 5, 'g'); b2.set(15, 15, 'p')                            # 中央: 回復の泉
b2.set(29, 1, 'X'); b2.set(29, 2, 'g'); b2.set(1, 29, 'X'); b2.set(2, 29, 'g'); b2.set(17, 1, 'X'); b2.set(17, 2, 'g')
# 隠し通路（q: 見た目は 岩・通れる）→ 宝箱
b2.set(1, 29, 'X')
maps['cave2'] = b2
b3 = M(24, 24, '#')
b3.rect(9, 18, 6, 5, 'g'); b3.set(12, 22, '<')                             # 南: ← B2
b3.vline(12, 9, 18, 'g'); b3.rect(10, 13, 5, 3, 'g')
b3.rect(4, 2, 16, 7, 'g')                                                  # 北: 大広間（ホブゴブリン）
b3.hline(3, 12, 15, 'g'); b3.vline(3, 9, 15, 'g'); b3.rect(2, 9, 3, 2, 'g') # 西の わき道
b3.hline(12, 20, 12, 'g'); b3.vline(20, 9, 12, 'g'); b3.rect(19, 9, 3, 2, 'g')
b3.set(2, 9, 'X'); b3.set(21, 9, 'X')
b3.set(11, 2, 'Z'); b3.set(12, 2, 'Z')                                     # 異常な 魔力の 痕跡
for x in range(4, 20):
    if x not in (11, 12, 13): b3.set(x, 9, '#')
b3.set(12, 9, 'g'); b3.set(11, 9, 'g'); b3.set(13, 9, 'g')
maps['cave3'] = b3

# ================= 建物スプライト（原画 assets/maps/buildings_reference_approved.png から 切り出した 1枚絵）=================
# 描画は assets/buildings/<spr>.png を 等倍で 1枚ずつ。とびらの 中心 = とびらタイルの 中心、とびらの 下端 ≒ とびら行の 下端。
# 当たり判定は 描画サイズと 分離: 不透明ピクセルが タイルの 50% 以上（屋根の 先端行より 下は 20% 以上）を おおう タイル = H（かべ）、とびら = D。ワープ座標は 変えない。
BLD_SPR = {'leaf_elder': 'elder_house', 'leaf_house': 'house', 'leaf_home': 'house', 'leaf_shop': 'item_shop',
           'elm_guild': 'guild', 'elm_inn': 'inn', 'elm_weapon': 'weapon_shop', 'elm_armor': 'armor_shop',
           'elm_smith': 'smithy', 'elm_item': 'item_shop', 'elm_house': 'house', 'elm_house2': 'house'}
BLD_DOOR_DROP = 3     # スプライト下端が とびら行の 下端より 何px 下に はみ出すか（石段の ぶん）
TS = 16
def place_buildings(m, doors):
    from PIL import Image
    root = os.path.join(os.path.dirname(__file__), '..', 'assets', 'buildings')
    for (x, y, w, h) in getattr(m, 'houses', []):        # 旧タイル建物の 矩形は いったん 草に もどす
        m.rect(x, y, w, h, '.')
    out = []
    for bid, (dx, dy) in doors.items():
        spr = BLD_SPR[bid]; im = Image.open(os.path.join(root, spr + '.png')).convert('RGBA')
        iw, ih = im.size; a = im.getchannel('A').load()
        px = dx * TS + TS // 2 - iw // 2; py = (dy + 1) * TS + BLD_DOOR_DROP - ih
        cov = {}
        for j in range(ih):
            for i in range(iw):
                if a[i, j] > 0:
                    k = ((px + i) // TS, (py + j) // TS); cov[k] = cov.get(k, 0) + 1
        solid = sorted(k for k, n in cov.items() if n * 2 >= TS * TS and k[1] <= dy)
        top = min(k[1] for k in solid)                    # 屋根の 先っぽより 下（かべの 横）は 20% 以上で かべ扱い（キャラが かべに めりこんで かくれないように）
        solid = sorted(set(solid) | {k for k, n in cov.items() if n * 5 >= TS * TS and top <= k[1] <= dy})
        solid = [k for k in solid if m.get(*k) in PASS]      # 木などの もともと 通れない タイルは そのまま（見た目も のこす）
        for (tx, ty) in solid: m.set(tx, ty, 'H')
        m.set(dx, dy, 'D')
        out.append({'id': bid, 'spr': spr, 'x': px, 'y': py, 'w': iw, 'h': ih, 'door': [dx, dy], 'solid': [list(k) for k in solid if k != (dx, dy)]})
    return out
buildings = {'leaf': place_buildings(lv, {'leaf_elder': d_elder, 'leaf_house': d_house, 'leaf_home': d_home, 'leaf_shop': d_lshop}),
             'elm': place_buildings(el, {'elm_guild': d_guild, 'elm_inn': d_inn, 'elm_weapon': d_weap, 'elm_armor': d_arm, 'elm_smith': d_smith, 'elm_item': d_item, 'elm_house': d_eh1, 'elm_house2': d_eh2})}

# ---------------- 検証 ----------------
def walk(m, start):
    q = deque([start]); seen = {start}
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < m.w and 0 <= ny < m.h and (nx, ny) not in seen and m.get(nx, ny) in PASS: seen.add((nx, ny)); q.append((nx, ny))
    return seen

info = {'doors': {'leaf': {'leaf_elder': d_elder, 'leaf_house': d_house, 'leaf_home': d_home, 'leaf_shop': d_lshop},
                  'elm': {'elm_guild': d_guild, 'elm_inn': d_inn, 'elm_weapon': d_weap, 'elm_armor': d_arm, 'elm_smith': d_smith, 'elm_item': d_item, 'elm_house': d_eh1, 'elm_house2': d_eh2}},
        'inner': door}
if __name__ == '__main__':
    out = {k: v.rows() for k, v in maps.items()}
    js = ['// ===== 第1章 マップ（tools/ch1_maps.py で 生成。手で 直すときは 生成スクリプトを 直して 再生成） =====', "'use strict';", 'DATA.ch1Rows = ' + json.dumps(out, ensure_ascii=False, indent=0) + ';', 'DATA.ch1Doors = ' + json.dumps(info, ensure_ascii=False) + ';', 'DATA.ch1Buildings = ' + json.dumps(buildings, ensure_ascii=False) + ';']
    p = os.path.join(os.path.dirname(__file__), '..', 'js', 'ch1_maps.js'); open(p, 'w').write('\n'.join(js) + '\n')
    for k, m in maps.items():
        print(f'== {k} {m.w}x{m.h}')
        if '-q' not in sys.argv: print('\n'.join(m.rows()))
    print('doors', json.dumps(info))
