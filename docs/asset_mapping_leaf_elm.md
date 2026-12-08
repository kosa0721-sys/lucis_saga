# LUCIS SAGA 素材対応記録（asset mapping）

- 作成: 2026-12-08（JST）／第3段階で 組み込み（ユーザー承認 2026-12-08）。素材: assets/tiles_n2/（terrain/・objects/）→ tools/gfx_n2.py → js/gfx_n2.js（SPR.n2_*）
- マップ: tools/ch1_maps.py → js/ch1_maps.js（家具の 文字 E/L/J/O/Q/G/K は js/chapter1.js の DATA.tiles に 通行不可で 登録）
- 座標: 原画の左上原点、右端・下端を含まない半開区間 [x0,y0,x1,y1)
- 原画: #ygz3x4 v1 tileset_reference_approved.png ／ #psba2d v1 buildings_reference_approved.png

## 加工仕様（縮小方法）

- **地形タイル**: 正方形切り出し → **最近傍・単一倍率** → 4階調最近傍。
- **家具・屋外オブジェクト**: 輪郭画素の個別判定マスク → 縦横同倍率で枠内（**ブロック多数決・輪郭保護**） → 4階調。
- 家具7種の最近傍版の作成・比較画像の差し替えは不要（ユーザー指示 t134u, 2026-12-08）。

## 例外・承認記録

- **floor_exit**（屋内の出入口タイル）: ユーザーチャット 2026-12-08 15:50 JST「屋内の扉は不要。床と同じテクスチャで」→ 15:54 JST「出入口のタイル左右に1px黒い線を入れて。壁の境界線としたい」。採用床 floor [487,563,546,622) から派生し、左右端 x=0, x=15 列を #0F380F。対象13か所（12室の室内出口＋ギルド奥扉(8,4)）。論理（d＝扉/ワープ）は不変。graphics_workflow のユーザー指示による例外。
- 扉タイル door [882,562,936,616) は屋内用途では未使用・不採用。

## 保留・将来候補

- 保留8セル（新規素材なし）: 武器屋 elm_weapon (2,1)(3,1)(4,1)、防具屋 elm_armor (4,1)(5,1)、鍛冶屋 elm_smith (2,1)(3,1)(5,1)。
- 将来の差し替え候補: 専用の金床 anvil Y elm_smith(1,1)、ギルド掲示板 board B elm_guild(1,6)(1,7)。現状は現行スプライト・機能を維持。

## 対応表

