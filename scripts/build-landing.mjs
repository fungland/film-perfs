import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DOCS_DIR = path.join(ROOT_DIR, "docs");
const TAURI_CONF_PATH = path.join(ROOT_DIR, "src-tauri", "tauri.conf.json");

const SITE_ORIGIN = "https://fungland.github.io/film-perfs/";
const REPO_URL = "https://github.com/fungland/film-perfs";
const RELEASES_URL = `${REPO_URL}/releases`;
const RELEASES_LATEST_URL = `${RELEASES_URL}/latest`;
const ISSUES_URL = `${REPO_URL}/issues`;
const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`;

const tauriConf = JSON.parse(fs.readFileSync(TAURI_CONF_PATH, "utf8"));
const rawVersion = String(tauriConf.version || "1.0.0-beta.8").trim();
const displayVersion = rawVersion.startsWith("v") ? rawVersion : `v${rawVersion}`;
const todayIso = new Date().toISOString().slice(0, 10);

const LOCALE_META = {
  en: {
    code: "en",
    slug: "",
    label: "English",
    shortLabel: "English",
    ogLocale: "en_US",
    canonical: SITE_ORIGIN,
    assetBase: "./",
  },
  "zh-HK": {
    code: "zh-HK",
    slug: "zh-hk",
    label: "繁體中文（香港）",
    shortLabel: "繁體中文（香港）",
    ogLocale: "zh_HK",
    canonical: `${SITE_ORIGIN}zh-hk/`,
    assetBase: "../",
  },
  "zh-TW": {
    code: "zh-TW",
    slug: "zh-tw",
    label: "繁體中文（台灣）",
    shortLabel: "繁體中文（台灣）",
    ogLocale: "zh_TW",
    canonical: `${SITE_ORIGIN}zh-tw/`,
    assetBase: "../",
  },
  ja: {
    code: "ja",
    slug: "ja",
    label: "日本語",
    shortLabel: "日本語",
    ogLocale: "ja_JP",
    canonical: `${SITE_ORIGIN}ja/`,
    assetBase: "../",
  },
};

const CONTENT = {
  en: {
    seo: {
      title: "Perfs | Free Film Scan EXIF Editor for macOS",
      description:
        "Batch-tag real film cameras, manual lenses, film stocks, and frame timestamps into lab scans on macOS without touching original files. Free and open source.",
      showcaseAlt:
        "Perfs macOS film scan EXIF batch editor contact sheet workspace",
      ogImageAlt: "Perfs free macOS film scan EXIF batch editor preview",
      altName: "Perfs Film Scan EXIF Editor",
      navAriaLabel: "Primary navigation",
      homeAriaLabel: "Perfs home",
      langAriaLabel: "Language",
      themeTabAriaLabel: "Workspace theme preview",
      exifTabAriaLabel: "Metadata state",
      presetAriaLabel: "Sample camera and film",
      footerLocaleAriaLabel: "Languages",
    },
    nav: {
      compare: "Before & After",
      workflow: "How It Works",
      install: "Install",
    },
    hero: {
      title: "Your film camera belongs in every scan.",
      subtitle:
        "Batch-tag analog camera, lens, film stock, and chronological frame times on macOS without touching your original lab scans.",
      cta: "Download for macOS",
      meta: `${displayVersion} · Free · macOS Apple Silicon & Intel`,
      themeDark: "Darkroom",
      themeLight: "Light",
    },
    compare: {
      title: "See what changes inside every scan.",
      subtitle:
        "Lab scanners overwrite your shot details and bundle every frame at the exact same timestamp. Toggle below to preview the cleaned metadata.",
      beforeTab: "Lab Scan (Before)",
      afterTab: "Tagged in Perfs (After)",
      fieldCamera: "Camera",
      fieldLens: "Lens",
      fieldFilm: "Film & ISO",
      fieldDate: "Date Taken",
      fieldGps: "Location / GPS",
      presets: [
        {
          key: "leica",
          label: "Leica M6 TTL · Kodak Portra 400",
          afterCamera: "Leica M6 TTL",
          afterLens: "Summicron-M 35mm f/2 ASPH (35mm f/2)",
          afterFilm: "Kodak Portra 400 · ISO 400",
          afterDate: "2026:12:15 10:00:00 (+1m per frame)",
          afterGps: "Stripped automatically",
        },
        {
          key: "nikon",
          label: "Nikon FM3A · Ilford HP5 Plus 400",
        },
        {
          key: "quicksnap",
          label: "Fujifilm QuickSnap Flash 400",
        },
      ],
    },
    workflow: {
      title: "From lab delivery to organized archive in three steps.",
      step1Title: "Drop folders, ZIPs, or cloud links",
      step1Desc:
        "Import local roll folders, compressed ZIP downloads, or paste public Google Drive, Dropbox, and Nextcloud links with automatic roll splitting.",
      step2Title: "Tag gear and chronological times",
      step2Desc:
        "Pick from 140+ analog cameras, manual lenses, and film stocks. Override lenses on selected frames and auto-stagger timestamps so rolls sort in order.",
      step3Title: "Export straight to Apple Photos",
      step3Desc:
        "Write universal ASCII EXIF into clean exported JPEG, TIFF, PNG, WebP, or DNG copies and optionally import each roll into its own Apple Photos album.",
    },
    highlights: {
      row1Title: "Built strictly for film photography.",
      row1Desc:
        "Digital bodies are filtered out of the built-in catalog. Choose 35mm SLRs, rangefinders, medium format bodies, or disposable cameras with automatic lens, aperture, shutter, and ISO fill. Works completely offline whenever you need it.",
      row2Title: "Non-destructive and private on your Mac.",
      row2Desc:
        "Your original lab scans are never overwritten. EXIF updates write to fresh exported copies, GPS tags from lab scanners are stripped by default, and Perfs runs locally with zero accounts or analytics tracking.",
    },
    install: {
      title: "Easy macOS setup in under a minute.",
      subtitle:
        "Perfs is an independent open-source Public Beta and is not yet notarized with Apple. macOS asks once on your first launch.",
      step1Title: "Move Perfs to Applications",
      step1Desc:
        "Open the downloaded Universal .dmg file and drag Perfs into your Applications folder.",
      step2Title: "Allow first open once",
      step2Desc:
        "If macOS shows an unverified developer prompt on first launch, open System Settings, Privacy & Security, and click Open Anyway.",
      step3Title: "Keep up to date automatically",
      step3Desc:
        "After installation, Perfs checks signed GitHub Releases in the background so future beta updates take a single click.",
      troubleshootSummary: 'Still blocked or seeing a "damaged" warning?',
      troubleshootDesc:
        "Open Terminal and run this command once to clear the macOS quarantine attribute:",
      copyBtn: "Copy",
    },
    closing: {
      title: "Keep every roll's story intact.",
    },
    footer: {
      license: "Open-source MIT License",
      releases: "Releases",
      issues: "Report an Issue",
    },
  },
  "zh-HK": {
    seo: {
      title: "Perfs | 免費 macOS 菲林掃描 EXIF 批次寫入工具",
      description:
        "專為 macOS 而設嘅免費開源菲林掃描 EXIF 工具，批次寫入菲林相機、手動鏡頭、菲林型號同過片時間，完全唔改動沖曬原檔，並支援直接匯入 Apple 相簿。",
      showcaseAlt: "Perfs macOS 菲林掃描 EXIF 批次編輯工作區介面",
      ogImageAlt: "Perfs 免費 macOS 菲林掃描 EXIF 工具預覽",
      altName: "Perfs macOS 菲林掃描 EXIF 批次工具",
      navAriaLabel: "主要導覽",
      homeAriaLabel: "Perfs 主頁",
      langAriaLabel: "語言",
      themeTabAriaLabel: "介面主題預覽",
      exifTabAriaLabel: "中繼資料狀態",
      presetAriaLabel: "樣本相機與菲林",
      footerLocaleAriaLabel: "語言版本",
    },
    nav: {
      compare: "前後對比",
      workflow: "使用步驟",
      install: "安裝指南",
    },
    hero: {
      title: "為每格菲林掃描相片，保留真正機鏡記錄。",
      subtitle:
        "喺 macOS 批次寫入菲林相機、手動鏡頭、菲林型號與過片時間，完全唔會改動沖曬舖原檔。",
      cta: "下載 macOS 版",
      meta: `${displayVersion} · 免費 · 支援 Apple Silicon 及 Intel`,
      themeDark: "黑房深色",
      themeLight: "淺色",
    },
    compare: {
      title: "睇吓每張相片入面有咩改變。",
      subtitle:
        "沖曬掃描機通常會用掃描器型號覆寫相片資訊，亦令全筒相共用同一個時間。切換下方開關即時對比效果。",
      beforeTab: "沖曬原檔（修改前）",
      afterTab: "經 Perfs 整理（修改後）",
      fieldCamera: "菲林相機",
      fieldLens: "鏡頭",
      fieldFilm: "菲林與 ISO",
      fieldDate: "拍攝日期時間",
      fieldGps: "定位 / GPS",
      presets: [
        {
          key: "leica",
          label: "Leica M6 TTL · Kodak Portra 400",
          afterCamera: "Leica M6 TTL",
          afterLens: "Summicron-M 35mm f/2 ASPH (35mm f/2)",
          afterFilm: "Kodak Portra 400 · ISO 400",
          afterDate: "2026:12:15 10:00:00（每張自動 +1m）",
          afterGps: "匯出時自動清除",
        },
        {
          key: "nikon",
          label: "Nikon FM3A · Ilford HP5 Plus 400",
        },
        {
          key: "quicksnap",
          label: "Fujifilm QuickSnap Flash 400（即棄相機）",
        },
      ],
    },
    workflow: {
      title: "由收相到入相簿，三個簡單步驟搞掂。",
      step1Title: "拖放資料夾、ZIP 或雲端連結",
      step1Desc:
        "支援直接拖入本機資料夾與 .zip 壓縮檔，或者貼上 Google Drive、Dropbox、Nextcloud 公開連結，自動按筒分拆。",
      step2Title: "填寫器材與過片順序時間",
      step2Desc:
        "內建 140+ 款菲林機、手動鏡及菲林型號。支援多選相片單獨設定中段換鏡，並按檔名自動遞增過片時間。",
      step3Title: "非破壞性匯出並建立 Apple 相簿",
      step3Desc:
        "將標準 ASCII EXIF 寫入全新 JPEG、TIFF、PNG、WebP 或 DNG 副本，亦可選擇自動建立 Apple 相片（Photos）相簿並匯入。",
    },
    highlights: {
      row1Title: "純粹為菲林攝影而設。",
      row1Desc:
        "內建器材庫嚴格排除數碼相機，涵蓋 135 單反、旁軸、120 中片幅以至即棄相機，揀選即棄相機時會自動填妥固定鏡頭、光圈快門同菲林型號，離線亦隨時可用。",
      row2Title: "原檔絲毫無損，私隱留喺本機。",
      row2Desc:
        "所有修改只會輸出至新副本，沖曬原檔維持不變。匯出時預設自動清除掃描器殘留嘅 GPS 位置，無需登入任何帳號，亦絕無遙測追蹤。",
    },
    install: {
      title: "一分鐘完成 macOS 首次安裝。",
      subtitle:
        "Perfs 目前屬於獨立開源公開測試版，暫未經過 Apple 公證，首次打開時 macOS 會詢問確認一次。",
      step1Title: "拖入「應用程式」資料夾",
      step1Desc:
        "打開下載嘅 Universal .dmg 安裝檔，將 Perfs 圖示拖入「應用程式」。",
      step2Title: "喺私隱設定允許打開",
      step2Desc:
        "首次開啟若見到未經認證提示，請打開「系統設定 → 私隱與保安」，再撳「強制打開」即可。",
      step3Title: "之後自動檢查更新",
      step3Desc:
        "完成設定後，Perfs 會喺背景檢查已簽署嘅 GitHub 版本，日後更新只需撳一下。",
      troubleshootSummary: "仍然開唔到，或者見到「已損毀」提示？",
      troubleshootDesc:
        "打開「終端機」並執行以下指令一次，即可清除 macOS 隔離標記：",
      copyBtn: "複製",
    },
    closing: {
      title: "留住每一筒菲林嘅真實記憶。",
    },
    footer: {
      license: "MIT 開源授權",
      releases: "版本發佈",
      issues: "回報問題",
    },
  },
  "zh-TW": {
    seo: {
      title: "Perfs | 免費 macOS 底片掃描 EXIF 批次寫入工具",
      description:
        "專為 macOS 打造的免費開源底片掃描 EXIF 工具，批次寫入底片相機、手動鏡頭、底片型號與過片時間，不更動沖印店原始檔，並支援自動建立 Apple 相簿。",
      showcaseAlt: "Perfs macOS 底片掃描 EXIF 批次編輯工作區介面",
      ogImageAlt: "Perfs 免費 macOS 底片掃描 EXIF 工具預覽",
      altName: "Perfs macOS 底片掃描 EXIF 批次工具",
      navAriaLabel: "主要導覽",
      homeAriaLabel: "Perfs 首頁",
      langAriaLabel: "語言",
      themeTabAriaLabel: "介面主題預覽",
      exifTabAriaLabel: "中繼資料狀態",
      presetAriaLabel: "範例相機與底片",
      footerLocaleAriaLabel: "語言版本",
    },
    nav: {
      compare: "前後對比",
      workflow: "使用步驟",
      install: "安裝指南",
    },
    hero: {
      title: "為每張底片掃描照片，保留真實機鏡紀錄。",
      subtitle:
        "在 macOS 批次寫入底片相機、手動鏡頭、底片型號與過片時間，完全不更動沖印店原始檔案。",
      cta: "下載 macOS 版",
      meta: `${displayVersion} · 免費 · 支援 Apple Silicon 與 Intel`,
      themeDark: "暗房深色",
      themeLight: "淺色",
    },
    compare: {
      title: "看看每張照片裡改變了什麼。",
      subtitle:
        "沖洗掃描機通常會用掃描器名稱覆寫拍攝資訊，也會讓整捲照片共用相同時間。切換下方開關立即預覽整理結果。",
      beforeTab: "掃描原檔（修改前）",
      afterTab: "經 Perfs 整理（修改後）",
      fieldCamera: "底片相機",
      fieldLens: "鏡頭",
      fieldFilm: "底片與 ISO",
      fieldDate: "拍攝日期時間",
      fieldGps: "定位 / GPS",
      presets: [
        {
          key: "leica",
          label: "Leica M6 TTL · Kodak Portra 400",
          afterCamera: "Leica M6 TTL",
          afterLens: "Summicron-M 35mm f/2 ASPH (35mm f/2)",
          afterFilm: "Kodak Portra 400 · ISO 400",
          afterDate: "2026:12:15 10:00:00（每張自動 +1m）",
          afterGps: "匯出時自動清除",
        },
        {
          key: "nikon",
          label: "Nikon FM3A · Ilford HP5 Plus 400",
        },
        {
          key: "quicksnap",
          label: "Fujifilm QuickSnap Flash 400（一次性相機）",
        },
      ],
    },
    workflow: {
      title: "從收到掃描檔到歸檔，三個步驟完成。",
      step1Title: "拖放資料夾、ZIP 或雲端連結",
      step1Desc:
        "支援直接拖入本機資料夾與 .zip 壓縮檔，或貼上 Google Drive、Dropbox、Nextcloud 公開連結，自動依底片捲分組。",
      step2Title: "填寫器材與過片順序時間",
      step2Desc:
        "內建 140+ 款底片機、手動鏡與底片型號。支援多選照片單獨設定捲中換鏡，並依檔名自動遞增過片時間。",
      step3Title: "非破壞性匯出並建立 Apple 相簿",
      step3Desc:
        "將標準 ASCII EXIF 寫入全新 JPEG、TIFF、PNG、WebP 或 DNG 副本，並可選在匯出後自動建立 Apple 照片相簿匯入。",
    },
    highlights: {
      row1Title: "專為底片攝影打造。",
      row1Desc:
        "內建器材庫嚴格排除數位相機，收錄 135 單眼、旁軸、120 中片幅與一次性相機，選擇一次性相機時會自動填入固定鏡頭、光圈快門與底片型號，完全離線也順暢好用。",
      row2Title: "原檔絲毫無損，隱私留在本機。",
      row2Desc:
        "所有編輯僅輸出至全新副本，沖印店原檔維持不變。匯出時預設自動移除掃描器殘留的 GPS 座標，免帳號免登入，完全無追蹤遙測。",
    },
    install: {
      title: "一分鐘完成 macOS 初次安裝。",
      subtitle:
        "Perfs 為獨立開源公開測試版，尚未經過 Apple 公證，首次啟動時 macOS 會請您確認一次。",
      step1Title: "拖入「應用程式」資料夾",
      step1Desc:
        "開啟下載的 Universal .dmg 安裝檔，將 Perfs 拖入「應用程式」。",
      step2Title: "在隱私設定允許開啟",
      step2Desc:
        "若首次啟動顯示未經認證警告，請打開「系統設定 → 隱私權與安全性」，點擊「強制打開」即可。",
      step3Title: "後續自動保持最新",
      step3Desc:
        "完成後 Perfs 會在背景檢查已簽章的 GitHub 版本，日後更新只需點擊一次。",
      troubleshootSummary: "仍無法開啟，或看見「已損毀」提示？",
      troubleshootDesc:
        "打開「終端機」並執行以下指令一次，即可清除 macOS 隔離屬性：",
      copyBtn: "複製",
    },
    closing: {
      title: "讓每一捲底片的紀錄完整留下。",
    },
    footer: {
      license: "MIT 開源授權",
      releases: "版本發布",
      issues: "回報問題",
    },
  },
  ja: {
    seo: {
      title: "Perfs | macOS 無料フィルムスキャン EXIF 一括編集ツール",
      description:
        "フィルムカメラ本体・オールドレンズ・銘柄・撮影日時を元のスキャン画像を変更せず一括で EXIF に書き込める無料オープンソース macOS アプリ。Apple 写真への自動読み込みにも対応。",
      showcaseAlt:
        "Perfs macOS フィルムスキャン EXIF 一括編集コンタクトシート画面",
      ogImageAlt:
        "Perfs 無料 macOS フィルムスキャン EXIF 編集ツールプレビュー",
      altName: "Perfs macOS フィルムスキャン EXIF 一括整理ツール",
      navAriaLabel: "メインナビゲーション",
      homeAriaLabel: "Perfs ホーム",
      langAriaLabel: "言語",
      themeTabAriaLabel: "プレビューテーマ",
      exifTabAriaLabel: "メタデータ状態",
      presetAriaLabel: "サンプルカメラとフィルム",
      footerLocaleAriaLabel: "言語バージョン",
    },
    nav: {
      compare: "整理前・後",
      workflow: "使い方",
      install: "導入手順",
    },
    hero: {
      title: "すべてのスキャン画像に、本当のフィルムカメラを。",
      subtitle:
        "フィルムカメラ本体・オールドレンズ・銘柄・コマ順の撮影日時を、元のスキャン画像を変更せずに一括で記録できる macOS アプリ。",
      cta: "macOS 版をダウンロード",
      meta: `${displayVersion} · 無料 · Apple Silicon & Intel 対応`,
      themeDark: "暗室ダーク",
      themeLight: "ライト",
    },
    compare: {
      title: "画像内の EXIF がどう変わるか確認する。",
      subtitle:
        "現像所のスキャナーは機材情報を上書きし、すべてのコマに同じ作成日時を付けがちです。下のスイッチで変換前後を見比べられます。",
      beforeTab: "ラボスキャン（整理前）",
      afterTab: "Perfs で整理（整理後）",
      fieldCamera: "カメラ",
      fieldLens: "レンズ",
      fieldFilm: "フィルム & ISO",
      fieldDate: "撮影日時",
      fieldGps: "位置情報 / GPS",
      presets: [
        {
          key: "leica",
          label: "Leica M6 TTL · Kodak Portra 400",
          afterCamera: "Leica M6 TTL",
          afterLens: "Summicron-M 35mm f/2 ASPH (35mm f/2)",
          afterFilm: "Kodak Portra 400 · ISO 400",
          afterDate: "2026:12:15 10:00:00（コマごとに +1m）",
          afterGps: "書き出し時に自動削除",
        },
        {
          key: "nikon",
          label: "Nikon FM3A · Ilford HP5 Plus 400",
        },
        {
          key: "quicksnap",
          label: "Fujifilm 写ルンです / QuickSnap 400",
        },
      ],
    },
    workflow: {
      title: "現像データの受け取りから整理まで 3 ステップ。",
      step1Title: "フォルダ・ZIP・URL を読み込み",
      step1Desc:
        "ローカルのフォルダや .zip ファイルのドロップに加え、Google Drive・Dropbox・Nextcloud の公開リンクもロールごとに自動分類します。",
      step2Title: "機材タグとコマ順の日時を設定",
      step2Desc:
        "140 種類以上のフィルムカメラ・マニュアルレンズ・銘柄を収録。複数コマ選択でのレンズ変更や撮影時刻の自動連番にも対応します。",
      step3Title: "非破壊書き出し＆Apple 写真へ",
      step3Desc:
        "標準 ASCII EXIF を書き込んだ JPEG・TIFF・PNG・WebP・DNG のコピーを出力し、Apple 写真のアルバムへ自動読み込みできます。",
    },
    highlights: {
      row1Title: "フィルム写真だけのために設計。",
      row1Desc:
        "内蔵カタログからデジタルカメラを除外。35mm 一眼レフ、レンジファインダー、中判カメラ、レンズ付きフィルムまで対応し、固定レンズや基準 ISO も自動入力。オフラインでも完全に動作します。",
      row2Title: "元データはそのまま、完全にローカル完結。",
      row2Desc:
        "ラボから届いたオリジナル画像は一切書き換えません。EXIF は新しいコピーに保存され、スキャナー由来の GPS タグも標準で削除。アカウント登録やデータ収集は一切ありません。",
    },
    install: {
      title: "1 分で終わる macOS 初回セットアップ。",
      subtitle:
        "Perfs は公開ベータ版のオープンソースアプリであり、Apple 公証をまだ取得していません。初回起動時のみ確認が表示されます。",
      step1Title: "「アプリケーション」へ移動",
      step1Desc:
        "ダウンロードした Universal .dmg を開き、Perfs を「アプリケーション」フォルダへドラッグします。",
      step2Title: "初回のみ開くを許可",
      step2Desc:
        "未確認の開発元に関する警告が出た場合は、「システム設定 → プライバシーとセキュリティ」から「このまま開く」をクリックしてください。",
      step3Title: "以降は自動アップデート",
      step3Desc:
        "セットアップ後は署名済みの GitHub Releases をバックグラウンドで確認し、ワンクリックで最新ベータへ更新できます。",
      troubleshootSummary: "開けない場合や「破損している」と表示される場合",
      troubleshootDesc:
        "ターミナルを開き、次のコマンドを 1 回実行して隔離属性を解除してください：",
      copyBtn: "コピー",
    },
    closing: {
      title: "すべてのフィルムロールの記憶を正しく残そう。",
    },
    footer: {
      license: "MIT オープンソースライセンス",
      releases: "リリース一覧",
      issues: "問題を報告",
    },
  },
};

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getRelativeLocaleHref(assetBase, targetLocale) {
  const slug = LOCALE_META[targetLocale].slug;
  return slug ? `${assetBase}${slug}/` : assetBase;
}

function buildJsonLd(localeCode, copy) {
  const meta = LOCALE_META[localeCode];
  const json = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Perfs",
    alternateName: copy.seo.altName,
    applicationCategory: "PhotographyApplication",
    operatingSystem: "macOS",
    softwareVersion: displayVersion,
    url: meta.canonical,
    inLanguage: meta.code,
    description: copy.seo.description,
    downloadUrl: RELEASES_LATEST_URL,
    softwareHelp: REPO_URL,
    license: LICENSE_URL,
    image: `${SITE_ORIGIN}assets/og-image.png`,
    screenshot: [
      `${SITE_ORIGIN}assets/preview-dark.png`,
      `${SITE_ORIGIN}assets/preview-light.png`,
    ],
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    author: {
      "@type": "Person",
      name: "fungland",
      url: "https://github.com/fungland",
    },
  };
  return JSON.stringify(json, null, 2).replaceAll("<", "\\u003c");
}

function renderHtml(localeCode) {
  const meta = LOCALE_META[localeCode];
  const copy = CONTENT[localeCode];
  const base = meta.assetBase;
  const ogImageUrl = `${SITE_ORIGIN}assets/og-image.png`;
  const localeOrder = ["en", "zh-HK", "zh-TW", "ja"];

  const hreflangTags = [
    ...localeOrder.map(
      (code) =>
        `    <link rel="alternate" hreflang="${code}" href="${LOCALE_META[code].canonical}" />`
    ),
    `    <link rel="alternate" hreflang="x-default" href="${LOCALE_META.en.canonical}" />`,
  ].join("\n");

  const ogLocaleAlternates = localeOrder
    .filter((code) => code !== localeCode)
    .map(
      (code) =>
        `    <meta property="og:locale:alternate" content="${LOCALE_META[code].ogLocale}" />`
    )
    .join("\n");

  const selectOptions = ["zh-HK", "zh-TW", "en", "ja"]
    .map((code) => {
      const selected = code === localeCode ? " selected" : "";
      return `              <option value="${code}"${selected}>${escapeHtml(LOCALE_META[code].label)}</option>`;
    })
    .join("\n");

  const presetOptions = copy.compare.presets
    .map(
      (preset) =>
        `                <option value="${preset.key}">${escapeHtml(preset.label)}</option>`
    )
    .join("\n");

  const footerLocaleLinks = localeOrder
    .map((code) => {
      const href = getRelativeLocaleHref(base, code);
      const isCurrent = code === localeCode;
      const currentAttrs = isCurrent ? ' class="is-current" aria-current="page"' : "";
      return `          <a data-locale-link="${code}" href="${href}" hreflang="${code}"${currentAttrs}>${escapeHtml(LOCALE_META[code].shortLabel)}</a>`;
    })
    .join("\n");

  const defaultPreset = copy.compare.presets[0];

  return `<!DOCTYPE html>
