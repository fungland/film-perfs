import type { SupportedLanguage } from "../i18n";

export const ONBOARDING_COMPLETED_KEY = "perfs_has_completed_onboarding";
export const LAST_SEEN_VERSION_KEY = "perfs_last_seen_version";
export const MULTI_SELECT_TIP_DISMISSED_KEY = "perfs_tip_multiselect_dismissed";
export const PERFS_TIPS_RESET_EVENT = "perfs-tips-reset";

export type WhatsNewIconName =
  | "CloudDownload"
  | "Images"
  | "Sparkles"
  | "Clock"
  | "SlidersHorizontal"
  | "FolderOpen"
  | "MapPin";

export interface WhatsNewItem {
  icon: WhatsNewIconName;
  title: Record<SupportedLanguage, string>;
  description: Record<SupportedLanguage, string>;
}

export interface WhatsNewRelease {
  version: string;
  date: string;
  highlights: WhatsNewItem[];
}

export const WHATS_NEW_RELEASES: WhatsNewRelease[] = [
  {
    version: "1.0.0-beta.15",
    date: "2026-12-28",
    highlights: [
      {
        icon: "Images",
        title: {
          en: "Lossless EXIF Orientation Rotation",
          "zh-HK": "無損 EXIF 相片旋轉與防重複旋轉預覽",
          "zh-TW": "無損 EXIF 照片旋轉與防重複旋轉預覽",
          ja: "無劣化の EXIF 回転＆二重回転防止プレビュー",
        },
        description: {
          en: "Rotate single or multi-selected frames 90° CW/CCW from hover buttons, the right-click menu, the Inspector, or Cmd/Ctrl + ] / [. Previews honor existing EXIF orientation without double rotation, protect mirrored EXIF frames, and write lossless EXIF + XMP orientation tags only to exported copies.",
          "zh-HK": "支援從縮圖懸浮掣、右鍵選單、右側面板或 Cmd/Ctrl + ] / [ 單張／批次順逆時針旋轉 90°，預覽自動讀取原有 EXIF 定向唔會重複旋轉，同時保護鏡像定向相片，並只於匯出副本無損寫入 EXIF 同 XMP 定向標記。",
          "zh-TW": "支援透過縮圖懸浮鈕、右鍵選單、右側面板或 Cmd/Ctrl + ] / [ 單張或批次順逆時針旋轉 90°，預覽會正確讀取既有 EXIF 方向避免重複旋轉，同時保護鏡像方向照片，並僅於匯出副本無損寫入 EXIF 與 XMP 方向標籤。",
          ja: "サムネイルのホバーボタン・右クリックメニュー・インスペクタ・Cmd/Ctrl + ] / [ から単一・複数コマを 90° 回転できます。既存の EXIF 向きを二重回転せず正しく表示し、反転 EXIF コマを保護しつつ書き出しコピーのみへ無劣化で EXIF／XMP を記録します。",
        },
      },
      {
        icon: "Sparkles",
        title: {
          en: "Cloudflare AI (BYOK) & Vision Model Picker",
          "zh-HK": "新增 Cloudflare AI（BYOK）與視覺模型選單",
          "zh-TW": "新增 Cloudflare AI（BYOK）與視覺模型選單",
          ja: "Cloudflare AI（BYOK）＆ビジョンモデル選択に対応",
        },
        description: {
          en: "AI Location Lookup now supports Cloudflare Workers AI and Cloudflare AI Gateway (/compat with Stored Keys), with isolated OS Keychain tokens and a unified searchable model combobox combining curated vision presets and on-demand Cloudflare account model fetching.",
          "zh-HK": "AI 搵地點功能新增支援 Cloudflare Workers AI 與 AI Gateway（/compat + Stored Keys），Token 獨立加密儲存於系統鑰匙圈；模型欄位升級為可搜尋下拉選單，結合精選視覺模型與手動讀取帳戶模型清單。",
          "zh-TW": "AI 地點推測功能新增支援 Cloudflare Workers AI 與 AI Gateway（/compat + Stored Keys），Token 獨立加密儲存於系統憑證庫；模型欄位升級為可搜尋下拉選單，整合精選視覺模型與手動讀取帳戶模型清單。",
          ja: "AI 撮影場所推測が Cloudflare Workers AI と AI Gateway（/compat・Stored Keys）に対応し、トークンは OS キーチェーンへ個別に安全保存されます。モデル入力欄も精選リストと手動取得を統合した検索対応コンボボックスに進化しました。",
        },
      },
      {
        icon: "MapPin",
        title: {
          en: "Automatic Landmark Coordinate Calibration",
          "zh-HK": "AI 座標自動依地標校準（OpenStreetMap）",
          "zh-TW": "AI 座標自動依地標校準（OpenStreetMap）",
          ja: "OpenStreetMap によるランドマーク座標の自動補正",
        },
        description: {
          en: "When an AI model identifies the right landmark name but drifts in raw coordinates, Perfs cross-checks OpenStreetMap Nominatim (within a 0.3–50 km guard) to snap the pin to the real landmark—with a clear banner and one-click toggle back to the raw AI estimate.",
          "zh-HK": "當 AI 認啱地標名但估算經緯度偏離太遠時，Perfs 會自動向 OpenStreetMap Nominatim 核對（限 0.3–50 km 合理範圍）並校準大頭針位置，同時顯示偏移距離提示，可一鍵切回原 AI 座標。",
          "zh-TW": "當 AI 辨識出正確地標名稱但估算經緯度偏離時，Perfs 會自動透過 OpenStreetMap Nominatim 核對（限 0.3–50 km 合理範圍）並校準大頭針位置，同時顯示偏移距離提示，並可一鍵切回原始 AI 座標。",
          ja: "AI が正しいランドマーク名を特定しつつ座標が大きくずれた場合、OpenStreetMap Nominatim と自動照合（0.3〜50 km の安全範囲内）してピン位置を補正します。ずれ幅の通知とともに元の AI 座標へワンクリックで戻すことも可能です。",
        },
      },
    ],
  },
  {
    version: "1.0.0-beta.14",
    date: "2026-12-25",
    highlights: [
      {
        icon: "FolderOpen",
        title: {
          en: "Direct Export to Lightroom & Darktable",
          "zh-HK": "直接匯出至 Lightroom 與 Darktable",
          "zh-TW": "直接匯出至 Lightroom 與 Darktable",
          ja: "Lightroom・Darktable への直接書き出し連携",
        },
        description: {
          en: "Hand exported film rolls straight off to Adobe Lightroom Classic, Adobe Lightroom, or Darktable from the new split Export menu. Perfs auto-detects installed apps, supports custom paths in Settings, and clears finished rolls automatically while keeping a Show in Folder toast handy.",
          "zh-HK": "全新分段式匯出選單支援於匯出菲林後自動交接至 Adobe Lightroom Classic、Adobe Lightroom 或 Darktable，並可自動偵測已安裝程式或於設定自訂路徑；匯出完成後會自動清空已完成菲林，並保留「喺資料夾顯示」提示。",
          "zh-TW": "全新分段式匯出選單支援於匯出底片後自動交接至 Adobe Lightroom Classic、Adobe Lightroom 或 Darktable，並可自動偵測已安裝程式或在設定中自訂路徑；匯出完成後會自動清空已完成底片，並保留「在資料夾中顯示」提示。",
          ja: "新しいスプリット書き出しメニューから、書き出したフィルムを Adobe Lightroom Classic・Adobe Lightroom・Darktable へ直接引き渡せます。アプリの自動検出やカスタムパス指定に対応し、書き出し完了後はロールを自動でクリアしつつフォルダ表示トーストを残します。",
        },
      },
      {
        icon: "SlidersHorizontal",
        title: {
          en: "Target-Aware XMP Sidecar Files",
          "zh-HK": "支援依目標軟件格式產生 XMP 側載檔",
          "zh-TW": "支援依目標軟體格式產生 XMP 側載檔",
          ja: "ソフト別命名に対応した XMP サイドカー生成",
        },
        description: {
          en: "Optionally generate non-destructive .xmp sidecars beside exported copies using editor-specific naming (<filename>.<ext>.xmp for Darktable, <stem>.xmp for Lightroom Classic) without ever modifying your original scans.",
          "zh-HK": "匯出至 Lightroom Classic 或 Darktable 時可選擇同步於匯出副本旁產生 .xmp 側載檔，並自動配合各軟件命名慣例（Darktable 使用 <檔名>.<副檔名>.xmp），絕不改動原始相片。",
          "zh-TW": "匯出至 Lightroom Classic 或 Darktable 時可選擇同步於匯出副本旁產生 .xmp 側載檔，並自動配合各軟體命名慣例（Darktable 使用 <檔名>.<副檔名>.xmp），絕不更動原始照片。",
          ja: "Lightroom Classic や Darktable への書き出し時、出力コピーの横に .xmp サイドカーを任意で生成できます。Darktable 向けの <ファイル名>.<拡張子>.xmp 命名にも対応し、元のスキャン画像は一切変更しません。",
        },
      },
      {
        icon: "Images",
        title: {
          en: "Streamlined Export & Apple Photos Workflow",
          "zh-HK": "整合匯出確認視窗與 Apple Photos 選項",
          "zh-TW": "整合匯出確認視窗與 Apple Photos 選項",
          ja: "書き出し確認画面と Apple Photos 連携を統合",
        },
        description: {
          en: "Review output folder, handoff app, XMP sidecar, and Apple Photos album import (macOS) in a single pre-export confirmation dialog—or toggle Apple Photos directly inside the split Export menu and Settings → Export Destinations.",
          "zh-HK": "新增匯出前確認視窗（可選「不再顯示」）一次檢視輸出資料夾、交接軟件、XMP 側載檔同 Apple Photos 相簿匯入（macOS），亦將 Apple Photos 整合進分段匯出選單及「設定 → 匯出目的地」。",
          "zh-TW": "新增匯出前確認視窗（可選「不再顯示」）一次檢視輸出資料夾、交接軟體、XMP 側載檔與 Apple Photos 相簿匯入（macOS），並將 Apple Photos 整合至分段匯出選單與「設定 → 匯出目的地」。",
          ja: "書き出し前の確認ダイアログ（次回から非表示可能）で保存先フォルダ・連携アプリ・XMP・Apple Photos アルバム作成（macOS）をまとめて確認でき、Apple Photos 設定もスプリットメニューと「設定 → 書き出し先」に統合しました。",
        },
      },
    ],
  },
  {
    version: "1.0.0-beta.13",
    date: "2026-12-24",
    highlights: [
      {
        icon: "Images",
        title: {
          en: "Opt-In Negative Scan Preview",
          "zh-HK": "選擇性負片掃描反轉預覽",
          "zh-TW": "選擇性負片掃描反轉預覽",
          ja: "オプトイン式のネガスキャン反転プレビュー",
        },
        description: {
          en: "When more than half of a roll looks like uninverted film negatives, Perfs offers a one-click inverted preview powered by adaptive per-channel C-41 orange-mask removal—keeping your original scans and exports completely untouched.",
          "zh-HK": "當一筒菲林超過一半疑似為未反轉負片時，Perfs 會提示一鍵開啟自適應去橘色片基反轉預覽，瀏覽相片更直覺，同時絕唔會改動原檔或匯出檔案。",
          "zh-TW": "當一捲底片超過一半疑似為未反轉負片時，Perfs 會提示一鍵開啟自適應去橘色片基反轉預覽，瀏覽照片更直覺，同時絕不會更動原始檔或匯出檔案。",
          ja: "ロールの過半数が未反転ネガと判定された場合、C-41 オレンジベースを自動補正するワンクリック反転プレビューを提案します。サムネイル表示専用で、元ファイルや書き出し画像は一切変更されません。",
        },
      },
      {
        icon: "SlidersHorizontal",
        title: {
          en: "Color / B&W Switch & One-Click Restore",
          "zh-HK": "彩色／黑白負片切換與一鍵還原",
          "zh-TW": "彩色／黑白負片切換與一鍵還原",
          ja: "カラー／モノクロ切替＆ワンクリック復元",
        },
        description: {
          en: "Switch between Auto, Original, and Inverted preview per roll or per selected frame, toggle Color vs. B&W inversion to neutralize tinted monochrome scans, and restore original thumbnails anytime from the top bar.",
          "zh-HK": "支援喺右側面板或右鍵選單為整筒或所選相片切換自動／原圖／反轉預覽，啟用時可切換彩色或黑白去色模式，並隨時由頂部一鍵還原或再次開啟。",
          "zh-TW": "支援在右側面板或右鍵選單為整捲或所選照片切換自動／原圖／反轉預覽，啟用時可切換彩色或黑白去色模式，並隨時從頂部一鍵還原或再次開啟。",
          ja: "ロール単位・選択コマ単位で自動／オリジナル／反転を切り替えられ、色被りしたモノクロスキャン用の白黒反転にも対応。上部バーからいつでもワンクリックで元に戻したり再表示できます。",
        },
      },
      {
        icon: "Sparkles",
        title: {
          en: "Multi-Language Film EXIF Guides",
          "zh-HK": "四語系菲林 EXIF 教學指南上線",
          "zh-TW": "四語系底片 EXIF 教學指南上線",
          ja: "4 言語対応のフィルム EXIF ガイドを公開",
        },
        description: {
          en: "Published standalone English, Traditional Chinese (HK & TW), and Japanese guides on the Perfs website walking through batch-writing camera, lens, film stock, and sequential timestamps to lab scans.",
          "zh-HK": "Perfs 官方網站新增英文、繁體中文（香港／台灣）及日文靜態教學頁，一步步示範點樣為沖曬舖掃描相片批次寫入相機、鏡頭、菲林同過片時間。",
          "zh-TW": "Perfs 官方網站新增英文、繁體中文（香港／台灣）與日文靜態教學頁，一步步示範如何為沖印店掃描照片批次寫入相機、鏡頭、底片與過片時間。",
          ja: "公式サイトに英語・繁体字中国語（香港／台湾）・日本語のガイドページを追加し、現像所スキャンへカメラ・レンズ・銘柄・連番日時を一括記録する手順をまとめました。",
        },
      },
    ],
  },
  {
    version: "1.0.0-beta.12",
    date: "2026-12-22",
    highlights: [
      {
        icon: "MapPin",
        title: {
          en: "Warm OpenStreetMap & Optional CARTO Basemaps",
          "zh-HK": "暖色 OpenStreetMap 與自選 CARTO 地圖風格",
          "zh-TW": "暖色 OpenStreetMap 與選用 CARTO 地圖風格",
          ja: "温かみのある OpenStreetMap ＆ 任意の CARTO 地図",
        },
        description: {
          en: "Enjoy a warm-tinted OpenStreetMap basemap out of the box with zero API keys, or switch to CARTO Voyager and Positron in Settings using your own key stored securely in the OS keychain—complete with smooth high-zoom scaling and resilient fallback.",
          "zh-HK": "預設採用免 API Key 嘅暖色調 OpenStreetMap 地圖，亦可喺「設定」切換至 CARTO Voyager 或 Positron，並將個人金鑰安全存放於系統鑰匙圈，放大檢視流暢兼支援自動備援。",
          "zh-TW": "預設提供免 API Key 的暖色調 OpenStreetMap 地圖，也可在「設定」切換至 CARTO Voyager 或 Positron，並將個人金鑰安全儲存於系統鑰匙圈，高倍率縮放流暢並支援自動備援。",
          ja: "API キー不要の暖色フィルター付き OpenStreetMap を標準搭載。設定から CARTO Voyager／Positron へ切り替えられ、ご自身のキーは OS キーチェーンへ安全に保存されます。高倍率ズームも滑らかに表示できます。",
        },
      },
      {
        icon: "Sparkles",
        title: {
          en: "Guided AI Location Walkthrough",
          "zh-HK": "初次使用 AI 推測地點教學導覽",
          "zh-TW": "初次使用 AI 推測地點教學導覽",
          ja: "AI 撮影場所推測の初回チュートリアル",
        },
        description: {
          en: "A concise 3-step guide now greets you the first time you try AI Location Lookup—explaining how temporary previews, metadata stripping, local face blurring, and BYOK keys work, with a quick jump to AI Settings and a reset option anytime.",
          "zh-HK": "首次撳「以 AI 推測拍攝地點」時會顯示簡潔嘅 3 步互動導覽，清晰說明暫存預覽、移除中繼資料、本機模糊人臉同自備金鑰流程，並可直接跳去 AI 設定或隨時重設教學。",
          "zh-TW": "首次點擊「以 AI 推測拍攝地點」時會顯示簡潔的 3 步驟互動導覽，清楚說明暫存預覽、移除中繼資料、本機模糊人臉與自備金鑰流程，並可快速前往 AI 設定或隨時重設教學。",
          ja: "初めて「AI で撮影場所を推測」を開く際、一時プレビューの作成・メタデータ除去・ローカル顔ぼかし・BYOK キーの仕組みを 3 ステップで紹介。AI 設定へのショートカットや再表示リセットも備えています。",
        },
      },
      {
        icon: "SlidersHorizontal",
        title: {
          en: "Updated 4-Step Welcome Onboarding",
          "zh-HK": "全新 4 步歡迎導覽與極簡插圖",
          "zh-TW": "全新 4 步驟歡迎導覽與極簡插圖",
          ja: "新機能に対応した 4 ステップの初期ガイド",
        },
        description: {
          en: "Refreshed the Welcome to Perfs guide with a dedicated Location & Direction step and custom line-art illustrations covering offline quartz date OCR, map pinning, optional AI lookup, and GPS-aware non-destructive export.",
          "zh-HK": "更新「歡迎使用 Perfs」新手導覽至 4 個步驟，加入專屬定位與朝向教學同極簡線條插圖，完整涵蓋離線日期印 OCR、地圖標記、自選 AI 推測同保留 GPS 嘅非破壞性匯出。",
          "zh-TW": "更新「歡迎使用 Perfs」新手導覽至 4 個步驟，加入專屬定位與朝向教學及極簡線條插圖，完整涵蓋離線日期印 OCR、地圖標記、選用 AI 推測與保留 GPS 的非破壞性匯出。",
          ja: "「Perfs へようこそ」ガイドを 4 ステップへ刷新し、撮影場所・方角設定の専用ページとミニマルな線画イラストを追加。オフライン日付 OCR から GPS 対応の非破壊書き出しまで分かりやすく案内します。",
        },
      },
    ],
  },
  {
    version: "1.0.0-beta.11",
    date: "2026-12-20",
    highlights: [
      {
        icon: "Sparkles",
        title: {
          en: "Privacy-First AI Location & Direction Lookup",
          "zh-HK": "私隱優先嘅 AI 拍攝地點與朝向推測",
          "zh-TW": "隱私優先的 AI 拍攝地點與朝向推測",
          ja: "プライバシー重視の AI 撮影場所・方角推測",
        },
        description: {
          en: "Estimate GPS coordinates and compass heading from visual clues using your own API key (Gemini, Vertex AI, OpenAI, OpenRouter, or custom/local endpoints). Previews strip metadata, blur faces locally on macOS, and keep keys in the OS keychain.",
          "zh-HK": "透過自備 API Key（支援 Gemini、Vertex AI、OpenAI、OpenRouter 或自訂／本機端點）從相片線索推測 GPS 座標與朝向。上傳前會移除中繼資料及喺 macOS 本機自動模糊人臉，金鑰只存放於系統鑰匙圈。",
          "zh-TW": "使用自備 API Key（支援 Gemini、Vertex AI、OpenAI、OpenRouter 或自訂／本機端點）依照片線索推測 GPS 座標與朝向。上傳前會移除中繼資料並於 macOS 本機自動模糊人臉，金鑰僅儲存於系統鑰匙圈。",
          ja: "ご自身の API キー（Gemini・Vertex AI・OpenAI・OpenRouter・カスタム／ローカル対応）でスキャン画像の手がかりから GPS 座標と方角を推測します。送信前にメタデータを除去し、macOS では端末内で顔を自動ぼかし、キーは OS のキーチェーンにのみ保存されます。",
        },
      },
      {
        icon: "MapPin",
        title: {
          en: "Interactive Map Picker & Frame Range Slider",
          "zh-HK": "互動式地圖微調與相鄰相片範圍滑桿",
          "zh-TW": "互動式地圖微調與相鄰照片範圍滑桿",
          ja: "インタラクティブ地図調整＆範囲スライダー",
        },
        description: {
          en: "Search places with OpenStreetMap Nominatim, drag the pin or compass heading wedge directly on the Leaflet map, and batch-apply coordinates across any contiguous range of frames using the visual filmstrip slider.",
          "zh-HK": "內建 OpenStreetMap Nominatim 地點搜尋與 Leaflet 互動地圖，可拖曳大頭針及調整拍攝朝向扇形，並用視覺化菲林範圍滑桿批次套用至連續相片。",
          "zh-TW": "內建 OpenStreetMap Nominatim 地點搜尋與 Leaflet 互動地圖，可拖曳標記與調整拍攝朝向扇形，並使用視覺化底片範圍滑桿批次套用至連續照片。",
          ja: "OpenStreetMap Nominatim による地名検索と Leaflet 地図上でピンや方角アイコンを直接調整でき、フィルムストリップ型の範囲スライダーで連続するコマへ一括適用できます。",
        },
      },
      {
        icon: "SlidersHorizontal",
        title: {
          en: "Right-Click Copy & Paste Metadata",
          "zh-HK": "縮圖右鍵選單：複製與貼上中繼資料",
          "zh-TW": "縮圖右鍵選單：複製與貼上中繼資料",
          ja: "右クリックメニューでのメタデータコピー＆貼り付け",
        },
        description: {
          en: "Right-click any thumbnail to copy camera, lens, film, date, location, summary, or JSON—and losslessly paste only the copied fields onto single or multiple selected frames without overwriting unrelated tags.",
          "zh-HK": "喺任何縮圖上按右鍵即可複製相機、鏡頭、菲林、日期、地點、摘要或 JSON，並可無損貼上指定欄位至單張或多選相片，唔會覆蓋其他資料。",
          "zh-TW": "在任意縮圖上按右鍵即可複製相機、鏡頭、底片、日期、地點、摘要或 JSON，並可無損貼上指定欄位至單張或多選照片，不會覆蓋其他資料。",
          ja: "サムネイルの右クリックからカメラ・レンズ・フィルム・日時・場所・概要・JSON をコピーでき、他の項目を上書きせずに単一または複数選択したコマへそのまま貼り付けられます。",
        },
      },
      {
        icon: "Images",
        title: {
          en: "Sharper Retina Thumbnails & Quick Preset Save",
          "zh-HK": "更高清 Retina 縮圖與預設組合快速儲存",
          "zh-TW": "更清晰 Retina 縮圖與預設組合快速儲存",
          ja: "高精細 Retina サムネイル＆プリセット簡単保存",
        },
        description: {
          en: "Contact sheet previews now render up to 800px using Catmull-Rom resampling for crisper HiDPI clarity, and saving a preset with a blank name automatically uses the suggested placeholder label.",
          "zh-HK": "Contact Sheet 縮圖解析度提升至最高 800px 並採用 Catmull-Rom 濾鏡，喺 Retina 螢幕更加清晰銳利；儲存預設組合時留空名稱會自動套用建議名稱。",
          "zh-TW": "Contact Sheet 縮圖解析度提升至最高 800px 並採用 Catmull-Rom 濾鏡，在 Retina 螢幕更清晰銳利；儲存預設組合時名稱留白會自動套用建議名稱。",
          ja: "コンタクトシートのサムネイルを最大 800px・Catmull-Rom リサンプリングへ強化して高解像度ディスプレイでも鮮明に表示し、プリセット名が空欄のままでも候補名で保存できるようになりました。",
        },
      },
    ],
  },
  {
    version: "1.0.0-beta.10",
    date: "2026-12-17",
    highlights: [
      {
        icon: "Clock",
        title: {
          en: "Offline Film Date Imprint Detector",
          "zh-HK": "離線菲林日期印自動偵測",
          "zh-TW": "離線底片日期印自動偵測",
          ja: "フィルム日付写し込みのオフライン自動検出",
        },
        description: {
          en: "Scan bottom-right quartz date stamps across a whole roll or selected frames using native macOS Vision / Windows OCR and fill EXIF dates while keeping your time offsets intact.",
          "zh-HK": "使用系統原生 macOS Vision / Windows OCR 掃描整筒或所選相片右下角嘅打印日期，自動填入 EXIF 日期同時保留原本過片時間順序。",
          "zh-TW": "透過系統原生 macOS Vision / Windows OCR 掃描整捲或所選照片右下角的日期印，自動填入 EXIF 日期並保留原本過片時間順序。",
          ja: "macOS Vision や Windows 標準 OCR を使ってロール全体または選択コマ右下の写し込み日付を読み取り、コマ順の時刻オフセットを保ったまま EXIF 日付へ自動反映します。",
        },
      },
      {
        icon: "Sparkles",
        title: {
          en: "Multi-Pass Quartz LED Isolation",
          "zh-HK": "多階段橘紅日期印精準分離",
          "zh-TW": "多階段橘紅日期印精準分離",
          ja: "マルチパス発光文字フィルタリング",
        },
        description: {
          en: "Chromatic red-orange filtering and 7-segment stroke bridging cleanly separate glowing quartz digits from bright foliage and highlights, with 2x grayscale fallbacks.",
          "zh-HK": "透過橘紅色譜過濾與數碼管筆畫補全，就算日期印疊喺光亮樹葉或高光背景上都能清晰辨識，並提供 2 倍灰階後備掃描。",
          "zh-TW": "透過橘紅色譜過濾與七段顯示器筆畫補全，即使日期印重疊在明亮樹葉或高光背景上也能清晰辨識，並支援 2 倍灰階備援掃描。",
          ja: "オレンジ〜赤色の色抽出と 7 セグメント文字のストローク補完により、明るい背景や葉に重なった写し込みも高精度に読み取り、2 倍グレースケール処理にもフォールバックします。",
        },
      },
      {
        icon: "SlidersHorizontal",
        title: {
          en: "YY/MM/DD & DD/MM/YY Format Support",
          "zh-HK": "支援 YY/MM/DD 與 DD/MM/YY 格式",
          "zh-TW": "支援 YY/MM/DD 與 DD/MM/YY 格式",
          ja: "YY/MM/DD・DD/MM/YY 並び順切替",
        },
        description: {
          en: "Switch date order directly inside the inspector to accurately parse classic apostrophe imprints like '26  8 28, '98 12 16, or 16 12 '98 with live scan progress.",
          "zh-HK": "喺右側面板即時切換日期排列順序，準確解析 '26  8 28、'98 12 16 或 16 12 '98 等經典日期印，並顯示即時掃描進度。",
          "zh-TW": "在右側面板即時切換日期排列順序，準確解析 '26  8 28、'98 12 16 或 16 12 '98 等經典日期印，並顯示即時掃描進度。",
          ja: "インスペクタ内で並び順を切り替えられ、'26  8 28 や '98 12 16、16 12 '98 などのクラシックな写し込み形式を進捗表示付きで正確に解析します。",
        },
      },
    ],
  },
  {
    version: "1.0.0-beta.9",
    date: "2026-12-16",
    highlights: [
      {
        icon: "Sparkles",
        title: {
          en: "Windows 10/11 Support",
          "zh-HK": "正式支援 Windows 10/11",
          "zh-TW": "正式支援 Windows 10/11",
          ja: "Windows 10/11 に正式対応",
        },
        description: {
          en: "Perfs now ships as a native 64-bit Windows installer (.exe) alongside macOS Universal, with automatic OS-native shortcut hints (Ctrl vs ⌘).",
          "zh-HK": "除 macOS Universal 外，現已提供原生 64 位元 Windows 安裝程式（.exe），並自動按系統切換快捷鍵提示（Ctrl / ⌘）。",
          "zh-TW": "除了 macOS Universal，現在也提供原生 64 位元 Windows 安裝程式（.exe），並依作業系統自動切換快捷鍵提示（Ctrl / ⌘）。",
          ja: "macOS Universal に加えて 64-bit Windows 向けインストーラー（.exe）を提供し、OS に応じてショートカット表記（Ctrl / ⌘）を自動調整します。",
        },
      },
      {
        icon: "FolderOpen",
        title: {
          en: "Native File Explorer & Launch Import",
          "zh-HK": "原生檔案總管與拖曳開啟匯入",
          "zh-TW": "原生檔案總管與拖曳開啟匯入",
          ja: "エクスプローラー連携＆起動時インポート",
        },
        description: {
          en: "Reveal exported rolls directly in File Explorer on Windows or Finder on macOS, and drag folders, images, or .zip archives onto the app icon to import immediately.",
          "zh-HK": "匯出後可直接喺 Windows 檔案總管或 macOS Finder 開啟目標資料夾，亦支援將資料夾、相片或 .zip 拖放至程式圖示即時匯入。",
          "zh-TW": "匯出後可直接於 Windows 檔案總管或 macOS Finder 開啟目標資料夾，並支援將資料夾、照片或 .zip 拖放至應用程式圖示立即匯入。",
          ja: "書き出し後に Windows のエクスプローラーや macOS の Finder でフォルダを直接表示でき、フォルダ・スキャン画像・.zip をアプリアイコンへドロップして即座に読み込めます。",
        },
      },
      {
        icon: "SlidersHorizontal",
        title: {
          en: "Official Download Page & Install Guides",
          "zh-HK": "全新官方下載頁與安裝指引",
          "zh-TW": "全新官方下載頁與安裝指南",
          ja: "公式ダウンロードページ＆導入ガイド",
        },
        description: {
          en: "Launched the four-language Perfs download website with auto OS detection and added clear first-launch guides for macOS Gatekeeper and Windows SmartScreen.",
          "zh-HK": "推出支援四語系及自動偵測系統嘅官方下載頁，並於說明文件加入清晰嘅 macOS Gatekeeper 與 Windows SmartScreen 首次開啟教學。",
          "zh-TW": "推出支援四語系並自動偵測作業系統的官方下載頁，並於說明文件加入清楚的 macOS Gatekeeper 與 Windows SmartScreen 首次開啟教學。",
          ja: "OS 自動判定を備えた 4 言語対応の公式ダウンロードページを公開し、macOS Gatekeeper と Windows SmartScreen の初回起動ガイドを整備しました。",
        },
      },
    ],
  },
  {
    version: "1.0.0-beta.8",
    date: "2026-12-15",
    highlights: [
      {
        icon: "CloudDownload",
        title: {
          en: "Multi-Cloud Links & ZIP Archive Import",
          "zh-HK": "多雲端連結與 ZIP 壓縮檔匯入",
          "zh-TW": "多雲端連結與 ZIP 壓縮檔匯入",
          ja: "マルチクラウド＆ZIP 書庫読み込み",
        },
        description: {
          en: "Import lab scans from Google Drive, Dropbox, and Nextcloud public links or .zip archives (via drop or Finder), auto-splitting subfolders into roll tabs.",
          "zh-HK": "支援從 Google Drive、Dropbox、Nextcloud 公開連結或本機 .zip 壓縮檔匯入掃描相片，自動將子資料夾分拆成獨立菲林筒分頁。",
          "zh-TW": "支援從 Google Drive、Dropbox、Nextcloud 公開連結或本機 .zip 壓縮檔匯入掃描照片，自動將子資料夾拆分為獨立底片捲分頁。",
          ja: "Google Drive・Dropbox・Nextcloud の公開リンクや .zip 書庫からスキャン画像を読み込み、サブフォルダを自動でロール別に展開します。",
        },
      },
      {
        icon: "Sparkles",
        title: {
          en: "Viewfinder Dropzone & Geometric Guide",
          "zh-HK": "取景器拖放區與幾何導覽視覺圖",
          "zh-TW": "觀景窗拖放區與幾何導覽視覺圖",
          ja: "ファインダー風ドロップ画面＆幾何学ガイド",
        },
        description: {
          en: "Redesigned the start screen with a minimalist optical viewfinder reticle and added custom geometric analog-film artwork across onboarding.",
          "zh-HK": "以極簡光學取景器刻線重新設計起始拖放畫面，並為三步新手導覽加入專屬菲林幾何視覺圖。",
          "zh-TW": "以極簡光學觀景窗刻線重新設計起始拖放畫面，並為三步驟新手導覽加入專屬底片幾何視覺圖。",
          ja: "スタート画面をミニマルな光学ファインダー風に刷新し、3 ステップの初回ガイドにフィルム幾何学イラストを追加しました。",
        },
      },
      {
        icon: "SlidersHorizontal",
        title: {
          en: "Refined Color Palette & UI Polish",
          "zh-HK": "黑房與淺色主題色彩細節打磨",
          "zh-TW": "暗房與淺色主題色彩細節打磨",
          ja: "カラーパレット＆UI コントラストの調整",
        },
        description: {
          en: "Harmonized surface contrast, borders, and darkroom/light theme styling across the contact sheet, inspector, and settings modals.",
          "zh-HK": "全面統一黑房索引紙、右側參數欄同各設定視窗喺深淺色模式下嘅對比度同邊框層次。",
          "zh-TW": "全面統一索引紙、右側參數欄與各設定視窗在深淺色模式下的對比度與邊框層次。",
          ja: "コンタクトシート、インスペクタ、各種モーダル全体の明暗コントラストとボーダー表現を統一し視認性を向上しました。",
        },
      },
    ],
  },
  {
    version: "1.0.0-beta.7",
    date: "2026-12-14",
    highlights: [
      {
        icon: "Sparkles",
        title: {
          en: "First-Launch Guide & What's New Highlights",
          "zh-HK": "首次啟動導覽與版本更新摘要",
          "zh-TW": "首次啟動導覽與版本更新摘要",
          ja: "初回ガイド＆新機能ハイライト",
        },
        description: {
          en: "Added a 3-step onboarding walkthrough, post-update feature highlights, and quick Replay / Reset controls under Settings → General.",
          "zh-HK": "新增三步菲林掃描整理導覽、更新後新功能摘要，並可於「設定 → 一般」隨時重溫導覽或重設相片選取提示。",
          "zh-TW": "新增三步驟底片掃描整理導覽、更新後新功能摘要，並可於「設定 → 一般」隨時重溫導覽或重設照片選取提示。",
          ja: "3 ステップの操作ガイド、アップデート後の新機能ハイライト、設定 → 一般からのガイド再表示・リセット機能を追加しました。",
        },
      },
      {
        icon: "SlidersHorizontal",
        title: {
          en: "Streamlined Export & About Settings",
          "zh-HK": "匯出資料夾與關於分頁優化",
          "zh-TW": "匯出資料夾與關於分頁優化",
          ja: "書き出し・情報設定のレイアウト改善",
        },
        description: {
          en: "Organized Finder reveal and Google Drive import folder settings into Export, with single-line update status and automated build metadata in About.",
          "zh-HK": "將匯出後喺 Finder 顯示及 Google Drive 資料夾設定整合至「匯出」分頁，「關於」頁面加入單行更新狀態同組建編號。",
          "zh-TW": "將匯出後在 Finder 中顯示及 Google Drive 資料夾設定整合至「匯出」分頁，「關於」頁面加入單行更新狀態與組建編號。",
          ja: "Finder 表示と Google Drive 読み込み先を「書き出し」タブに整理し、「情報」タブのアップデート表示とビルド番号を自動化しました。",
        },
      },
      {
        icon: "Images",
        title: {
          en: "Refreshed App Icons & Release Notes",
          "zh-HK": "全新應用程式圖示與發佈體驗",
          "zh-TW": "全新應用程式圖示與發佈體驗",
          ja: "アプリアイコン刷新＆リリースノート対応",
        },
        description: {
          en: "Updated Perfs macOS icon assets across all resolutions alongside dynamic release badges and categorized GitHub release notes.",
          "zh-HK": "全面更新 Perfs 各解像度嘅 macOS 圖示，並完善 Apple Photos 相簿匯入與 GitHub 更新日誌分類。",
          "zh-TW": "全面更新 Perfs 各解析度的 macOS 圖示，並完善 Apple Photos 相簿匯入與 GitHub 更新日誌分類。",
          ja: "各解像度の macOS アイコンを刷新し、Apple 写真アルバム連携や GitHub リリースノートの自動分類に対応しました。",
        },
      },
    ],
  },
  {
    version: "1.0.0-beta.6",
    date: "2026-12-14",
    highlights: [
      {
        icon: "CloudDownload",
        title: {
          en: "Google Drive Public Link Importer",
          "zh-HK": "Google Drive 公開連結一鍵匯入",
          "zh-TW": "Google Drive 公開連結一鍵匯入",
          ja: "Google Drive 公開リンク読み込み",
        },
        description: {
          en: "Paste any shared lab folder link with zero API keys or sign-in—nested subfolders automatically split into separate film roll tabs.",
          "zh-HK": "貼上沖印店分享嘅公開資料夾連結即可直接匯入（免 API Key、免登入），內層子資料夾會自動分拆成獨立菲林筒分頁。",
          "zh-TW": "貼上沖印店分享的公開資料夾連結即可直接匯入（免 API Key、免登入），內層子資料夾會自動拆分為獨立底片捲分頁。",
          ja: "現像所などが共有した公開フォルダリンクを貼り付けるだけで自動読み込み（API キー・ログイン不要）。サブフォルダも自動でロール別に展開します。",
        },
      },
      {
        icon: "Images",
        title: {
          en: "Apple Photos Album Auto-Import (macOS)",
          "zh-HK": "匯出後自動建立 Apple Photos 相簿",
          "zh-TW": "匯出後自動建立 Apple Photos 相簿",
          ja: "Apple 写真アルバムへの自動読み込み（macOS）",
        },
        description: {
          en: "Create dedicated Apple Photos albums after export using customizable tokens ({roll}, {date}, {film}, {camera}, {lab}) with live preview.",
          "zh-HK": "寫入 EXIF 並匯出後自動喺 Apple Photos 建立相簿，支援 {roll}、{date}、{film}、{camera}、{lab} 自訂命名格式及即時預覽。",
          "zh-TW": "寫入 EXIF 並匯出後自動在 Apple Photos 建立相簿，支援 {roll}、{date}、{film}、{camera}、{lab} 自訂命名格式與即時預覽。",
          ja: "EXIF 書き出し後に Apple 写真へ専用アルバムを自動作成。{roll}・{date}・{film}・{camera}・{lab} トークンで柔軟に命名できます。",
        },
      },
      {
        icon: "Sparkles",
        title: {
          en: "Refined Darkroom Installer & Settings",
          "zh-HK": "黑房主題安裝介面與設定優化",
          "zh-TW": "暗房主題安裝介面與設定優化",
          ja: "ダークルーム風インストーラー＆設定の洗練",
        },
        description: {
          en: "Custom Retina DMG installer backdrop, reorganized Export preferences, and live macOS Automation permission checks in the footer.",
          "zh-HK": "全新高解像黑房風格 .dmg 安裝畫面、更清晰嘅匯出設定分類，以及底部即時 macOS「相片」權限提示。",
          "zh-TW": "全新高解析暗房風格 .dmg 安裝畫面、更清晰的匯出設定分類，以及底部即時 macOS「照片」權限提示。",
          ja: "Retina 対応のダークルーム風 .dmg 背景、整理された書き出し設定、フッターのリアルタイム macOS 権限ステータスを追加しました。",
        },
      },
    ],
  },
];

