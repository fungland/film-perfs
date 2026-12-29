<div align="center">

<img src="app-icon.png" width="96" height="96" alt="Perfs" />

# Perfs

**支援 macOS 及 Windows 嘅極簡菲林掃描 EXIF 批次工具。**

[English](README.md) · **繁體中文（香港）** · [繁體中文（台灣）](README.zh-TW.md) · [日本語](README.ja.md)

[![Latest Release](https://img.shields.io/github/v/release/fungland/film-perfs?include_prereleases&style=flat-square&label=Release&color=f59e0b)](https://github.com/fungland/film-perfs/releases)
[![Platform: macOS Universal](https://img.shields.io/badge/macOS-Apple_Silicon_%26_Intel-18181b?style=flat-square)](https://github.com/fungland/film-perfs/releases)
[![Platform: Windows 10/11 x64](https://img.shields.io/badge/Windows-10%2F11_64--bit-18181b?style=flat-square)](https://github.com/fungland/film-perfs/releases)
[![本機處理 · 無追蹤統計](https://img.shields.io/badge/Local_Processing_%C2%B7_Zero_Telemetry-10b981?style=flat-square)](#privacy)
[![License: MIT](https://img.shields.io/badge/License-MIT-3f3f46?style=flat-square)](LICENSE)

</div>

> [!NOTE]
> **狀態：公開測試中（Public Beta `v1.0.0-beta.15`）**  
> Perfs 現已進入**公開測試**階段！支援 **macOS**（Universal `.dmg`，Apple Silicon 及 Intel）與 **Windows 10/11 64-bit**（`.exe`）安裝檔可於 [**Perfs 官方下載頁**](https://fungland.github.io/film-perfs/zh-hk/) 或 [GitHub Releases](https://github.com/fungland/film-perfs/releases) 下載，並內建背景自動更新。  
> 如遇任何問題、建議功能或缺少某款菲林機身／鏡頭／菲林，歡迎隨時透過應用程式內嘅「**回報問題**」或 [GitHub Issues](https://github.com/fungland/film-perfs/issues) 回報！

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/preview-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/preview-light.png" />
    <img src="docs/assets/preview-dark.png" alt="Perfs 菲林掃描 EXIF 批次編輯工作區介面" width="100%" />
  </picture>
</p>

---

## 🎞️ 點解用 Perfs？（專注於菲林攝影流程）

每次喺沖曬舖收返 **Noritsu**、**Fujifilm Frontier**、**Pakon** 掃描檔，或者自己用數碼相機翻拍菲林之後，相片檔案入面往往唔係你部菲林機嘅記錄：

- **掃描器資料取代咗菲林相機：** EXIF 入面嘅 `Make` / `Model` 只係寫住沖曬掃描器型號，完全冇菲林相機、手動鏡頭或菲林型號記錄。
- **時間戳記重疊導致相簿亂序：** 整筒菲林掃描出嚟經常共用同一個建立時間，匯入 **Apple 相片**、**Lightroom** 或 **Capture One** 後成筒相次序大亂。
- **一般 EXIF 工具唔啱菲林用：** 傳統修圖或 EXIF 工具混雜大量數碼相機型號，亦缺乏逐筒菲林分類、即棄相機預設、或者沖曬／谷沖備註嘅設計。

**Perfs** 係專為**菲林攝影**而設——內建器材庫刻意過濾走數碼相機，成個介面同流程就好似喺黑房整理一頁實體索引紙（Contact Sheet）咁直覺。

---

## ✨ 菲林攝影工作流程與功能特色

### 1. 匯入相片並按菲林筒自動分組
- 直接將沖曬掃描資料夾或 `.zip` 壓縮檔拖放至 Perfs（或喺 Finder 右鍵「**打開方式 → Perfs**」，亦支援直接拖曳至 Dock 圖示）。
- 每個子資料夾（包含 `.zip` 內層子資料夾；本機 `.zip` 會解壓至暫存區並於清空或離開時自動清理，唔會重複佔用空間）會自動分拆成獨立嘅**菲林筒分頁**，以視覺化黑房索引紙顯示（支援**淺色**、**深色黑房**及**跟隨系統**外觀），同時支援散裝相片匯入。
- **多平台雲端公開連結匯入（免設定）：** 喺起始畫面撳「**雲端連結**」按鈕（或喺菲林筒分頁列撳 `+` 按鈕），貼上沖印店分享嘅 **Google Drive**、**Dropbox**、**Nextcloud** 公開連結（權限須設為「**知道連結的任何人均可檢視**」）或**直連 `.zip` 下載網址**即可直接匯入——完全無需 API Key 或登入帳號。*（若貼上 WeTransfer 或 OneDrive 連結，會顯示「喺瀏覽器打開」引導掣，下載 `.zip` 後直接拖入 Perfs 即可。）*
- **自動分筒下載與高解像掃描支援：** 自動遞迴下載巢狀子資料夾或串流解壓雲端 `.zip` 並分拆成獨立**菲林筒分頁**儲存於本機（預設儲存於 `~/Pictures/Perfs Imports/`，可於 **設定 → 匯出** 更改；暫存壓縮檔解壓後會自動刪除），支援高解像 `.jpg` 及 `.tif` 掃描相片，並提供即時進度條及隨時取消功能。

### 2. 純菲林攝影器材與菲林資料庫
- **內建離線器材庫：** 開箱即支援 **140 款菲林相機**（135 菲林、半格 Half-Frame、120 中片幅及即棄相機）、**66 款手動／菲林鏡頭**，以及 **54 款菲林型號**——嚴格排除數碼相機。
- **智能自動填寫：** 揀選**即棄相機**時會自動填妥固定鏡頭、焦距、光圈、快門、菲林型號與 ISO；揀選**菲林型號**時亦會自動帶入盒裝 ISO。
- **預設組合與自訂器材：** 支援儲存常用機鏡菲林**預設組合**，喺欄位輸入罕見古董器材可一鍵「**+ 儲存**」至本機資料庫，或批次匯入 `custom_gear.json`。自訂器材永不會被線上同步覆寫。

### 3. 單張微調、無損旋轉、負片預覽與日期印 OCR
- **中段換鏡覆寫：** 喺索引紙用 `Shift + 點擊`、`Cmd + 點擊` 或 `Ctrl + 點擊` 選取多張相片，為該幾張相片單獨設定唔同鏡頭、焦距、光圈或快門。
- **無損 EXIF 相片旋轉：** 透過縮圖懸浮掣、右鍵選單、頂列按鈕、右側面板或快捷鍵 `Cmd/Ctrl + ]`／`[` 單張或批次順逆時針旋轉 90°（唔重編碼像素、唔動原檔）；預覽自動讀取原有 EXIF 定向防重複旋轉，鏡像定向（`2/4/5/7`）會原樣保護（單選停用、混選略過並提示），`.xmp` 亦同步寫入 `<tiff:Orientation>`。
- **選擇性負片反轉預覽：** 當一筒菲林超過一半疑似未反轉負片時，Perfs 會提示一鍵開啟僅供預覽嘅自適應去橘片基／黑白反轉（支援彩色與黑白切換及隨時「**還原原圖**」），絕不改動原檔同匯出結果。
- **離線菲林日期印偵測（OCR）：** 使用系統原生 **macOS Vision** 或 **Windows OCR** 掃描整筒或所選相片右下角嘅橘紅日期印（如 `'26  8 28`、`'98 12 16`），支援 `YY/MM/DD` 與 `DD/MM/YY` 排列順序與多階段色譜分離——零額外體積，完全唔上傳雲端。
- **過片時間自動遞增：** 設定第一張拍攝時間後，按自然檔名順序（`Frame_2` 會排喺 `Frame_10` 之前）為每格自動加上過片間距（`+10s`、`+30s`、`+1m`、`+2m`、`+5m`），亦支援為所選相片自訂拍攝時間。
- **重複時間偵測與錯開：** 自動偵測同筒內重複嘅時間戳記，並提供一鍵「**自動錯開 (+1m)**」，確保匯入 Apple 相片或 Lightroom 時順序整齊。
- **縮圖右鍵選單複製與貼上：** 喺任何縮圖按右鍵即可複製相機、鏡頭、菲林、日期／時間、拍攝地點、摘要或 JSON 至系統剪貼簿，並可無損貼上指定欄位至單張或多選相片，唔會覆蓋其他中繼資料。

### 4. 互動地圖定位與可選 AI 推測（BYOK）
- **手動設定拍攝地點：** 透過 OpenStreetMap **Nominatim** 搜尋地名（或離線直接貼上 `緯度, 經度`），喺互動式 **Leaflet** 地圖點選位置或拖曳大頭針及朝向扇形（`0–359°`）；預設使用免費 **OpenStreetMap** 配柔和暖色濾鏡，亦可於設定選用 **CARTO Voyager / Positron**（自備 CARTO API Key 儲存於系統鑰匙圈，載入失敗會自動退回 OpenStreetMap）。
- **相鄰相片範圍滑桿：** 確認座標後可使用視覺化菲林範圍滑桿，一次過批次套用至連續嘅相鄰相片。
- **私隱優先 AI 地點與朝向推測（BYOK）：** 可選用自備金鑰（支援 **Google Gemini AI Studio**、**Google Vertex AI** API Key 及 Project/Region、**OpenAI**、**OpenRouter**、**Cloudflare Workers AI**、**Cloudflare AI Gateway** `/compat` Stored Keys 或**自訂／本機 Ollama & LM Studio**）從畫面線索推測地點、座標與拍攝朝向，並附可搜尋視覺模型下拉選單（精選預設＋手動讀取 Cloudflare 帳戶可用模型）。上傳前必定先顯示 `1280px` 移除中繼資料嘅臨時預覽圖供你確認（本機人臉模糊只支援 **macOS Vision**，Windows 會顯示提醒），並可自行剔除 OCR 文字提示。
- **Nominatim 自動地標座標校準：** AI 成功回傳地點後，Perfs 會自動只將回傳嘅**地名文字**送往 OpenStreetMap **Nominatim** 校準座標（限 0.3–50 km 合理範圍避免撞名偏移），並於地圖上方顯示偏移距離提示，可一鍵切回原 AI 估算座標。

### 5. 非破壞性匯出、直接交接目標與掃描器 EXIF 控制
- **原檔絲毫無損：** Perfs 使用 Rust 多執行緒（`rayon`）將更新好 EXIF 嘅副本匯出至你指定嘅輸出資料夾（可選按菲林筒建立獨立子資料夾），絕對唔會改動原始沖曬掃描檔。
- **直接匯出目標與 XMP 側載檔：** 全新分段匯出選單（連匯出前確認視窗）可於匯出後直接開啟並交接至 **Adobe Lightroom Classic**、**Adobe Lightroom** 或 **Darktable**（支援自動偵測、自訂程式路徑），並可選於副本旁產生 `.xmp` 側載檔（Darktable 用 `<filename>.<ext>.xmp`，Lightroom Classic 用 `<stem>.xmp`）。
- **靈活處理掃描器標籤：** 可自由選擇**以菲林相機取代掃描器 `Make` / `Model`**，或者**保留原始掃描器標籤**，並將菲林相機型號寫入相片描述欄位。
- **自動建立 Apple Photos 相簿並匯入（macOS）：** 已整合進分段匯出選單同 **設定 → 匯出目的地**，每當完成寫入 EXIF 元數據並匯出至本機資料夾，Perfs 會自動為每筒菲林喺 **Apple Photos** 建立專屬相簿並匯入已處理嘅掃描相片。
- **自訂相簿命名格式：** 支援使用 `{roll}`、`{date}`、`{film}`、`{camera}` 及 `{lab}` 等動態變數自由組合相簿名稱（例如 `{date} - {roll}` 或 `{date} | {film}`），並可於 **設定 → 匯出** 即時預覽結果。
- **macOS 自動化權限說明：** 首次使用時，macOS 會彈出提示要求允許 **Perfs** 控制「**相片**」（**系統設定 → 私隱與保安 → 自動化 → Perfs → 相片**）。如權限被停用或撤銷，工作區底部按鈕右上角會顯示紅色圓點提示，點擊即可直接跳轉至 **設定 → 匯出** 重新開啟。

### 6. 多語言介面 ＋ 通用標準 ASCII EXIF
- 介面支援**繁體中文（香港）**、**繁體中文（台灣）**、**English** 與**日本語**，採用各地道地菲林攝影術語；同時寫入相片嘅 EXIF 標籤始終保持標準 ASCII 英文格式，確保所有相簿同修圖軟件完美相容。

---

## 🏷️ 支援格式與寫入 EXIF 欄位對照表

**支援相片格式：** `JPEG (.jpg, .jpeg)`、`TIFF (.tif, .tiff)`、`PNG (.png)`、`WebP (.webp)`、`DNG (.dng)`

| Perfs 欄位 | 寫入嘅 EXIF 標籤 | 行為與說明 |
| :--- | :--- | :--- |
| **相機品牌／型號** | `Make`、`Model` | 「取代掃描器」模式下直接寫入；「保留掃描器」模式下則保留原掃描器標籤，並將 `Camera: <Make Model>` 記錄於 `ImageDescription` / `UserComment`。 |
| **鏡頭品牌／型號** | `LensMake`、`LensModel` | 支援整筒預設與單張／多張中段換鏡覆寫。 |
| **焦距／光圈／快門／ISO** | `FocalLength`、`FNumber`、`ExposureTime`、`ISO` | 揀選菲林型號會自動帶入盒裝 ISO；快門支援分數（如 `1/250`）或小數（如 `0.5`）。 |
| **菲林型號與菲林備註** | `ImageDescription`、`UserComment` | 以標準 ASCII 清晰記錄，例如 `Film: Kodak Portra 400 — Pushed +1`（適合記錄沖曬舖／谷沖資訊）。 |
| **拍攝時間／過片順序** | `DateTimeOriginal`、`CreateDate`、`ModifyDate` | 按自然檔名順序自動遞增，或套用單張自訂拍攝時間。 |
| **軟件標籤** | `Software` | 「取代掃描器」模式下寫入 `Perfs`。 |
| **相片定向** | `Orientation`（及 `.xmp` `<tiff:Orientation>`） | 僅對有修改方向嘅匯出副本無損寫入（唔重編碼像素、原檔不變）；鏡像定向（`2/4/5/7`）原樣保留。 |
| **GPS／拍攝朝向標籤** | `GPSLatitude`、`GPSLongitude`、`GPSImgDirection`、`GPSImgDirectionRef`（或自動清除） | 如有透過地圖或 AI 確認定位則寫入座標與朝向；未標記定位嘅相片預設自動清除掃描器殘留嘅 GPS 標籤。 |

---

<a id="privacy"></a>
## 🔒 私隱與本機優先架構

你嘅菲林掃描相片處理流程 **100% 喺本機完成**，免帳號、亦唔會收集使用數據。

- **本機優先相片處理：** 影像解碼、Retina 縮圖產生、負片反轉預覽、日期印 OCR 及 EXIF 讀寫全部經由本機 Rust（`little_exif`、系統原生 Vision/OCR）執行。除非你主動使用自選 AI 推測並撳「傳送給 AI」，否則唔會有任何相片離開你部電腦。
- **非破壞性匯出：** 永不覆寫原始掃描檔，永遠另外輸出已更新 EXIF 嘅新檔案。
- **無追蹤統計、唔收集使用數據、免帳號：** 冇任何追蹤 SDK、冇使用數據統計、冇自動上傳崩潰報告，亦無需登入帳號。
- **系統鑰匙圈金鑰保護：** 所有可選嘅 AI 供應商 API Key、Vertex 存取權杖、Cloudflare Token 同 CARTO API Key 都經由 `keyring` 加密存放喺 **macOS 鑰匙圈**／**Windows 認證管理員**——絕唔會寫入 `localStorage`、明文設定檔或日誌，並只會於發起請求時傳送至你所選嘅供應商。
- **預設清除 GPS 座標：** 如掃描檔意外帶有定位資料，匯出時預設會自動清除（除非你已手動／以 AI 指定座標，或關閉該筒清除選項）。
- **私隱安全嘅問題回報：** 應用程式內嘅「回報問題」視窗不會自動傳送任何資料。喺你複製 Markdown 或打開 GitHub 頁面之前，系統會自動將所有本機路徑（如 `/Users/...`、`/Volumes/...`、`~/...`）遮蔽為 `<redacted-path>`。
- **純本機儲存：** 設定、預設組合、快取器材庫及 `custom_gear.json` 全部只儲存於本機應用程式資料夾（例如 `~/Library/Application Support/com.fungland.film-perfs/`）。

### 透明網絡連線清單

相片處理本身完全離線，亦唔會收集任何使用數據。**器材庫同步**與**自動更新**預設開啟，並可隨時喺設定關閉；其餘連線全部只由用家手動觸發，唔經任何 Perfs 中轉伺服器：

| 功能項目 | 連線目標 | 傳送／檢查內容 | 如何關閉／控制 |
| :--- | :--- | :--- | :--- |
| **線上器材庫同步（預設開啟）** | `query.wikidata.org` 及 `raw.githubusercontent.com/lensfun/lensfun` | 啟動時唯讀公開查詢，用於更新菲林相機與鏡頭清單（不含任何用家或相片資料）。 | **設定 → 器材庫** → 關閉啟動時自動同步 |
| **自動更新（預設開啟）** | `github.com/fungland/film-perfs/releases/latest/download/latest.json` | 啟動後檢查最新版本資訊，並於背景自動下載及安裝經 `minisign` 加密簽章驗證嘅更新（重啟後套用）。 | **設定 → 關於** → 關閉背景自動更新 |
| **雲端公開連結匯入（手動觸發）** | 使用者貼上嘅公開連結（`drive.google.com`、`dropbox.com`、Nextcloud `/s/` 或直連 `.zip`） | 僅於你貼上公開連結時唯讀下載該資料夾或 `.zip` 掃描壓縮檔（無需 API Key 或登入帳號）。 | 絕不自動執行；只喺你主動貼上連結匯入時先會連線 |
| **互動地圖圖磚與地名搜尋（手動開啟時）** | `tile.openstreetmap.org`、`nominatim.openstreetmap.org` 及可選 `basemaps.cartocdn.com` | 只有打開地圖視窗或搜尋地名時先會請求。CARTO 圖磚經由 Rust 直接讀取鑰匙圈金鑰代理，唔會暴露於 WebView。 | 唔開地圖就唔會連線；離線時仍可直接輸入經緯度並自動退回 OpenStreetMap |
| **AI 地點推測（自選 BYOK）** | 你選定嘅供應商（`generativelanguage.googleapis.com`、`aiplatform.googleapis.com`、`api.openai.com`、`openrouter.ai`、`api.cloudflare.com`、`gateway.ai.cloudflare.com` 或自訂／本機網址）＋ `nominatim.openstreetmap.org` | 撳「傳送給 AI」後只會送出臨時 `1280px` 去 EXIF 預覽圖（本機模糊人臉只支援 **macOS Vision**，Windows 會顯示提示）及可選剔除嘅本機 OCR 提示；成功後會自動只將回傳**地名文字**送往 Nominatim 作座標校準（唔傳圖片／金鑰／座標）。 | 預設關閉；可唔設定金鑰或改用本機 Ollama / LM Studio |

---

## 🚀 開始使用（公開測試版）

### 系統需求
- **macOS：** Universal 通用版本（支援 **Apple Silicon** 及 **Intel**）
- **Windows：** **Windows 10 / 11（64-bit）**（Windows 11 已內建 WebView2 Runtime；Windows 10 若缺少時 `.exe` 安裝程式會自動下載補齊）

### 安裝步驟
| 平台 | 最新公開測試版本（`v1.0.0-beta.15`） | 安裝方式 |
| :--- | :--- | :--- |
| **macOS**（Apple Silicon & Intel） | 於 [GitHub Releases](https://github.com/fungland/film-perfs/releases/latest) 下載 `Perfs_1.0.0-beta.15_universal.dmg` | 打開 `.dmg`，將 **Perfs** 拖入「**應用程式**」，再跟從下方 Gatekeeper 步驟 |
| **Windows**（10 / 11 64-bit） | 於 [GitHub Releases](https://github.com/fungland/film-perfs/releases/latest) 下載 `Perfs_1.0.0-beta.15_x64-setup.exe` | 執行安裝程式（安裝後可直接將資料夾或相片拖曳至 `Perfs.exe` 開啟），初次啟動請參考下方 SmartScreen 說明 |

> 提示：匯出完成後可自動喺 **Finder**（macOS）或 **檔案總管**（Windows）打開輸出資料夾；而 **Apple 相片（Photos）自動建立相簿匯入** 屬於 macOS 專屬功能。

之後嘅公開測試更新可於應用程式內背景自動下載，一鍵重啟即可完成更新（亦可喺 **設定 → 關於** 關閉）。

#### 首次開啟 Gatekeeper 提示說明（macOS）
因為 **Perfs** 係獨立免費開源專案，暫時未購買 Apple Developer 付費公證憑證，所以第一次開啟時 macOS 會彈出 `未能打開「Perfs」` 嘅 Gatekeeper 安全提示。所有原始碼均公開於本 Repository 供查閱，請放心使用。

- **方法一（推薦：系統設定）：**
  1. 喺提示視窗撳「**完成**」（千祈唔好撳「**移至垃圾桶**」）。
  2. 打開 **系統設定 → 私隱與保安**。
  3. 向下捲動至「**保安**」區塊，喺 `「Perfs」已遭封鎖` 隔離撳「**仍要打開**」，再用密碼或 Touch ID 確認一次即可。
- **方法二（快速終端機指令）：**  
  將 **Perfs** 拖入「**應用程式**」資料夾後，打開終端機執行：
  ```bash
  xattr -cr /Applications/Perfs.app
  ```

#### 首次開啟 SmartScreen 提示說明（Windows）
因為 **Perfs** 屬於開源免費發佈，暫未購買商業 EV 程式碼簽章憑證，初次執行時 **Windows Defender SmartScreen** 可能會顯示「*Windows 已保護您的電腦*」。

1. 喺提示視窗撳一下「**更多資訊**」。
2. 再撳「**仍要執行**」即可完成安裝並啟動 **Perfs**。
3. Windows 11 系統已原生內建 WebView2 Runtime；如喺 Windows 10 首次安裝時缺少該元件，`.exe` 安裝程式會自動幫你裝妥。

### 公開測試意見回饋與補全器材
非常歡迎喺公開測試期間提供意見！你可以透過應用程式內嘅 **設定 → 關於 → 回報問題**（已自動過濾本機路徑），或者直接喺 [GitHub Issues](https://github.com/fungland/film-perfs/issues) 回報錯誤、提出工作流程建議，或者申請補加你手頭上嘅菲林相機、鏡頭與菲林型號。

---

## 🛠️ 技術架構

- **前端介面：** React 18、TypeScript、Tailwind CSS、`i18next`、Leaflet
- **後端與原生整合：** Rust、Tauri v2、`little_exif`、`rayon`、`keyring`、原生 Vision/OCR（`objc2-vision` / `Windows.Media.Ocr`）
- **支援平台：** macOS Universal（Apple Silicon & Intel）及 Windows 10/11（64-bit）

---

## 📄 授權條款

本專案採用 MIT License 授權。詳情請參閱 [`LICENSE`](LICENSE)。