| category | status | asset | source_id | source_version | source_file | crop_halfopen_topleft | processing_method | output_size | sprite_key | map_char | passability | destinations | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| terrain | 採用 | grass | #ygz3x4 | v1 | tileset_reference_approved.png | [30, 157, 102, 229] | 正方形切り出し→最近傍・単一倍率で16x16→4階調最近傍（地形＝最近傍） | 16x16 不透過 | n2_grass | . (既存) | 可 | leaf/elm の . と建物足元 H D R |  |
| terrain | 採用 | grass2 | #ygz3x4 | v1 | tileset_reference_approved.png | [116, 158, 187, 229] | 正方形切り出し→最近傍・単一倍率で16x16→4階調最近傍（地形＝最近傍） | 16x16 不透過 | n2_grass2 | , (既存) | 可 | leaf/elm の ,（リーフ(15,12)は . に変更） |  |
| terrain | 採用 | flower | #ygz3x4 | v1 | tileset_reference_approved.png | [199, 158, 270, 229] | 正方形切り出し→最近傍・単一倍率で16x16→4階調最近傍（地形＝最近傍） | 16x16 不透過 | n2_flower | * (既存) | 可 | leaf/elm の * |  |
| terrain | 採用 | path | #ygz3x4 | v1 | tileset_reference_approved.png | [282, 159, 353, 230] | 正方形切り出し→最近傍・単一倍率で16x16→4階調最近傍（地形＝最近傍） | 16x16 不透過 | n2_path | : (既存) | 可 | leaf の : 全セル |  |
| terrain | 採用 | pathTown | #ygz3x4 | v1 | tileset_reference_approved.png | [640, 923, 706, 989] | 正方形切り出し→最近傍・単一倍率で16x16→4階調最近傍（地形＝最近傍） | 16x16 不透過 | n2_pathTown | : (既存) | 可 | elm の : 全セル（広場範囲を除く） | ユーザー確定 上寄せ |
| terrain | 採用 | plaza | #ygz3x4 | v1 | tileset_reference_approved.png | [718, 923, 786, 991] | 正方形切り出し→最近傍・単一倍率で16x16→4階調最近傍（地形＝最近傍） | 16x16 不透過 | n2_plaza | : (既存・座標で描画切替) | 可 | elm x17–23,y14–18 の : 34セル＋井戸(18,15)の下地 | 切り出し [718,923,786,991)。描画は座標で plaza/pathTown を切替（実装時） |
| terrain | 採用 | floor | #ygz3x4 | v1 | tileset_reference_approved.png | [487, 563, 546, 622] | 正方形切り出し→最近傍・単一倍率で16x16→4階調最近傍（地形＝最近傍） | 16x16 不透過 | n2_floor | f (既存) | 可 | 12室の f と家具の下地 | ユーザー確定 中央 |
| terrain | 採用 | wall | #ygz3x4 | v1 | tileset_reference_approved.png | [724, 564, 782, 622] | 正方形切り出し→最近傍・単一倍率で16x16→4階調最近傍（地形＝最近傍） | 16x16 不透過 | n2_wall | W (既存) | 不可 | 12室の W | ユーザー確定 中央 |
| terrain | 未使用・不採用 | door | #ygz3x4 | v1 | tileset_reference_approved.png | [882, 562, 936, 616] | 正方形切り出し→最近傍・単一倍率で16x16→4階調最近傍（地形＝最近傍） | 16x16 不透過 | n2_door（未使用） | d (既存・論理は扉/ワープのまま) | 可 | なし（屋内の扉セルは floor_exit） | t130u: 屋内の扉は不要。屋外の建物の扉は建物スプライトの一部で対象外 |
| derived | 採用（ユーザー指示による例外） | floor_exit | #ygz3x4 | v1 | tileset_reference_approved.png（採用床 floor [487,563,546,622) から派生） | [487, 563, 546, 622] | 採用床16x16（最近傍）の左右端の列 x=0 と x=15 を最暗階調 #0F380F に置換（全高 y=0–15） | 16x16 不透過 | n2_floor_exit | d (既存・論理は扉/ワープのまま。見た目のみ変更) | 可（dのまま） | 屋内の扉セル13か所: 12室の室内出口＋ギルド奥扉(8,4) | 承認記録: ユーザーチャット 2026-12-08 15:50 JST「屋内の扉は不要。床と同じテクスチャで」／15:54 JST「出入口のタイル左右に1px黒い線を入れて。壁の境界線としたい」。graphics_workflow の例外 |
| furniture | 採用 | fireplace | #ygz3x4 | v1 | tileset_reference_approved.png | [875, 761, 944, 816] | 輪郭画素の個別判定マスク→縦横同倍率で枠内（ブロック多数決・輪郭保護）→4階調（家具＝ブロック多数決）（縮尺 1/4.312） | 16x13 透過 (16x16枠内 左上[0, 2]) | n2_fireplace | E (新規提案・未登録) | 不可 | leaf_house(1,2)暖炉; elm_house(1,2)暖炉 | 判別不能の縁画素は透過のまま（描き足し・配色変更なし）。実装時に DATA.tiles へ登録が必要 |
| furniture | 採用 | table | #ygz3x4 | v1 | tileset_reference_approved.png | [563, 671, 628, 721] | 輪郭画素の個別判定マスク→縦横同倍率で枠内（ブロック多数決・輪郭保護）→4階調（家具＝ブロック多数決）（縮尺 1/4.062） | 16x12 透過 (16x16枠内 左上[0, 3]) | n2_table | L (新規提案・未登録) | 不可 | leaf_home(1,4)机; leaf_elder(3,1)机; leaf_house(6,4)机（食卓）; elm_guild(5,1)机; elm_house(6,3)机（食卓）; elm_house2(1,4)小机 | 判別不能の縁画素は透過のまま（描き足し・配色変更なし）。実装時に DATA.tiles へ登録が必要 |
| furniture | 採用 | chair | #ygz3x4 | v1 | tileset_reference_approved.png | [655, 672, 694, 722] | 輪郭画素の個別判定マスク→縦横同倍率で枠内（ブロック多数決・輪郭保護）→4階調（家具＝ブロック多数決）（縮尺 1/3.571） | 11x14 透過 (16x16枠内 左上[2, 1]) | n2_chair | J (新規提案・未登録) | 不可 | leaf_home(2,4)椅子; leaf_elder(4,1)椅子; leaf_house(6,5)椅子; elm_guild(2,10)椅子; elm_guild(13,10)椅子; elm_house(6,4)椅子 | 判別不能の縁画素は透過のまま（描き足し・配色変更なし）。実装時に DATA.tiles へ登録が必要 |
| furniture | 採用 | pot | #ygz3x4 | v1 | tileset_reference_approved.png | [578, 769, 622, 814] | 輪郭画素の個別判定マスク→縦横同倍率で枠内（ブロック多数決・輪郭保護）→4階調（家具＝ブロック多数決）（縮尺 1/3.462） | 13x13 透過 (16x16枠内 左上[1, 2]) | n2_pot | O (新規提案・未登録) | 不可 | leaf_shop(1,2)壺; elm_house2(6,2)壺 | 判別不能の縁画素は透過のまま（描き足し・配色変更なし）。実装時に DATA.tiles へ登録が必要 |
| furniture | 採用 | bottle | #ygz3x4 | v1 | tileset_reference_approved.png | [657, 767, 693, 813] | 輪郭画素の個別判定マスク→縦横同倍率で枠内（ブロック多数決・輪郭保護）→4階調（家具＝ブロック多数決）（縮尺 1/3.538） | 10x13 透過 (16x16枠内 左上[3, 2]) | n2_bottle | Q (新規提案・未登録) | 不可 | elm_item(5,1)瓶 | 判別不能の縁画素は透過のまま（描き足し・配色変更なし）。実装時に DATA.tiles へ登録が必要 |
| furniture | 採用 | plant | #ygz3x4 | v1 | tileset_reference_approved.png | [732, 762, 776, 815] | 輪郭画素の個別判定マスク→縦横同倍率で枠内（ブロック多数決・輪郭保護）→4階調（家具＝ブロック多数決）（縮尺 1/3.533） | 12x15 透過 (16x16枠内 左上[2, 1]) | n2_plant | G (新規提案・未登録) | 不可 | elm_inn(8,5)鉢植え; elm_house2(1,2)鉢植え | 判別不能の縁画素は透過のまま（描き足し・配色変更なし）。実装時に DATA.tiles へ登録が必要 |
| furniture | 採用 | cupboard | #ygz3x4 | v1 | tileset_reference_approved.png | [802, 666, 861, 721] | 輪郭画素の個別判定マスク→縦横同倍率で枠内（ブロック多数決・輪郭保護）→4階調（家具＝ブロック多数決）（縮尺 1/3.688） | 16x15 透過 (16x16枠内 左上[0, 1]) | n2_cupboard | K (新規提案・未登録) | 不可 | elm_inn(1,1)棚; elm_item(2,1)商品棚 | 判別不能の縁画素は透過のまま（描き足し・配色変更なし）。実装時に DATA.tiles へ登録が必要 |
| outdoor_object | 採用 | well | #ygz3x4 | v1 | tileset_reference_approved.png | [35, 669, 88, 722] | 輪郭画素の個別判定マスク→縦横同倍率で枠内（ブロック多数決・輪郭保護）→4階調（家具＝ブロック多数決）（縮尺 1/3.533） | 15x15 透過 (16x16枠内 左上[0, 1]) | n2_well | w (既存・elmの(18,15)のみ新見た目) | 不可 | elm (18,15) plaza石畳の上に合成 |  |
| building | 採用（現行のまま） | house | #psba2d | v1 | buildings_reference_approved.png | [56, 126, 316, 430] | 現行(c0f66f6)のまま・再加工なし（1/4） | 65x76 透過 | house | H/D/R（既存） | 建物本体は不可（扉セルは可） | leaf_house, leaf_home(仮住まい), elm_house, elm_house2 |  |
| building | 採用（現行のまま） | guild | #psba2d | v1 | buildings_reference_approved.png | [354, 133, 730, 433] | 現行(c0f66f6)のまま・再加工なし（1/4） | 94x75 透過 | guild | H/D/R（既存） | 建物本体は不可（扉セルは可） | elm_guild |  |
| building | 採用（現行のまま） | inn | #psba2d | v1 | buildings_reference_approved.png | [751, 134, 1075, 430] | 現行(c0f66f6)のまま・再加工なし（1/4） | 81x74 透過 | inn | H/D/R（既存） | 建物本体は不可（扉セルは可） | elm_inn |  |
| building | 採用（現行のまま） | item_shop | #psba2d | v1 | buildings_reference_approved.png | [59, 527, 343, 839] | 現行(c0f66f6)のまま・再加工なし（1/4） | 71x78 透過 | item_shop | H/D/R（既存） | 建物本体は不可（扉セルは可） | leaf_shop, elm_item |  |
| building | 採用（現行のまま） | weapon_shop | #psba2d | v1 | buildings_reference_approved.png | [411, 507, 699, 839] | 現行(c0f66f6)のまま・再加工なし（1/4） | 72x83 透過 | weapon_shop | H/D/R（既存） | 建物本体は不可（扉セルは可） | elm_weapon | 注記: 左端1px欠け(建物x=410, 切出しx=411) |
| building | 採用（現行のまま） | armor_shop | #psba2d | v1 | buildings_reference_approved.png | [766, 507, 1062, 839] | 現行(c0f66f6)のまま・再加工なし（1/4） | 74x83 透過 | armor_shop | H/D/R（既存） | 建物本体は不可（扉セルは可） | elm_armor |  |
| building | 採用（現行のまま） | smithy | #psba2d | v1 | buildings_reference_approved.png | [71, 941, 503, 1249] | 現行(c0f66f6)のまま・再加工なし（1/4） | 108x77 透過 | smithy | H/D/R（既存） | 建物本体は不可（扉セルは可） | elm_smith |  |
| building | 採用（現行のまま） | elder_house | #psba2d | v1 | buildings_reference_approved.png | [589, 918, 1025, 1250] | 現行(c0f66f6)のまま・再加工なし（1/4） | 109x83 透過 | elder_house | H/D/R（既存） | 建物本体は不可（扉セルは可） | leaf_elder |  |
| held | 保留（新規素材なし） | 武器展示・保留 |  |  |  |  |  |  |  | f（現状維持） | 可 | elm_weapon(2,1) | 追加原画の承認待ち。保留8セル＝武器屋3＋防具屋2＋鍛冶屋3 |
| held | 保留（新規素材なし） | 武器展示・保留 |  |  |  |  |  |  |  | f（現状維持） | 可 | elm_weapon(3,1) | 追加原画の承認待ち。保留8セル＝武器屋3＋防具屋2＋鍛冶屋3 |
| held | 保留（新規素材なし） | 武器展示・保留 |  |  |  |  |  |  |  | f（現状維持） | 可 | elm_weapon(4,1) | 追加原画の承認待ち。保留8セル＝武器屋3＋防具屋2＋鍛冶屋3 |
| held | 保留（新規素材なし） | 防具展示・保留 |  |  |  |  |  |  |  | f（現状維持） | 可 | elm_armor(4,1) | 追加原画の承認待ち。保留8セル＝武器屋3＋防具屋2＋鍛冶屋3 |
| held | 保留（新規素材なし） | 防具展示・保留 |  |  |  |  |  |  |  | f（現状維持） | 可 | elm_armor(5,1) | 追加原画の承認待ち。保留8セル＝武器屋3＋防具屋2＋鍛冶屋3 |
| held | 保留（新規素材なし） | 炉・保留 |  |  |  |  |  |  |  | f（現状維持） | 可 | elm_smith(2,1) | 追加原画の承認待ち。保留8セル＝武器屋3＋防具屋2＋鍛冶屋3 |
| held | 保留（新規素材なし） | 工具・保留 |  |  |  |  |  |  |  | f（現状維持） | 可 | elm_smith(3,1) | 追加原画の承認待ち。保留8セル＝武器屋3＋防具屋2＋鍛冶屋3 |
| held | 保留（新規素材なし） | 鉱石・保留 |  |  |  |  |  |  |  | f（現状維持） | 可 | elm_smith(5,1) | 追加原画の承認待ち。保留8セル＝武器屋3＋防具屋2＋鍛冶屋3 |
| future_candidate | 将来の差し替え候補（現行維持） | anvil Y | 現行 |  |  |  | 現行スプライト・機能維持 |  | anvil | Y | 不可（調べると「つかいこまれた かなとこだ。」） | elm_smith(1,1) | 専用素材での差し替え候補 |
| future_candidate | 将来の差し替え候補（現行維持） | board B | 現行 |  |  |  | 現行スプライト・機能維持 |  | board | B | 不可（調べるといらい掲示板） | elm_guild(1,6),(1,7) | 専用素材での差し替え候補 |

## 実装メモ（第3段階で 対応ずみ）

- 新規家具文字 E/L/J/O/Q/G/K は現行 DATA.tiles に未登録。未登録の文字は tileSprite が blank を返し、passable は不可、セーブ読込時の位置補正（migrateSave）は「通行不可」と判定してリーフ村 (6,7) に戻す。→ 登録ずみ。さらに 家具セル上の 旧セーブは 同じマップの 最寄りの 安全な床へ 移す（game.js safeFloorNear）。
- elm_house2 は現行コードで elm_house の行配列を共用（chapter1.js の pair）。→ elm_house2 は 専用の 行配列に 分離ずみ（マップID・出口・戻り先は 不変）。
- plaza は 座標（x17–23, y14–18）で 描画を 切りかえ（game.js n2Tile）。文字は : のまま。