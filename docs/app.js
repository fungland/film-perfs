(() => {
  const STORAGE_LOCALE_KEY = "perfs_landing_locale";
  const GITHUB_RELEASES_API =
    "https://api.github.com/repos/fungland/film-perfs/releases/latest";
  const GITHUB_RELEASES_LIST_API =
    "https://api.github.com/repos/fungland/film-perfs/releases?per_page=1";
  const FALLBACK_VERSION = "v1.0.0-beta.13";
  const FALLBACK_DOWNLOAD_URL =
    "https://github.com/fungland/film-perfs/releases/latest";

  const TRANSLATIONS = {
    en: {
      pageTitle: "Perfs | Free Film Scan EXIF Editor for macOS & Windows",
      metaDescription:
        "Batch-tag real film cameras, manual lenses, film stocks, and frame timestamps into lab scans on macOS and Windows without touching original files. Free and open source.",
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
        ctaMac: "Download for macOS",
        ctaWin: "Download for Windows",
        altMac: "Also available for macOS (.dmg)",
        altWin: "Also available for Windows (.exe)",
        metaTemplate: "{version} · Free · macOS & Windows",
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
        presets: {
          leica: {
            label: "Leica M6 TTL · Kodak Portra 400",
            beforeCamera: "NORITSU KOKI EZ Controller",
            beforeLens: "Not recorded",
            beforeFilm: "Not recorded",
            beforeDate: "2026:12:15 18:12:00 (same for all 36 frames)",
            beforeGps: "Lab scanner GPS tag present",
            afterCamera: "Leica M6 TTL",
            afterLens: "Summicron-M 35mm f/2 ASPH (35mm f/2)",
            afterFilm: "Kodak Portra 400 · ISO 400",
            afterDate: "2026:12:15 10:00:00 (+1m per frame)",
            afterGps: "Central, Hong Kong · 22.2819° N, 114.1585° E · 315° NW",
          },
          nikon: {
            label: "Nikon FM3A · Ilford HP5 Plus 400",
            beforeCamera: "FUJIFILM Frontier SP-3000",
            beforeLens: "Not recorded",
            beforeFilm: "Not recorded",
            beforeDate: "2026:12:15 17:45:00 (same for all 36 frames)",
            beforeGps: "Not recorded",
            afterCamera: "Nikon FM3A",
            afterLens: "AI-S Nikkor 50mm f/1.4 (50mm f/1.4)",
            afterFilm: "Ilford HP5 Plus 400 · ISO 400",
            afterDate: "2026:08:28 10:00:00 (OCR +1m/frame)",
            afterGps: "Clean (no GPS tag)",
          },
          quicksnap: {
            label: "Fujifilm QuickSnap Flash 400",
            beforeCamera: "Noritsu HS-1800 Lab Scan",
            beforeLens: "Not recorded",
            beforeFilm: "Not recorded",
            beforeDate: "2026:12:15 19:05:00 (same for all 27 frames)",
            beforeGps: "Lab scanner GPS tag present",
            afterCamera: "Fujifilm QuickSnap Flash 400",
            afterLens: "32mm f/10 Fixed (1/140s)",
            afterFilm: "Fujifilm Superia X-TRA 400 · ISO 400",
            afterDate: "2026:12:15 10:00:00 (+1m per frame)",
            afterGps: "Stripped automatically",
          },
        },
      },
      workflow: {
        title: "From lab delivery to organized archive in four steps.",
        step1Title: "Drop folders, ZIPs, or cloud links",
        step1Desc:
          "Import local roll folders, compressed ZIP downloads, or paste public Google Drive, Dropbox, and Nextcloud links with automatic roll splitting.",
        step2Title: "Tag gear, date imprints, and times",
        step2Desc:
          "Pick from 140+ analog cameras, manual lenses, and film stocks. Read quartz date imprints offline via OCR, override lenses mid-roll, and auto-stagger timestamps.",
        step3Title: "Pin locations on a map or with optional AI",
        step3Desc:
          "Search places with OpenStreetMap Nominatim, drag the pin and compass heading wedge, batch-apply with the range slider, or use BYOK AI visual clues.",
        step4Title: "Export clean copies or Apple Photos",
        step4Desc:
          "Write universal ASCII EXIF (including confirmed GPS and heading) into JPEG, TIFF, PNG, WebP, or DNG copies and reveal folders in Finder or File Explorer.",
      },
      highlights: {
        row1Title: "Built strictly for film photography.",
        row1Desc:
          "Digital bodies are filtered out of the built-in catalog. Choose 35mm SLRs, rangefinders, medium format bodies, or disposable cameras with automatic lens, aperture, shutter, and ISO fill. Right-click any thumbnail to copy and paste metadata cleanly across frames.",
        row2Title: "Offline date OCR and flexible location tools.",
        row2Desc:
          "Detect orange-red quartz date stamps offline using native macOS Vision or Windows OCR. Tag shooting spots manually on OpenStreetMap (or optional CARTO with your own key), or opt in to BYOK AI location lookup with local face blurring.",
        row3Title: "Non-destructive and offline by default.",
        row3Desc:
          "Original lab scans are never overwritten and unwanted scanner GPS tags are stripped by default. Perfs requires zero accounts or telemetry; optional AI and map keys stay exclusively inside your OS Keychain or Credential Manager.",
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
        troubleshootSummary: "Still blocked or seeing a \"damaged\" warning?",
        troubleshootDesc:
          "Open Terminal and run this command once to clear the macOS quarantine attribute:",
        copyBtn: "Copy",
        copiedBtn: "Copied",
        winStep1Title: "Run the Windows 64-bit installer",
        winStep1Desc:
          "Launch the downloaded .exe installer. WebView2 Runtime is built into Windows 11 and installed automatically on Windows 10 if needed.",
        winStep2Title: "Approve SmartScreen on first run",
        winStep2Desc:
          "If Windows Defender SmartScreen displays \"Windows protected your PC\", click More info and then click Run anyway.",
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
      pageTitle: "Perfs | 免費 macOS & Windows 菲林掃描 EXIF 批次寫入工具",
      metaDescription:
        "專為 macOS 同 Windows 而設嘅免費開源菲林掃描 EXIF 工具，批次寫入菲林相機、手動鏡頭、菲林型號同過片時間，完全唔改動沖曬原檔。",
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
        ctaMac: "下載 macOS 版",
        ctaWin: "下載 Windows 版",
        altMac: "亦支援 macOS（.dmg）下載",
        altWin: "亦支援 Windows 10/11（.exe）下載",
        metaTemplate: "{version} · 免費 · macOS & Windows",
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
        presets: {
          leica: {
            label: "Leica M6 TTL · Kodak Portra 400",
            beforeCamera: "NORITSU KOKI EZ Controller",
            beforeLens: "沒有記錄",
            beforeFilm: "沒有記錄",
            beforeDate: "2026:12:15 18:12:00（全筒 36 張時間相同）",
            beforeGps: "帶有沖曬舖掃描器 GPS 座標",
            afterCamera: "Leica M6 TTL",
            afterLens: "Summicron-M 35mm f/2 ASPH (35mm f/2)",
            afterFilm: "Kodak Portra 400 · ISO 400",
            afterDate: "2026:12:15 10:00:00（每張自動 +1m）",
            afterGps: "香港中環 · 22.2819° N, 114.1585° E · 315° NW",
          },
          nikon: {
            label: "Nikon FM3A · Ilford HP5 Plus 400",
            beforeCamera: "FUJIFILM Frontier SP-3000",
            beforeLens: "沒有記錄",
            beforeFilm: "沒有記錄",
            beforeDate: "2026:12:15 17:45:00（全筒 36 張時間相同）",
            beforeGps: "沒有記錄",
            afterCamera: "Nikon FM3A",
            afterLens: "AI-S Nikkor 50mm f/1.4 (50mm f/1.4)",
            afterFilm: "Ilford HP5 Plus 400 · ISO 400",
            afterDate: "2026:08:28 10:00:00（OCR +1m/張）",
            afterGps: "無 GPS 座標",
          },
          quicksnap: {
            label: "Fujifilm QuickSnap Flash 400（即棄相機）",
            beforeCamera: "Noritsu HS-1800 Lab Scan",
            beforeLens: "沒有記錄",
            beforeFilm: "沒有記錄",
            beforeDate: "2026:12:15 19:05:00（全筒 27 張時間相同）",
            beforeGps: "帶有沖曬舖掃描器 GPS 座標",
            afterCamera: "Fujifilm QuickSnap Flash 400",
            afterLens: "32mm f/10 Fixed (1/140s)",
            afterFilm: "Fujifilm Superia X-TRA 400 · ISO 400",
            afterDate: "2026:12:15 10:00:00（每張自動 +1m）",
            afterGps: "匯出時自動清除",
          },
        },
      },
      workflow: {
        title: "由收相到入相簿，四個步驟輕鬆搞掂。",
        step1Title: "拖放資料夾、ZIP 或雲端連結",
        step1Desc:
          "支援直接拖入本機資料夾與 .zip 壓縮檔，或者貼上 Google Drive、Dropbox、Nextcloud 公開連結，自動按筒分拆。",
        step2Title: "填寫器材、偵測日期印與順時",
        step2Desc:
          "內建 140+ 款菲林機、手動鏡及菲林型號。支援離線 OCR 讀取日期印、多選中段換鏡，並按檔名自動遞增過片時間。",
        step3Title: "地圖定位或可選 AI 推測朝向",
        step3Desc:
          "以 OpenStreetMap 搜尋地名、拖曳大頭針與朝向扇形，透過範圍滑桿批次套用，亦支援自備金鑰 AI 從畫面線索推測座標。",
        step4Title: "非破壞性匯出並打開資料夾",
        step4Desc:
          "將標準 ASCII EXIF（含已確認嘅 GPS 與朝向）寫入全新副本，自動喺 Finder 或檔案總管顯示（macOS 另支援 Apple 相簿匯入）。",
      },
      highlights: {
        row1Title: "純粹為菲林攝影而設。",
        row1Desc:
          "內建器材庫嚴格排除數碼相機，涵蓋 135 單反、旁軸、120 中片幅以至即棄相機，自動填妥固定鏡頭、光圈快門同 ISO。縮圖右鍵即可複製並無損貼上指定欄位。",
        row2Title: "離線日期印 OCR 與彈性定位工具。",
        row2Desc:
          "採用系統原生 macOS Vision / Windows OCR 離線辨識橘紅日期印。支援免費 OpenStreetMap 地圖（可選自備金鑰 CARTO），亦提供本機模糊人臉嘅自選 BYOK AI 推測。",
        row3Title: "原檔絲毫無損，預設完全離線。",
        row3Desc:
          "沖曬原檔維持不變，掃描器殘留嘅 GPS 預設自動清除。零帳號、零遙測追蹤，可選嘅 AI 與 CARTO 金鑰只會安全存放喺系統鑰匙圈或認證管理員。",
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
        copiedBtn: "已複製",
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
      pageTitle: "Perfs | 免費 macOS & Windows 底片掃描 EXIF 批次寫入工具",
      metaDescription:
        "專為 macOS 與 Windows 打造的免費開源底片掃描 EXIF 工具，批次寫入底片相機、手動鏡頭、底片型號與過片時間，完全不更動沖印店原始檔。",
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
        ctaMac: "下載 macOS 版",
        ctaWin: "下載 Windows 版",
        altMac: "亦提供 macOS（.dmg）下載",
        altWin: "亦提供 Windows 10/11（.exe）下載",
        metaTemplate: "{version} · 免費 · macOS & Windows",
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
        presets: {
          leica: {
            label: "Leica M6 TTL · Kodak Portra 400",
            beforeCamera: "NORITSU KOKI EZ Controller",
            beforeLens: "未紀錄",
            beforeFilm: "未紀錄",
            beforeDate: "2026:12:15 18:12:00（整捲 36 張時間相同）",
            beforeGps: "含有沖印店掃描器 GPS 座標",
            afterCamera: "Leica M6 TTL",
            afterLens: "Summicron-M 35mm f/2 ASPH (35mm f/2)",
            afterFilm: "Kodak Portra 400 · ISO 400",
            afterDate: "2026:12:15 10:00:00（每張自動 +1m）",
            afterGps: "香港中環 · 22.2819° N, 114.1585° E · 315° NW",
          },
          nikon: {
            label: "Nikon FM3A · Ilford HP5 Plus 400",
            beforeCamera: "FUJIFILM Frontier SP-3000",
            beforeLens: "未紀錄",
            beforeFilm: "未紀錄",
            beforeDate: "2026:12:15 17:45:00（整捲 36 張時間相同）",
            beforeGps: "未紀錄",
            afterCamera: "Nikon FM3A",
            afterLens: "AI-S Nikkor 50mm f/1.4 (50mm f/1.4)",
            afterFilm: "Ilford HP5 Plus 400 · ISO 400",
            afterDate: "2026:08:28 10:00:00（OCR +1m/張）",
            afterGps: "無 GPS 座標",
          },
          quicksnap: {
            label: "Fujifilm QuickSnap Flash 400（一次性相機）",
            beforeCamera: "Noritsu HS-1800 Lab Scan",
            beforeLens: "未紀錄",
            beforeFilm: "未紀錄",
            beforeDate: "2026:12:15 19:05:00（整捲 27 張時間相同）",
            beforeGps: "含有沖印店掃描器 GPS 座標",
            afterCamera: "Fujifilm QuickSnap Flash 400",
            afterLens: "32mm f/10 Fixed (1/140s)",
            afterFilm: "Fujifilm Superia X-TRA 400 · ISO 400",
            afterDate: "2026:12:15 10:00:00（每張自動 +1m）",
            afterGps: "匯出時自動清除",
          },
        },
      },
      workflow: {
        title: "從收到掃描檔到歸檔，四個步驟完成。",
        step1Title: "拖放資料夾、ZIP 或雲端連結",
        step1Desc:
          "支援直接拖入本機資料夾與 .zip 壓縮檔，或貼上 Google Drive、Dropbox、Nextcloud 公開連結，自動依底片捲分組。",
        step2Title: "填寫器材、偵測日期印與順時",
        step2Desc:
          "內建 140+ 款底片機、手動鏡與底片型號。支援離線 OCR 讀取日期印、多選捲中換鏡，並依檔名自動遞增過片時間。",
        step3Title: "地圖定位或選用 AI 推測朝向",
        step3Desc:
          "透過 OpenStreetMap 搜尋地名、拖曳標記與朝向扇形，並以範圍滑桿批次套用，亦支援自備金鑰 AI 從畫面線索推測座標。",
        step4Title: "非破壞性匯出並開啟輸出資料夾",
        step4Desc:
          "將標準 ASCII EXIF（含已確認的 GPS 與朝向）寫入全新副本，自動在 Finder 或檔案總管顯示（macOS 另支援 Apple 相簿匯入）。",
      },
      highlights: {
        row1Title: "專為底片攝影打造。",
        row1Desc:
          "內建器材庫嚴格排除數位相機，收錄 135 單眼、旁軸、120 中片幅與一次性相機，自動填入固定鏡頭、光圈快門與 ISO。縮圖右鍵即可複製並無損貼上指定欄位。",
        row2Title: "離線日期印 OCR 與彈性定位工具。",
        row2Desc:
          "採用系統原生 macOS Vision / Windows OCR 離線辨識橘紅日期印。支援免費 OpenStreetMap 地圖（可選自備金鑰 CARTO），亦提供本機模糊人臉的選用 BYOK AI 推測。",
        row3Title: "原檔絲毫無損，預設完全離線。",
        row3Desc:
          "沖印店原檔維持不變，掃描器殘留的 GPS 預設自動清除。免帳號、零遙測追蹤，選用的 AI 與 CARTO 金鑰僅安全儲存於系統鑰匙圈或認證管理員。",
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
        copiedBtn: "已複製",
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
      pageTitle: "Perfs | macOS & Windows 無料フィルムスキャン EXIF 一括編集ツール",
      metaDescription:
        "フィルムカメラ本体・オールドレンズ・銘柄・撮影日時を元のスキャン画像を変更せず一括で EXIF に書き込める無料オープンソース macOS・Windows アプリ。",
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
        ctaMac: "macOS 版をダウンロード",
        ctaWin: "Windows 版をダウンロード",
        altMac: "macOS 版（.dmg）もダウンロード可能",
        altWin: "Windows 10/11 版（.exe）もダウンロード可能",
        metaTemplate: "{version} · 無料 · macOS & Windows 対応",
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
        presets: {
          leica: {
            label: "Leica M6 TTL · Kodak Portra 400",
            beforeCamera: "NORITSU KOKI EZ Controller",
            beforeLens: "記録なし",
            beforeFilm: "記録なし",
            beforeDate: "2026:12:15 18:12:00（全 36 枚同一日時）",
            beforeGps: "スキャナーの GPS タグあり",
            afterCamera: "Leica M6 TTL",
            afterLens: "Summicron-M 35mm f/2 ASPH (35mm f/2)",
            afterFilm: "Kodak Portra 400 · ISO 400",
            afterDate: "2026:12:15 10:00:00（コマごとに +1m）",
            afterGps: "香港・中環 · 22.2819° N, 114.1585° E · 315° NW",
          },
          nikon: {
            label: "Nikon FM3A · Ilford HP5 Plus 400",
            beforeCamera: "FUJIFILM Frontier SP-3000",
            beforeLens: "記録なし",
            beforeFilm: "記録なし",
            beforeDate: "2026:12:15 17:45:00（全 36 枚同一日時）",
            beforeGps: "記録なし",
            afterCamera: "Nikon FM3A",
            afterLens: "AI-S Nikkor 50mm f/1.4 (50mm f/1.4)",
            afterFilm: "Ilford HP5 Plus 400 · ISO 400",
            afterDate: "2026:08:28 10:00:00（OCR +1m/コマ）",
            afterGps: "GPS なし",
          },
          quicksnap: {
            label: "Fujifilm 写ルンです / QuickSnap 400",
            beforeCamera: "Noritsu HS-1800 Lab Scan",
            beforeLens: "記録なし",
            beforeFilm: "記録なし",
            beforeDate: "2026:12:15 19:05:00（全 27 枚同一日時）",
            beforeGps: "スキャナーの GPS タグあり",
            afterCamera: "Fujifilm QuickSnap Flash 400",
            afterLens: "32mm f/10 Fixed (1/140s)",
            afterFilm: "Fujifilm Superia X-TRA 400 · ISO 400",
            afterDate: "2026:12:15 10:00:00（コマごとに +1m）",
            afterGps: "書き出し時に自動削除",
          },
        },
      },
      workflow: {
        title: "現像データの受け取りから整理まで 4 ステップ。",
        step1Title: "フォルダ・ZIP・URL を読み込み",
        step1Desc:
          "ローカルのフォルダや .zip ファイルのドロップに加え、Google Drive・Dropbox・Nextcloud の公開リンクもロールごとに自動分類します。",
        step2Title: "機材・日付写し込み OCR・連番日時",
        step2Desc:
          "140 種類以上のフィルムカメラ・マニュアルレンズ・銘柄を収録。日付写し込みのオフライン読み取り、途中レンズ変更、時刻の自動連番に対応します。",
        step3Title: "地図ピン調整または任意の AI 場所推測",
        step3Desc:
          "OpenStreetMap 検索でピンと方角アイコンを調整して範囲スライダーで一括適用。ご自身の API キーで AI から座標と方角を推測することも可能です。",
        step4Title: "非破壊書き出し＆出力先を開く",
        step4Desc:
          "確定した GPS や方角を含む標準 ASCII EXIF を新しいコピーへ書き出し、Finder やエクスプローラーで表示します（macOS は Apple 写真アルバム作成に対応）。",
      },
      highlights: {
        row1Title: "フィルム写真だけのために設計。",
        row1Desc:
          "内蔵カタログからデジタルカメラを除外。35mm 一眼レフ、レンジファインダー、中判カメラ、レンズ付きフィルムまで対応し、固定レンズや基準 ISO も自動入力。右クリックで項目のコピー＆貼り付けも可能です。",
        row2Title: "オフライン日付 OCR と柔軟な位置情報ツール。",
        row2Desc:
          "macOS Vision / Windows 標準 OCR でオレンジ色の写し込み日付をオフライン検出。無料の OpenStreetMap（任意の CARTO キー対応）に加え、ローカル顔ぼかしを備えた BYOK AI 場所推測も選べます。",
        row3Title: "元データはそのまま、標準でオフライン完結。",
        row3Desc:
          "オリジナル画像は一切書き換えません。不要なスキャナー GPS タグは標準で削除し、アカウントやデータ収集はゼロ。任意の AI / CARTO キーは OS のキーチェーン・資格情報マネージャーにのみ保存されます。",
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
        copiedBtn: "コピー済み",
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

  const LOCALE_PATHS = {
    en: "",
    "zh-HK": "zh-hk/",
    "zh-TW": "zh-tw/",
    ja: "ja/",
  };

  const CRAWLER_UA_RE =
    /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|google/i;

  function getSavedLocale() {
    try {
      const saved = localStorage.getItem(STORAGE_LOCALE_KEY);
      if (saved && TRANSLATIONS[saved]) return saved;
    } catch {
      // Ignore storage access errors
    }
    return null;
  }

  function saveLocalePreference(locale) {
    try {
      localStorage.setItem(STORAGE_LOCALE_KEY, locale);
    } catch {
      // Ignore storage quota errors
    }
  }

  function detectBrowserLocale() {
    const candidates =
      Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language || "en"];

    for (const raw of candidates) {
      const lower = String(raw || "").toLowerCase();
      if (
        lower === "zh-hk" ||
        lower === "zh-mo" ||
        lower.startsWith("zh-hant-hk") ||
        lower.startsWith("zh-hant-mo")
      ) {
        return "zh-HK";
      }
      if (
        lower === "zh-tw" ||
        lower === "zh-hant" ||
        lower.startsWith("zh-hant-tw")
      ) {
        return "zh-TW";
      }
      if (lower === "ja" || lower.startsWith("ja-")) {
        return "ja";
      }
      if (lower === "en" || lower.startsWith("en-")) {
        return "en";
      }
    }

    return "en";
  }

  function resolveKey(obj, path) {
    return path.split(".").reduce((acc, part) => (acc ? acc[part] : undefined), obj);
  }

  const pageLocale =
    (document.body && document.body.dataset && document.body.dataset.pageLocale) ||
    "en";
  const assetBase =
    (document.body && document.body.dataset && document.body.dataset.assetBase) ||
    "./";

  function getLocaleHref(targetLocale) {
    const slug = Object.prototype.hasOwnProperty.call(LOCALE_PATHS, targetLocale)
      ? LOCALE_PATHS[targetLocale]
      : "";
    return assetBase + slug;
  }

  function maybeRedirectRootLocale() {
    if (pageLocale !== "en") return false;
    const saved = getSavedLocale();
    if (saved === "en") return false;
    if (CRAWLER_UA_RE.test(navigator.userAgent || "")) return false;
    const target = saved || detectBrowserLocale();
    if (target === "zh-HK" || target === "zh-TW" || target === "ja") {
      window.location.replace(getLocaleHref(target) + window.location.hash);
      return true;
    }
    return false;
  }

  function detectVisitorOS() {
    const uaDataPlatform =
      navigator.userAgentData && typeof navigator.userAgentData.platform === "string"
        ? navigator.userAgentData.platform
        : "";
    const hint = `${uaDataPlatform} ${navigator.platform || ""} ${navigator.userAgent || ""}`;
    return /win/i.test(hint) ? "windows" : "macos";
  }

  let activeLocale = TRANSLATIONS[pageLocale] ? pageLocale : "en";
  let activeVersion = FALLBACK_VERSION;
  let visitorOs = detectVisitorOS();
  let activeInstallOs = visitorOs;
  let macDownloadUrl = FALLBACK_DOWNLOAD_URL;
  let winDownloadUrl = FALLBACK_DOWNLOAD_URL;
  let activeExifState = "after";
  let activePresetKey = "leica";
  let activePreviewTheme = "dark";

  function updateDownloadButtons() {
    const dict = TRANSLATIONS[activeLocale] || TRANSLATIONS.en;
    const isWin = visitorOs === "windows";
    const primaryUrl = isWin ? winDownloadUrl : macDownloadUrl;
    const secondaryUrl = isWin ? macDownloadUrl : winDownloadUrl;
    const primaryLabel = isWin ? dict.hero.ctaWin : dict.hero.ctaMac;
    const secondaryLabel = isWin ? dict.hero.altMac : dict.hero.altWin;

    document.querySelectorAll("[data-download-primary]").forEach((btn) => {
      btn.setAttribute("href", primaryUrl);
    });
    document.querySelectorAll("[data-download-primary-label]").forEach((el) => {
      el.textContent = primaryLabel;
    });
    document.querySelectorAll("[data-download-secondary]").forEach((link) => {
      link.setAttribute("href", secondaryUrl);
      link.textContent = secondaryLabel;
    });
  }

  function setInstallOsTab(os) {
    activeInstallOs = os === "windows" ? "windows" : "macos";
    const isWin = activeInstallOs === "windows";
    document.querySelectorAll("[data-install-os]").forEach((btn) => {
      const active = btn.getAttribute("data-install-os") === activeInstallOs;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    const macPanel = document.getElementById("install-panel-macos");
    const winPanel = document.getElementById("install-panel-windows");
    if (macPanel) macPanel.hidden = isWin;
    if (winPanel) winPanel.hidden = !isWin;
  }

  function updateReleaseMeta() {
    const dict = TRANSLATIONS[activeLocale] || TRANSLATIONS.en;
    const text = dict.hero.metaTemplate.replace("{version}", activeVersion);
    document.querySelectorAll("[data-release-meta]").forEach((el) => {
      el.textContent = text;
    });
  }

  function updateCompareView() {
    const dict = TRANSLATIONS[activeLocale] || TRANSLATIONS.en;
    const preset = dict.compare.presets[activePresetKey] || dict.compare.presets.leica;
    const isAfter = activeExifState === "after";

    const camEl = document.getElementById("exif-camera");
    const lensEl = document.getElementById("exif-lens");
    const filmEl = document.getElementById("exif-film");
    const dateEl = document.getElementById("exif-date");
    const gpsEl = document.getElementById("exif-gps");
    const timeEl = document.getElementById("compare-frame-time");
    const reticleEl = document.getElementById("compare-reticle");

    if (camEl) {
      camEl.textContent = isAfter ? preset.afterCamera : preset.beforeCamera;
    }
    if (lensEl) {
      lensEl.textContent = isAfter ? preset.afterLens : preset.beforeLens;
      lensEl.classList.toggle("is-before-muted", !isAfter);
    }
    if (filmEl) {
      filmEl.textContent = isAfter ? preset.afterFilm : preset.beforeFilm;
      filmEl.classList.toggle("is-before-muted", !isAfter);
      filmEl.classList.toggle("is-after-accent", isAfter);
    }
    if (dateEl) {
      dateEl.textContent = isAfter ? preset.afterDate : preset.beforeDate;
    }
    if (gpsEl) {
      gpsEl.textContent = isAfter ? preset.afterGps : preset.beforeGps;
      gpsEl.classList.toggle("is-before-muted", !isAfter);
    }
    if (timeEl) {
      timeEl.textContent = isAfter ? "2026-12-15 10:00" : "2026-12-15 18:12";
      timeEl.classList.toggle("is-tagged", isAfter);
    }
    if (reticleEl) {
      reticleEl.classList.toggle("is-tagged", isAfter);
    }
  }

  function applyLocale(locale) {
    activeLocale = TRANSLATIONS[locale] ? locale : "en";
    const dict = TRANSLATIONS[activeLocale];

    document.documentElement.lang = activeLocale;
    document.title = dict.pageTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta && typeof dict.metaDescription === "string") {
      descMeta.setAttribute("content", dict.metaDescription);
    }

    const langSelect = document.getElementById("lang-select");
    if (langSelect && langSelect.value !== activeLocale) {
      langSelect.value = activeLocale;
    }

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = resolveKey(dict, key);
      if (typeof val === "string") {
        el.textContent = val;
      }
    });

    const presetSelect = document.getElementById("compare-preset-select");
    if (presetSelect) {
      Array.from(presetSelect.options).forEach((opt) => {
        const entry = dict.compare.presets[opt.value];
        if (entry && entry.label) {
          opt.textContent = entry.label;
        }
      });
    }

    updateReleaseMeta();
    updateDownloadButtons();
    updateCompareView();
  }

  function pickLatestAssetUrls(releaseData) {
    const assets = Array.isArray(releaseData && releaseData.assets)
      ? releaseData.assets
      : [];
    const fallbackHtml =
      releaseData && typeof releaseData.html_url === "string"
        ? releaseData.html_url
        : FALLBACK_DOWNLOAD_URL;

    const dmgAsset =
      assets.find(
        (a) =>
          typeof a.name === "string" &&
          a.name.toLowerCase().endsWith("_universal.dmg")
      ) ||
      assets.find(
        (a) =>
          typeof a.name === "string" && a.name.toLowerCase().endsWith(".dmg")
      );

    const winAsset =
      assets.find(
        (a) =>
          typeof a.name === "string" &&
          a.name.toLowerCase().endsWith("-setup.exe")
      ) ||
      assets.find(
        (a) =>
          typeof a.name === "string" && a.name.toLowerCase().endsWith(".exe")
      ) ||
      assets.find(
        (a) =>
          typeof a.name === "string" && a.name.toLowerCase().endsWith(".msi")
      );

    macDownloadUrl =
      dmgAsset && typeof dmgAsset.browser_download_url === "string"
        ? dmgAsset.browser_download_url
        : fallbackHtml;
    winDownloadUrl =
      winAsset && typeof winAsset.browser_download_url === "string"
        ? winAsset.browser_download_url
        : fallbackHtml;
  }

  async function fetchLatestRelease() {
    try {
      let data = null;
      const latestResp = await fetch(GITHUB_RELEASES_API, {
        headers: { Accept: "application/vnd.github+json" },
      });
      if (latestResp.ok) {
        data = await latestResp.json();
      } else {
        const listResp = await fetch(GITHUB_RELEASES_LIST_API, {
          headers: { Accept: "application/vnd.github+json" },
        });
        if (listResp.ok) {
          const list = await listResp.json();
          if (Array.isArray(list) && list.length > 0) {
            data = list[0];
          }
        }
      }
      if (!data) return;

      if (typeof data.tag_name === "string" && data.tag_name.trim()) {
        activeVersion = data.tag_name.trim();
        updateReleaseMeta();
      }
      pickLatestAssetUrls(data);
      updateDownloadButtons();
    } catch {
      // Offline or GitHub API rate-limited: keep fallback Releases link gracefully
    }
  }

  function initHeaderScroll() {
    const header = document.getElementById("site-header");
    if (!header) return;
    const onScroll = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function initScrollReveal() {
    document.documentElement.classList.add("js-ready");
    const blocks = document.querySelectorAll(".reveal-block");
    if (!("IntersectionObserver" in window)) {
      blocks.forEach((b) => b.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    blocks.forEach((b) => observer.observe(b));
  }

  function initControls() {
    const langSelect = document.getElementById("lang-select");
    if (langSelect) {
      langSelect.addEventListener("change", (e) => {
        const next = e.target.value;
        saveLocalePreference(next);
        if (next !== pageLocale) {
          window.location.href = getLocaleHref(next) + window.location.hash;
          return;
        }
        applyLocale(next);
      });
    }

    document.querySelectorAll("[data-locale-link]").forEach((link) => {
      link.addEventListener("click", () => {
        const target = link.getAttribute("data-locale-link");
        if (target && TRANSLATIONS[target]) {
          saveLocalePreference(target);
        }
      });
    });

    const previewButtons = document.querySelectorAll("[data-preview-theme]");
    const showcaseImg = document.getElementById("showcase-img");
    previewButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextTheme = btn.getAttribute("data-preview-theme") || "dark";
        if (nextTheme === activePreviewTheme) return;
        activePreviewTheme = nextTheme;
        previewButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", active ? "true" : "false");
        });
        if (showcaseImg) {
          showcaseImg.setAttribute(
            "src",
            nextTheme === "light"
              ? `${assetBase}assets/preview-light.png`
              : `${assetBase}assets/preview-dark.png`
          );
        }
      });
    });

    const exifButtons = document.querySelectorAll("[data-exif-state]");
    exifButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeExifState = btn.getAttribute("data-exif-state") || "after";
        exifButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", active ? "true" : "false");
        });
        updateCompareView();
      });
    });

    const presetSelect = document.getElementById("compare-preset-select");
    if (presetSelect) {
      presetSelect.addEventListener("change", (e) => {
        activePresetKey = e.target.value;
        updateCompareView();
      });
    }

    const installOsButtons = document.querySelectorAll("[data-install-os]");
    installOsButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextOs = btn.getAttribute("data-install-os") || "macos";
        setInstallOsTab(nextOs);
      });
    });

    const copyBtn = document.getElementById("copy-xattr-btn");
    const cmdEl = document.getElementById("xattr-cmd");
    if (copyBtn && cmdEl) {
      let resetTimer = null;
      copyBtn.addEventListener("click", async () => {
        const cmd = cmdEl.textContent || "";
        try {
          await navigator.clipboard.writeText(cmd);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = cmd;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        const dict = TRANSLATIONS[activeLocale] || TRANSLATIONS.en;
        copyBtn.textContent = dict.install.copiedBtn;
        if (resetTimer) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          const currentDict = TRANSLATIONS[activeLocale] || TRANSLATIONS.en;
          copyBtn.textContent = currentDict.install.copyBtn;
        }, 2000);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (maybeRedirectRootLocale()) return;
    applyLocale(activeLocale);
    setInstallOsTab(activeInstallOs);
    initHeaderScroll();
    initScrollReveal();
    initControls();
    void fetchLatestRelease();
  });
})();