<html lang="${meta.code}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#ffffff" />
    <title>${escapeHtml(copy.seo.title)}</title>
    <meta name="description" content="${escapeHtml(copy.seo.description)}" />
    <link rel="canonical" href="${meta.canonical}" />
${hreflangTags}
    <link rel="alternate" type="text/markdown" href="${SITE_ORIGIN}llms.md" title="Perfs LLM Documentation" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Perfs" />
    <meta property="og:url" content="${meta.canonical}" />
    <meta property="og:title" content="${escapeHtml(copy.seo.title)}" />
    <meta property="og:description" content="${escapeHtml(copy.seo.description)}" />
    <meta property="og:locale" content="${meta.ogLocale}" />
${ogLocaleAlternates}
    <meta property="og:image" content="${ogImageUrl}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHtml(copy.seo.ogImageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(copy.seo.title)}" />
    <meta name="twitter:description" content="${escapeHtml(copy.seo.description)}" />
    <meta name="twitter:image" content="${ogImageUrl}" />
    <meta name="twitter:image:alt" content="${escapeHtml(copy.seo.ogImageAlt)}" />
    <link rel="icon" type="image/png" href="${base}assets/app-icon.png" />
    <link rel="apple-touch-icon" href="${base}assets/app-icon.png" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="${base}styles.css" />
    <script type="application/ld+json">
