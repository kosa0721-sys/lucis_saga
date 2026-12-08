# LUCIS SAGA（ルーチスサーガ）～三つの神の恩恵～

（第1章まで プレイ可能。第2章は 準備中）

緑4階調ドット絵の ファンタジーRPG（転生もの）。スマホ縦画面向けの 静的PWA・オフライン対応。

- プレイ: https://kosa0721-sys.github.io/lucis_saga/
- 操作: 方向ボタン（4つの ルーン盾）=移動 / 緑の宝石=A / 琥珀の宝石=B / ◆の石版=SELECT / ▶の石版=START
- キーボード: 矢印/WASD, Z・Space=A, X・Esc=B, Enter=START, Shift・C=SELECT

## ファイル構成（長編化しやすい作り）
- `js/data.js` … データ定義（プロローグ台本・レベル式・レガシーマップ）。第1章の 進行は `js/chapter1.js`、マップ配列は `js/ch1_maps.js`
- `js/sprites.js` … ドット絵（コードで生成）
- `js/cg.js` … イベントCG（160x96。`DATA.introScenes[i].img` に画像を入れると差し替え）
- `js/core.js` `js/ui.js` … 画面・文字・入力・ウィンドウ
- `js/game.js` … フィールド・メニュー・装備（ぶき/ぼうぐ/どうぐ の3スロット）・お店・セーブ
- `js/battle.js` … コマンドバトル
- `js/main.js` … タイトル・なまえ入力・オープニング・エンディング・ループ


## 第1章「冒険者への道」（プレイ可能・開発ブランチ）
プロローグ（正式台本・承認CG4枚）→ 恩恵えらび → リーフ村 → 森（リリィ救出）→ エルム・ギルド登録（F）→ 初級依頼 → ゼノ → 忘却の洞窟 B1〜B3（ホブゴブリン）→ スタンピード防衛 → D昇格・推薦状・黒い魔石 → 章クリア後の 自由探索。

セーブは v4（v1/v2/v3 から 読み込み可）。`gb-rpg-save-v1` には 触れない。第2章（グラン街道）は 準備中。

### ローカルで 動かす
リポジトリの ルートで:

```
python3 -m http.server 8877 --bind 127.0.0.1
```

ブラウザで http://127.0.0.1:8877/ を 開く（キャッシュは `?v=15` / Service Worker `lucis-saga-v15`）。

### 追加ファイル
- `js/ch1_maps.js` … 第1章マップ（`tools/ch1_maps.py` で 生成）
- `js/chapter1.js` … 第1章の 進行・依頼・マップ接続
- `assets/buildings/*.png` … 第1章の 建物外観 8種（承認原画 `assets/maps/buildings_reference_approved.png` から `tools/buildings_cut.py` で 切り出し: 背景透過・1/4 等倍縮小・4階調化のみ。原寸の 切り出しは `assets/buildings/src/`）
- `js/cheats.js` … 3つの 恩恵（超成長・捕食者・神匠）
- `docs/` … 参照した 設計メモ（プロローグ台本・第1章シナリオ / マップ / バランス・成長v2）

## クレジット
- フォント: 美咲フォント（Misaki Gothic 2nd, littlelimit.net）— フリーソフトウェア。`FONT_LICENSE_misaki.txt` 参照。
