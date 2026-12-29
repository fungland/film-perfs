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

// Release checklist: update `version` in package.json, src-tauri/tauri.conf.json,
// src-tauri/Cargo.toml, README*.md, CHANGELOG.md, src/data/whatsNew.ts, and docs/app.js
// FALLBACK_VERSION, then run `npm run build:landing` to regenerate all docs/ HTML & llms files.
const tauriConf = JSON.parse(fs.readFileSync(TAURI_CONF_PATH, "utf8"));
const rawVersion = String(tauriConf.version || "1.0.0-beta.15").trim();
const displayVersion = rawVersion.startsWith("v") ? rawVersion : `v${rawVersion}`;
const MAC_DOWNLOAD_URL = `${RELEASES_URL}/download/${displayVersion}/Perfs_${rawVersion}_universal.dmg`;
const WIN_DOWNLOAD_URL = `${RELEASES_URL}/download/${displayVersion}/Perfs_${rawVersion}_x64-setup.exe`;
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
      title: "Perfs | Free Film Scan EXIF Editor for macOS & Windows",
      description:
        "Batch-tag real film cameras, manual lenses, film stocks, and frame timestamps into lab scans on macOS and Windows without touching original files. Free and open source.",
      showcaseAlt:
        "Perfs film scan EXIF batch editor contact sheet workspace",
      ogImageAlt: "Perfs free macOS and Windows film scan EXIF batch editor preview",
      altName: "Perfs Film Scan EXIF Editor",
      navAriaLabel: "Primary navigation",
      homeAriaLabel: "Perfs home",
      langAriaLabel: "Language",
      themeTabAriaLabel: "Workspace theme preview",
      exifTabAriaLabel: "Metadata state",
      presetAriaLabel: "Sample camera and film",
      installOsTabAriaLabel: "Operating system setup instructions",
      footerLocaleAriaLabel: "Languages",
    },
    nav: {
      compare: "Before & After",
      workflow: "How It Works",
      install: "Install",
      guides: "Guides",
    },
    hero: {
      title: "Your film camera belongs in every scan.",
      subtitle:
        "Batch-tag analog camera, lens, film stock, and chronological frame times on macOS and Windows without touching your original lab scans.",
      ctaMac: "Download for macOS (.dmg)",
      ctaWin: "Download for Windows (.exe)",
      altMac: "Also available for macOS (.dmg)",
      altWin: "Also available for Windows (.exe)",
      meta: `${displayVersion} · Free · macOS & Windows`,
      themeDark: "Darkroom",
      themeLight: "Light",
    },
    compare: {
      title: "Compare EXIF before and after.",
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
          afterGps: "Central, Hong Kong · 22.2819° N, 114.1585° E · 315° NW",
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
      title: "From lab delivery to organized archive in four steps.",
      step1Title: "Drop folders, ZIPs, or cloud links",
      step1Desc:
        "Import local roll folders, compressed ZIP downloads, or paste public Google Drive, Dropbox, and Nextcloud links with automatic roll splitting.",
      step2Title: "Tag gear, rotate frames, and read date OCR",
      step2Desc:
        "Pick from 140+ analog cameras, manual lenses, and film stocks. Rotate frames losslessly (Cmd/Ctrl + ] / [), preview negatives safely, read quartz date stamps offline via OCR, and auto-stagger timestamps.",
      step3Title: "Pin locations on a map or with optional AI",
      step3Desc:
        "Search places with OpenStreetMap Nominatim, drag the pin and compass heading wedge, batch-apply with the range slider, or use BYOK AI (including Cloudflare Workers AI / AI Gateway) with automatic Nominatim calibration.",
      step4Title: "Export clean copies, XMP, or Apple Photos",
      step4Desc:
        "Write ASCII EXIF and lossless Orientation into JPEG, TIFF, PNG, WebP, or DNG copies—with direct handoff and .xmp sidecars for Lightroom Classic, Lightroom, Darktable, and Apple Photos (macOS).",
    },
    highlights: {
      row1Title: "Built strictly for film photography.",
      row1Desc:
        "Digital bodies are filtered out of the built-in catalog. Choose 35mm SLRs, rangefinders, medium format bodies, or disposable cameras with automatic lens, aperture, shutter, and ISO fill. Opt in to preview-only negative inversion, rotate scans losslessly without touching originals, and copy/paste metadata cleanly across frames.",
      row2Title: "Offline date OCR and flexible location tools.",
      row2Desc:
        "Detect orange-red quartz date stamps offline using native macOS Vision or Windows OCR. Tag spots manually on OpenStreetMap (or optional CARTO with your own key), or opt in to BYOK AI (Gemini, Vertex, OpenAI, OpenRouter, Cloudflare Workers AI / AI Gateway, or local Ollama)—sending a 1280px stripped preview (local face blurring on macOS), toggleable OCR hints, and place-name calibration via Nominatim.",
      row3Title: "Non-destructive, local photo processing.",
      row3Desc:
        "Original lab scans are never overwritten and unwanted scanner GPS tags are stripped by default. Photo processing runs 100% locally with zero accounts or telemetry; optional API keys are stored in your OS Keychain or Credential Manager and sent only to the provider you choose. Background catalog sync and signed auto-updates can be turned off anytime in Settings.",
    },
    install: {
      title: "First-launch setup in under a minute.",
      subtitle:
        "Perfs is an independent open-source Public Beta without paid notarization or EV signing certificates yet. Both macOS and Windows ask once on your first launch.",
      tabMac: "macOS",
      tabWin: "Windows 10/11",
      macStep1Title: "Move Perfs to Applications",
      macStep1Desc:
        "Open the downloaded Universal .dmg file and drag Perfs into your Applications folder.",
      macStep2Title: "Allow first open in Privacy & Security",
      macStep2Desc:
        "On the Gatekeeper prompt click Done (do not click Move to Bin), then open System Settings, Privacy & Security, and click Open Anyway.",
      macStep3Title: "Keep up to date automatically",
      macStep3Desc:
        "After installation, Perfs checks signed GitHub Releases in the background so future beta updates take a single click.",
      troubleshootSummary: 'Still blocked or seeing a "damaged" warning?',
      troubleshootDesc:
        "Open Terminal and run this command once to clear the macOS quarantine attribute:",
      copyBtn: "Copy",
      winStep1Title: "Run the Windows 64-bit installer",
      winStep1Desc:
        "Launch the downloaded .exe installer. WebView2 Runtime is built into Windows 11 and installed automatically on Windows 10 if needed.",
      winStep2Title: "Approve SmartScreen on first run",
      winStep2Desc:
        'If Windows Defender SmartScreen displays "Windows protected your PC", click More info and then click Run anyway.',
      winStep3Title: "Drop folders or scans anytime",
      winStep3Desc:
        "Drag scan folders onto the app window or Perfs.exe, and let Perfs check signed GitHub Releases for future updates.",
      winPlatformNote:
        "Note: Exported roll folders open in File Explorer. Apple Photos album auto-import is macOS-only.",
    },
    closing: {
      title: "Keep every roll's story intact.",
    },
    footer: {
      license: "Open-source MIT License",
      guides: "Guides",
      releases: "Releases",
      issues: "Report an Issue",
    },
  },
  "zh-HK": {
    seo: {
      title: "Perfs | 免費 macOS & Windows 菲林掃描 EXIF 批次寫入工具",
      description:
        "專為 macOS 同 Windows 而設嘅免費開源菲林掃描 EXIF 工具，批次寫入菲林相機、手動鏡頭、菲林型號同過片時間，完全唔改動沖曬原檔。",
      showcaseAlt: "Perfs 菲林掃描 EXIF 批次編輯工作區介面",
      ogImageAlt: "Perfs 免費 macOS 及 Windows 菲林掃描 EXIF 工具預覽",
      altName: "Perfs 菲林掃描 EXIF 批次工具",
      navAriaLabel: "主要導覽",
      homeAriaLabel: "Perfs 主頁",
      langAriaLabel: "語言",
      themeTabAriaLabel: "介面主題預覽",
      exifTabAriaLabel: "中繼資料狀態",
      presetAriaLabel: "樣本相機與菲林",
      installOsTabAriaLabel: "作業系統安裝說明",
      footerLocaleAriaLabel: "語言版本",
    },
    nav: {
      compare: "前後對比",
      workflow: "使用步驟",
      install: "安裝指南",
      guides: "教學指南",
    },
    hero: {
      title: "為每格菲林保留機鏡記錄。",
      subtitle:
        "喺 macOS 同 Windows 批次寫入菲林相機、手動鏡頭、菲林型號與過片時間，完全唔會改動沖曬舖原檔。",
      ctaMac: "下載 macOS 版（.dmg）",
      ctaWin: "下載 Windows 版（.exe）",
      altMac: "亦支援 macOS（.dmg）下載",
      altWin: "亦支援 Windows 10/11（.exe）下載",
      meta: `${displayVersion} · 免費 · macOS & Windows`,
      themeDark: "黑房深色",
      themeLight: "淺色",
    },
    compare: {
      title: "相片 EXIF 整理前後對比。",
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
          afterGps: "香港中環 · 22.2819° N, 114.1585° E · 315° NW",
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
      title: "由收相到入相簿，四個步驟輕鬆搞掂。",
      step1Title: "拖放資料夾、ZIP 或雲端連結",
      step1Desc:
        "支援直接拖入本機資料夾與 .zip 壓縮檔，或者貼上 Google Drive、Dropbox、Nextcloud 公開連結，自動按筒分拆。",
      step2Title: "填寫器材、無損旋轉與日期印 OCR",
      step2Desc:
        "內建 140+ 款菲林機、手動鏡及菲林型號。支援無損 EXIF 旋轉（Cmd/Ctrl + ] / [）、選擇性負片反轉預覽、離線 OCR 讀日期印及自動遞增過片時間。",
      step3Title: "地圖定位或可選 AI 推測校準",
      step3Desc:
        "以 OpenStreetMap 搜尋地名、拖曳大頭針與朝向扇形批次套用；亦支援 BYOK AI（含 Cloudflare Workers AI / AI Gateway）配合 Nominatim 自動地標座標校準。",
      step4Title: "直接匯出至 Lightroom / Darktable",
      step4Desc:
        "寫入標準 ASCII EXIF 與無損定向至全新副本，可選產生 .xmp 並交接至 Lightroom Classic、Lightroom、Darktable 或 Apple 相簿（macOS）。",
    },
    highlights: {
      row1Title: "純粹為菲林攝影而設。",
      row1Desc:
        "內建器材庫嚴格排除數碼相機，涵蓋 135 單反、旁軸、120 中片幅以至即棄相機，自動填妥固定鏡頭、光圈快門同 ISO。支援僅供預覽嘅負片反轉、無損旋轉及右鍵複製貼上指定欄位。",
      row2Title: "離線日期印 OCR 與彈性定位工具。",
      row2Desc:
        "採用系統原生 macOS Vision / Windows OCR 離線辨識橘紅日期印。支援 OpenStreetMap（可選 CARTO）或 BYOK AI（Gemini、Vertex、OpenAI、OpenRouter、Cloudflare Workers AI / AI Gateway、本機 Ollama），送出 1280px 去 EXIF 預覽圖（macOS 本機模糊人臉）、可剔除 OCR 提示並自動以 Nominatim 校準地標座標。",
      row3Title: "非破壞性，相片處理 100% 本機。",
      row3Desc:
        "沖曬原檔維持不變，掃描器殘留 GPS 預設自動清除。相片處理完全喺本機完成，免帳號、無追蹤統計；可選金鑰加密存於系統鑰匙圈／認證管理員，只會送往你選定嘅供應商。啟動器材同步及已簽署背景自動更新均可於設定隨時關閉。",
    },
    install: {
      title: "一分鐘完成首次安全安裝。",
      subtitle:
        "Perfs 為獨立開源公開測試版，暫未購買付費公證或商業 EV 簽章憑證，macOS 同 Windows 首次開啟時會詢問確認一次。",
      tabMac: "macOS",
      tabWin: "Windows 10/11",
      macStep1Title: "拖入「應用程式」資料夾",
      macStep1Desc:
        "打開下載嘅 Universal .dmg 安裝檔，將 Perfs 圖示拖入「應用程式」。",
      macStep2Title: "喺私隱設定允許打開",
      macStep2Desc:
        "見到提示請撳「完成」（切勿撳「移至垃圾桶」），再打開「系統設定 → 私隱與保安」並撳「仍要打開」。",
      macStep3Title: "之後自動檢查更新",
      macStep3Desc:
        "完成設定後，Perfs 會喺背景檢查已簽署嘅 GitHub 版本，日後更新只需撳一下。",
      troubleshootSummary: "仍然開唔到，或者見到「已損毀」提示？",
      troubleshootDesc:
        "打開「終端機」並執行以下指令一次，即可清除 macOS 隔離標記：",
      copyBtn: "複製",
      winStep1Title: "執行 Windows 64-bit 安裝檔",
      winStep1Desc:
        "打開下載嘅 .exe 安裝程式。Windows 11 已內建 WebView2 Runtime；Windows 10 如缺少時會自動安裝。",
      winStep2Title: "通過 SmartScreen 提示",
      winStep2Desc:
        "如果 Windows Defender SmartScreen 顯示「Windows 已保護您的電腦」，請撳「更多資訊」，再撳「仍要執行」。",
      winStep3Title: "拖放資料夾或自動更新",
      winStep3Desc:
        "安裝後可直接將資料夾或相片拖曳至視窗或 Perfs.exe 載入，之後亦會喺背景檢查已簽署嘅 GitHub 更新。",
      winPlatformNote:
        "備註：匯出後可喺檔案總管打開資料夾；Apple 相片（Photos）自動建立相簿屬於 macOS 限定功能。",
    },
    closing: {
      title: "留住每一筒菲林嘅真實記憶。",
    },
    footer: {
      license: "MIT 開源授權",
      guides: "教學指南",
      releases: "版本發佈",
      issues: "回報問題",
    },
  },
  "zh-TW": {
    seo: {
      title: "Perfs | 免費 macOS & Windows 底片掃描 EXIF 批次寫入工具",
      description:
        "專為 macOS 與 Windows 打造的免費開源底片掃描 EXIF 工具，批次寫入底片相機、手動鏡頭、底片型號與過片時間，完全不更動沖印店原始檔。",
      showcaseAlt: "Perfs 底片掃描 EXIF 批次編輯工作區介面",
      ogImageAlt: "Perfs 免費 macOS 與 Windows 底片掃描 EXIF 工具預覽",
      altName: "Perfs 底片掃描 EXIF 批次工具",
      navAriaLabel: "主要導覽",
      homeAriaLabel: "Perfs 首頁",
      langAriaLabel: "語言",
      themeTabAriaLabel: "介面主題預覽",
      exifTabAriaLabel: "中繼資料狀態",
      presetAriaLabel: "範例相機與底片",
      installOsTabAriaLabel: "作業系統安裝說明",
      footerLocaleAriaLabel: "語言版本",
    },
    nav: {
      compare: "前後對比",
      workflow: "使用步驟",
      install: "安裝指南",
      guides: "教學指南",
    },
    hero: {
      title: "為每張底片保留機鏡紀錄。",
      subtitle:
        "在 macOS 與 Windows 批次寫入底片相機、手動鏡頭、底片型號與過片時間，完全不更動沖印店原始檔案。",
      ctaMac: "下載 macOS 版（.dmg）",
      ctaWin: "下載 Windows 版（.exe）",
      altMac: "亦提供 macOS（.dmg）下載",
      altWin: "亦提供 Windows 10/11（.exe）下載",
      meta: `${displayVersion} · 免費 · macOS & Windows`,
      themeDark: "暗房深色",
      themeLight: "淺色",
    },
    compare: {
      title: "照片 EXIF 整理前後對比。",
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
          afterGps: "香港中環 · 22.2819° N, 114.1585° E · 315° NW",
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
      title: "從收到掃描檔到歸檔，四個步驟完成。",
      step1Title: "拖放資料夾、ZIP 或雲端連結",
      step1Desc:
        "支援直接拖入本機資料夾與 .zip 壓縮檔，或貼上 Google Drive、Dropbox、Nextcloud 公開連結，自動依底片捲分組。",
      step2Title: "填寫器材、無損旋轉與日期印 OCR",
      step2Desc:
        "內建 140+ 款底片機、手動鏡與底片型號。支援無損 EXIF 旋轉（Cmd/Ctrl + ] / [）、選擇性負片反轉預覽、離線 OCR 讀日期印及自動遞增過片時間。",
      step3Title: "地圖定位或選用 AI 推測校準",
      step3Desc:
        "透過 OpenStreetMap 搜尋地名、拖曳標記與朝向扇形批次套用；亦支援 BYOK AI（含 Cloudflare Workers AI / AI Gateway）搭配 Nominatim 自動地標座標校準。",
      step4Title: "直接匯出至 Lightroom / Darktable",
      step4Desc:
        "寫入標準 ASCII EXIF 與無損方向至全新副本，可選產生 .xmp 並交接至 Lightroom Classic、Lightroom、Darktable 或 Apple 相簿（macOS）。",
    },
    highlights: {
      row1Title: "專為底片攝影打造。",
      row1Desc:
        "內建器材庫嚴格排除數位相機，收錄 135 單眼、旁軸、120 中片幅與一次性相機，自動填入固定鏡頭、光圈快門與 ISO。支援僅供預覽的負片反轉、無損旋轉與右鍵複製貼上指定欄位。",
      row2Title: "離線日期印 OCR 與彈性定位工具。",
      row2Desc:
        "採用系統原生 macOS Vision / Windows OCR 離線辨識橘紅日期印。支援 OpenStreetMap（選用 CARTO）或 BYOK AI（Gemini、Vertex、OpenAI、OpenRouter、Cloudflare Workers AI / AI Gateway、本機 Ollama），送出 1280px 去 EXIF 預覽圖（macOS 本機模糊人臉）、可取消勾選 OCR 提示並自動以 Nominatim 校準地標座標。",
      row3Title: "非破壞性，照片處理 100% 本機。",
      row3Desc:
        "沖印店原檔維持不變，掃描器殘留 GPS 預設自動清除。照片處理完全在本機完成，免帳號、無追蹤統計；選用金鑰加密存於系統鑰匙圈／認證管理員，僅送往您指定的供應商。啟動器材同步與已簽章背景自動更新皆可於設定隨時關閉。",
    },
    install: {
      title: "一分鐘完成初次安全安裝。",
      subtitle:
        "Perfs 為獨立開源公開測試版，尚未申請付費公證或商業 EV 程式碼簽章憑證，macOS 與 Windows 初次啟動時會請您確認一次。",
      tabMac: "macOS",
      tabWin: "Windows 10/11",
      macStep1Title: "拖入「應用程式」資料夾",
      macStep1Desc:
        "開啟下載的 Universal .dmg 安裝檔，將 Perfs 拖入「應用程式」。",
      macStep2Title: "在隱私設定允許開啟",
      macStep2Desc:
        "看到提示時請點擊「完成」（請勿點擊「移到垃圾桶」），接著打開「系統設定 → 隱私權與安全性」並點擊「強制打開」。",
      macStep3Title: "後續自動保持最新",
      macStep3Desc:
        "完成後 Perfs 會在背景檢查已簽章的 GitHub 版本，日後更新只需點擊一次。",
      troubleshootSummary: "仍無法開啟，或看見「已損毀」提示？",
      troubleshootDesc:
        "打開「終端機」並執行以下指令一次，即可清除 macOS 隔離屬性：",
      copyBtn: "複製",
      winStep1Title: "執行 Windows 64-bit 安裝程式",
      winStep1Desc:
        "開啟下載的 .exe 安裝檔。Windows 11 已原生內建 WebView2 Runtime；Windows 10 若缺少時會自動安裝。",
      winStep2Title: "允許 SmartScreen 首次執行",
      winStep2Desc:
        "若 Windows Defender SmartScreen 顯示「Windows 已保護您的電腦」，請點擊「更多資訊」，再點擊「仍要執行」。",
      winStep3Title: "拖放資料夾或自動檢查更新",
      winStep3Desc:
        "安裝後可直接將資料夾或照片拖曳至視窗或 Perfs.exe 載入，之後亦會在背景檢查已簽章的 GitHub 更新。",
      winPlatformNote:
        "備註：匯出後可在檔案總管開啟輸出資料夾；Apple 照片（Photos）自動建立相簿為 macOS 限定功能。",
    },
    closing: {
      title: "讓每一捲底片的紀錄完整留下。",
    },
    footer: {
      license: "MIT 開源授權",
      guides: "教學指南",
      releases: "版本發布",
      issues: "回報問題",
    },
  },
  ja: {
    seo: {
      title: "Perfs | macOS & Windows 無料フィルムスキャン EXIF 一括編集ツール",
      description:
        "フィルムカメラ本体・オールドレンズ・銘柄・撮影日時を元のスキャン画像を変更せず一括で EXIF に書き込める無料オープンソース macOS・Windows アプリ。",
      showcaseAlt:
        "Perfs フィルムスキャン EXIF 一括編集コンタクトシート画面",
      ogImageAlt:
        "Perfs 無料 macOS & Windows フィルムスキャン EXIF 編集ツールプレビュー",
      altName: "Perfs フィルムスキャン EXIF 一括整理ツール",
      navAriaLabel: "メインナビゲーション",
      homeAriaLabel: "Perfs ホーム",
      langAriaLabel: "言語",
      themeTabAriaLabel: "プレビューテーマ",
      exifTabAriaLabel: "メタデータ状態",
      presetAriaLabel: "サンプルカメラとフィルム",
      installOsTabAriaLabel: "OS 別セットアップ手順",
      footerLocaleAriaLabel: "言語バージョン",
    },
    nav: {
      compare: "整理前・後",
      workflow: "使い方",
      install: "導入手順",
      guides: "ガイド",
    },
    hero: {
      title: "フィルムに愛機の記録を。",
      subtitle:
        "フィルムカメラ本体・オールドレンズ・銘柄・コマ順の撮影日時を、元のスキャン画像を変更せずに一括で記録できる macOS / Windows アプリ。",
      ctaMac: "macOS 版をダウンロード (.dmg)",
      ctaWin: "Windows 版をダウンロード (.exe)",
      altMac: "macOS 版（.dmg）もダウンロード可能",
      altWin: "Windows 10/11 版（.exe）もダウンロード可能",
      meta: `${displayVersion} · 無料 · macOS & Windows 対応`,
      themeDark: "暗室ダーク",
      themeLight: "ライト",
    },
    compare: {
      title: "EXIF の整理前後を比較。",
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
          afterGps: "香港・中環 · 22.2819° N, 114.1585° E · 315° NW",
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
      title: "現像データの受け取りから整理まで 4 ステップ。",
      step1Title: "フォルダ・ZIP・URL を読み込み",
      step1Desc:
        "ローカルのフォルダや .zip ファイルのドロップに加え、Google Drive・Dropbox・Nextcloud の公開リンクもロールごとに自動分類します。",
      step2Title: "機材・無劣化回転・日付 OCR",
      step2Desc:
        "140 種類以上のフィルムカメラ・マニュアルレンズ・銘柄を収録。無劣化の EXIF 回転（Cmd/Ctrl + ] / [）、ネガ反転プレビュー、日付 OCR、時刻の自動連番に対応します。",
      step3Title: "地図調整または任意の AI 場所推測",
      step3Desc:
        "OpenStreetMap 検索と範囲スライダーで一括適用。BYOK AI（Cloudflare Workers AI / AI Gateway 対応）と Nominatim による自動座標補正も利用できます。",
      step4Title: "Lightroom / Darktable へ直接連携",
      step4Desc:
        "標準 ASCII EXIF と無劣化の向きタグをコピーへ書き出し、任意の .xmp 付きで Lightroom Classic・Lightroom・Darktable・Apple 写真（macOS）へ引き渡せます。",
    },
    highlights: {
      row1Title: "フィルム写真だけのために設計。",
      row1Desc:
        "内蔵カタログからデジタルカメラを除外。35mm 一眼レフ、レンジファインダー、中判、レンズ付きフィルムまで自動入力。表示専用のネガ反転プレビュー、無劣化回転、右クリックでのコピー＆貼り付けに対応します。",
      row2Title: "オフライン日付 OCR と柔軟な位置情報ツール。",
      row2Desc:
        "macOS Vision / Windows OCR で写し込み日付をオフライン検出。OpenStreetMap（任意の CARTO 対応）や BYOK AI（Gemini・Vertex・OpenAI・OpenRouter・Cloudflare Workers AI / AI Gateway・ローカル Ollama）に対応し、1280px 除去済み画像（macOS 顔ぼかし）、任意の OCR ヒント、Nominatim 自動補正を備えています。",
      row3Title: "非破壊・画像処理は 100% ローカル。",
      row3Desc:
        "元ファイルは一切上書きせず、不要なスキャナー GPS タグは標準で削除します。画像処理は完全ローカルでアカウント・テレメトリ不要。任意の API キーは OS の資格情報ストアに保存し選択したプロバイダへのみ送信されます。カタログ同期と署名付き自動更新は設定からいつでもオフにできます。",
    },
    install: {
      title: "1 分で終わる初回セットアップ。",
      subtitle:
        "Perfs は有料の公証や商用コード署名証明書を持たない公開ベータ版のため、初回起動時のみ確認が表示されます。",
      tabMac: "macOS",
      tabWin: "Windows 10/11",
      macStep1Title: "「アプリケーション」へ移動",
      macStep1Desc:
        "ダウンロードした Universal .dmg を開き、Perfs を「アプリケーション」フォルダへドラッグします。",
      macStep2Title: "初回のみ「このまま開く」を許可",
      macStep2Desc:
        "警告画面では「完了」を押し（「ゴミ箱に入れる」は押さない）、「システム設定 → プライバシーとセキュリティ」から「このまま開く」をクリックしてください。",
      macStep3Title: "以降は自動アップデート",
      macStep3Desc:
        "セットアップ後は署名済みの GitHub Releases をバックグラウンドで確認し、ワンクリックで最新ベータへ更新できます。",
      troubleshootSummary: "開けない場合や「破損している」と表示される場合",
      troubleshootDesc:
        "ターミナルを開き、次のコマンドを 1 回実行して隔離属性を解除してください：",
      copyBtn: "コピー",
      winStep1Title: "Windows 64-bit インストーラーを実行",
      winStep1Desc:
        "ダウンロードした .exe インストーラーを実行します。WebView2 Runtime は Windows 11 に標準搭載されており、Windows 10 でも自動導入されます。",
      winStep2Title: "SmartScreen で「実行」を許可",
      winStep2Desc:
        "Windows Defender SmartScreen に「Windows によって PC が保護されました」と表示された場合は、「詳細情報」→「実行」をクリックします。",
      winStep3Title: "フォルダや写真をドロップして開始",
      winStep3Desc:
        "ロールフォルダをウィンドウや Perfs.exe へドラッグしてすぐ整理でき、今後の更新もアプリ内で自動チェックできます。",
      winPlatformNote:
        "注記：書き出し後はエクスプローラーで出力フォルダを開けます。Apple 写真アルバム自動作成は macOS 限定機能です。",
    },
    closing: {
      title: "すべてのフィルムロールの記憶を正しく残そう。",
    },
    footer: {
      license: "MIT オープンソースライセンス",
      guides: "ガイド",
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

function getLandingGuidesHref(localeCode, assetBase) {
  return localeCode === "en" ? `${assetBase}guides/` : "./guides/";
}

function buildJsonLd(localeCode, copy) {
  const meta = LOCALE_META[localeCode];
  const json = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Perfs",
    alternateName: copy.seo.altName,
    applicationCategory: "PhotographyApplication",
    operatingSystem: "macOS, Windows",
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
<html
  lang="${meta.code}"
  data-release-version="${escapeHtml(displayVersion)}"
  data-mac-download-url="${escapeHtml(MAC_DOWNLOAD_URL)}"
  data-win-download-url="${escapeHtml(WIN_DOWNLOAD_URL)}"
>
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
          <a class="nav-link nav-hide-mobile" href="${getLandingGuidesHref(localeCode, base)}" data-i18n="nav.guides">${escapeHtml(copy.nav.guides)}</a>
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
            <div class="cta-group">
              <a
                class="cta-btn cta-btn-primary"
                data-download-mac
                href="${escapeHtml(MAC_DOWNLOAD_URL)}"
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
                <span data-i18n="hero.ctaMac">${escapeHtml(copy.hero.ctaMac)}</span>
              </a>
              <a
                class="cta-btn cta-btn-secondary"
                data-download-win
                href="${escapeHtml(WIN_DOWNLOAD_URL)}"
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
                <span data-i18n="hero.ctaWin">${escapeHtml(copy.hero.ctaWin)}</span>
              </a>
            </div>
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
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </div>
              <h3 data-i18n="workflow.step3Title">${escapeHtml(copy.workflow.step3Title)}</h3>
              <p data-i18n="workflow.step3Desc">
                ${escapeHtml(copy.workflow.step3Desc)}
              </p>
            </article>

            <article class="workflow-step">
              <div class="step-head">
                <span class="step-index">4</span>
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
              <h3 data-i18n="workflow.step4Title">${escapeHtml(copy.workflow.step4Title)}</h3>
              <p data-i18n="workflow.step4Desc">
                ${escapeHtml(copy.workflow.step4Desc)}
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

          <div class="editorial-row reveal-block">
            <h2 class="editorial-heading" data-i18n="highlights.row3Title">
              ${escapeHtml(copy.highlights.row3Title)}
            </h2>
            <p class="editorial-copy" data-i18n="highlights.row3Desc">
              ${escapeHtml(copy.highlights.row3Desc)}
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

          <div class="install-grid reveal-block">
            <article class="install-card" id="install-panel-macos">
              <div class="install-card-head">
                <h3 class="install-card-title" data-i18n="install.tabMac">
                  ${escapeHtml(copy.install.tabMac)}
                </h3>
                <span class="install-card-badge">Universal .dmg</span>
              </div>
              <ol class="install-steps">
                <li>
                  <strong data-i18n="install.macStep1Title">${escapeHtml(copy.install.macStep1Title)}</strong>
                  <span data-i18n="install.macStep1Desc">
                    ${escapeHtml(copy.install.macStep1Desc)}
                  </span>
                </li>
                <li>
                  <strong data-i18n="install.macStep2Title">${escapeHtml(copy.install.macStep2Title)}</strong>
                  <span data-i18n="install.macStep2Desc">
                    ${escapeHtml(copy.install.macStep2Desc)}
                  </span>
                </li>
                <li>
                  <strong data-i18n="install.macStep3Title">${escapeHtml(copy.install.macStep3Title)}</strong>
                  <span data-i18n="install.macStep3Desc">
                    ${escapeHtml(copy.install.macStep3Desc)}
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
            </article>

            <article class="install-card" id="install-panel-windows">
              <div class="install-card-head">
                <h3 class="install-card-title" data-i18n="install.tabWin">
                  ${escapeHtml(copy.install.tabWin)}
                </h3>
                <span class="install-card-badge">64-bit .exe</span>
              </div>
              <ol class="install-steps">
                <li>
                  <strong data-i18n="install.winStep1Title">${escapeHtml(copy.install.winStep1Title)}</strong>
                  <span data-i18n="install.winStep1Desc">
                    ${escapeHtml(copy.install.winStep1Desc)}
                  </span>
                </li>
                <li>
                  <strong data-i18n="install.winStep2Title">${escapeHtml(copy.install.winStep2Title)}</strong>
                  <span data-i18n="install.winStep2Desc">
                    ${escapeHtml(copy.install.winStep2Desc)}
                  </span>
                </li>
                <li>
                  <strong data-i18n="install.winStep3Title">${escapeHtml(copy.install.winStep3Title)}</strong>
                  <span data-i18n="install.winStep3Desc">
                    ${escapeHtml(copy.install.winStep3Desc)}
                  </span>
                </li>
              </ol>
              <p class="install-note" data-i18n="install.winPlatformNote">
                ${escapeHtml(copy.install.winPlatformNote)}
              </p>
            </article>
          </div>
        </div>
      </section>

      <section class="section closing-section">
        <div class="container closing-inner">
          <h2 class="section-title" data-i18n="closing.title">
            ${escapeHtml(copy.closing.title)}
          </h2>
          <div class="cta-group">
            <a
              class="cta-btn cta-btn-primary"
              data-download-mac
              href="${escapeHtml(MAC_DOWNLOAD_URL)}"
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
              <span data-i18n="hero.ctaMac">${escapeHtml(copy.hero.ctaMac)}</span>
            </a>
            <a
              class="cta-btn cta-btn-secondary"
              data-download-win
              href="${escapeHtml(WIN_DOWNLOAD_URL)}"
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
              <span data-i18n="hero.ctaWin">${escapeHtml(copy.hero.ctaWin)}</span>
            </a>
          </div>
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
          <a href="${getLandingGuidesHref(localeCode, base)}" data-i18n="footer.guides">${escapeHtml(copy.footer.guides)}</a>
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

const GUIDE_LOCALE_ORDER = ["en", "zh-HK", "zh-TW", "ja"];

const GUIDE_LOCALES = {
  en: {
    code: "en",
    prefix: "",
    ogLocale: "en_US",
    switcherLabel: "English",
    langAria: "Language",
    homeHrefFromIndex: "../",
    homeHrefFromArticle: "../../",
    assetBaseFromIndex: "../",
    assetBaseFromArticle: "../../",
    homeCanonical: SITE_ORIGIN,
    navGuides: "Guides",
    navCompare: "Before & After",
    navInstall: "Install",
    homeAria: "Perfs home",
    navAria: "Primary navigation",
    tocTitle: "On this page",
    tocBack: "All guides",
    footerLicense: "Open-source MIT License",
    footerReleases: "Releases",
    footerIssues: "Report an Issue",
    indexTitle: "Guides",
    indexPageTitle: "Guides | Perfs",
    indexDescription:
      "Practical guides for tagging analog cameras, manual lenses, film stocks, and sequential timestamps onto film scans with Perfs on macOS and Windows.",
    indexLead:
      "Practical tutorials for restoring accurate camera, lens, film stock, and timestamp metadata to scanned rolls.",
  },
  "zh-HK": {
    code: "zh-HK",
    prefix: "zh-hk/",
    ogLocale: "zh_HK",
    switcherLabel: "繁體中文（香港）",
    langAria: "語言",
    homeHrefFromIndex: "../",
    homeHrefFromArticle: "../../",
    assetBaseFromIndex: "../../",
    assetBaseFromArticle: "../../../",
    homeCanonical: `${SITE_ORIGIN}zh-hk/`,
    navGuides: "教學指南",
    navCompare: "前後對比",
    navInstall: "安裝指南",
    homeAria: "Perfs 主頁",
    navAria: "主要導覽",
    tocTitle: "本頁目錄",
    tocBack: "全部教學",
    footerLicense: "MIT 開源授權",
    footerReleases: "版本發佈",
    footerIssues: "回報問題",
    indexTitle: "教學指南",
    indexPageTitle: "教學指南 | Perfs",
    indexDescription:
      "專為菲林掃描相片而設的實用教學：批次寫入菲林相機、手動鏡頭、菲林型號與過片時間，支援 macOS 與 Windows。",
    indexLead:
      "為菲林掃描相片補回真實相機、鏡頭、菲林型號與過片時間的實用教學。",
  },
  "zh-TW": {
    code: "zh-TW",
    prefix: "zh-tw/",
    ogLocale: "zh_TW",
    switcherLabel: "繁體中文（台灣）",
    langAria: "語言",
    homeHrefFromIndex: "../",
    homeHrefFromArticle: "../../",
    assetBaseFromIndex: "../../",
    assetBaseFromArticle: "../../../",
    homeCanonical: `${SITE_ORIGIN}zh-tw/`,
    navGuides: "教學指南",
    navCompare: "前後對比",
    navInstall: "安裝指南",
    homeAria: "Perfs 首頁",
    navAria: "主要導覽",
    tocTitle: "本頁目錄",
    tocBack: "全部教學",
    footerLicense: "MIT 開源授權",
    footerReleases: "版本發布",
    footerIssues: "回報問題",
    indexTitle: "教學指南",
    indexPageTitle: "教學指南 | Perfs",
    indexDescription:
      "專為底片掃描照片打造的實用教學：批次寫入底片相機、手動鏡頭、底片型號與過片時間，支援 macOS 與 Windows。",
    indexLead:
      "為底片掃描照片補回真實相機、鏡頭、底片型號與過片時間的實用教學。",
  },
  ja: {
    code: "ja",
    prefix: "ja/",
    ogLocale: "ja_JP",
    switcherLabel: "日本語",
    langAria: "言語",
    homeHrefFromIndex: "../",
    homeHrefFromArticle: "../../",
    assetBaseFromIndex: "../../",
    assetBaseFromArticle: "../../../",
    homeCanonical: `${SITE_ORIGIN}ja/`,
    navGuides: "ガイド",
    navCompare: "整理前・後",
    navInstall: "導入手順",
    homeAria: "Perfs ホーム",
    navAria: "メインナビゲーション",
    tocTitle: "目次",
    tocBack: "ガイド一覧へ",
    footerLicense: "MIT オープンソースライセンス",
    footerReleases: "リリース一覧",
    footerIssues: "問題を報告",
    indexTitle: "ガイド",
    indexPageTitle: "ガイド | Perfs",
    indexDescription:
      "フィルムスキャン画像に正しいカメラ・レンズ・フィルム銘柄・連番の撮影日時を記録するための実践ガイド（macOS・Windows 対応）。",
    indexLead:
      "フィルムスキャン画像に正しいカメラ・レンズ・フィルム銘柄・撮影日時を記録するための実践ガイド。",
  },
};

const GUIDES = [
  {
    slug: "add-exif-to-film-scans",
    publishedDate: "2026-12-24",
    modifiedDate: todayIso,
    locales: {
      en: {
        title: "How to Add Camera, Lens and Film EXIF to Film Scans",
        description:
          "Lab scans show your scanner in EXIF, not your camera. Perfs batch-writes camera, lens and film EXIF back onto film scans — free and open-source for macOS and Windows.",
        introParagraphs: [
          "Your film scans probably say the wrong thing about themselves. Open one in Apple Photos, Lightroom or Capture One and the EXIF names the lab scanner — a Noritsu, a Fujifilm Frontier, a Pakon — instead of the camera, lens and film you actually used. Worse, every frame from a roll often shares the same export timestamp, so your library sorts a whole roll as if it were one moment.",
          "You can fix this by hand, one frame at a time. Or you can do the whole roll at once.",
        ],
        brandLead: "Perfs",
        brandRest:
          " is a free, open-source desktop app for macOS and Windows built for exactly this job: batch-writing camera, lens and film EXIF back onto film scans.",
        howItWorksTitle: "How it works",
        howToSteps: [
          {
            name: "Drop in your scans",
            text: "Drag a folder or zip of lab scans into Perfs. Frames are grouped by roll automatically.",
          },
          {
            name: "Pick your gear",
            text: "Choose the camera, lens and film stock from the built-in analogue catalogue — or override lens, focal length, aperture and shutter speed frame by frame.",
          },
          {
            name: "Export",
            text: "Perfs writes the EXIF and gives each frame its own sequential timestamp, so the roll sorts in shooting order in Apple Photos, Lightroom and Capture One.",
          },
        ],
        figureAlt: "Perfs film scan EXIF batch editor contact sheet workspace",
        figureCaption:
          "The Perfs contact sheet workspace with roll-level defaults and frame-by-frame overrides.",
        whyNotTitle: "Why not just use a generic EXIF editor?",
        whyNotBody:
          "Generic editors treat every photo as a one-off. Film arrives in rolls: same camera, same film, 24 or 36 frames that need the same treatment with small per-frame differences. Perfs is built around that shape — roll-level defaults, per-frame overrides, and timestamps that preserve frame order instead of collapsing it.",
        specimenHeaders: ["Field", "Lab scan EXIF", "Tagged with Perfs"],
        specimenRows: [
          {
            field: "Camera",
            before: "NORITSU KOKI EZ Controller",
            after: "Leica M6 TTL",
            kind: "after",
          },
          {
            field: "Lens",
            before: "Not recorded",
            after: "Summicron-M 35mm f/2 ASPH",
            kind: "after",
          },
          {
            field: "Film & ISO",
            before: "Not recorded",
            after: "Kodak Portra 400 · ISO 400",
            kind: "accent",
          },
          {
            field: "Date taken",
            before: "2026:12:15 18:12:00 (same for all frames)",
            after: "2026:12:15 10:00:00 (+1m per frame)",
            kind: "after",
          },
        ],
        privacyTitle: "Private by design",
        privacyBody:
          "Your photos are processed locally on your computer. Nothing is uploaded, there is no account, and there is no telemetry. Your original scans are not overwritten.",
        downloadTitle: "Download",
        downloadPrefix:
          "Perfs is free and open-source (MIT) for macOS and Windows: ",
        downloadCta: "Download Perfs",
      },
      "zh-HK": {
        title: "如何為菲林掃描相片批次寫入相機、鏡頭與菲林 EXIF",
        description:
          "沖曬舖掃描檔的 EXIF 通常只會顯示掃描器型號，而非你的菲林相機。Perfs 免費開源支援 macOS 與 Windows，助你一次過為整筒菲林補回相機、鏡頭、菲林型號與過片時間。",
        introParagraphs: [
          "你手上的菲林掃描相片，裡面的拍攝資訊很可能都是錯的。在 Apple 相片、Lightroom 或 Capture One 打開一看，EXIF 顯示的往往是沖曬舖的掃描器（例如 Noritsu、Fujifilm Frontier 或 Pakon），而不是你實際使用的菲林相機、鏡頭與菲林型號。更麻煩的是，整筒相片經常共用同一個匯出時間，令相簿將整筒菲林當成同一秒拍下的畫面來排序。",
          "你可以逐張相片手動修改，亦可以一次過整理整筒菲林。",
        ],
        brandLead: "Perfs",
        brandRest:
          " 是一款專為這個流程而設的免費開源桌面軟件，支援 macOS 與 Windows，讓你批次將相機、鏡頭與菲林 EXIF 寫回掃描相片。",
        howItWorksTitle: "使用步驟",
        howToSteps: [
          {
            name: "放入掃描相片",
            text: "將沖曬舖的資料夾或 ZIP 壓縮檔直接拖入 Perfs，系統會自動按菲林筒分組。",
          },
          {
            name: "揀選你的器材",
            text: "從內建的菲林器材庫揀選相機、鏡頭與菲林型號；如需中段換鏡，亦可逐格或批次覆寫鏡頭、焦距、光圈與快門速度。",
          },
          {
            name: "一鍵匯出",
            text: "Perfs 會寫入標準 EXIF，並按過片順序為每張相片分配遞增時間，讓整筒菲林在 Apple 相片、Lightroom 及 Capture One 都能依拍攝次序正確排列。",
          },
        ],
        figureAlt: "Perfs 菲林掃描 EXIF 批次編輯工作區介面",
        figureCaption:
          "Perfs 的 Contact Sheet 工作區，支援整筒預設與單格／多選覆寫。",
        whyNotTitle: "點解唔直接用一般 EXIF 編輯器？",
        whyNotBody:
          "一般 EXIF 工具把每張相片都當作獨立檔案處理，但菲林攝影是以「一筒」為單位：同一部相機、同一筒菲林，24 或 36 張相片大部分資訊相同，只在部分格數有微調。Perfs 正是圍繞這個結構設計，提供整筒預設、單格覆寫，以及保留過片順序的遞增時間戳記，不再令整筒相片時間重疊。",
        specimenHeaders: ["欄位", "沖曬原檔 EXIF", "經 Perfs 整理"],
        specimenRows: [
          {
            field: "菲林相機",
            before: "NORITSU KOKI EZ Controller",
            after: "Leica M6 TTL",
            kind: "after",
          },
          {
            field: "鏡頭",
            before: "未有記錄",
            after: "Summicron-M 35mm f/2 ASPH",
            kind: "after",
          },
          {
            field: "菲林與 ISO",
            before: "未有記錄",
            after: "Kodak Portra 400 · ISO 400",
            kind: "accent",
          },
          {
            field: "拍攝日期時間",
            before: "2026:12:15 18:12:00（全筒時間相同）",
            after: "2026:12:15 10:00:00（每張 +1m）",
            kind: "after",
          },
        ],
        privacyTitle: "預設離線，私隱優先",
        privacyBody:
          "所有相片均於你的電腦本機處理。不會上傳任何檔案，毋須註冊帳號，亦不會收集任何使用數據；你的沖曬原檔絕不會被覆寫。",
        downloadTitle: "下載",
        downloadPrefix:
          "Perfs 採用 MIT 開源授權，免費提供 macOS 與 Windows 版本：",
        downloadCta: "下載 Perfs",
      },
      "zh-TW": {
        title: "如何為底片掃描照片批次寫入相機、鏡頭與底片 EXIF",
        description:
          "沖印店掃描檔的 EXIF 通常只會顯示掃描器型號，而非你的底片相機。Perfs 免費開源支援 macOS 與 Windows，助你一次為整捲底片補回相機、鏡頭、底片型號與過片時間。",
        introParagraphs: [
          "你手上的底片掃描照片，裡面的拍攝資訊很可能都是錯的。在 Apple 照片、Lightroom 或 Capture One 打開一看，EXIF 顯示的往往是沖印店的掃描器（例如 Noritsu、Fujifilm Frontier 或 Pakon），而不是你實際使用的底片相機、鏡頭與底片型號。更麻煩的是，整捲照片經常共用同一個匯出時間，讓相簿把整捲底片當成同一秒拍下的畫面來排序。",
          "你可以逐張照片手動修改，也可以一次整理整捲底片。",
        ],
        brandLead: "Perfs",
        brandRest:
          " 是一款專為這個流程打造的免費開源桌面軟體，支援 macOS 與 Windows，讓你批次將相機、鏡頭與底片 EXIF 寫回掃描照片。",
        howItWorksTitle: "使用步驟",
        howToSteps: [
          {
            name: "放入掃描照片",
            text: "將沖印店的資料夾或 ZIP 壓縮檔直接拖入 Perfs，系統會自動依底片捲分組。",
          },
          {
            name: "選擇你的器材",
            text: "從內建的底片器材庫選擇相機、鏡頭與底片型號；若中途換鏡，也可逐張或多選覆寫鏡頭、焦距、光圈與快門速度。",
          },
          {
            name: "一鍵匯出",
            text: "Perfs 會寫入標準 EXIF，並依過片順序為每張照片分配遞增時間，讓整捲底片在 Apple 照片、Lightroom 及 Capture One 都能依照拍攝順序正確排列。",
          },
        ],
        figureAlt: "Perfs 底片掃描 EXIF 批次編輯工作區介面",
        figureCaption:
          "Perfs 的 Contact Sheet 工作區，支援整捲預設與單張／多選覆寫。",
        whyNotTitle: "為什麼不直接用一般的 EXIF 編輯器？",
        whyNotBody:
          "一般 EXIF 工具將每張照片都當成獨立檔案處理，但底片攝影是以「一捲」為單位：同一台相機、同一捲底片，24 或 36 張照片大部分資訊相同，只在部分張數有微調。Perfs 正是圍繞這個結構設計，提供整捲預設、單張覆寫，以及保留過片順序的遞增時間戳記，不再讓整捲照片時間重疊。",
        specimenHeaders: ["欄位", "掃描原檔 EXIF", "經 Perfs 整理"],
        specimenRows: [
          {
            field: "底片相機",
            before: "NORITSU KOKI EZ Controller",
            after: "Leica M6 TTL",
            kind: "after",
          },
          {
            field: "鏡頭",
            before: "未紀錄",
            after: "Summicron-M 35mm f/2 ASPH",
            kind: "after",
          },
          {
            field: "底片與 ISO",
            before: "未紀錄",
            after: "Kodak Portra 400 · ISO 400",
            kind: "accent",
          },
          {
            field: "拍攝日期時間",
            before: "2026:12:15 18:12:00（整捲時間相同）",
            after: "2026:12:15 10:00:00（每張 +1m）",
            kind: "after",
          },
        ],
        privacyTitle: "預設離線，隱私優先",
        privacyBody:
          "所有照片都在你的電腦本機處理。不會上傳任何檔案，無需註冊帳號，也不蒐集任何使用數據；你的沖印店原始檔案絕不會被覆寫。",
        downloadTitle: "下載",
        downloadPrefix:
          "Perfs 採用 MIT 開源授權，免費提供 macOS 與 Windows 版本：",
        downloadCta: "下載 Perfs",
      },
      ja: {
        title: "フィルムスキャン画像にカメラ・レンズ・フィルムの EXIF を一括で書き込む方法",
        description:
          "現像所のスキャン画像の EXIF には、愛機ではなくスキャナー名が記録されがちです。macOS・Windows 対応の無料オープンソースアプリ Perfs で、ロール単位でカメラ・レンズ・フィルム情報と連番タイムスタンプを一括記録できます。",
        introParagraphs: [
          "現像所から受け取ったフィルムのスキャン画像は、そのままでは本来の撮影情報を持っていません。Apple 写真、Lightroom、Capture One で開くと、実際に使ったカメラやレンズ、フィルム銘柄ではなく、Noritsu・Fujifilm Frontier・Pakon といったラボスキャナー名が EXIF に記録されています。さらに厄介なことに、1 本分の全コマが同じ書き出し日時になっていることも多く、写真ライブラリ上で 1 ロール全体が同じ瞬間の写真としてまとまってしまいます。",
          "1 コマずつ手作業で書き換えることもできますが、ロール単位でまとめて整理するほうがずっと確実です。",
        ],
        brandLead: "Perfs",
        brandRest:
          " は、まさにこの作業のために作られた macOS・Windows 対応の無料オープンソース・デスクトップアプリです。フィルムスキャン画像にカメラ・レンズ・フィルムの EXIF を一括で書き込めます。",
        howItWorksTitle: "使い方",
        howToSteps: [
          {
            name: "スキャン画像を読み込む",
            text: "現像所データのフォルダや ZIP ファイルを Perfs にドラッグ＆ドロップすると、ロールごとに自動でまとまります。",
          },
          {
            name: "機材とフィルムを選ぶ",
            text: "内蔵のフィルム機材カタログからカメラ・レンズ・フィルム銘柄を選択します。ロール途中でレンズを交換した場合も、コマごとにレンズ・焦点距離・絞り・シャッタースピードを個別に上書きできます。",
          },
          {
            name: "書き出す",
            text: "Perfs が標準 EXIF を書き込み、各コマに連番の撮影日時を付与します。これにより Apple 写真、Lightroom、Capture One でも撮影順に正しく並びます。",
          },
        ],
        figureAlt: "Perfs フィルムスキャン EXIF 一括編集コンタクトシート画面",
        figureCaption:
          "ロール共通設定とコマ単位の上書きをひと目で管理できる Perfs のコンタクトシート画面。",
        whyNotTitle: "一般的な EXIF エディターとの違い",
        whyNotBody:
          "一般的な EXIF エディターは 1 枚ごとの個別編集を前提としています。しかしフィルム写真はロール単位で生まれます。同じカメラ・同じフィルムで撮った 24 枚や 36 枚に共通の情報を入れつつ、特定のコマだけ細かく変える必要があります。Perfs はその構造に合わせて設計されており、ロール共通のデフォルト設定、コマごとの個別上書き、そしてコマ順を崩さない連番タイムスタンプを備えています。",
        specimenHeaders: ["項目", "ラボスキャン（整理前）", "Perfs で整理後"],
        specimenRows: [
          {
            field: "カメラ",
            before: "NORITSU KOKI EZ Controller",
            after: "Leica M6 TTL",
            kind: "after",
          },
          {
            field: "レンズ",
            before: "記録なし",
            after: "Summicron-M 35mm f/2 ASPH",
            kind: "after",
          },
          {
            field: "フィルム & ISO",
            before: "記録なし",
            after: "Kodak Portra 400 · ISO 400",
            kind: "accent",
          },
          {
            field: "撮影日時",
            before: "2026:12:15 18:12:00（全コマ同一日時）",
            after: "2026:12:15 10:00:00（コマごとに +1m）",
            kind: "after",
          },
        ],
        privacyTitle: "プライバシー重視のオフライン設計",
        privacyBody:
          "写真はすべてお使いのパソコン内でローカル処理されます。外部へのアップロード、アカウント登録、テレメトリ送信は一切ありません。元のスキャン画像が上書きされることもありません。",
        downloadTitle: "ダウンロード",
        downloadPrefix:
          "Perfs は MIT ライセンスの無料オープンソースアプリ（macOS・Windows 対応）です：",
        downloadCta: "Perfs をダウンロード",
      },
    },
  },
];

function getGuideIndexCanonical(localeCode) {
  return `${SITE_ORIGIN}${GUIDE_LOCALES[localeCode].prefix}guides/`;
}

function getGuideCanonical(localeCode, slug) {
  return `${SITE_ORIGIN}${GUIDE_LOCALES[localeCode].prefix}guides/${slug}/`;
}

function renderGuideHreflangTags(urlBuilder) {
  return [
    ...GUIDE_LOCALE_ORDER.map(
      (code) =>
        `    <link rel="alternate" hreflang="${code}" href="${urlBuilder(code)}" />`
    ),
    `    <link rel="alternate" hreflang="x-default" href="${urlBuilder("en")}" />`,
  ].join("\n");
}

function renderGuideOgLocaleAlternates(localeCode) {
  return GUIDE_LOCALE_ORDER.filter((code) => code !== localeCode)
    .map(
      (code) =>
        `    <meta property="og:locale:alternate" content="${GUIDE_LOCALES[code].ogLocale}" />`
    )
    .join("\n");
}

function renderGuideLangControl(activeLocale, assetBase, slug) {
  const loc = GUIDE_LOCALES[activeLocale];
  const dropdownOrder = ["zh-HK", "zh-TW", "en", "ja"];
  const options = dropdownOrder
    .map((code) => {
      const target = GUIDE_LOCALES[code];
      const isCurrent = code === activeLocale;
      const href = isCurrent
        ? "./"
        : `${assetBase}${target.prefix}guides/${slug ? `${slug}/` : ""}`;
      const selected = isCurrent ? " selected" : "";
      return `              <option value="${href}"${selected}>${escapeHtml(target.switcherLabel)}</option>`;
    })
    .join("\n");

  return `<div class="lang-control">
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
            <select id="guide-lang-select" aria-label="${escapeHtml(loc.langAria)}">
${options}
            </select>
          </div>`;
}

function renderBrandSvg() {
  return `<svg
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
          </svg>`;
}

function renderGuidesFooter(localeCode, assetBase, guidesHref, slug) {
  const loc = GUIDE_LOCALES[localeCode];
  const footerLocaleLinks = GUIDE_LOCALE_ORDER.map((code) => {
    const target = GUIDE_LOCALES[code];
    const isCurrent = code === localeCode;
    const href = isCurrent
      ? "./"
      : `${assetBase}${target.prefix}guides/${slug ? `${slug}/` : ""}`;
    const currentAttrs = isCurrent ? ' class="is-current" aria-current="page"' : "";
    return `          <a href="${href}" hreflang="${target.code}"${currentAttrs}>${escapeHtml(target.switcherLabel)}</a>`;
  }).join("\n");

  return `    <footer class="site-footer">
      <div class="container footer-inner">
        <span class="footer-brand">
          Perfs · ${escapeHtml(loc.footerLicense)}
        </span>
        <nav class="footer-locales" aria-label="Languages">
${footerLocaleLinks}
        </nav>
        <div class="footer-links">
          <a href="${guidesHref}">${escapeHtml(loc.navGuides)}</a>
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
          >
            ${escapeHtml(loc.footerReleases)}
          </a>
          <a
            href="${ISSUES_URL}"
            target="_blank"
            rel="noopener noreferrer"
          >
            ${escapeHtml(loc.footerIssues)}
          </a>
        </div>
      </div>
    </footer>`;
}

function renderGuideHtml(guide, localeCode) {
  const loc = GUIDE_LOCALES[localeCode];
  const content = guide.locales[localeCode];
  const base = loc.assetBaseFromArticle;
  const homeHref = loc.homeHrefFromArticle;
  const canonical = getGuideCanonical(localeCode, guide.slug);
  const indexCanonical = getGuideIndexCanonical(localeCode);
  const ogImageUrl = `${SITE_ORIGIN}assets/og-image.png`;
  const hreflangTags = renderGuideHreflangTags((code) =>
    getGuideCanonical(code, guide.slug)
  );
  const ogLocaleAlternates = renderGuideOgLocaleAlternates(localeCode);

  const toc = [
    { id: "how-it-works", label: content.howItWorksTitle },
    { id: "why-not-generic", label: content.whyNotTitle },
    { id: "private-by-design", label: content.privacyTitle },
    { id: "download", label: content.downloadTitle },
  ];

  const jsonLd = JSON.stringify(
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Article",
          headline: content.title,
          description: content.description,
          url: canonical,
          datePublished: guide.publishedDate,
          dateModified: guide.modifiedDate,
          inLanguage: loc.code,
          image: ogImageUrl,
          author: {
            "@type": "Person",
            name: "fungland",
            url: "https://github.com/fungland",
          },
          publisher: {
            "@type": "Organization",
            name: "Perfs",
            url: SITE_ORIGIN,
          },
          mainEntityOfPage: {
            "@type": "WebPage",
            "@id": canonical,
          },
        },
        {
          "@type": "HowTo",
          name: content.title,
          description: content.description,
          inLanguage: loc.code,
          tool: [
            {
              "@type": "HowToTool",
              name: "Perfs",
            },
          ],
          step: content.howToSteps.map((step, index) => ({
            "@type": "HowToStep",
            position: index + 1,
            name: step.name,
            text: step.text,
            url: `${canonical}#how-it-works`,
          })),
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Perfs",
              item: loc.homeCanonical,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: loc.navGuides,
              item: indexCanonical,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: content.title,
              item: canonical,
            },
          ],
        },
      ],
    },
    null,
    2
  ).replaceAll("<", "\\u003c");

  const tocItems = toc
    .map(
      (item, index) =>
        `              <li><a href="#${item.id}"${index === 0 ? ' class="is-active"' : ""}>${escapeHtml(item.label)}</a></li>`
    )
    .join("\n");

  const introHtml = content.introParagraphs
    .map((p) => `            <p>\n              ${escapeHtml(p)}\n            </p>`)
    .join("\n");

  const stepItems = content.howToSteps
    .map(
      (step) =>
        `                <li><span><strong>${escapeHtml(step.name)}.</strong> ${escapeHtml(step.text)}</span></li>`
    )
    .join("\n");

  const specimenRowsHtml = content.specimenRows
    .map((row) => {
      const afterClass = row.kind === "accent" ? "specimen-accent" : "specimen-after";
      return `                  <tr>
                    <td>${escapeHtml(row.field)}</td>
                    <td class="specimen-before">${escapeHtml(row.before)}</td>
                    <td class="${afterClass}">${escapeHtml(row.after)}</td>
                  </tr>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="${loc.code}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#ffffff" />
    <title>${escapeHtml(content.title)} | Perfs</title>
    <meta name="description" content="${escapeHtml(content.description)}" />
    <link rel="canonical" href="${canonical}" />
${hreflangTags}
    <link rel="alternate" type="text/markdown" href="${SITE_ORIGIN}llms.md" title="Perfs LLM Documentation" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Perfs" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:title" content="${escapeHtml(content.title)}" />
    <meta property="og:description" content="${escapeHtml(content.description)}" />
    <meta property="og:locale" content="${loc.ogLocale}" />
${ogLocaleAlternates}
    <meta property="og:image" content="${ogImageUrl}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHtml(content.figureAlt)}" />
    <meta property="article:published_time" content="${guide.publishedDate}" />
    <meta property="article:modified_time" content="${guide.modifiedDate}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(content.title)}" />
    <meta name="twitter:description" content="${escapeHtml(content.description)}" />
    <meta name="twitter:image" content="${ogImageUrl}" />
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
${jsonLd}
    </script>
  </head>
  <body>
    <header class="site-header" id="site-header">
      <div class="header-inner">
        <a class="brand" href="${homeHref}" aria-label="${escapeHtml(loc.homeAria)}">
          ${renderBrandSvg()}
          <span class="brand-name">Perfs</span>
        </a>

        <nav class="header-nav" aria-label="${escapeHtml(loc.navAria)}">
          <a class="nav-link is-active nav-hide-mobile" href="../" aria-current="page">${escapeHtml(loc.navGuides)}</a>
          <a class="nav-link nav-hide-mobile" href="${homeHref}#compare">${escapeHtml(loc.navCompare)}</a>
          <a class="nav-link nav-hide-mobile" href="${homeHref}#install">${escapeHtml(loc.navInstall)}</a>
          <a
            class="nav-link"
            href="${REPO_URL}"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          ${renderGuideLangControl(localeCode, base, guide.slug)}
        </nav>
      </div>
    </header>

    <main class="guide-main">
      <div class="container guide-layout">
        <article class="guide-article">
          <h1 class="guide-title">${escapeHtml(content.title)}</h1>

          <div class="guide-intro">
${introHtml}
            <p>
              <strong>${escapeHtml(content.brandLead)}</strong>${escapeHtml(content.brandRest)}
            </p>
          </div>

          <section class="guide-section" id="how-it-works">
            <h2>${escapeHtml(content.howItWorksTitle)}</h2>
            <ol class="guide-steps">
${stepItems}
            </ol>
            <figure class="guide-figure">
              <div class="guide-figure-frame">
                <img
                  src="${base}assets/preview-dark.png"
                  alt="${escapeHtml(content.figureAlt)}"
                  width="1280"
                  height="800"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <figcaption>
                ${escapeHtml(content.figureCaption)}
              </figcaption>
            </figure>
          </section>

          <section class="guide-section" id="why-not-generic">
            <h2>${escapeHtml(content.whyNotTitle)}</h2>
            <p>
              ${escapeHtml(content.whyNotBody)}
            </p>
            <div class="guide-table-wrap">
              <table class="guide-specimen">
                <thead>
                  <tr>
                    <th scope="col">${escapeHtml(content.specimenHeaders[0])}</th>
                    <th scope="col">${escapeHtml(content.specimenHeaders[1])}</th>
                    <th scope="col">${escapeHtml(content.specimenHeaders[2])}</th>
                  </tr>
                </thead>
                <tbody>
${specimenRowsHtml}
                </tbody>
              </table>
            </div>
          </section>

          <section class="guide-section" id="private-by-design">
            <h2>${escapeHtml(content.privacyTitle)}</h2>
            <p>
              ${escapeHtml(content.privacyBody)}
            </p>
          </section>

          <section class="guide-download-box" id="download">
            <h2>${escapeHtml(content.downloadTitle)}</h2>
            <p>
              ${escapeHtml(content.downloadPrefix)}<a href="${SITE_ORIGIN}">${SITE_ORIGIN}</a>
            </p>
            <a class="cta-primary" href="${homeHref}">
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
              <span>${escapeHtml(content.downloadCta)}</span>
            </a>
          </section>
        </article>

        <aside class="guide-toc" aria-label="${escapeHtml(loc.tocTitle)}">
          <p class="guide-toc-title">${escapeHtml(loc.tocTitle)}</p>
          <ul class="guide-toc-list">
${tocItems}
          </ul>
          <a class="guide-toc-back" href="../">${escapeHtml(loc.tocBack)}</a>
        </aside>
      </div>
    </main>

${renderGuidesFooter(localeCode, base, "../", guide.slug)}

    <script>
      (() => {
        const header = document.getElementById("site-header");
        if (header) {
          const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 12);
          onScroll();
          window.addEventListener("scroll", onScroll, { passive: true });
        }
        const langSelect = document.getElementById("guide-lang-select");
        if (langSelect) {
          langSelect.addEventListener("change", (e) => {
            const target = e.target.value;
            if (target && target !== "./") {
              window.location.assign(target + window.location.hash);
            }
          });
        }
        const tocLinks = Array.from(document.querySelectorAll(".guide-toc-list a"));
        const sections = tocLinks
          .map((link) => document.querySelector(link.getAttribute("href")))
          .filter(Boolean);
        if ("IntersectionObserver" in window && sections.length > 0) {
          const setActive = (id) => {
            tocLinks.forEach((link) => {
              link.classList.toggle("is-active", link.getAttribute("href") === "#" + id);
            });
          };
          const observer = new IntersectionObserver(
            (entries) => {
              const visible = entries.find((e) => e.isIntersecting);
              if (visible) setActive(visible.target.id);
            },
            { rootMargin: "-90px 0px -65% 0px", threshold: 0 }
          );
          sections.forEach((section) => observer.observe(section));
        }
      })();
    </script>
  </body>
</html>
`;
}

function renderGuidesIndexHtml(localeCode) {
  const loc = GUIDE_LOCALES[localeCode];
  const base = loc.assetBaseFromIndex;
  const homeHref = loc.homeHrefFromIndex;
  const canonical = getGuideIndexCanonical(localeCode);
  const ogImageUrl = `${SITE_ORIGIN}assets/og-image.png`;
  const hreflangTags = renderGuideHreflangTags((code) =>
    getGuideIndexCanonical(code)
  );
  const ogLocaleAlternates = renderGuideOgLocaleAlternates(localeCode);

  const jsonLd = JSON.stringify(
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: loc.indexPageTitle,
      description: loc.indexDescription,
      url: canonical,
      inLanguage: loc.code,
      hasPart: GUIDES.map((guide) => ({
        "@type": "Article",
        headline: guide.locales[localeCode].title,
        description: guide.locales[localeCode].description,
        url: getGuideCanonical(localeCode, guide.slug),
      })),
    },
    null,
    2
  ).replaceAll("<", "\\u003c");

  const listItems = GUIDES.map((guide) => {
    const content = guide.locales[localeCode];
    return `          <li class="guides-item">
            <a href="./${guide.slug}/">
              <h2 class="guides-item-title">${escapeHtml(content.title)}</h2>
              <p class="guides-item-desc">${escapeHtml(content.description)}</p>
              <p class="guides-item-meta">${escapeHtml(guide.publishedDate)}</p>
            </a>
          </li>`;
  }).join("\n");

  return `<!DOCTYPE html>
<html lang="${loc.code}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#ffffff" />
    <title>${escapeHtml(loc.indexPageTitle)}</title>
    <meta name="description" content="${escapeHtml(loc.indexDescription)}" />
    <link rel="canonical" href="${canonical}" />
${hreflangTags}
    <link rel="alternate" type="text/markdown" href="${SITE_ORIGIN}llms.md" title="Perfs LLM Documentation" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Perfs" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:title" content="${escapeHtml(loc.indexPageTitle)}" />
    <meta property="og:description" content="${escapeHtml(loc.indexDescription)}" />
    <meta property="og:locale" content="${loc.ogLocale}" />
${ogLocaleAlternates}
    <meta property="og:image" content="${ogImageUrl}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(loc.indexPageTitle)}" />
    <meta name="twitter:description" content="${escapeHtml(loc.indexDescription)}" />
    <meta name="twitter:image" content="${ogImageUrl}" />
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
${jsonLd}
    </script>
  </head>
  <body>
    <header class="site-header" id="site-header">
      <div class="header-inner">
        <a class="brand" href="${homeHref}" aria-label="${escapeHtml(loc.homeAria)}">
          ${renderBrandSvg()}
          <span class="brand-name">Perfs</span>
        </a>

        <nav class="header-nav" aria-label="${escapeHtml(loc.navAria)}">
          <a class="nav-link is-active nav-hide-mobile" href="./" aria-current="page">${escapeHtml(loc.navGuides)}</a>
          <a class="nav-link nav-hide-mobile" href="${homeHref}#compare">${escapeHtml(loc.navCompare)}</a>
          <a class="nav-link nav-hide-mobile" href="${homeHref}#install">${escapeHtml(loc.navInstall)}</a>
          <a
            class="nav-link"
            href="${REPO_URL}"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          ${renderGuideLangControl(localeCode, base, null)}
        </nav>
      </div>
    </header>

    <main class="guide-main">
      <div class="container">
        <div class="guides-index-header">
          <h1 class="guide-title">${escapeHtml(loc.indexTitle)}</h1>
          <p class="guides-index-lead">
            ${escapeHtml(loc.indexLead)}
          </p>
        </div>

        <ul class="guides-list">
${listItems}
        </ul>
      </div>
    </main>

${renderGuidesFooter(localeCode, base, "./", null)}

    <script>
      (() => {
        const header = document.getElementById("site-header");
        if (header) {
          const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 12);
          onScroll();
          window.addEventListener("scroll", onScroll, { passive: true });
        }
        const langSelect = document.getElementById("guide-lang-select");
        if (langSelect) {
          langSelect.addEventListener("change", (e) => {
            const target = e.target.value;
            if (target && target !== "./") {
              window.location.assign(target + window.location.hash);
            }
          });
        }
      })();
    </script>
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

  const guideIndexAltBlock = [
    ...GUIDE_LOCALE_ORDER.map(
      (code) =>
        `    <xhtml:link rel="alternate" hreflang="${code}" href="${getGuideIndexCanonical(code)}" />`
    ),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${getGuideIndexCanonical("en")}" />`,
  ].join("\n");

  const guideUrls = [
    ...GUIDE_LOCALE_ORDER.map(
      (code) => `  <url>
    <loc>${getGuideIndexCanonical(code)}</loc>
    <lastmod>${todayIso}</lastmod>
${guideIndexAltBlock}
  </url>`
    ),
    ...GUIDES.flatMap((guide) => {
      const articleAltBlock = [
        ...GUIDE_LOCALE_ORDER.map(
          (code) =>
            `    <xhtml:link rel="alternate" hreflang="${code}" href="${getGuideCanonical(code, guide.slug)}" />`
        ),
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${getGuideCanonical("en", guide.slug)}" />`,
      ].join("\n");
      return GUIDE_LOCALE_ORDER.map(
        (code) => `  <url>
    <loc>${getGuideCanonical(code, guide.slug)}</loc>
    <lastmod>${guide.modifiedDate}</lastmod>
${articleAltBlock}
  </url>`
      );
    }),
  ].join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml"
