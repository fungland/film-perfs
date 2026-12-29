<div align="center">

<img src="app-icon.png" width="96" height="96" alt="Perfs" />

# Perfs

**macOS & Windows 向けミニマルなフィルムスキャン一括 EXIF ツール。**

[English](README.md) · [繁體中文（香港）](README.zh-HK.md) · [繁體中文（台灣）](README.zh-TW.md) · **日本語**

[![Latest Release](https://img.shields.io/github/v/release/fungland/film-perfs?include_prereleases&style=flat-square&label=Release&color=f59e0b)](https://github.com/fungland/film-perfs/releases)
[![Platform: macOS Universal](https://img.shields.io/badge/macOS-Apple_Silicon_%26_Intel-18181b?style=flat-square)](https://github.com/fungland/film-perfs/releases)
[![Platform: Windows 10/11 x64](https://img.shields.io/badge/Windows-10%2F11_64--bit-18181b?style=flat-square)](https://github.com/fungland/film-perfs/releases)
[![ローカル処理 · テレメトリなし](https://img.shields.io/badge/Local_Processing_%C2%B7_Zero_Telemetry-10b981?style=flat-square)](#privacy)
[![License: MIT](https://img.shields.io/badge/License-MIT-3f3f46?style=flat-square)](LICENSE)

</div>

> [!NOTE]
> **ステータス：パブリックベータ公開中（`v1.0.0-beta.15`）**  
> Perfs は現在 **パブリックベータ** として公開中です。**macOS**（Universal `.dmg`、Apple Silicon & Intel 対応）および **Windows 10/11 64-bit**（`.exe`）インストーラーは [**Perfs ダウンロードページ**](https://fungland.github.io/film-perfs/ja/) または [GitHub Releases](https://github.com/fungland/film-perfs/releases) からダウンロードでき、アプリ内でのバックグラウンド自動アップデートにも対応しています。  
> バグの報告や未登録のフィルムカメラ・レンズ・フィルム銘柄のリクエストは、アプリ内の「**問題を報告**」または [GitHub Issues](https://github.com/fungland/film-perfs/issues) よりお寄せください。

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/preview-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/preview-light.png" />
    <img src="docs/assets/preview-dark.png" alt="Perfs フィルムスキャン EXIF 一括編集コンタクトシート画面" width="100%" />
  </picture>
</p>

---

## 🎞️ なぜ Perfs なのか？（フィルム写真専用に設計）

**Noritsu** や **Fujifilm Frontier**、**Pakon** などのラボスキャンや、デジタルカメラによる自家スキャン（デュープ）から戻った画像には、撮影したフィルム機材の情報が残っていません：

- **スキャナー名がカメラを上書き：** EXIF の `Make` / `Model` にラボ用スキャナーが記録され、撮影したフィルムカメラ・オールドレンズ・フィルム銘柄の情報が欠落します。
- **撮影日時の重複による並び順の崩れ：** スキャンされたデータは同一のタイムスタンプを持つことが多く、**Apple 写真**、**Lightroom**、**Capture One** に取り込むとコマ順が崩れてしまいます。
- **汎用 EXIF ツールはフィルム向きではない：** 一般的なツールはデジタルカメラが混在しており、ロール単位の整理、レンズ付きフィルムの一括設定、現像・増減感メモには対応していません。

**Perfs** は**フィルム写真**のためだけに設計されています。内蔵カタログからデジタルカメラを意図的に除外し、暗室でコンタクトシートを整理するような直感的な操作感を提供します。

---

## ✨ フィルム写真ワークフローと主な機能

### 1. 読み込み＆ロールごとの自動グループ化
- ラボスキャンのフォルダや `.zip` アーカイブをそのままドラッグ＆ドロップ（または Finder の「**このアプリケーションで開く → Perfs**」・Dock へのドロップに対応）。
- サブフォルダごと（`.zip` 内のフォルダ構造を含む。ローカル `.zip` は一時キャッシュへ展開され、リセットまたは終了時に自動削除）に独立した**フィルムロールタブ**として自動分類され、暗室風のコンタクトシートで一覧できます（**ライト**・**ダーク暗室**・**システム**の 3 テーマに対応）。単体写真の読み込みにも対応しています。
- **マルチクラウド公開リンク読み込み（設定不要）：** スタート画面の「**クラウドリンク**」ボタン（またはロールタブバーの `+` ボタン）から、現像所などが共有した **Google Drive**・**Dropbox**・**Nextcloud** の公開リンク（「リンクを知っている全員」設定）や **`.zip` 直リンク** を貼り付けるだけでそのまま読み込み可能——API キーもログインも一切不要です。*（WeTransfer や OneDrive のリンクには「ブラウザで開く」案内ボタンを表示し、ZIP 保存後にそのまま Perfs へドロップできます。）*
- **自動ロール分割＆高解像度スキャン対応：** 入れ子になったサブフォルダやクラウド `.zip` アーカイブを自動展開し、独立した**フィルムロールタブ**としてローカルへ保存（デフォルト：`~/Pictures/Perfs Imports/`、**設定 → 書き出し** で変更可能。ダウンロードした一時 `.zip` は展開後に自動削除）。高解像度の `.jpg`・`.tif` スキャン画像のストリーミングと進捗表示・キャンセルに対応しています。

### 2. フィルム機材・銘柄に特化した内蔵カタログ
- **オフライン完結カタログ：** **140 種類のフィルムカメラ**（35mm、ハーフサイズ、120 中判、レンズ付きフィルム）、**66 種類のマニュアル／アナログレンズ**、**54 種類のフィルム銘柄**を初期収録。デジタルカメラは厳密に除外されます。
- **スマート自動入力：** **レンズ付きフィルム**を選ぶと内蔵レンズ・焦点距離・F値・シャッター速度・フィルム銘柄・ISO が自動入力され、**フィルム銘柄**を選ぶと基準 ISO が自動セットされます。
- **プリセット＆カスタム機材：** よく使う機材セットを**プリセット**として保存可能。未登録のクラシック機材もワンクリック（「**+ 保存**」）でローカル登録でき、`custom_gear.json` からの一括インポートにも対応しています。カスタムデータはオンライン同期で上書きされません。

### 3. コマ単位の上書き・無劣化回転・ネガ反転プレビュー・日付写し込み OCR
- **ロール途中のレンズ交換に対応：** コンタクトシート上で複数コマを選択（`Shift + クリック` / `Cmd + クリック` / `Ctrl + クリック`）し、選択したコマだけに別のレンズ・焦点距離・F値・シャッター速度を設定できます。
- **無劣化の EXIF 回転：** サムネイルのホバーボタン・右クリックメニュー・ツールバー・インスペクタ・`Cmd/Ctrl + ]` / `[` から単一／複数コマを 90° 回転できます（画素再エンコードなし・元ファイル不変）。既存の EXIF 向きを二重回転せず正しく表示し、反転 EXIF（`2/4/5/7`）は保護され（単一選択は無効、混在選択はスキップ通知）、`.xmp` にも `<tiff:Orientation>` が同期されます。
- **オプトイン式ネガスキャン反転プレビュー：** ロールの過半数が未反転ネガと判定された場合、C-41 オレンジベース補正や白黒反転をワンクリックで提案します（表示専用でいつでも「**オリジナルに戻す**」可能、元ファイルと書き出し結果は一切変更されません）。
- **オフライン日付写し込み検出（OCR）：** OS 標準の **macOS Vision** または **Windows OCR** を使い、ロール全体や選択コマ右下のオレンジ色の写し込み日付（例：`'26  8 28`、`'98 12 16`）を読み取ります。`YY/MM/DD`・`DD/MM/YY` 並び順切替とマルチパス色抽出に対応し、外部アップロードや追加容量はゼロです。
- **コマ間の時刻自動加算：** 開始日時を指定すると、ファイル名順（自然順：`Frame_2` が `Frame_10` より前）でコマごとに指定間隔（`+10s`、`+30s`、`+1m`、`+2m`、`+5m`）を自動加算します。特定コマへのカスタム日時設定も可能です。
- **重複タイムスタンプ検出：** ロール内の重複日時を自動検出し、ワンクリックの「**自動でずらす (+1m)**」機能で Apple 写真や Lightroom での並び崩れを防ぎます。
- **サムネイル右クリックでのコピー＆貼り付け：** サムネイルを右クリックしてカメラ・レンズ・フィルム・日時・場所・概要・JSON をコピーでき、他の項目を上書きせずに単一または複数選択したコマへそのまま貼り付けられます。

### 4. インタラクティブ地図・位置情報設定・任意の AI 場所推測（BYOK）
- **手動ロケーションピッカー：** OpenStreetMap **Nominatim** で地名を検索（またはオフラインで `緯度, 経度` を直接貼り付け）し、**Leaflet** 地図上でピンと方角アイコン（`0–359°`）を調整できます。標準は無料の **OpenStreetMap**（暖色フィルター付き）で、OS キーチェーンに保存したキーを使って **CARTO Voyager / Positron** に切り替えることも可能です（未設定や失敗時は自動で OpenStreetMap にフォールバック）。
- **連続コマ範囲スライダー：** フィルムストリップ型の範囲スライダーで、確定した座標と方角を隣接する連続コマへ一括適用できます。
- **プライバシー重視の AI 場所・方角推測（BYOK）：** ご自身の API キー（**Google Gemini AI Studio**・**Google Vertex AI** API キー／Project & Region・**OpenAI**・**OpenRouter**・**Cloudflare Workers AI**・**Cloudflare AI Gateway** `/compat` Stored Keys・**カスタム／ローカル Ollama & LM Studio** 対応）と検索対応のビジョンモデル選択ボックス（精選リスト＋Cloudflare アカウントからの手動取得）を使って画像の手がかりから座標と方角を提案します。送信前には必ずメタデータ除去済みの `1280px` 一時プレビュー（ローカル顔ぼかしは **macOS Vision** のみ対応、Windows は警告表示）と任意の OCR ヒントを確認できます。
- **Nominatim による自動座標補正：** AI が場所名を返した後、**地名テキストのみ**を OpenStreetMap **Nominatim** と自動照合（0.3〜50 km の安全範囲内）してずれを補正します。通知バーから元の AI 座標へワンクリックで戻すことも可能です。

### 5. 非破壊書き出し・直接書き出し連携＆スキャナー EXIF の柔軟な扱い
- **元データは無傷のまま保持：** Rust のマルチスレッド処理（`rayon`）により、EXIF を付与したコピーを指定フォルダ（ロール別サブフォルダ作成可）へ高速に書き出します。元のスキャン画像は一切変更しません。
- **直接書き出し連携＆ XMP サイドカー：** スプリット書き出しメニューと確認ダイアログから、書き出し後に **Adobe Lightroom Classic**・**Adobe Lightroom**・**Darktable** を自動で開いて引き渡せます（自動検出・カスタムパス指定対応）。出力コピーの横にソフト別命名（Darktable：`<filename>.<ext>.xmp`、Lightroom Classic：`<stem>.xmp`）の `.xmp` を任意で生成できます。
- **スキャナータグの選択：** **スキャナーの `Make` / `Model` をフィルムカメラで置き換える**か、**元のスキャナータグを保持**したまま画像説明欄にフィルムカメラ名を記録するかを選べます。
- **Apple 写真（Photos）アルバムへの自動読み込み（macOS）：** スプリット書き出しメニューと **設定 → 書き出し先** に統合されており、EXIF 書き込み完了後にフィルムロールごとの専用 **Apple 写真（Photos）アルバム** を自動作成してスキャン画像をそのまま読み込みます。
- **カスタムアルバム命名テンプレート：** `{roll}`・`{date}`・`{film}`・`{camera}`・`{lab}` の動的トークンを組み合わせてアルバム名を自由に設計可能（例：`{date} - {roll}` や `{date} | {film}`）。**設定 → 書き出し** でリアルタイムプレビューを確認できます。
- **macOS オートメーション権限について：** 初回利用時に macOS から **Perfs** による「**写真**」の制御許可を求められます（**システム設定 → プライバシーとセキュリティ → オートメーション → Perfs → 写真**）。権限がオフまたは取り消されている場合は、フッターボタン右上に赤いバッジが表示され、クリックすると **設定 → 書き出し** へ直接移動して再有効化できます。

### 6. 多言語 UI ＋ 汎用 ASCII EXIF 出力
- UI は**日本語**・**English**・**繁體中文（香港）**・**繁體中文（台灣）**に対応し、各地域のフィルム写真用語を採用しています。書き出される EXIF メタデータは常に標準 ASCII で記録されるため、あらゆる写真管理アプリで互換性が保たれます。

---

## 🏷️ 対応フォーマットと書き出される EXIF タグ一覧

**対応画像形式：** `JPEG (.jpg, .jpeg)`、`TIFF (.tif, .tiff)`、`PNG (.png)`、`WebP (.webp)`、`DNG (.dng)`

| Perfs の入力項目 | 書き出される EXIF タグ | 動作・仕様 |
| :--- | :--- | :--- |
| **カメラ メーカー / モデル** | `Make`、`Model` | 「置き換え」モード時に直接書き込み。「保持」モード時はスキャナータグを残し、`ImageDescription` / `UserComment` に `Camera: <Make Model>` を追記します。 |
| **レンズ メーカー / モデル** | `LensMake`、`LensModel` | ロール全体への適用に加え、選択コマ単位の上書きに対応。 |
| **焦点距離 / F値 / シャッター / ISO** | `FocalLength`、`FNumber`、`ExposureTime`、`ISO` | フィルム銘柄選択で ISO を自動入力。シャッター速度は分数（例：`1/250`）および小数（例：`0.5`）に対応。 |
| **フィルム銘柄・ロールメモ** | `ImageDescription`、`UserComment` | 標準 ASCII で整形記録（例：`Film: Kodak Portra 400 — Pushed +1`）。現像所や増減感メモに最適です。 |
| **撮影日時 / コマ順連番** | `DateTimeOriginal`、`CreateDate`、`ModifyDate` | ファイル名自然順での自動加算、または選択コマの個別日時を書き込み。 |
| **ソフトウェアタグ** | `Software` | 「置き換え」モード時に `Perfs` を記録。 |
| **画像の向き** | `Orientation`（および `.xmp` `<tiff:Orientation>`） | 変更した書き出しコピーのみに無劣化で記録（再エンコードなし・元ファイル不変）。反転向き（`2/4/5/7`）はそのまま保持します。 |
| **GPS・方角タグ** | `GPSLatitude`、`GPSLongitude`、`GPSImgDirection`、`GPSImgDirectionRef`（または自動削除） | 地図または AI で確定した座標・方角を書き込み。未設定のコマではスキャナー由来の GPS タグをデフォルトで自動削除します。 |

---

<a id="privacy"></a>
## 🔒 プライバシーとローカルファースト設計

あなたのフィルムスキャン画像の処理は **100% ローカル** で完結し、テレメトリ・アカウント登録は一切ありません。

- **ローカルファースト画像処理：** 画像デコード、Retina サムネイル生成、ネガ反転プレビュー、日付写し込み OCR、EXIF の読み書きはすべてローカルの Rust（`little_exif`、OS ネイティブ Vision/OCR）で完結します。任意の AI 場所推測で「AI に送信」を明示的に押さない限り、画像が外部へ送信されることはありません。
- **非破壊書き出し：** 元のラボスキャン画像を上書きせず、常に指定した出力先へ新しいコピーを書き出します。
- **テレメトリ・解析・アカウントすべて不要：** トラッキング SDK、利用状況解析、クラッシュレポートの自動送信、アカウント登録は一切ありません。
- **OS キーチェーンでの安全なキー管理：** 任意の AI プロバイダキー・Vertex トークン・Cloudflare トークン・CARTO API キーは `keyring` を通じて **macOS キーチェーン**／**Windows 資格情報マネージャー**に保存され（`localStorage` や平文設定ファイル、ログには記録されません）、リクエスト時のみご自身が選択したプロバイダへ送信されます。
- **GPS タグを標準で自動削除：** スキャナーやワークフローで意図せず付与された GPS 情報も、位置情報を指定していないコマでは書き出し時にデフォルトで除去します（ロールごとに切り替え可能）。
- **プライバシーに配慮した問題報告：** アプリ内の「問題を報告」は自動送信しません。Markdown をコピーしたり GitHub ページを開いたりする前に、ローカルパス（`/Users/...`、`/Volumes/...`、`~/...` など）を自動的に `<redacted-path>` へマスク処理します。
- **ローカル限定ストレージ：** 設定、プリセット、カタログキャッシュ、`custom_gear.json` はすべてローカルのアプリデータフォルダ（例：`~/Library/Application Support/com.fungland.film-perfs/`）にのみ保存されます。

### 透明性のあるネットワーク通信一覧

画像処理自体は完全オフラインでテレメトリはゼロです。**機材カタログ同期**と**自動アップデート**は初期設定で有効（設定からいつでもオフ可能）で、その他の通信はすべてユーザー操作時のみ実行され、Perfs の中継サーバーは一切ありません：

| 機能 | 接続先 | 送信・確認内容 | 無効化・管理方法 |
| :--- | :--- | :--- | :--- |
| **機材カタログ同期（既定でオン）** | `query.wikidata.org` および `raw.githubusercontent.com/lensfun/lensfun` | 起動時の読み取り専用公開クエリでフィルムカメラ・レンズ一覧を更新（ユーザー情報・写真データなし）。 | **設定 → カタログ** → 起動時の自動同期をオフ |
| **自動アップデート（既定でオン）** | `github.com/fungland/film-perfs/releases/latest/download/latest.json` | 起動後に最新バージョンを確認し、`minisign` 署名検証済みの更新をバックグラウンドでダウンロード・インストールします（再起動で適用）。 | **設定 → 情報** → バックグラウンド自動更新をオフ |
| **クラウドリンク読み込み（手動実行時のみ）** | 指定された公開リンク（`drive.google.com` / `dropbox.com` / Nextcloud `/s/` / `.zip` 直リンク） | 公開リンクを貼り付けた際にのみ、対象フォルダまたは `.zip` アーカイブを読み取り専用でダウンロード（API キー・ログイン不要）。 | 自動実行されません（リンクを貼り付けて実行した時のみ通信） |
| **地図タイル・地名検索（地図利用時のみ）** | `tile.openstreetmap.org`、`nominatim.openstreetmap.org`、任意の `basemaps.cartocdn.com` | 地図ピッカーを開くか地名検索を実行した際のみ通信。CARTO は OS キーチェーンのキーを使い Rust 経由で取得し WebView へ露出させません。 | 地図を開かなければ通信なし。オフラインでの緯度・経度直接入力に対応 |
| **AI 場所推測（任意の BYOK）** | 指定プロバイダ（`generativelanguage.googleapis.com`、`aiplatform.googleapis.com`、`api.openai.com`、`openrouter.ai`、`api.cloudflare.com`、`gateway.ai.cloudflare.com`、カスタム／ローカル URL）＋ `nominatim.openstreetmap.org` | 「AI に送信」を押した時のみ、メタデータ除去済み `1280px` JPEG（ローカル顔ぼかしは **macOS Vision** のみ対応、Windows は警告表示）と任意の OCR ヒントを送信。成功後は**地名テキストのみ**を Nominatim へ自動送信して座標補正します（画像・キー・座標は送られません）。 | デフォルトでは未使用。キー未設定またはローカル Ollama / LM Studio も利用可能 |

---

## 🚀 はじめかた（パブリックベータ）

### 動作環境
- **macOS：** **Apple Silicon** & **Intel** 対応 Universal バイナリ
- **Windows：** **Windows 10 / 11（64-bit）**（WebView2 Runtime は Windows 11 に標準搭載されており、Windows 10 で未導入の場合は `.exe` インストーラーが自動でセットアップします）

### インストール手順
| OS | 最新パブリックベータ（`v1.0.0-beta.15`） | 導入手順 |
| :--- | :--- | :--- |
| **macOS**（Apple Silicon & Intel） | [GitHub Releases](https://github.com/fungland/film-perfs/releases/latest) から `Perfs_1.0.0-beta.15_universal.dmg` を入手 | `.dmg` を開き **Perfs** を「**アプリケーション**」へドラッグ後、下記の Gatekeeper 手順を実行 |
| **Windows**（10 / 11 64-bit） | [GitHub Releases](https://github.com/fungland/film-perfs/releases/latest) から `Perfs_1.0.0-beta.15_x64-setup.exe` を入手 | インストーラーを実行後、必要に応じて下記の SmartScreen 手順を実行（フォルダや写真を `Perfs.exe` へドラッグして直接起動も可能） |

> 注記：書き出し完了後は **Finder**（macOS）または **エクスプローラー**（Windows）で出力先フォルダを開けます。**Apple 写真（Photos）アルバム自動作成** は macOS 限定機能です。

以降のベータアップデートはアプリ内のバックグラウンド自動更新からワンクリックで再起動・適用できます（**設定 → 情報** から無効化も可能）。

#### 初回起動時の Gatekeeper 警告について（macOS）
**Perfs** は有料の Apple Developer 公証証明書を取得していない独立系オープンソースアプリであるため、初回起動時に macOS が `“Perfs”を開けません` という Gatekeeper 警告を表示します。ソースコードは本リポジトリですべて公開されています。

- **方法 1（推奨：システム設定から許可）：**
  1. 警告ダイアログで「**完了**」をクリックします（「**ゴミ箱に入れる**」は押さないでください）。
  2. **システム設定 → プライバシーとセキュリティ** を開きます。
  3. 下部の「**セキュリティ**」欄までスクロールし、`“Perfs”はブロックされました` の横にある「**このまま開く**」をクリックしてパスワードまたは Touch ID で一度承認します。
- **方法 2（ターミナルで素早く解除）：**  
  **Perfs** を「**アプリケーション**」へドラッグした後、ターミナルで次を実行します：
  ```bash
  xattr -cr /Applications/Perfs.app
  ```

#### 初回起動時の SmartScreen 警告について（Windows）
**Perfs** は商用の EV コード署名証明書を持たないオープンソース版であるため、初回起動時に **Windows Defender SmartScreen** が「*Windows によって PC が保護されました*」と表示する場合があります。

1. 警告画面の「**詳細情報**」をクリックします。
2. 表示された「**実行**」をクリックするとインストールおよび起動が完了します。
3. Windows 11 には WebView2 Runtime が標準搭載されています。Windows 10 で未導入の場合も、`.exe`（NSIS）インストーラーが自動で導入を行います。

### ベータ版フィードバック・未登録機材の追加リクエスト
パブリックベータ期間中のフィードバックをぜひお寄せください！バグ報告、機能のご提案、未収録のフィルムカメラ・レンズ・フィルム銘柄の追加リクエストは、アプリ内の **設定 → 情報 → 問題を報告**（ローカルパス自動除外済み）または [GitHub Issues](https://github.com/fungland/film-perfs/issues) からお気軽に送信できます。

---

## 🛠️ 技術スタック

- **フロントエンド：** React 18、TypeScript、Tailwind CSS、`i18next`、Leaflet
- **バックエンド＆ネイティブ統合：** Rust、Tauri v2、`little_exif`、`rayon`、`keyring`、ネイティブ Vision/OCR（`objc2-vision` / `Windows.Media.Ocr`）
- **対応プラットフォーム：** macOS Universal（Apple Silicon & Intel）& Windows 10/11（64-bit）

---

## 📄 ライセンス

MIT License のもとで配布されています。詳細は [`LICENSE`](LICENSE) をご覧ください。