${buildJsonLd(localeCode, copy)}
    </script>
  </head>
  <body data-page-locale="${meta.code}" data-asset-base="${base}">
    <header class="site-header" id="site-header">
      <div class="header-inner">
        <a class="brand" href="#top" aria-label="${escapeHtml(copy.seo.homeAriaLabel)}">
          <svg
            class="brand-mark"
            width="24"
            height="24"
            viewBox="0 0 64 64"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="perfsBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#593800" />
                <stop offset="100%" stop-color="#362100" />
              </linearGradient>
            </defs>
            <rect x="2" y="2" width="60" height="60" rx="14" fill="url(#perfsBg)" />
            <rect
              x="2.75"
              y="2.75"
              width="58.5"
              height="58.5"
              rx="13.25"
              fill="none"
              stroke="rgba(255, 210, 130, 0.2)"
              stroke-width="1.5"
            />
            <rect x="13" y="26" width="16" height="24" rx="4" fill="#FFFFFF" />
          </svg>
          <span class="brand-name">Perfs</span>
        </a>

        <nav class="header-nav" aria-label="${escapeHtml(copy.seo.navAriaLabel)}">
          <a class="nav-link nav-hide-mobile" href="#compare" data-i18n="nav.compare">${escapeHtml(copy.nav.compare)}</a>
          <a class="nav-link nav-hide-mobile" href="#workflow" data-i18n="nav.workflow">${escapeHtml(copy.nav.workflow)}</a>
          <a class="nav-link nav-hide-mobile" href="#install" data-i18n="nav.install">${escapeHtml(copy.nav.install)}</a>
          <a
            class="nav-link"
            href="${REPO_URL}"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>

          <div class="lang-control">
            <svg
              class="lang-icon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
              <path d="M2 12h20" />
            </svg>
            <select id="lang-select" aria-label="${escapeHtml(copy.seo.langAriaLabel)}">