>
${urls}
${guideUrls}
</urlset>
`;
}

function renderLlmsMarkdown() {
  return `# Perfs

> Free, open-source macOS and Windows batch EXIF metadata editor designed exclusively for analog film photography scans (Noritsu, Fujifilm Frontier, Pakon, and camera scanning).

Perfs lets film photographers batch-assign real film cameras, manual lenses, film stocks, and chronological frame timestamps to scanned rolls on macOS and Windows without overwriting original lab files or sending any data off-device.

## Quick Facts

- **Current Version:** ${displayVersion}
- **Platforms:** macOS Universal (Apple Silicon & Intel) & Windows 10/11 (64-bit)
- **Price:** Free
- **License:** MIT Open-Source License
- **Direct Downloads:** [macOS Universal (.dmg)](${MAC_DOWNLOAD_URL}) · [Windows 64-bit (.exe)](${WIN_DOWNLOAD_URL})
- **Privacy:** Photo processing runs 100% locally via Rust (\`little_exif\`), with zero accounts and zero telemetry. Background gear catalog sync and signed auto-updates are enabled by default and can both be disabled in Settings. Optional API keys are stored in the OS Keychain / Credential Manager and sent only to the chosen provider.

## Landing Pages

- [English (Default)](${LOCALE_META.en.canonical}): Main macOS & Windows download and product overview
- [繁體中文（香港）](${LOCALE_META["zh-HK"].canonical}): Hong Kong Traditional Chinese edition
- [繁體中文（台灣）](${LOCALE_META["zh-TW"].canonical}): Taiwan Traditional Chinese edition
- [日本語](${LOCALE_META.ja.canonical}): Japanese edition

## Core Features

- **Roll-Based Import & Cloud Links:** Drag and drop local scan folders or \`.zip\` archives, open via Finder / File Explorer ("Open With", Dock drop, or dragging onto \`Perfs.exe\`), or paste public share links from Google Drive, Dropbox, Nextcloud, or direct \`.zip\` URLs (no API key or sign-in required) with automatic subfolder-to-roll splitting.
- **Strictly Analog Gear & Film Catalog:** Offline-ready bundled catalog with 140 film cameras (35mm, Half-Frame, 120 medium format, and Disposable cameras), 66 manual/analog lenses, and 54 film stocks with digital bodies filtered out. Selecting a disposable camera auto-fills its fixed lens, focal length, aperture, shutter speed, film stock, and ISO.
- **Per-Frame Overrides, Orientation, Negative Preview, OCR & Clipboard:** Multi-select frames in the darkroom contact sheet (\`Shift + Click\` / \`Cmd + Click\` on macOS / \`Ctrl + Click\` on Windows) for mid-roll lens changes; rotate frames losslessly (\`Cmd/Ctrl + ]\` / \`[\`, hover buttons, right-click menu, or Inspector) with double-rotation-free previews and mirrored EXIF (\`2/4/5/7\`) protection; opt in to preview-only adaptive negative scan inversion (Color / B&W toggle & one-click Restore Original); detect quartz film date imprints offline via native macOS Vision / Windows OCR (\`YY/MM/DD\` & \`DD/MM/YY\`); auto-increment frame timestamps (\`+10s\` to \`+5m\`) with duplicate-timestamp Auto-Stagger; and right-click thumbnails to copy/paste metadata or JSON cleanly.
- **Interactive Map, Location Tagging & Optional AI Lookup (BYOK):** Manually search places via OpenStreetMap Nominatim (or paste \`lat, lng\` offline), drag pins and compass heading wedges on an interactive Leaflet map (OpenStreetMap default; optional CARTO Voyager / Positron with OS-keyring key), and batch-apply with the filmstrip Range Slider. Optionally estimate location and heading using your own API key (**Google Gemini AI Studio**, **Google Vertex AI**, **OpenAI**, **OpenRouter**, **Cloudflare Workers AI**, **Cloudflare AI Gateway** \`/compat\` Stored Keys, or custom/local Ollama & LM Studio) with a searchable vision-model combobox, sending a temporary 1280px metadata-stripped preview (local face blurring runs on macOS Vision; Windows shows a warning) and toggleable OCR hints. After a successful lookup, only the returned place name is automatically sent to OpenStreetMap Nominatim for landmark coordinate calibration (0.3–50 km guard, one-click revert to raw AI estimate).
- **Non-Destructive Export, Direct Export Targets & Platform Integration:** Writes standard ASCII EXIF tags (including lossless \`Orientation\`, confirmed GPS, and heading) into new copies (\`JPEG\`, \`TIFF\`, \`PNG\`, \`WebP\`, \`DNG\`), hands rolls straight off to **Adobe Lightroom Classic**, **Adobe Lightroom**, or **Darktable** with optional editor-specific \`.xmp\` sidecars (\`<filename>.<ext>.xmp\` for Darktable, \`<stem>.xmp\` for Lightroom Classic) syncing \`<tiff:Orientation>\`, preserves or replaces scanner \`Make\` / \`Model\` tags, strips unwanted scanner GPS tags by default, reveals folders in Finder or File Explorer, and optionally creates dedicated Apple Photos albums on macOS (\`{roll}\`, \`{date}\`, \`{film}\`, \`{camera}\`, \`{lab}\`).
- **Multi-Language Interface:** Localized in English, 繁體中文（香港）, 繁體中文（台灣）, and 日本語 with dynamic OS file manager labels while always writing universal ASCII EXIF metadata.

## Written EXIF Tags

- \`Make\` / \`Model\`: Written in Replace Scanner mode (or logged in \`ImageDescription\` / \`UserComment\` in Keep Scanner mode)
- \`LensMake\` / \`LensModel\`: Roll-wide default and per-frame mid-roll override
- \`FocalLength\` / \`FNumber\` / \`ExposureTime\` / \`ISO\`: Optical specs and box/override ISO
- \`ImageDescription\` / \`UserComment\`: Clean ASCII film stock and roll/lab notes (e.g. \`Film: Kodak Portra 400 · Pushed +1\`)
- \`DateTimeOriginal\` / \`CreateDate\` / \`ModifyDate\`: Sequential or custom per-frame timestamps
- \`Software\`: Written as \`Perfs\` in Replace Scanner mode
- \`Orientation\` (and \`.xmp\` \`<tiff:Orientation>\`): Updated losslessly on modified export copies only (no pixel re-encoding); mirrored values (\`2/4/5/7\`) preserved as-is
- \`GPS*\` / \`GPSInfo\`: Writes confirmed \`GPSLatitude\`, \`GPSLongitude\`, and optional \`GPSImgDirection\` (\`GPSImgDirectionRef\`); strips unwanted scanner GPS tags by default on export

## macOS Installation

1. Download the latest Universal \`.dmg\` from [GitHub Releases](${RELEASES_LATEST_URL}) and drag \`Perfs.app\` to \`/Applications\`.
2. Because the Public Beta is currently unsigned/unnotarized, click Done (not Move to Bin) and approve first launch in \`System Settings -> Privacy & Security -> Open Anyway\`.
3. If macOS still warns that the app is blocked or damaged, clear the quarantine attribute once in Terminal: \`xattr -cr /Applications/Perfs.app\`.

## Windows Installation

1. Download the latest 64-bit \`-setup.exe\` (NSIS) installer from [GitHub Releases](${RELEASES_LATEST_URL}). WebView2 Runtime is built into Windows 11 and automatically installed on Windows 10 if needed.
2. Because the release does not use a commercial EV code-signing certificate, Windows Defender SmartScreen may show "Windows protected your PC" on first run: click **More info** and then **Run anyway**.
3. Note that Apple Photos album auto-import is macOS-exclusive; on Windows, exported folders open in File Explorer.

## Guides

${GUIDES.flatMap((guide) =>
  GUIDE_LOCALE_ORDER.map((code) => {
    const content = guide.locales[code];
    return `- [${content.title} (${GUIDE_LOCALES[code].switcherLabel})](${getGuideCanonical(code, guide.slug)}): ${content.description}`;
  })
).join("\n")}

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

for (const localeCode of GUIDE_LOCALE_ORDER) {
  const loc = GUIDE_LOCALES[localeCode];
  const guidesIndexDir = path.join(DOCS_DIR, loc.prefix, "guides");
  fs.mkdirSync(guidesIndexDir, { recursive: true });
  const indexOutPath = path.join(guidesIndexDir, "index.html");
  fs.writeFileSync(indexOutPath, renderGuidesIndexHtml(localeCode), "utf8");
  console.log(`Generated ${path.relative(ROOT_DIR, indexOutPath)}`);

  for (const guide of GUIDES) {
    const guideDir = path.join(guidesIndexDir, guide.slug);
    fs.mkdirSync(guideDir, { recursive: true });
    const guideOutPath = path.join(guideDir, "index.html");
    fs.writeFileSync(guideOutPath, renderGuideHtml(guide, localeCode), "utf8");
    console.log(`Generated ${path.relative(ROOT_DIR, guideOutPath)}`);
  }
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
