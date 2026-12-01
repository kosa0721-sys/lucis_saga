# LUCIS SAGA（ルーチスサーガ）～三つの神の恩恵～

（「ドットクエスト ～ひかりのたま～」を土台に 段階的に開発中）

ゲームボーイ風（DMG 緑4色）の短編RPG。静的PWA・オフライン対応。

- プレイ: https://kosa0721-sys.github.io/gb_rpg/
- 操作: 十字キー=移動 / A=はなす・しらべる・決定 / B=キャンセル / START=メニュー / SELECT=音のオン・オフ
- キーボード: 矢印/WASD, Z・Space=A, X・Esc=B, Enter=START, Shift・C=SELECT

## ファイル構成（長編化しやすい作り）
- `js/data.js` … マップ・モンスター・アイテム・じゅもん・会話・イベント・BGM（ここに追加するだけで広げられる）
- `js/sprites.js` … ドット絵（コードで生成）
- `js/cg.js` … イベントCG（160x96。`DATA.introScenes[i].img` に画像を入れると差し替え）
- `js/core.js` `js/ui.js` … 画面・文字・入力・ウィンドウ
- `js/game.js` … フィールド・メニュー・装備（ぶき/ぼうぐ/どうぐ の3スロット）・お店・セーブ
- `js/battle.js` … コマンドバトル
- `js/main.js` … タイトル・なまえ入力・オープニング・エンディング・ループ

## クレジット
- フォント: 美咲フォント（Misaki Gothic 2nd, littlelimit.net）— フリーソフトウェア。`FONT_LICENSE_misaki.txt` 参照。
