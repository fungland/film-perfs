(() => {
  const STORAGE_LOCALE_KEY = "perfs_landing_locale";
  const GITHUB_RELEASES_API =
    "https://api.github.com/repos/fungland/film-perfs/releases/latest";
  const FALLBACK_VERSION = "v1.0.0-beta.8";
  const FALLBACK_DOWNLOAD_URL =
    "https://github.com/fungland/film-perfs/releases/latest";

  const TRANSLATIONS = {
    en: {
      pageTitle: "Perfs | Free Film Scan EXIF Editor for macOS",
      metaDescription:
        "Batch-tag real film cameras, manual lenses, film stocks, and frame timestamps into lab scans on macOS without touching original files. Free and open source.",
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
        metaTemplate: "{version} · Free · macOS Apple Silicon & Intel",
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
            afterGps: "Stripped automatically",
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
            afterDate: "2026:12:15 10:00:00 (+1m per frame)",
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
        troubleshootSummary: "Still blocked or seeing a \"damaged\" warning?",
        troubleshootDesc:
          "Open Terminal and run this command once to clear the macOS quarantine attribute:",
        copyBtn: "Copy",
        copiedBtn: "Copied",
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
      pageTitle: "Perfs | 免費 macOS 菲林掃描 EXIF 批次寫入工具",
      metaDescription:
        "專為 macOS 而設嘅免費開源菲林掃描 EXIF 工具，批次寫入菲林相機、手動鏡頭、菲林型號同過片時間，完全唔改動沖曬原檔，並支援直接匯入 Apple 相簿。",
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
        metaTemplate: "{version} · 免費 · 支援 Apple Silicon 及 Intel",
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
            afterGps: "匯出時自動清除",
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
            afterDate: "2026:12:15 10:00:00（每張自動 +1m）",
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
        step1Desc: "打開下載嘅 Universal .dmg 安裝檔，將 Perfs 圖示拖入「應用程式」。",
        step2Title: "喺私隱設定允許打開",
        step2Desc:
          "首次開啟若見到未經認證提示，請打開「系統設定 → 私隱與保安」，再撳「強制打開」即可。",
        step3Title: "之後自動檢查更新",
        step3Desc:
          "完成設定後，Perfs 會喺背景檢查已簽署嘅 GitHub 版本，日後更新只需撳一下。",
        troubleshootSummary: "仍然開唔到，或者見到「已損毀」提示？",
        troubleshootDesc: "打開「終端機」並執行以下指令一次，即可清除 macOS 隔離標記：",
        copyBtn: "複製",
        copiedBtn: "已複製",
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
      pageTitle: "Perfs | 免費 macOS 底片掃描 EXIF 批次寫入工具",
      metaDescription:
        "專為 macOS 打造的免費開源底片掃描 EXIF 工具，批次寫入底片相機、手動鏡頭、底片型號與過片時間，不更動沖印店原始檔，並支援自動建立 Apple 相簿。",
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
        metaTemplate: "{version} · 免費 · 支援 Apple Silicon 與 Intel",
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
            afterGps: "匯出時自動清除",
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
            afterDate: "2026:12:15 10:00:00（每張自動 +1m）",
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
        step1Desc: "開啟下載的 Universal .dmg 安裝檔，將 Perfs 拖入「應用程式」。",
        step2Title: "在隱私設定允許開啟",
        step2Desc:
          "若首次啟動顯示未經認證警告，請打開「系統設定 → 隱私權與安全性」，點擊「強制打開」即可。",
        step3Title: "後續自動保持最新",
        step3Desc:
          "完成後 Perfs 會在背景檢查已簽章的 GitHub 版本，日後更新只需點擊一次。",
        troubleshootSummary: "仍無法開啟，或看見「已損毀」提示？",
        troubleshootDesc: "打開「終端機」並執行以下指令一次，即可清除 macOS 隔離屬性：",
        copyBtn: "複製",
        copiedBtn: "已複製",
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
      pageTitle: "Perfs | macOS 無料フィルムスキャン EXIF 一括編集ツール",
      metaDescription:
        "フィルムカメラ本体・オールドレンズ・銘柄・撮影日時を元のスキャン画像を変更せず一括で EXIF に書き込める無料オープンソース macOS アプリ。Apple 写真への自動読み込みにも対応。",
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
        metaTemplate: "{version} · 無料 · Apple Silicon & Intel 対応",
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
            afterGps: "書き出し時に自動削除",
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
            afterDate: "2026:12:15 10:00:00（コマごとに +1m）",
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
        copiedBtn: "コピー済み",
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

  let activeLocale = TRANSLATIONS[pageLocale] ? pageLocale : "en";
  let activeVersion = FALLBACK_VERSION;
  let activeExifState = "after";
  let activePresetKey = "leica";
  let activePreviewTheme = "dark";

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
    updateCompareView();
  }

  async function fetchLatestRelease() {
    try {
      const resp = await fetch(GITHUB_RELEASES_API, {
        headers: { Accept: "application/vnd.github+json" },
      });
      if (!resp.ok) return;
      const data = await resp.json();
      if (typeof data.tag_name === "string" && data.tag_name.trim()) {
        activeVersion = data.tag_name.trim();
        updateReleaseMeta();
      }
      const assets = Array.isArray(data.assets) ? data.assets : [];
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

      const resolvedUrl =
        dmgAsset && typeof dmgAsset.browser_download_url === "string"
          ? dmgAsset.browser_download_url
          : typeof data.html_url === "string"
          ? data.html_url
          : FALLBACK_DOWNLOAD_URL;

      document.querySelectorAll("[data-download-btn]").forEach((btn) => {
        btn.setAttribute("href", resolvedUrl);
      });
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
    initHeaderScroll();
    initScrollReveal();
    initControls();
    void fetchLatestRelease();
  });
})();