export function getCurrentAppVersion(): string {
  return typeof __APP_VERSION__ !== "undefined" && __APP_VERSION__.trim()
    ? __APP_VERSION__.trim()
    : "1.0.0";
}

export function getWhatsNewForVersion(version: string): WhatsNewRelease | null {
  const normalized = version.trim();
  if (!normalized) return null;
  return (
    WHATS_NEW_RELEASES.find((release) => release.version === normalized) ?? null
  );
}

export function loadPromptState(): {
  hasCompletedOnboarding: boolean;
  lastSeenVersion: string | null;
} {
  try {
    const completed =
      localStorage.getItem(ONBOARDING_COMPLETED_KEY) === "true";
    const lastSeenRaw = localStorage.getItem(LAST_SEEN_VERSION_KEY);
    const lastSeen =
      lastSeenRaw && lastSeenRaw.trim().length > 0 ? lastSeenRaw.trim() : null;
    return {
      hasCompletedOnboarding: completed,
      lastSeenVersion: lastSeen,
    };
  } catch {
    return {
      hasCompletedOnboarding: false,
      lastSeenVersion: null,
    };
  }
}

export function markOnboardingCompleted(version: string): void {
  try {
    localStorage.setItem(ONBOARDING_COMPLETED_KEY, "true");
    if (version.trim()) {
      localStorage.setItem(LAST_SEEN_VERSION_KEY, version.trim());
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function markVersionSeen(version: string): void {
  try {
    if (version.trim()) {
      localStorage.setItem(LAST_SEEN_VERSION_KEY, version.trim());
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function resetOnboardingAndTips(): void {
  try {
    localStorage.removeItem(ONBOARDING_COMPLETED_KEY);
    localStorage.removeItem(LAST_SEEN_VERSION_KEY);
    localStorage.removeItem(MULTI_SELECT_TIP_DISMISSED_KEY);
  } catch {
    // Ignore storage restrictions
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PERFS_TIPS_RESET_EVENT));
  }
}

export function evaluateStartupPrompt(currentVersion: string): {
  openOnboarding: boolean;
  whatsNewRelease: WhatsNewRelease | null;
} {
  const { hasCompletedOnboarding, lastSeenVersion } = loadPromptState();
  if (!hasCompletedOnboarding) {
    return {
      openOnboarding: true,
      whatsNewRelease: null,
    };
  }

  if (lastSeenVersion !== currentVersion) {
    const release = getWhatsNewForVersion(currentVersion);
    if (release) {
      return {
        openOnboarding: false,
        whatsNewRelease: release,
      };
    }
    markVersionSeen(currentVersion);
  }

  return {
    openOnboarding: false,
    whatsNewRelease: null,
  };
}
