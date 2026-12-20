# Perfs

> Free, open-source macOS and Windows batch EXIF metadata editor designed exclusively for analog film photography scans (Noritsu, Fujifilm Frontier, Pakon, and camera scanning).

Perfs lets film photographers batch-assign real film cameras, manual lenses, film stocks, and chronological frame timestamps to scanned rolls on macOS and Windows without overwriting original lab files or sending any data off-device.

## Quick Facts

- **Current Version:** v1.0.0-beta.11
- **Platforms:** macOS Universal (Apple Silicon & Intel) & Windows 10/11 (64-bit)
- **Price:** Free
- **License:** MIT Open-Source License
- **Privacy:** 100% local processing via Rust (`little_exif`), offline-ready, zero accounts, zero telemetry

## Landing Pages

- [English (Default)](https://fungland.github.io/film-perfs/): Main macOS & Windows download and product overview
- [繁體中文（香港）](https://fungland.github.io/film-perfs/zh-hk/): Hong Kong Traditional Chinese edition
- [繁體中文（台灣）](https://fungland.github.io/film-perfs/zh-tw/): Taiwan Traditional Chinese edition
- [日本語](https://fungland.github.io/film-perfs/ja/): Japanese edition

## Core Features

- **Roll-Based Import & Cloud Links:** Drag and drop local scan folders or `.zip` archives, open via Finder / File Explorer ("Open With", Dock drop, or dragging onto `Perfs.exe`), or paste public share links from Google Drive, Dropbox, Nextcloud, or direct `.zip` URLs (no API key or sign-in required) with automatic subfolder-to-roll splitting.
- **Strictly Analog Gear & Film Catalog:** Offline-ready bundled catalog with 140 film cameras (35mm, Half-Frame, 120 medium format, and Disposable cameras), 66 manual/analog lenses, and 54 film stocks with digital bodies filtered out. Selecting a disposable camera auto-fills its fixed lens, focal length, aperture, shutter speed, film stock, and ISO.
- **Per-Frame Overrides & Chronological Sequencing:** Multi-select frames in the darkroom contact sheet (`Shift + Click` / `Cmd + Click` on macOS / `Ctrl + Click` on Windows) for mid-roll lens changes, auto-increment frame timestamps (`+10s`, `+30s`, `+1m`, `+2m`, `+5m`) in natural filename order, and detect/fix colliding timestamps with one-click Auto-Stagger.
- **Non-Destructive Export & Platform Integration:** Writes standard ASCII EXIF tags into new copies (`JPEG`, `TIFF`, `PNG`, `WebP`, `DNG`), preserves or replaces scanner `Make` / `Model` tags, strips scanner GPS tags by default, reveals folders in Finder or File Explorer, and optionally creates dedicated Apple Photos albums on macOS using customizable templates (`{roll}`, `{date}`, `{film}`, `{camera}`, `{lab}`).
- **Multi-Language Interface:** Localized in English, 繁體中文（香港）, 繁體中文（台灣）, and 日本語 with dynamic OS file manager labels while always writing universal ASCII EXIF metadata.

## Written EXIF Tags

- `Make` / `Model`: Written in Replace Scanner mode (or logged in `ImageDescription` / `UserComment` in Keep Scanner mode)
- `LensMake` / `LensModel`: Roll-wide default and per-frame mid-roll override
- `FocalLength` / `FNumber` / `ExposureTime` / `ISO`: Optical specs and box/override ISO
- `ImageDescription` / `UserComment`: Clean ASCII film stock and roll/lab notes (e.g. `Film: Kodak Portra 400 · Pushed +1`)
- `DateTimeOriginal` / `CreateDate` / `ModifyDate`: Sequential or custom per-frame timestamps
- `Software`: Written as `Perfs` in Replace Scanner mode
- `GPS*` / `GPSInfo`: Stripped by default on export

## macOS Installation

1. Download the latest Universal `.dmg` from [GitHub Releases](https://github.com/fungland/film-perfs/releases/latest) and drag `Perfs.app` to `/Applications`.
2. Because the Public Beta is currently unsigned/unnotarized, click Done (not Move to Bin) and approve first launch in `System Settings -> Privacy & Security -> Open Anyway`.
3. If macOS still warns that the app is blocked or damaged, clear the quarantine attribute once in Terminal: `xattr -cr /Applications/Perfs.app`.

## Windows Installation

1. Download the latest 64-bit `-setup.exe` (NSIS) or `.msi` installer from [GitHub Releases](https://github.com/fungland/film-perfs/releases/latest). WebView2 Runtime is built into Windows 11 and automatically installed on Windows 10 if needed.
2. Because the release does not use a commercial EV code-signing certificate, Windows Defender SmartScreen may show "Windows protected your PC" on first run: click **More info** and then **Run anyway**.
3. Note that Apple Photos album auto-import is macOS-exclusive; on Windows, exported folders open in File Explorer.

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