${selectOptions}
            </select>
          </div>
        </nav>
      </div>
    </header>

    <main id="top">
      <section class="hero-section">
        <div class="container hero-copy">
          <h1 class="hero-title" data-i18n="hero.title">
            ${escapeHtml(copy.hero.title)}
          </h1>
          <p class="hero-subtitle" data-i18n="hero.subtitle">
            ${escapeHtml(copy.hero.subtitle)}
          </p>
          <div class="hero-action">
            <a
              class="cta-primary"
              data-download-btn
              href="${RELEASES_LATEST_URL}"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span data-i18n="hero.cta">${escapeHtml(copy.hero.cta)}</span>
            </a>
            <p class="hero-meta" data-release-meta>
              ${escapeHtml(copy.hero.meta)}
            </p>
          </div>
        </div>

        <div class="container showcase-wrap">
          <div class="showcase-frame" id="showcase-frame">
            <img
              id="showcase-img"
              src="${base}assets/preview-dark.png"
              alt="${escapeHtml(copy.seo.showcaseAlt)}"
              width="1280"
              height="800"
              fetchpriority="high"
              decoding="async"
            />
          </div>

          <div class="showcase-controls">
            <div
              class="segmented-control"
              role="tablist"
              aria-label="${escapeHtml(copy.seo.themeTabAriaLabel)}"
            >
              <button
                type="button"
                role="tab"
                aria-selected="true"
                class="segmented-btn is-active"
                data-preview-theme="dark"
                data-i18n="hero.themeDark"
              >
                ${escapeHtml(copy.hero.themeDark)}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected="false"
                class="segmented-btn"
                data-preview-theme="light"
                data-i18n="hero.themeLight"
              >
                ${escapeHtml(copy.hero.themeLight)}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="section surface-subtle" id="compare">
        <div class="container">
          <div class="section-header-split">
            <div>
              <h2 class="section-title" data-i18n="compare.title">
                ${escapeHtml(copy.compare.title)}
              </h2>
              <p class="section-lead" data-i18n="compare.subtitle">
                ${escapeHtml(copy.compare.subtitle)}
              </p>
            </div>

            <div class="compare-toolbar">
              <div
                class="segmented-control"
                role="tablist"
                aria-label="${escapeHtml(copy.seo.exifTabAriaLabel)}"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected="false"
                  class="segmented-btn"
                  data-exif-state="before"
                  data-i18n="compare.beforeTab"
                >
                  ${escapeHtml(copy.compare.beforeTab)}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected="true"
                  class="segmented-btn is-active"
                  data-exif-state="after"
                  data-i18n="compare.afterTab"
                >
                  ${escapeHtml(copy.compare.afterTab)}
                </button>
              </div>

              <select
                id="compare-preset-select"
                class="preset-select"
                aria-label="${escapeHtml(copy.seo.presetAriaLabel)}"
              >
