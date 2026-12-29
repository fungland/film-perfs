<div align="center">

<img src="app-icon.png" width="96" height="96" alt="Perfs" />

# Perfs

**支援 macOS 與 Windows 的極簡底片掃描 EXIF 批次工具。**

[English](README.md) · [繁體中文（香港）](README.zh-HK.md) · **繁體中文（台灣）** · [日本語](README.ja.md)

[![Latest Release](https://img.shields.io/github/v/release/fungland/film-perfs?include_prereleases&style=flat-square&label=Release&color=f59e0b)](https://github.com/fungland/film-perfs/releases)
[![Platform: macOS Universal](https://img.shields.io/badge/macOS-Apple_Silicon_%26_Intel-18181b?style=flat-square)](https://github.com/fungland/film-perfs/releases)
[![Platform: Windows 10/11 x64](https://img.shields.io/badge/Windows-10%2F11_64--bit-18181b?style=flat-square)](https://github.com/fungland/film-perfs/releases)
[![本機處理 · 無追蹤統計](https://img.shields.io/badge/Local_Processing_%C2%B7_Zero_Telemetry-10b981?style=flat-square)](#privacy)
[![License: MIT](https://img.shields.io/badge/License-MIT-3f3f46?style=flat-square)](LICENSE)

</div>

> [!NOTE]
> **狀態：公開測試中（Public Beta `v1.0.0-beta.15`）**  
> Perfs 現已進入**公開測試**階段！支援 **macOS**（Universal `.dmg`，Apple Silicon 與 Intel）及 **Windows 10/11 64-bit**（`.exe`）安裝檔可於 [**Perfs 官方下載頁**](https://fungland.github.io/film-perfs/zh-tw/) 或 [GitHub Releases](https://github.com/fungland/film-perfs/releases) 下載，並內建背景自動更新。  
> 若遇到任何問題、功能建議，或找不到特定的底片相機／鏡頭／底片型號，歡迎隨時透過應用程式內的「**回報問題**」或 [GitHub Issues](https://github.com/fungland/film-perfs/issues) 回報！

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/preview-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/preview-light.png" />
    <img src="docs/assets/preview-dark.png" alt="Perfs 底片掃描 EXIF 批次編輯工作區介面" width="100%" />
  </picture>
</p>

---

## 🎞️ 為什麼選擇 Perfs？（專注於底片攝影流程）

每次從沖印店拿回 **Noritsu**、**Fujifilm Frontier**、**Pakon** 的底片掃描檔，或自己使用數位相機翻拍底片後，照片檔案裡記載的往往不是您的底片相機資訊：

- **掃描器資訊覆蓋了相機：** EXIF 中的 `Make` / `Model` 只顯示沖洗掃描器型號，完全沒有底片機身、手動鏡頭或底片型號的紀錄。
- **時間戳記重疊導致相簿亂序：** 整捲底片掃描出來的檔案經常共用完全相同的時間戳記，匯入 **Apple 照片**、**Lightroom** 或 **Capture One** 後整捲順序大亂。
- **一般 EXIF 工具並非為底片設計：** 傳統編輯器混雜大量數位機身，也缺乏依底片捲分組、一次性相機預設或沖印／增感備註的工作流程。

**Perfs** 專為**底片攝影**打造——內建器材庫刻意過濾掉數位相機，讓每一步整理流程都像在暗房裡檢視實體暗房索引紙（Contact Sheet）一樣直覺。

---

## ✨ 底片攝影工作流程與功能特色

### 1. 匯入檔案並依底片捲自動分組
- 直接將底片掃描資料夾或 `.zip` 壓縮檔拖放至 Perfs（或在 Finder 右鍵「**打開檔案的應用程式 → Perfs**」，亦支援直接拖曳至 Dock 圖示）。
- 每個子資料夾（包含 `.zip` 內層子資料夾；本機 `.zip` 會解壓至暫存快取並於清空或結束時自動清除，不重複佔用硬碟空間）會自動建立為獨立的**底片捲分頁**，以視覺化暗房索引紙呈現（支援**淺色**、**深色暗房**及**系統設定**外觀），同時支援單張零散照片匯入。
- **多平台雲端公開連結匯入（零設定）：** 在起始畫面點擊「**雲端連結**」按鈕（或在底片捲分頁列點擊 `+` 按鈕），貼上沖印店分享的 **Google Drive**、**Dropbox**、**Nextcloud** 公開連結（權限須設為「**知道連結的任何人均可檢視**」）或**直連 `.zip` 下載網址**即可直接匯入——無需 API Key，也不需要登入帳號。*（若貼上 WeTransfer 或 OneDrive 連結，會顯示「在瀏覽器中開啟」引導按鈕，下載 `.zip` 後直接拖入 Perfs 即可。）*
- **自動分捲下載與高解析掃描支援：** 自動遞迴下載巢狀子資料夾或串流解壓雲端 `.zip` 並拆分建立為獨立**底片捲分頁**儲存於本機（預設路徑為 `~/Pictures/Perfs Imports/`，可於 **設定 → 匯出** 自訂；暫存壓縮檔解壓後會自動刪除），支援高解析 `.jpg` 與 `.tif` 掃描照片，並提供即時進度追蹤與隨時取消功能。

### 2. 純底片攝影器材與底片資料庫
- **內建離線器材庫：** 開箱即收錄 **140 款底片相機**（135 底片、半格 Half-Frame、120 中片幅與一次性相機）、**66 款手動／底片鏡頭**，以及 **54 款底片型號**——嚴格排除數位相機。
- **智慧自動帶入：** 選擇**一次性相機**時會自動填入固定鏡頭、焦距、光圈、快門、底片型號與 ISO；選擇**底片型號**時也會自動帶入盒裝 ISO。
- **預設集與自訂器材：** 支援儲存常用機鏡底片**預設集**，輸入未收錄的老器材即可一鍵「**+ 儲存**」至本機資料庫，或批次匯入 `custom_gear.json`。自訂項目永遠不會被線上同步覆寫。

### 3. 單張微調、無損旋轉、負片預覽與日期印 OCR
- **捲中換鏡覆寫：** 在索引紙中使用 `Shift + 點擊`、`Cmd + 點擊` 或 `Ctrl + 點擊` 選取多張照片，為特定幾張照片單獨覆寫鏡頭、焦距、光圈或快門。
- **無損 EXIF 照片旋轉：** 透過縮圖懸浮按鈕、右鍵選單、頂列按鈕、右側面板或快捷鍵 `Cmd/Ctrl + ]`／`[` 單張或批次順逆時針旋轉 90°（不重編碼像素、不更動原始檔）；預覽會正確讀取既有 EXIF 方向避免重複旋轉，鏡像方向（`2/4/5/7`）原樣保護（單選停用、混選略過並提示），`.xmp` 亦同步寫入 `<tiff:Orientation>`。
- **選擇性負片反轉預覽：** 當一捲底片超過一半疑似未反轉負片時，Perfs 會提示一鍵開啟僅供預覽的自適應去橘色片基／黑白反轉（支援彩色與黑白切換及隨時「**還原原圖**」），絕不會更動原始檔與匯出結果。
- **離線底片日期印偵測（OCR）：** 透過系統原生 **macOS Vision** 或 **Windows OCR** 掃描整捲或所選照片右下角的橘紅日期印（如 `'26  8 28`、`'98 12 16`），支援 `YY/MM/DD` 與 `DD/MM/YY` 排列順序與多階段色譜分離——零額外體積，完全不上傳雲端。
- **過片時間自動遞增：** 設定起始拍攝時間後，依自然檔名順序（`Frame_2` 會在 `Frame_10` 之前）為每張照片自動遞增過片間隔（`+10s`、`+30s`、`+1m`、`+2m`、`+5m`），亦可為選取照片自訂拍攝時間。
- **重複時間偵測與錯開：** 自動偵測同捲內重複的時間戳記，並提供一鍵「**自動錯開 (+1m)**」，確保匯入 Apple 照片或 Lightroom 時時序正確。
- **縮圖右鍵選單複製與貼上：** 在任意縮圖上按右鍵即可複製相機、鏡頭、底片、日期／時間、拍攝地點、摘要或 JSON 至系統剪貼簿，並可無損貼上指定欄位至單張或多選照片，不會覆蓋其他中繼資料。

### 4. 互動地圖定位與選用 AI 推測（BYOK）
- **手動設定拍攝地點：** 透過 OpenStreetMap **Nominatim** 搜尋地名（或離線直接貼上 `緯度, 經度`），在互動式 **Leaflet** 地圖點選位置或拖曳標記與朝向扇形（`0–359°`）；預設使用免費 **OpenStreetMap** 搭配柔和暖色濾鏡，亦可在設定中選用 **CARTO Voyager / Positron**（自備 CARTO API Key 儲存於系統鑰匙圈，載入失敗時自動退回 OpenStreetMap）。
- **相鄰照片範圍滑桿：** 確認座標後可使用視覺化底片範圍滑桿，一次批次套用至連續的相鄰照片。
- **隱私優先 AI 地點與朝向推測（BYOK）：** 可選用自備金鑰（支援 **Google Gemini AI Studio**、**Google Vertex AI** API Key 與 Project/Region、**OpenAI**、**OpenRouter**、**Cloudflare Workers AI**、**Cloudflare AI Gateway** `/compat` Stored Keys 或**自訂／本機 Ollama & LM Studio**）依畫面線索推測地點、座標與拍攝朝向，並附可搜尋視覺模型下拉選單（精選預設＋手動讀取 Cloudflare 帳戶可用模型）。上傳前必定先顯示 `1280px` 移除中繼資料的暫存預覽圖供您確認（本機人臉模糊僅支援 **macOS Vision**，Windows 會顯示提醒），並可自行取消勾選 OCR 文字提示。
- **Nominatim 自動地標座標校準：** AI 成功回傳地點後，Perfs 會自動僅將回傳的**地名文字**送往 OpenStreetMap **Nominatim** 校準座標（限 0.3–50 km 合理範圍以避免撞名偏移），並於地圖上方顯示偏移距離提示，可一鍵切回原始 AI 估算座標。

### 5. 非破壞性匯出、直接交接目標與掃描器 EXIF 處理
- **原始掃描檔完全不受影響：** Perfs 透過 Rust 多執行緒（`rayon`）將寫入 EXIF 的副本匯出至您選擇的輸出資料夾（可設定為每捲底片建立獨立子資料夾），絕不修改原始檔案。
- **直接匯出目標與 XMP 側載檔：** 全新分段匯出選單（含匯出前確認視窗）可於匯出後直接開啟並交接至 **Adobe Lightroom Classic**、**Adobe Lightroom** 或 **Darktable**（支援自動偵測與自訂程式路徑），並可選於副本旁產生 `.xmp` 側載檔（Darktable 使用 `<filename>.<ext>.xmp`，Lightroom Classic 使用 `<stem>.xmp`）。
- **彈性處理掃描器標籤：** 可選擇**以底片相機取代掃描器 `Make` / `Model`**，或**保留原始掃描器標籤**並將底片相機型號寫入照片描述欄位。
- **自動建立 Apple Photos 相簿並匯入（macOS）：** 已整合進分段匯出選單與 **設定 → 匯出目的地**，每當完成寫入 EXIF 中繼資料並匯出至本機資料夾，Perfs 會自動為每捲底片在 **Apple Photos** 建立專屬相簿並匯入完成的掃描照片。
- **自訂相簿命名格式：** 支援透過 `{roll}`、`{date}`、`{film}`、`{camera}` 與 `{lab}` 等動態變數自訂相簿名稱（例如 `{date} - {roll}` 或 `{date} | {film}`），並可在 **設定 → 匯出** 即時預覽格式效果。
- **macOS 自動化權限說明：** 首次使用時，macOS 會跳出提示詢問是否允許 **Perfs** 控制「**照片**」（**系統設定 → 隱私權與安全性 → 自動化 → Perfs → 照片**）。若權限遭到關閉或撤銷，底部按鈕右上角會顯示紅色圓點標記，點擊即可直接前往 **設定 → 匯出** 重新啟用。

### 6. 多語系介面 ＋ 通用標準 ASCII EXIF
- 介面支援**繁體中文（台灣）**、**繁體中文（香港）**、**English** 與**日本語**，完整對應各地習慣的底片攝影術語；寫入照片的 EXIF 標籤則始終維持標準 ASCII 英文格式，確保跨平台相簿與修圖軟體皆可正確讀取。

---

## 🏷️ 支援格式與寫入 EXIF 欄位對照表

**支援影像格式：** `JPEG (.jpg, .jpeg)`、`TIFF (.tif, .tiff)`、`PNG (.png)`、`WebP (.webp)`、`DNG (.dng)`

| Perfs 欄位 | 寫入的 EXIF 標籤 | 行為與說明 |
| :--- | :--- | :--- |
| **相機廠牌／型號** | `Make`、`Model` | 「取代掃描器」模式下直接寫入；「保留掃描器」模式下則保留原掃描器標籤，並將 `Camera: <Make Model>` 記錄於 `ImageDescription` / `UserComment`。 |
| **鏡頭廠牌／型號** | `LensMake`、`LensModel` | 支援整捲預設與單張／多張捲中換鏡覆寫。 |
| **焦距／光圈／快門／ISO** | `FocalLength`、`FNumber`、`ExposureTime`、`ISO` | 選擇底片型號會自動帶入盒裝 ISO；快門支援分數（如 `1/250`）或小數（如 `0.5`）。 |
| **底片型號與底片備註** | `ImageDescription`、`UserComment` | 以標準 ASCII 清晰格式化記錄，例如 `Film: Kodak Portra 400 — Pushed +1`（適合記錄沖印店／增減感資訊）。 |
| **拍攝時間／過片順序** | `DateTimeOriginal`、`CreateDate`、`ModifyDate` | 依自然檔名順序自動遞增，或套用單張自訂拍攝時間。 |
| **軟體標籤** | `Software` | 「取代掃描器」模式下寫入 `Perfs`。 |
| **照片方向** | `Orientation`（及 `.xmp` `<tiff:Orientation>`） | 僅對有修改方向的匯出副本無損寫入（不重編碼像素、原始檔不變）；鏡像方向（`2/4/5/7`）原樣保留。 |
| **GPS／拍攝朝向標籤** | `GPSLatitude`、`GPSLongitude`、`GPSImgDirection`、`GPSImgDirectionRef`（或自動清除） | 若透過地圖或 AI 確認定位則寫入座標與朝向；未標記定位的照片預設自動清除掃描器殘留的 GPS 標籤。 |

---

<a id="privacy"></a>
## 🔒 隱私與本機優先架構

您的底片掃描照片處理流程 **100% 在本機完成**，免帳號、也不蒐集使用數據。

- **本機優先照片處理：** 影像解碼、Retina 縮圖產生、負片反轉預覽、日期印 OCR 及 EXIF 讀寫皆經由本機 Rust（`little_exif`、系統原生 Vision/OCR）執行。除非您主動使用選用 AI 推測並點擊「傳送給 AI」，否則不會有任何照片離開您的電腦。
- **非破壞性匯出：** 永不覆寫原始掃描檔，一律另行輸出更新 EXIF 後的新副本。
- **無追蹤統計、不蒐集使用數據、免帳號：** 無任何追蹤 SDK、無使用數據蒐集、無自動上傳當機報告，也不需要登入帳號。
- **系統鑰匙圈金鑰保護：** 所有選用的 AI 供應商 API Key、Vertex 存取權杖、Cloudflare Token 與 CARTO API Key 皆透過 `keyring` 加密儲存於 **macOS 鑰匙圈**／**Windows 認證管理員**——絕不會寫入 `localStorage`、明文設定檔或日誌，且僅於發起請求時傳送至您所選的供應商。
- **預設清除 GPS 座標：** 若掃描檔意外帶有定位座標，匯出時預設會自動移除（除非您已手動／透過 AI 指定座標，或關閉該捲清除選項）。
- **隱私安全的問題回報：** 應用程式內的「回報問題」視窗不會自動送出任何內容。在您複製 Markdown 或於瀏覽器開啟 GitHub 之前，系統會自動將所有本機路徑（如 `/Users/...`、`/Volumes/...`、`~/...`）遮蔽為 `<redacted-path>`。
- **純本機儲存：** 偏好設定、預設集、快取器材庫及 `custom_gear.json` 皆僅儲存於本機應用程式資料夾（例如 `~/Library/Application Support/com.fungland.film-perfs/`）。

### 透明網路連線清單

照片處理本身完全離線，也不蒐集任何使用數據。**器材庫同步**與**自動更新**預設開啟，並可隨時在設定中關閉；其餘連線皆僅由使用者手動觸發，不經過任何 Perfs 中轉伺服器：

| 功能項目 | 連線目標 | 傳送／檢查內容 | 如何關閉／控制 |
| :--- | :--- | :--- | :--- |
| **線上器材庫同步（預設開啟）** | `query.wikidata.org` 與 `raw.githubusercontent.com/lensfun/lensfun` | 啟動時唯讀公開查詢，用於更新底片相機與鏡頭清單（不含任何使用者或照片資料）。 | **設定 → 器材庫** → 關閉啟動時自動同步 |
| **自動更新（預設開啟）** | `github.com/fungland/film-perfs/releases/latest/download/latest.json` | 啟動後檢查最新版本資訊，並於背景自動下載與安裝經 `minisign` 加密簽章驗證的更新（重啟後套用）。 | **設定 → 關於** → 關閉背景自動更新 |
| **雲端公開連結匯入（手動觸發）** | 使用者貼上的公開連結（`drive.google.com`、`dropbox.com`、Nextcloud `/s/` 或直連 `.zip`） | 僅在您貼上公開連結時唯讀下載該資料夾或 `.zip` 掃描壓縮檔（免 API Key、免登入帳號）。 | 絕不自動執行；僅於您主動貼上連結匯入時觸發 |
| **互動地圖圖磚與地名搜尋（手動開啟時）** | `tile.openstreetmap.org`、`nominatim.openstreetmap.org` 與選用 `basemaps.cartocdn.com` | 僅在開啟地圖視窗或搜尋地名時請求。CARTO 圖磚經由 Rust 直接讀取鑰匙圈金鑰代理，不會暴露於 WebView。 | 不開啟地圖即不會連線；離線時仍可直接輸入經緯度並自動退回 OpenStreetMap |
| **AI 地點推測（選用 BYOK）** | 您指定的供應商（`generativelanguage.googleapis.com`、`aiplatform.googleapis.com`、`api.openai.com`、`openrouter.ai`、`api.cloudflare.com`、`gateway.ai.cloudflare.com` 或自訂／本機網址）＋ `nominatim.openstreetmap.org` | 點擊「傳送給 AI」後僅送出暫存 `1280px` 去 EXIF 預覽圖（本機模糊人臉僅支援 **macOS Vision**，Windows 會顯示提醒）與可取消勾選的本機 OCR 提示；成功後會自動僅將回傳**地名文字**送往 Nominatim 作座標校準（不傳圖片／金鑰／座標）。 | 預設關閉；可不設定金鑰或改用本機 Ollama / LM Studio |

---

## 🚀 開始使用（公開測試版）

### 系統需求
- **macOS：** Universal 通用版本（支援 **Apple Silicon** 及 **Intel**）
- **Windows：** **Windows 10 / 11（64-bit）**（Windows 11 已內建 WebView2 Runtime；Windows 10 若缺少時 `.exe` 安裝程式會自動引導安裝）

### 安裝步驟
| 平台 | 最新公開測試版本（`v1.0.0-beta.15`） | 安裝方式 |
| :--- | :--- | :--- |
| **macOS**（Apple Silicon & Intel） | 前往 [GitHub Releases](https://github.com/fungland/film-perfs/releases/latest) 下載 `Perfs_1.0.0-beta.15_universal.dmg` | 開啟 `.dmg` 並將 **Perfs** 拖入「**應用程式**」，再依下方 Gatekeeper 步驟開啟 |
| **Windows**（10 / 11 64-bit） | 前往 [GitHub Releases](https://github.com/fungland/film-perfs/releases/latest) 下載 `Perfs_1.0.0-beta.15_x64-setup.exe` | 執行安裝程式（安裝後可直接將資料夾或照片拖曳至 `Perfs.exe` 開啟），初次啟動請參閱下方 SmartScreen 說明 |

> 說明：匯出完成後可自動在 **Finder**（macOS）或 **檔案總管**（Windows）中開啟輸出資料夾；**Apple 照片（Photos）自動建立相簿匯入** 為 macOS 限定功能。

之後的公開測試版本可於應用程式內背景自動下載，一鍵重啟即可完成更新（亦可隨時於 **設定 → 關於** 中關閉）。

#### 首次開啟 Gatekeeper 提示說明（macOS）
由於 **Perfs** 為獨立免費開源專案，尚未申請付費 Apple Developer 公證憑證，初次啟動時 macOS 會顯示 `無法打開「Perfs」` 的 Gatekeeper 安全提示。所有原始碼均公開於本 Repository，敬請安心使用。

- **方法一（推薦：系統設定）：**
  1. 於提示視窗點擊「**完成**」（請勿點擊「**移到垃圾桶**」）。
  2. 開啟 **系統設定 → 隱私權與安全性**。
  3. 向下捲動至「**安全性**」區塊，在 `已阻擋使用「Perfs」` 旁點擊「**強制打開**」，並以密碼或 Touch ID 確認一次即可。
- **方法二（快速終端機指令）：**  
  將 **Perfs** 拖入「**應用程式**」資料夾後，開啟終端機並執行：
  ```bash
  xattr -cr /Applications/Perfs.app
  ```

#### 首次開啟 SmartScreen 提示說明（Windows）
由於 **Perfs** 為開源專案且未購買商業 EV 程式碼簽章憑證，初次啟動時 **Windows Defender SmartScreen** 可能會顯示「*Windows 已保護您的電腦*」。

1. 於提示視窗點擊「**更多資訊**」。
2. 再點擊「**仍要執行**」即可完成安裝並啟動 **Perfs**。
3. Windows 11 已內建 WebView2 Runtime；若在 Windows 10 環境尚未安裝，`.exe` NSIS 安裝程式會自動為您補齊。

### 公開測試意見回饋與器材補全
歡迎在公開測試期間與我們分享使用體驗！您可透過應用程式內的 **設定 → 關於 → 回報問題**（會自動過濾本機路徑），或直接前往 [GitHub Issues](https://github.com/fungland/film-perfs/issues) 回報錯誤、提出功能建議，或申請新增尚未收錄的底片相機、鏡頭與底片型號。

---

## 🛠️ 技術架構

- **前端介面：** React 18、TypeScript、Tailwind CSS、`i18next`、Leaflet
- **後端與原生整合：** Rust、Tauri v2、`little_exif`、`rayon`、`keyring`、原生 Vision/OCR（`objc2-vision` / `Windows.Media.Ocr`）
- **支援平台：** macOS Universal（Apple Silicon & Intel）與 Windows 10/11（64-bit）

---

## 📄 授權條款

本專案採用 MIT License 授權。詳情請參閱 [`LICENSE`](LICENSE)。
