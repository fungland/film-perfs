<div align="center">

<img src="app-icon.png" width="96" height="96" alt="Perfs" />

# Perfs

**A minimalist batch EXIF tool for analog film scans on macOS & Windows.**

**English** · [繁體中文（香港）](README.zh-HK.md) · [繁體中文（台灣）](README.zh-TW.md) · [日本語](README.ja.md)

[![Latest Release](https://img.shields.io/github/v/release/fungland/film-perfs?include_prereleases&style=flat-square&label=Release&color=f59e0b)](https://github.com/fungland/film-perfs/releases)
[![Platform: macOS Universal](https://img.shields.io/badge/macOS-Apple_Silicon_%26_Intel-18181b?style=flat-square)](https://github.com/fungland/film-perfs/releases)
[![Platform: Windows 10/11 x64](https://img.shields.io/badge/Windows-10%2F11_64--bit-18181b?style=flat-square)](https://github.com/fungland/film-perfs/releases)
[![Local Processing · Zero Telemetry](https://img.shields.io/badge/Local_Processing_%C2%B7_Zero_Telemetry-10b981?style=flat-square)](#privacy)
[![License: MIT](https://img.shields.io/badge/License-MIT-3f3f46?style=flat-square)](LICENSE)

</div>

> [!NOTE]
> **Status: Public Beta (`v1.0.0-beta.15`)**  
> Perfs is now in **Public Beta**. Download the Universal **macOS** installer (`.dmg`, Apple Silicon & Intel) or the **Windows 10/11 64-bit** installer (`.exe`) from the [**Perfs Download Page**](https://fungland.github.io/film-perfs/) or [GitHub Releases](https://github.com/fungland/film-perfs/releases), with seamless in-app background updates.  
> Found a bug or missing a camera, lens, or film stock? Report it anytime via the in-app **Report an Issue** dialog or on [GitHub Issues](https://github.com/fungland/film-perfs/issues).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/preview-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/preview-light.png" />
    <img src="docs/assets/preview-dark.png" alt="Perfs film scan EXIF batch editor contact sheet workspace" width="100%" />
  </picture>
</p>

---

## 🎞️ Why Perfs? (Built Strictly for Analog Film Photography)

When film rolls come back from a lab—scanned on a **Noritsu**, **Fujifilm Frontier**, **Pakon**, or via **home camera scanning**—their image files carry the scanner's identity instead of yours:

- **Scanner tags replace your camera:** `Make` / `Model` show the lab scanner, with no record of your film body, manual lens, or film stock.
- **Broken chronological sorting:** Scans often share identical batch-export timestamps, causing frames to shuffle out of order in **Apple Photos**, **Lightroom**, and **Capture One**.
- **Generic EXIF tools aren't built for film:** Mainstream editors mix in digital bodies and lack roll-by-roll workflows, film-stock notes, or disposable-camera presets.

**Perfs** is built strictly for **analog film photography**—its gear catalog intentionally filters out digital cameras so every step feels like organizing a physical contact sheet in the darkroom.

---

## ✨ Analog Film Workflow & Features

### 1. Import & Auto-Group by Roll
- Drag and drop lab scan folders or `.zip` archives directly into Perfs (or open folders, images, and `.zip` files via Finder **Open With → Perfs** or by dropping onto the Dock icon).
- Each subfolder (including nested folders inside `.zip` archives, extracted into temporary cache and auto-cleaned on reset/quit) automatically becomes its own **film roll tab** in a visual darkroom contact sheet (supporting **Light**, **Darkroom**, and **System** themes), with loose scan files also supported.
- **Zero-setup Cloud Link import (Google Drive, Dropbox, Nextcloud & `.zip`):** Click **Cloud Link** on the start screen (or the `+` button in the Roll Tabs bar) and paste a public share link (**"Anyone with the link can view"**) from **Google Drive**, **Dropbox**, **Nextcloud**, or a **direct `.zip` download URL**—no API key or account sign-in required. *(Links from WeTransfer or OneDrive provide a one-click **Open in Browser** prompt so you can download the `.zip` and drop it straight into Perfs.)*
- **Automatic roll splitting & high-res streaming:** Recursively downloads nested lab-delivery subfolders or streams cloud `.zip` archives directly into separate **film roll tabs** locally (saved under `~/Pictures/Perfs Imports/`, configurable in **Settings → Export**, with downloaded `.zip` caches removed automatically), supporting high-resolution `.jpg` and `.tif` scans with live progress tracking and cancellation.

### 2. Strictly Analog Gear & Film Catalog
- **Offline-ready catalog:** Ships with **140 film cameras** (35mm, Half-Frame, 120 medium format, and Disposable cameras), **66 manual/analog lenses**, and **54 film stocks**—digital bodies are strictly filtered out.
- **Smart auto-fill:** Selecting a **disposable camera** automatically fills its fixed lens, focal length, aperture, shutter speed, film stock, and ISO; selecting a **film stock** auto-fills its box ISO.
- **Presets & Custom Gear:** Save reusable camera/lens/film **Presets**, add unlisted vintage gear with one click (**+ Save**), or bulk-import `custom_gear.json`. Custom entries are always safe from online sync overwrites.

### 3. Per-Frame Overrides, Orientation, Negative Preview & Date Imprint OCR
- **Mid-roll lens changes:** Multi-select frames (`Shift + Click` / `Cmd + Click` / `Ctrl + Click`) in the contact sheet to override lens, focal length, aperture, or shutter speed for specific frames.
- **Lossless EXIF orientation rotation:** Rotate single or multi-selected frames 90° CW/CCW via thumbnail hover buttons, the right-click menu, the Contact Sheet toolbar, the Inspector, or `Cmd/Ctrl + ]` / `[` without re-encoding pixels or touching originals. Previews honor existing EXIF orientation without double rotation, mirrored orientations (`2/4/5/7`) are protected (disabled on single select, skipped with toast on multi-select), and `<tiff:Orientation>` syncs to optional `.xmp` sidecars.
- **Opt-in negative scan preview:** When more than half of a roll looks like uninverted film negatives, Perfs offers a preview-only adaptive C-41 orange-mask / monochrome inversion with Color vs. B&W switching and one-click **Restore Original**—source files and exports are never modified.
- **Offline film date imprint detector (OCR):** Scan bottom-right orange-red quartz date stamps (e.g., `'26  8 28`, `'98 12 16`) across a roll or selected frames using native **macOS Vision** or **Windows OCR**, with `YY/MM/DD` and `DD/MM/YY` order support and multi-pass chromatic isolation—zero extra bundle size or cloud uploads.
- **Per-frame & sequential timestamps:** Assign a roll start time and auto-increment frame timestamps (`+10s`, `+30s`, `+1m`, `+2m`, `+5m`) in natural filename order (`Frame_2` before `Frame_10`), or set custom timestamps on selected frames.
- **Duplicate timestamp guard:** Automatically detects colliding timestamps across a roll and offers one-click **Auto-Stagger (+1m)** so frames stay in order in Apple Photos and Lightroom.
- **Thumbnail right-click copy & paste:** Right-click any contact sheet thumbnail to copy Camera, Lens, Film, Date/Time, Location, Summary, or JSON to the OS clipboard—and losslessly paste only the copied field(s) onto other single or multi-selected frames without overwriting unrelated tags.

### 4. Interactive Map, Location Tagging & Optional AI Lookup (BYOK)
- **Manual Location Picker:** Search places via OpenStreetMap **Nominatim** (or paste `lat, lng` coordinates directly offline), click the map or drag the precision pin and optional compass heading wedge (`0–359°`) on an interactive **Leaflet** map (**OpenStreetMap** with a subtle warm filter by default; optional **CARTO Voyager** / **Positron** using your own OS-keyring API key with automatic fallback).
- **Adjacent frame range slider:** Use the visual filmstrip dual-thumb range slider to batch-apply confirmed coordinates and compass headings across any contiguous range of frames.
- **Privacy-first AI Location & Direction Lookup (BYOK):** Optionally estimate shooting locations and compass headings from visual clues using your own API key (**Google Gemini AI Studio**, **Google Vertex AI** API Key & Project/Region, **OpenAI**, **OpenRouter**, **Cloudflare Workers AI**, **Cloudflare AI Gateway** `/compat` with Stored Keys, or **Custom OpenAI-compatible / local Ollama & LM Studio** endpoints), complete with a searchable vision-model combobox (curated presets + on-demand Cloudflare account model fetch). Before any upload, Perfs shows a mandatory preview of the temporary `1280px` metadata-stripped JPEG (automatic local face blurring runs on **macOS Vision**; Windows displays a warning) and optional toggleable OCR text hints.
- **Automatic Nominatim coordinate calibration:** After a successful AI lookup, Perfs automatically sends only the returned place name to OpenStreetMap **Nominatim** to calibrate landmark coordinates (within a 0.3–50 km guard against homonyms), showing a drift notice banner with a one-click toggle back to the raw AI estimate.

### 5. Non-Destructive Export, Direct Export Targets & Scanner EXIF Control
- **Original scans stay untouched:** Perfs exports updated copies into your chosen output folder (with optional per-roll subfolders) using multi-threaded Rust processing (`rayon`).
- **Direct Export Targets & XMP sidecars:** Use the split **Export** menu (and pre-export confirmation dialog) to hand finished rolls straight off to **Adobe Lightroom Classic**, **Adobe Lightroom**, or **Darktable**—with auto-detection, custom path overrides, and optional non-destructive `.xmp` sidecars following editor conventions (`<filename>.<ext>.xmp` for Darktable, `<stem>.xmp` for Lightroom Classic).
- **Scanner EXIF handling:** Choose whether to **replace scanner `Make` / `Model`** with your film camera, or **keep original scanner tags** while recording your camera body in the photo description.
- **Apple Photos album auto-import (macOS):** Integrated into the split **Export** menu and **Settings → Export Destinations** to automatically create an **Apple Photos album** for each exported film roll and import the finished scans immediately after writing EXIF metadata.
- **Customizable album naming templates:** Compose dynamic album titles with tokens `{roll}`, `{date}`, `{film}`, `{camera}`, and `{lab}` (e.g., `{date} - {roll}` or `{date} | {film}`) with a live preview in **Settings → Export**.
- **macOS Automation permission:** On first use, macOS prompts you to allow **Perfs** to control **Photos** (**System Settings → Privacy & Security → Automation → Perfs → Photos**). If permission is later disabled or revoked, a red badge indicator on the Footer button links straight to **Settings → Export** to re-enable it.

### 6. Multi-Language UI + Universal ASCII EXIF
- Localized interface in **English**, **繁體中文（香港）**, **繁體中文（台灣）**, and **日本語** with regional analog photography terminology, while written EXIF metadata always stays standard ASCII for universal compatibility across photo libraries.

---

## 🏷️ Supported Formats & Written EXIF Mapping

**Supported image formats:** `JPEG (.jpg, .jpeg)`, `TIFF (.tif, .tiff)`, `PNG (.png)`, `WebP (.webp)`, `DNG (.dng)`

| Perfs Field | EXIF Tag(s) Written | Behavior & Notes |
| :--- | :--- | :--- |
| **Camera Make / Model** | `Make`, `Model` | Written in *Replace Scanner* mode. In *Keep Scanner* mode, original scanner tags are preserved and `Camera: <Make Model>` is logged in `ImageDescription` / `UserComment`. |
| **Lens Make / Model** | `LensMake`, `LensModel` | Supports roll-wide defaults and per-frame mid-roll lens overrides. |
| **Focal Length / Aperture / Shutter / ISO** | `FocalLength`, `FNumber`, `ExposureTime`, `ISO` | Film stock selection auto-fills box ISO; shutter accepts fractions like `1/250` or decimals like `0.5`. |
| **Film Stock & Roll Notes** | `ImageDescription`, `UserComment` | Formatted cleanly in ASCII, e.g., `Film: Kodak Portra 400 — Pushed +1` (great for lab & push/pull notes). |
| **Capture Time / Sequence** | `DateTimeOriginal`, `CreateDate`, `ModifyDate` | Written sequentially in natural filename order or per-frame override. |
| **Software Tag** | `Software` | Written as `Perfs` in *Replace Scanner* mode. |
| **Orientation** | `Orientation` (and `.xmp` `<tiff:Orientation>`) | Written losslessly on modified export copies only (no pixel re-encoding; originals stay untouched). Mirrored orientations (`2/4/5/7`) are preserved as-is. |
| **GPS / Direction Tags** | `GPSLatitude`, `GPSLongitude`, `GPSImgDirection`, `GPSImgDirectionRef` (or stripped) | Writes confirmed coordinates and optional compass heading when set via Map Picker or AI Lookup; strips unwanted scanner GPS tags by default for untagged frames. |

---

<a id="privacy"></a>
## 🔒 Privacy & Local-First Architecture

Your film scans are processed **100% locally on your computer**—with zero telemetry and zero accounts.

- **Local-First Photo Processing:** Image decoding, Retina contact-sheet thumbnail generation, negative preview inversion, quartz date imprint OCR, and EXIF reading/writing run strictly locally via Rust (`little_exif`, native OS Vision/OCR). No photo ever leaves your computer unless you explicitly confirm an opt-in AI lookup preview.
- **Non-Destructive Export:** Original lab scans are never overwritten; Perfs always writes to new copies in your chosen export destination.
- **Zero Telemetry, Zero Analytics, Zero Accounts:** No tracking SDKs, no usage analytics, no automatic crash uploads, and no sign-in required.
- **OS Keychain Secret Storage:** Optional AI provider keys, Vertex access tokens, Cloudflare tokens, and CARTO Basemaps keys are stored in **macOS Keychain** / **Windows Credential Manager** via `keyring`—never in `localStorage`, plaintext config files, or logs—and sent only to the provider you choose when making a request.
- **GPS Stripping On by Default:** Any accidental GPS metadata embedded by a scanner or workflow is stripped automatically on export unless you assign coordinates or turn stripping off for a roll.
- **Privacy-Safe Issue Reporting:** The in-app **Report an Issue** dialog never submits anything automatically. Before you copy Markdown or open GitHub in your browser, Perfs automatically redacts local file paths (`/Users/...`, `/Volumes/...`, `~/...`, etc.) to `<redacted-path>`.
- **Local-Only Storage:** Preferences, presets, cached gear catalog, and `custom_gear.json` are stored strictly locally in your app data folder (e.g., `~/Library/Application Support/com.fungland.film-perfs/`).

### Transparent Network Activity

Photo processing itself is completely offline and contains zero telemetry. **Gear Catalog Sync** and **Auto-Update** are enabled by default and can both be turned off in Settings; every other request below is strictly user-initiated and never uses a Perfs proxy server:

| Feature | Destination | What Is Sent / Checked | How to Disable / Control |
| :--- | :--- | :--- | :--- |
| **Gear Catalog Sync (Default On)** | `query.wikidata.org` & `raw.githubusercontent.com/lensfun/lensfun` | Read-only public queries on launch to fetch additional film cameras and lenses (no user or photo data). | **Settings → Catalog** → turn off auto-sync on launch |
| **Auto-Update (Default On)** | `github.com/fungland/film-perfs/releases/latest/download/latest.json` | Checks GitHub Releases shortly after launch and downloads/installs `minisign`-verified updates in the background (restart to apply). | **Settings → About** → turn off automatic background updates |
| **Cloud Link Import (On-Demand)** | User-provided public link (`drive.google.com`, `dropbox.com`, Nextcloud `/s/`, or direct `.zip`) | Read-only fetch of public shared folders or scan `.zip` archives only when you paste a link (no API key or sign-in). | Never runs automatically; only triggered when you import a link |
| **Interactive Map & Place Search (On-Demand)** | `tile.openstreetmap.org`, `nominatim.openstreetmap.org`, & optional `basemaps.cartocdn.com` | Standard map tile and place-search requests only when opening the map picker or searching. CARTO requests are proxied from Rust using your OS-keyring key (never exposed in the WebView). | Never runs unless you open the map; supports offline `lat, lng` entry and automatic OpenStreetMap fallback |
| **AI Location Lookup (Opt-In BYOK)** | Your chosen provider (`generativelanguage.googleapis.com`, `aiplatform.googleapis.com`, `api.openai.com`, `openrouter.ai`, `api.cloudflare.com`, `gateway.ai.cloudflare.com`, or custom/local URL) + `nominatim.openstreetmap.org` | Sends ONLY the temporary `1280px` metadata-stripped JPEG preview (local face blurring runs on **macOS Vision**; Windows displays a warning) and toggleable local OCR text hints after you click **Send to AI**. After a successful lookup, **only the returned place name** is automatically sent to OpenStreetMap Nominatim for coordinate calibration (no image, key, or coordinates). | Never runs automatically; leave unconfigured or use local Ollama / LM Studio |

---

## 🚀 Getting Started (Public Beta)

### System Requirements
- **macOS:** Universal binary for **Apple Silicon** & **Intel**
- **Windows:** **Windows 10 / 11 (64-bit)** (WebView2 Runtime is built into Windows 11 and automatically bootstrapped by the `.exe` installer on Windows 10 if needed)

### Installation
| Platform | Download (Latest Public Beta `v1.0.0-beta.15`) | How to Install |
| :--- | :--- | :--- |
| **macOS** (Apple Silicon & Intel) | `Perfs_1.0.0-beta.15_universal.dmg` on [GitHub Releases](https://github.com/fungland/film-perfs/releases/latest) | Open `.dmg`, drag **Perfs** to **Applications**, then follow Gatekeeper steps below |
| **Windows** (10 / 11 64-bit) | `Perfs_1.0.0-beta.15_x64-setup.exe` on [GitHub Releases](https://github.com/fungland/film-perfs/releases/latest) | Run the installer (or drag folders/images onto `Perfs.exe` once installed), then follow SmartScreen steps below |

> Note: Exported roll folders open automatically in **Finder** (macOS) or **File Explorer** (Windows). **Apple Photos** album auto-import is macOS-exclusive.

Future beta updates can be downloaded automatically in the background with a one-click restart (or disabled anytime in **Settings → About**).

#### First-Launch Gatekeeper Notice (macOS)
Because **Perfs** is an independent, free open-source project without a paid Apple Developer notarization certificate, macOS displays a `"Perfs" Not Opened` Gatekeeper prompt the first time you open it. All source code is publicly verifiable in this repository.

- **Option 1 — Recommended (System Settings):**
  1. Click **Done** on the prompt (do *not* click **Move to Bin**).
  2. Open **System Settings → Privacy & Security**.
  3. Scroll down to the **Security** section and click **Open Anyway** next to `"Perfs" was blocked to protect your Mac`, then confirm once with your password or Touch ID.
- **Option 2 — Quick Terminal Alternative:**  
  After dragging **Perfs** into **Applications**, open Terminal and run:
  ```bash
  xattr -cr /Applications/Perfs.app
  ```

#### First-Launch SmartScreen Notice (Windows)
Because **Perfs** is an open-source release without a commercial EV code-signing certificate, **Windows Defender SmartScreen** may show *"Windows protected your PC"* on first launch.

1. Click **More info** on the SmartScreen prompt.
2. Click **Run anyway** to install and launch **Perfs**.
3. Windows 11 includes the required WebView2 Runtime out of the box; on Windows 10, the `.exe` NSIS installer automatically installs it if missing.

### Beta Feedback & Missing Gear
During the Public Beta, feedback is especially welcome! Use **Settings → About → Report an Issue** inside the app (which keeps your local paths redacted) or open an issue directly on [GitHub Issues](https://github.com/fungland/film-perfs/issues) to report bugs, suggest workflow improvements, or request missing film cameras, lenses, and film stocks.

---

## 🛠️ Tech Stack

- **Frontend:** React 18, TypeScript, Tailwind CSS, `i18next`, Leaflet
- **Backend & Native Integration:** Rust, Tauri v2, `little_exif`, `rayon`, `keyring`, native Vision/OCR (`objc2-vision` / `Windows.Media.Ocr`)
- **Platform:** macOS Universal (Apple Silicon & Intel) & Windows 10/11 (x64)

---

## 📄 License

Distributed under the MIT License. See [`LICENSE`](LICENSE) for more information.
