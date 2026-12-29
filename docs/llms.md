# Perfs

> Free, open-source macOS and Windows batch EXIF metadata editor designed exclusively for analog film photography scans (Noritsu, Fujifilm Frontier, Pakon, and camera scanning).

Perfs lets film photographers batch-assign real film cameras, manual lenses, film stocks, and chronological frame timestamps to scanned rolls on macOS and Windows without overwriting original lab files or sending any data off-device.

## Quick Facts

- **Current Version:** v1.0.0-beta.15
- **Platforms:** macOS Universal (Apple Silicon & Intel) & Windows 10/11 (64-bit)
- **Price:** Free
- **License:** MIT Open-Source License
- **Direct Downloads:** [macOS Universal (.dmg)](https://github.com/fungland/film-perfs/releases/download/v1.0.0-beta.15/Perfs_1.0.0-beta.15_universal.dmg) · [Windows 64-bit (.exe)](https://github.com/fungland/film-perfs/releases/download/v1.0.0-beta.15/Perfs_1.0.0-beta.15_x64-setup.exe)
- **Privacy:** Photo processing runs 100% locally via Rust (`little_exif`), with zero accounts and zero telemetry. Background gear catalog sync and signed auto-updates are enabled by default and can both be disabled in Settings. Optional API keys are stored in the OS Keychain / Credential Manager and sent only to the chosen provider.

## Landing Pages

- [English (Default)](https://fungland.github.io/film-perfs/): Main macOS & Windows download and product overview
- [繁體中文（香港）](https://fungland.github.io/film-perfs/zh-hk/): Hong Kong Traditional Chinese edition
- [繁體中文（台灣）](https://fungland.github.io/film-perfs/zh-tw/): Taiwan Traditional Chinese edition
- [日本語](https://fungland.github.io/film-perfs/ja/): Japanese edition

## Core Features

- **Roll-Based Import & Cloud Links:** Drag and drop local scan folders or `.zip` archives, open via Finder / File Explorer ("Open With", Dock drop, or dragging onto `Perfs.exe`), or paste public share links from Google Drive, Dropbox, Nextcloud, or direct `.zip` URLs (no API key or sign-in required) with automatic subfolder-to-roll splitting.
- **Strictly Analog Gear & Film Catalog:** Offline-ready bundled catalog with 140 film cameras (35mm, Half-Frame, 120 medium format, and Disposable cameras), 66 manual/analog lenses, and 54 film stocks with digital bodies filtered out. Selecting a disposable camera auto-fills its fixed lens, focal length, aperture, shutter speed, film stock, and ISO.
- **Per-Frame Overrides, Orientation, Negative Preview, OCR & Clipboard:** Multi-select frames in the darkroom contact sheet (`Shift + Click` / `Cmd + Click` on macOS / `Ctrl + Click` on Windows) for mid-roll lens changes; rotate frames losslessly (`Cmd/Ctrl + ]` / `[`, hover buttons, right-click menu, or Inspector) with double-rotation-free previews and mirrored EXIF (`2/4/5/7`) protection; opt in to preview-only adaptive negative scan inversion (Color / B&W toggle & one-click Restore Original); detect quartz film date imprints offline via native macOS Vision / Windows OCR (`YY/MM/DD` & `DD/MM/YY`); auto-increment frame timestamps (`+10s` to `+5m`) with duplicate-timestamp Auto-Stagger; and right-click thumbnails to copy/paste metadata or JSON cleanly.
- **Interactive Map, Location Tagging & Optional AI Lookup (BYOK):** Manually search places via OpenStreetMap Nominatim (or paste `lat, lng` offline), drag pins and compass heading wedges on an interactive Leaflet map (OpenStreetMap default; optional CARTO Voyager / Positron with OS-keyring key), and batch-apply with the filmstrip Range Slider. Optionally estimate location and heading using your own API key (**Google Gemini AI Studio**, **Google Vertex AI**, **OpenAI**, **OpenRouter**, **Cloudflare Workers AI**, **Cloudflare AI Gateway** `/compat` Stored Keys, or custom/local Ollama & LM Studio) with a searchable vision-model combobox, sending a temporary 1280px metadata-stripped preview (local face blurring runs on macOS Vision; Windows shows a warning) and toggleable OCR hints. After a successful lookup, only the returned place name is automatically sent to OpenStreetMap Nominatim for landmark coordinate calibration (0.3–50 km guard, one-click revert to raw AI estimate).
- **Non-Destructive Export, Direct Export Targets & Platform Integration:** Writes standard ASCII EXIF tags (including lossless `Orientation`, confirmed GPS, and heading) into new copies (`JPEG`, `TIFF`, `PNG`, `WebP`, `DNG`), hands rolls straight off to **Adobe Lightroom Classic**, **Adobe Lightroom**, or **Darktable** with optional editor-specific `.xmp` sidecars (`<filename>.<ext>.xmp` for Darktable, `<stem>.xmp` for Lightroom Classic) syncing `<tiff:Orientation>`, preserves or replaces scanner `Make` / `Model` tags, strips unwanted scanner GPS tags by default, reveals folders in Finder or File Explorer, and optionally creates dedicated Apple Photos albums on macOS (`{roll}`, `{date}`, `{film}`, `{camera}`, `{lab}`).
- **Multi-Language Interface:** Localized in English, 繁體中文（香港）, 繁體中文（台灣）, and 日本語 with dynamic OS file manager labels while always writing universal ASCII EXIF metadata.

## Written EXIF Tags

- `Make` / `Model`: Written in Replace Scanner mode (or logged in `ImageDescription` / `UserComment` in Keep Scanner mode)
- `LensMake` / `LensModel`: Roll-wide default and per-frame mid-roll override
- `FocalLength` / `FNumber` / `ExposureTime` / `ISO`: Optical specs and box/override ISO
- `ImageDescription` / `UserComment`: Clean ASCII film stock and roll/lab notes (e.g. `Film: Kodak Portra 400 · Pushed +1`)
- `DateTimeOriginal` / `CreateDate` / `ModifyDate`: Sequential or custom per-frame timestamps
- `Software`: Written as `Perfs` in Replace Scanner mode
- `Orientation` (and `.xmp` `<tiff:Orientation>`): Updated losslessly on modified export copies only (no pixel re-encoding); mirrored values (`2/4/5/7`) preserved as-is
- `GPS*` / `GPSInfo`: Writes confirmed `GPSLatitude`, `GPSLongitude`, and optional `GPSImgDirection` (`GPSImgDirectionRef`); strips unwanted scanner GPS tags by default on export

## macOS Installation

1. Download the latest Universal `.dmg` from [GitHub Releases](https://github.com/fungland/film-perfs/releases/latest) and drag `Perfs.app` to `/Applications`.
2. Because the Public Beta is currently unsigned/unnotarized, click Done (not Move to Bin) and approve first launch in `System Settings -> Privacy & Security -> Open Anyway`.
3. If macOS still warns that the app is blocked or damaged, clear the quarantine attribute once in Terminal: `xattr -cr /Applications/Perfs.app`.

## Windows Installation

1. Download the latest 64-bit `-setup.exe` (NSIS) installer from [GitHub Releases](https://github.com/fungland/film-perfs/releases/latest). WebView2 Runtime is built into Windows 11 and automatically installed on Windows 10 if needed.
2. Because the release does not use a commercial EV code-signing certificate, Windows Defender SmartScreen may show "Windows protected your PC" on first run: click **More info** and then **Run anyway**.
3. Note that Apple Photos album auto-import is macOS-exclusive; on Windows, exported folders open in File Explorer.

## Guides

- [How to Add Camera, Lens and Film EXIF to Film Scans (English)](https://fungland.github.io/film-perfs/guides/add-exif-to-film-scans/): Lab scans show your scanner in EXIF, not your camera. Perfs batch-writes camera, lens and film EXIF back onto film scans — free and open-source for macOS and Windows.
- [如何為菲林掃描相片批次寫入相機、鏡頭與菲林 EXIF (繁體中文（香港）)](https://fungland.github.io/film-perfs/zh-hk/guides/add-exif-to-film-scans/): 沖曬舖掃描檔的 EXIF 通常只會顯示掃描器型號，而非你的菲林相機。Perfs 免費開源支援 macOS 與 Windows，助你一次過為整筒菲林補回相機、鏡頭、菲林型號與過片時間。
- [如何為底片掃描照片批次寫入相機、鏡頭與底片 EXIF (繁體中文（台灣）)](https://fungland.github.io/film-perfs/zh-tw/guides/add-exif-to-film-scans/): 沖印店掃描檔的 EXIF 通常只會顯示掃描器型號，而非你的底片相機。Perfs 免費開源支援 macOS 與 Windows，助你一次為整捲底片補回相機、鏡頭、底片型號與過片時間。
- [フィルムスキャン画像にカメラ・レンズ・フィルムの EXIF を一括で書き込む方法 (日本語)](https://fungland.github.io/film-perfs/ja/guides/add-exif-to-film-scans/): 現像所のスキャン画像の EXIF には、愛機ではなくスキャナー名が記録されがちです。macOS・Windows 対応の無料オープンソースアプリ Perfs で、ロール単位でカメラ・レンズ・フィルム情報と連番タイムスタンプを一括記録できます。

## Links & Documentation

- [GitHub Repository](https://github.com/fungland/film-perfs)
- [Latest Release Downloads](https://github.com/fungland/film-perfs/releases/latest)
- [All Releases](https://github.com/fungland/film-perfs/releases)
- [Issue Tracker](https://github.com/fungland/film-perfs/issues)
- [MIT License](https://github.com/fungland/film-perfs/blob/main/LICENSE)
- [English README](https://github.com/fungland/film-perfs/blob/main/README.md)
- [繁體中文（香港）README](https://github.com/fungland/film-perfs/blob/main/README.zh-HK.md)
- [繁體中文（台灣）README](https://github.com/fungland/film-perfs/blob/main/README.zh-TW.md)
- [日本語 README](https://github.com/fungland/film-perfs/blob/main/README.ja.md)