${presetOptions}
              </select>
            </div>
          </div>

          <div class="compare-stage reveal-block" id="compare-stage">
            <div class="frame-stage">
              <div class="frame-reticle is-tagged" id="compare-reticle">
                <span class="corner tl" aria-hidden="true"></span>
                <span class="corner tr" aria-hidden="true"></span>
                <span class="corner bl" aria-hidden="true"></span>
                <span class="corner br" aria-hidden="true"></span>
                <div class="frame-artwork" aria-hidden="true">
                  <svg viewBox="0 0 480 320" width="480" height="320">
                    <defs>
                      <linearGradient id="filmSunset" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#9a3412" />
                        <stop offset="55%" stop-color="#d97706" />
                        <stop offset="100%" stop-color="#78350f" />
                      </linearGradient>
                    </defs>
                    <rect width="480" height="320" fill="#181512" />
                    <rect x="20" y="20" width="440" height="280" rx="8" fill="url(#filmSunset)" />
                    <circle cx="354" cy="96" r="34" fill="#fde68a" fill-opacity="0.9" />
                    <path
                      d="M20 252 L134 156 L248 230 L348 168 L460 252 L460 300 L20 300 Z"
                      fill="rgba(17, 17, 19, 0.48)"
                    />
                  </svg>
                </div>
              </div>
              <div class="frame-caption-row">
                <span class="frame-num">01 · R01_0001.JPG</span>
                <span class="frame-time is-tagged" id="compare-frame-time">2026-12-15 10:00</span>
              </div>
            </div>

            <dl class="exif-list" id="exif-readout-list">
              <div class="exif-row">
                <dt data-i18n="compare.fieldCamera">${escapeHtml(copy.compare.fieldCamera)}</dt>
                <dd id="exif-camera">${escapeHtml(defaultPreset.afterCamera)}</dd>
              </div>
              <div class="exif-row">
                <dt data-i18n="compare.fieldLens">${escapeHtml(copy.compare.fieldLens)}</dt>
                <dd id="exif-lens">${escapeHtml(defaultPreset.afterLens)}</dd>
              </div>
              <div class="exif-row">
                <dt data-i18n="compare.fieldFilm">${escapeHtml(copy.compare.fieldFilm)}</dt>
                <dd id="exif-film" class="is-after-accent">${escapeHtml(defaultPreset.afterFilm)}</dd>
              </div>
              <div class="exif-row">
                <dt data-i18n="compare.fieldDate">${escapeHtml(copy.compare.fieldDate)}</dt>
                <dd id="exif-date">${escapeHtml(defaultPreset.afterDate)}</dd>
              </div>
              <div class="exif-row">
                <dt data-i18n="compare.fieldGps">${escapeHtml(copy.compare.fieldGps)}</dt>
                <dd id="exif-gps">${escapeHtml(defaultPreset.afterGps)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section class="section" id="workflow">
        <div class="container">
          <h2 class="section-title" data-i18n="workflow.title">
            ${escapeHtml(copy.workflow.title)}
          </h2>

          <div class="workflow-grid reveal-block">
            <article class="workflow-step">
              <div class="step-head">
                <span class="step-index">1</span>
                <svg
                  class="step-icon"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
                </svg>
              </div>
              <h3 data-i18n="workflow.step1Title">${escapeHtml(copy.workflow.step1Title)}</h3>
              <p data-i18n="workflow.step1Desc">
                ${escapeHtml(copy.workflow.step1Desc)}
              </p>
            </article>

            <article class="workflow-step">
              <div class="step-head">
                <span class="step-index">2</span>
                <svg
                  class="step-icon"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </div>
              <h3 data-i18n="workflow.step2Title">${escapeHtml(copy.workflow.step2Title)}</h3>
              <p data-i18n="workflow.step2Desc">
                ${escapeHtml(copy.workflow.step2Desc)}
              </p>
            </article>

            <article class="workflow-step">
              <div class="step-head">
                <span class="step-index">3</span>
                <svg
                  class="step-icon"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                  <circle cx="9" cy="9" r="2" />
                  <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                </svg>
              </div>
              <h3 data-i18n="workflow.step3Title">${escapeHtml(copy.workflow.step3Title)}</h3>
              <p data-i18n="workflow.step3Desc">
                ${escapeHtml(copy.workflow.step3Desc)}
              </p>
            </article>
          </div>
        </div>
      </section>

      <section class="section hairline-top" id="highlights">
        <div class="container editorial-rows">
          <div class="editorial-row reveal-block">
            <h2 class="editorial-heading" data-i18n="highlights.row1Title">
              ${escapeHtml(copy.highlights.row1Title)}
            </h2>
            <p class="editorial-copy" data-i18n="highlights.row1Desc">
              ${escapeHtml(copy.highlights.row1Desc)}
            </p>
          </div>

          <div class="editorial-row reveal-block">
            <h2 class="editorial-heading" data-i18n="highlights.row2Title">
              ${escapeHtml(copy.highlights.row2Title)}
            </h2>
            <p class="editorial-copy" data-i18n="highlights.row2Desc">
              ${escapeHtml(copy.highlights.row2Desc)}
            </p>
          </div>
        </div>
      </section>

      <section class="section surface-subtle" id="install">
        <div class="container install-wrap">
          <div class="install-intro">
            <h2 class="section-title" data-i18n="install.title">
              ${escapeHtml(copy.install.title)}
            </h2>
            <p class="section-lead" data-i18n="install.subtitle">
              ${escapeHtml(copy.install.subtitle)}
            </p>
          </div>

          <ol class="install-steps reveal-block">
            <li>
              <strong data-i18n="install.step1Title">${escapeHtml(copy.install.step1Title)}</strong>
              <span data-i18n="install.step1Desc">
                ${escapeHtml(copy.install.step1Desc)}
              </span>
            </li>
            <li>
              <strong data-i18n="install.step2Title">${escapeHtml(copy.install.step2Title)}</strong>
              <span data-i18n="install.step2Desc">
                ${escapeHtml(copy.install.step2Desc)}
              </span>
            </li>
            <li>
              <strong data-i18n="install.step3Title">${escapeHtml(copy.install.step3Title)}</strong>
              <span data-i18n="install.step3Desc">
                ${escapeHtml(copy.install.step3Desc)}
              </span>
            </li>
          </ol>

          <details class="install-help">
            <summary data-i18n="install.troubleshootSummary">
              ${escapeHtml(copy.install.troubleshootSummary)}
            </summary>
            <div class="install-help-body">
              <p data-i18n="install.troubleshootDesc">
                ${escapeHtml(copy.install.troubleshootDesc)}
              </p>
              <div class="command-bar">
                <code id="xattr-cmd">xattr -cr /Applications/Perfs.app</code>
                <button
                  type="button"
                  id="copy-xattr-btn"
                  class="copy-btn"
                  data-i18n="install.copyBtn"
                >
                  ${escapeHtml(copy.install.copyBtn)}
                </button>
              </div>
            </div>
          </details>
        </div>
      </section>

      <section class="section closing-section">
        <div class="container closing-inner">
          <h2 class="section-title" data-i18n="closing.title">
            ${escapeHtml(copy.closing.title)}
          </h2>
          <a
            class="cta-primary"
            data-download-btn
            href="${RELEASES_LATEST_URL}"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span data-i18n="hero.cta">${escapeHtml(copy.hero.cta)}</span>
          </a>
          <p class="hero-meta" data-release-meta>
            ${escapeHtml(copy.hero.meta)}
          </p>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="container footer-inner">
        <span class="footer-brand">
          Perfs · <span data-i18n="footer.license">${escapeHtml(copy.footer.license)}</span>
        </span>
        <nav class="footer-locales" aria-label="${escapeHtml(copy.seo.footerLocaleAriaLabel)}">
${footerLocaleLinks}
        </nav>
        <div class="footer-links">
          <a
            href="${REPO_URL}"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <a
            href="${RELEASES_URL}"
            target="_blank"
            rel="noopener noreferrer"
            data-i18n="footer.releases"
          >
            ${escapeHtml(copy.footer.releases)}
          </a>
          <a
            href="${ISSUES_URL}"
            target="_blank"
            rel="noopener noreferrer"
            data-i18n="footer.issues"
          >
            ${escapeHtml(copy.footer.issues)}
          </a>
        </div>
      </div>
    </footer>

    <script src="${base}app.js" defer></script>
  </body>
</html>
`;
}

function renderRobotsTxt() {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}sitemap.xml\n`;
}

