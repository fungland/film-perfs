# Perfs

> Free, open-source macOS and Windows batch EXIF metadata editor designed exclusively for analog film photography scans (Noritsu, Fujifilm Frontier, Pakon, and camera scanning).

Perfs lets film photographers batch-assign real film cameras, manual lenses, film stocks, and chronological frame timestamps to scanned rolls on macOS and Windows without overwriting original lab files or sending any data off-device.

## Quick Facts

- **Current Version:** v1.0.0-beta.13
- **Platforms:** macOS Universal (Apple Silicon & Intel) & Windows 10/11 (64-bit)
- **Price:** Free
- **License:** MIT Open-Source License
- **Privacy:** 100% local and offline by default via Rust (`little_exif`), zero accounts, zero telemetry. Optional BYOK AI location lookup and map tile requests run only when explicitly triggered and store keys strictly in the OS Keychain / Credential Manager.

## Landing Pages

- [English (Default)](https://fungland.github.io/film-perfs/): Main macOS & Windows download and product overview
- [繁體中文（香港）](https://fungland.github.io/film-perfs/zh-hk/): Hong Kong Traditional Chinese edition
- [繁體中文（台灣）](https://fungland.github.io/film-perfs/zh-tw/): Taiwan Traditional Chinese edition
- [日本語](https://fungland.github.io/film-perfs/ja/): Japanese edition

## Core Features

- **Roll-Based Import & Cloud Links:** Drag and drop local scan folders or `.zip` archives, open via Finder / File Explorer ("Open With", Dock drop, or dragging onto `Perfs.exe`), or paste public share links from Google Drive, Dropbox, Nextcloud, or direct `.zip` URLs (no API key or sign-in required) with automatic subfolder-to-roll splitting.
- **Strictly Analog Gear & Film Catalog:** Offline-ready bundled catalog with 140 film cameras (35mm, Half-Frame, 120 medium format, and Disposable cameras), 66 manual/analog lenses, and 54 film stocks with digital bodies filtered out. Selecting a disposable camera auto-fills its fixed lens, focal length, aperture, shutter speed, film stock, and ISO.
- **Per-Frame Overrides, OCR & Metadata Clipboard:** Multi-select frames in the darkroom contact sheet (`Shift + Click` / `Cmd + Click` on macOS / `Ctrl + Click` on Windows) for mid-roll lens changes, detect quartz film date imprints offline via native macOS Vision / Windows OCR (`YY/MM/DD` & `DD/MM/YY`), auto-increment frame timestamps (`+10s`, `+30s`, `+1m`, `+2m`, `+5m`) in natural filename order, detect/fix colliding timestamps with one-click Auto-Stagger, and right-click thumbnails to copy/paste individual fields, summary text, or JSON without overwriting unrelated tags.
- **Interactive Map, Location Tagging & Optional AI Lookup (BYOK):** Manually search places via OpenStreetMap Nominatim (or paste `lat, lng` offline), drag pins and compass heading wedges on an interactive Leaflet map (OpenStreetMap with subtle warm tint by default; optional CARTO Voyager / Positron using an OS-keyring API key with automatic fallback), and batch-apply across contiguous frames with the filmstrip Range Slider. Optionally estimate location and compass heading from visual clues using your own API key (Google Gemini AI Studio, Google Vertex AI, OpenAI, OpenRouter, or custom/local Ollama & LM Studio endpoints) on a temporary 1280px metadata-stripped preview with local macOS Vision face blurring before upload.
- **Non-Destructive Export & Platform Integration:** Writes standard ASCII EXIF tags (including confirmed GPS and heading) into new copies (`JPEG`, `TIFF`, `PNG`, `WebP`, `DNG`), preserves or replaces scanner `Make` / `Model` tags, strips unwanted scanner GPS tags by default, reveals folders in Finder or File Explorer, and optionally creates dedicated Apple Photos albums on macOS using customizable templates (`{roll}`, `{date}`, `{film}`, `{camera}`, `{lab}`).
- **Multi-Language Interface:** Localized in English, 繁體中文（香港）, 繁體中文（台灣）, and 日本語 with dynamic OS file manager labels while always writing universal ASCII EXIF metadata.

## Written EXIF Tags

- `Make` / `Model`: Written in Replace Scanner mode (or logged in `ImageDescription` / `UserComment` in Keep Scanner mode)
- `LensMake` / `LensModel`: Roll-wide default and per-frame mid-roll override
- `FocalLength` / `FNumber` / `ExposureTime` / `ISO`: Optical specs and box/override ISO
- `ImageDescription` / `UserComment`: Clean ASCII film stock and roll/lab notes (e.g. `Film: Kodak Portra 400 · Pushed +1`)
- `DateTimeOriginal` / `CreateDate` / `ModifyDate`: Sequential or custom per-frame timestamps
- `Software`: Written as `Perfs` in Replace Scanner mode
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