function renderSitemapXml() {
  const localeOrder = ["en", "zh-HK", "zh-TW", "ja"];
  const alternateBlock = [
    ...localeOrder.map(
      (code) =>
        `    <xhtml:link rel="alternate" hreflang="${code}" href="${LOCALE_META[code].canonical}" />`
    ),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${LOCALE_META.en.canonical}" />`,
  ].join("\n");

  const urls = localeOrder
    .map(
      (code) => `  <url>
    <loc>${LOCALE_META[code].canonical}</loc>
    <lastmod>${todayIso}</lastmod>
${alternateBlock}
  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml"
>
${urls}
</urlset>
`;
}

function renderLlmsMarkdown() {
  return `# Perfs

> Free, open-source macOS batch EXIF metadata editor designed exclusively for analog film photography scans (Noritsu, Fujifilm Frontier, Pakon, and camera scanning).

Perfs lets film photographers batch-assign real film cameras, manual lenses, film stocks, and chronological frame timestamps to scanned rolls on macOS without overwriting original lab files or sending any data off-device.

## Quick Facts

- **Current Version:** ${displayVersion}
- **Platform:** macOS Universal (Apple Silicon & Intel)
- **Price:** Free
- **License:** MIT Open-Source License
- **Privacy:** 100% local processing via Rust (\`little_exif\`), offline-ready, zero accounts, zero telemetry

## Landing Pages

- [English (Default)](${LOCALE_META.en.canonical}): Main macOS download and product overview
- [繁體中文（香港）](${LOCALE_META["zh-HK"].canonical}): Hong Kong Traditional Chinese edition
- [繁體中文（台灣）](${LOCALE_META["zh-TW"].canonical}): Taiwan Traditional Chinese edition
- [日本語](${LOCALE_META.ja.canonical}): Japanese edition

## Core Features

- **Roll-Based Import & Cloud Links:** Drag and drop local scan folders or \`.zip\` archives, open via Finder ("Open With" or Dock icon), or paste public share links from Google Drive, Dropbox, Nextcloud, or direct \`.zip\` URLs (no API key or sign-in required) with automatic subfolder-to-roll splitting.
- **Strictly Analog Gear & Film Catalog:** Offline-ready bundled catalog with 140 film cameras (35mm, Half-Frame, 120 medium format, and Disposable cameras), 66 manual/analog lenses, and 54 film stocks with digital bodies filtered out. Selecting a disposable camera auto-fills its fixed lens, focal length, aperture, shutter speed, film stock, and ISO.
- **Per-Frame Overrides & Chronological Sequencing:** Multi-select frames in the darkroom contact sheet (\`Shift + Click\` / \`Cmd + Click\`) for mid-roll lens changes, auto-increment frame timestamps (\`+10s\`, \`+30s\`, \`+1m\`, \`+2m\`, \`+5m\`) in natural filename order, and detect/fix colliding timestamps with one-click Auto-Stagger.
- **Non-Destructive Export & Apple Photos Auto-Import:** Writes standard ASCII EXIF tags into new copies (\`JPEG\`, \`TIFF\`, \`PNG\`, \`WebP\`, \`DNG\`), preserves or replaces scanner \`Make\` / \`Model\` tags, strips scanner GPS tags by default, and optionally creates dedicated Apple Photos albums on macOS using customizable templates (\`{roll}\`, \`{date}\`, \`{film}\`, \`{camera}\`, \`{lab}\`).
- **Multi-Language Interface:** Localized in English, 繁體中文（香港）, 繁體中文（台灣）, and 日本語 while always writing universal ASCII EXIF metadata.

## Written EXIF Tags

- \`Make\` / \`Model\`: Written in Replace Scanner mode (or logged in \`ImageDescription\` / \`UserComment\` in Keep Scanner mode)
- \`LensMake\` / \`LensModel\`: Roll-wide default and per-frame mid-roll override
- \`FocalLength\` / \`FNumber\` / \`ExposureTime\` / \`ISO\`: Optical specs and box/override ISO
- \`ImageDescription\` / \`UserComment\`: Clean ASCII film stock and roll/lab notes (e.g. \`Film: Kodak Portra 400 · Pushed +1\`)
- \`DateTimeOriginal\` / \`CreateDate\` / \`ModifyDate\`: Sequential or custom per-frame timestamps
- \`Software\`: Written as \`Perfs\` in Replace Scanner mode
- \`GPS*\` / \`GPSInfo\`: Stripped by default on export

## macOS Installation

1. Download the latest Universal \`.dmg\` from [GitHub Releases](${RELEASES_LATEST_URL}) and drag \`Perfs.app\` to \`/Applications\`.
2. Because the Public Beta is currently unsigned/unnotarized, approve the first launch in \`System Settings -> Privacy & Security -> Open Anyway\`.
3. If macOS still warns that the app is blocked or damaged, clear the quarantine attribute once in Terminal: \`xattr -cr /Applications/Perfs.app\`.

## Links & Documentation

- [GitHub Repository](${REPO_URL})
- [Latest Release Downloads](${RELEASES_LATEST_URL})
- [All Releases](${RELEASES_URL})
- [Issue Tracker](${ISSUES_URL})
- [MIT License](${LICENSE_URL})
- [English README](${REPO_URL}/blob/main/README.md)
- [繁體中文（香港）README](${REPO_URL}/blob/main/README.zh-HK.md)
- [繁體中文（台灣）README](${REPO_URL}/blob/main/README.zh-TW.md)
- [日本語 README](${REPO_URL}/blob/main/README.ja.md)
`;
}

for (const localeCode of Object.keys(LOCALE_META)) {
  const meta = LOCALE_META[localeCode];
  const outDir = meta.slug ? path.join(DOCS_DIR, meta.slug) : DOCS_DIR;
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "index.html");
  fs.writeFileSync(outPath, renderHtml(localeCode), "utf8");
  console.log(`Generated ${path.relative(ROOT_DIR, outPath)}`);
}

fs.writeFileSync(path.join(DOCS_DIR, "robots.txt"), renderRobotsTxt(), "utf8");
console.log("Generated docs/robots.txt");

fs.writeFileSync(path.join(DOCS_DIR, "sitemap.xml"), renderSitemapXml(), "utf8");
console.log("Generated docs/sitemap.xml");

const llmsMarkdown = renderLlmsMarkdown();
fs.writeFileSync(path.join(DOCS_DIR, "llms.md"), llmsMarkdown, "utf8");
console.log("Generated docs/llms.md");

fs.writeFileSync(path.join(DOCS_DIR, "llms.txt"), llmsMarkdown, "utf8");
console.log("Generated docs/llms.txt");
