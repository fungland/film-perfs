# Changelog

All notable changes to **Perfs** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [v1.0.0-beta.15] - 2026-12-28

### Added
- **Lossless EXIF Orientation Rotation & Preview (`src-tauri/src/thumbnail.rs`, `exif_ops.rs`, `export_targets.rs`, `src/utils/orientation.ts`):** Added reading of original `EXIF Orientation`, in-memory upright thumbnail normalization (`apply_exif_orientation` for EXIF `1..=8`), double-rotation-free preview rendering (`.perfs-oriented-img` with shortest-path `resolveShortestVisualAngle` interpolation and swapped 3:2 box sizing), lossless `ExifTag::Orientation` writing on modified export copies, and `<tiff:Orientation>` XMP sidecar sync for all exported copies.
- **Rotation UI & Mirrored EXIF Protection (`FileTable.tsx`, `BatchInspector.tsx`, `ThumbnailContextMenu.tsx`, `FrameRangeSelector.tsx`, `App.tsx`):** Added `RotateCcwSquare` / `RotateCwSquare` rotation and reset entry points across thumbnail hover controls, Contact Sheet selection toolbar, context menu, Inspector Orientation card, and `Cmd/Ctrl + ]` / `[` shortcuts, protecting mirrored EXIF frames (`2/4/5/7`) with disabled single-select controls and multi-select skip toasts.
- **Cloudflare AI (BYOK) Providers (`src-tauri/src/ai_location.rs`, `commands.rs`, `SettingsModal.tsx`, `AiLocationModal.tsx`):** Added **Cloudflare Workers AI** (`Authorization: Bearer`, default `@cf/meta/llama-4-scout-17b-16e-instruct`, `/ai/models/search` connection test) and **Cloudflare AI Gateway** (`/compat` with optional `cf-aig-authorization`, omitting `Authorization` for Dashboard Stored Keys injection, default `workers-ai/@cf/meta/llama-4-scout-17b-16e-instruct`), isolated OS Keychain accounts, Cloudflare `errors[0]` parsing with secret redaction, and `list_cloudflare_vision_models` manual model discovery.
- **Unified Vision Model Combobox (`GroupedCombobox.tsx`, `SettingsModal.tsx`):** Replaced plain model inputs with `GroupedCombobox` combining curated offline vision-model presets and manually fetched Cloudflare account models (deduplicated and filterable), with `matchTriggerWidth` and `Escape` guard polish.
- **Automatic Nominatim Coordinate Calibration (`ai_location.rs`, `AiLocationModal.tsx`):** Added best-effort post-AI OpenStreetMap Nominatim calibration (5s timeout, 0.3–50 km drift/homonym bounds) with a drift notice banner and one-click toggle between calibrated and original AI coordinates.

### Changed
- **Localization:** Added localized strings for EXIF orientation controls, Cloudflare Workers AI / AI Gateway settings, unified model combobox groups, and Nominatim coordinate calibration across `en.json`, `zh-HK.json`, `zh-TW.json`, and `ja.json` (605 synchronized keys).

## [v1.0.0-beta.14] - 2026-12-25

### Added
- **Direct Export Targets & App Detection (`src-tauri/src/export_targets.rs`):** Added a unified export target registry (`folder`, `lightroom_classic`, `lightroom`, `darktable`) and Tauri commands (`detect_export_targets`, `write_xmp_sidecar`, `launch_export_target`, `reveal_in_file_manager`) supporting macOS/Windows auto-detection, custom executable path overrides, non-blocking handoff (falling back to the output directory for large batches), and cross-platform file manager reveal.
- **Target-Aware XMP Sidecar Generation:** Added optional non-destructive XMP sidecar generation (`generate_xmp_sidecar` / `export_target_id`) alongside exported copies using `<filename>.<ext>.xmp` for Darktable and `<stem>.xmp` for Lightroom Classic / default.
- **Pre-Export Confirmation Modal (`ExportModal.tsx`):** Added a pre-write confirmation modal showing the resolved output folder, non-destructive guarantee, post-export handoff selector, conditional XMP sidecar checkbox, additive Apple Photos checkbox (macOS), and `Don't ask again` (`skipExportModal`) preference.
- **Export Destinations Settings (`SettingsModal.tsx`):** Added **Export Destinations** management under **Settings → Export** with detection indicators, resolved paths, `Re-scan`, `Locate manually…`, custom path `Clear`, and the `Show confirmation before exporting` toggle.

### Changed
- **Split Export Button & Unified Apple Photos Workflow:** Upgraded `BottomActionBar` to a split export button with a destination popover, integrated **Apple Photos (macOS)** as an additive `menuitemcheckbox` inside the menu, and consolidated Apple Photos settings into the top row of **Settings → Export → Export Destinations**.
- **Post-Export Handoff & Auto-Clear Workspace (`src/App.tsx`):** Added degraded-mode warning toasts with a **Show in Folder** fallback if launching an external app fails, and automatically cleared exported rolls from the workspace (returning to the empty dropzone or switching to the next remaining roll) after a clean external-app export while keeping the result toast visible.
- **Localization:** Added localized strings for export targets, XMP sidecars, pre-export confirmation modal, and destination settings across `en.json`, `zh-HK.json`, `zh-TW.json`, and `ja.json`.

### Fixed
- **Darktable Duplicate XMP Sidecars:** Aligned Darktable XMP sidecar filenames to `<filename>.<ext>.xmp` so Darktable does not create a duplicate `.xmp` alongside `<stem>.xmp`.
- **SettingsModal Export Target Wiring:** Fixed missing `ExportTargetStatus` / `ExternalExportTargetId` imports and destructured export target props in `SettingsModal.tsx`.

## [v1.0.0-beta.13] - 2026-12-24

### Added
- **Heuristic Negative Detection & Per-Channel Stats:** Added lightweight downsampled (`<= 64×64`) negative detection and inner-88% non-black RGB/luminance percentile extraction (`NegativeHint` / `NegativeChannelStats`) in Rust (`src-tauri/src/thumbnail.rs`) with a matching async browser `<canvas>` fallback (`src/utils/negativeDetect.ts`) and 7 unit tests covering C-41 color negatives, monochrome negatives, positive landscapes, warm sunsets, and black scanner borders.
- **Opt-In Adaptive SVG Negative Preview:** Added a detection-gated prompt banner (triggered only when strictly more than half of a roll's frames are flagged, `flaggedCount * 2 > totalCount`, never auto-inverting) and inline `<svg colorInterpolationFilters="sRGB">` `<feComponentTransfer>` filters applied strictly to thumbnail `<img>` elements using Hybrid roll-median base + per-frame contrast calibration.
- **Per-Roll / Per-Frame Preview Controls & Quick Restore:** Added `Auto` / `Original` / `Inverted` mode controls and a conditional `Auto` / `Color` / `B&W` (desaturated luminance invert) switch in `BatchInspector`, thumbnail right-click preview toggles in `ThumbnailContextMenu`, and persistent top-bar `Preview only · Original untouched` / `Restore Original` / `Show Inverted Preview` quick controls in `FileTable` without ever touching source files or EXIF exports.
- **Multi-Language Static Guide Pages (`docs/`):** Extended `scripts/build-landing.mjs` to generate standalone static guide indexes and Guide #1 (`add-exif-to-film-scans`) across all 4 locales (`en`, `zh-HK`, `zh-TW`, `ja`) with shared `.lang-control` dropdown navigation, self-referencing `canonical`, 5-way `hreflang` tags, `Article`+`HowTo`+`BreadcrumbList` JSON-LD, updated `sitemap.xml`, and `llms.md` / `llms.txt`.

## [v1.0.0-beta.12] - 2026-12-22

### Added
- **Optional CARTO Basemaps & Map Style Settings:** Kept warm-tinted OpenStreetMap as the zero-key default while adding optional **CARTO Voyager** and **CARTO Positron** styles in **Settings**, backed by OS keyring storage (`carto_api_key`) and Rust tile proxying (`fetch_carto_tile` with in-memory key caching and `@2x` to `1x` fallback).
- **AI Location First-Time Tutorial:** Added a 3-step `AiLocationTutorialModal` with custom line-art illustrations (`AiLocationTutorialArtwork`), first-use persistence (`hasSeenAiLocationTutorial`), a shortcut to AI Settings, and a **Reset tutorial** control in **Settings → AI Location**.

### Changed
- **4-Step Welcome Onboarding:** Expanded `OnboardingModal` and `OnboardingArtwork` from 3 to 4 steps with a dedicated Location & Direction slide (OpenStreetMap search, draggable pin/heading wedge, optional BYOK AI) and refreshed copy covering offline quartz date OCR and GPS-aware exports.
- **Documentation & Landing Page:** Updated all 4 localized `README*.md` files and the GitHub Pages landing site (`docs/`, `llms.md`, `llms.txt`) to cover offline Date OCR, map/AI geolocation, right-click metadata copy/paste, CARTO basemaps, clearer `#compare` section headings, and custom `#compare-preset-select` chevron alignment.

### Fixed
- **CARTO Map Overzoom & Fallback Resilience:** Set `maxNativeZoom: 18` on CARTO tile layers to scale smoothly at high zoom without triggering overzoom errors, hardened consecutive-error fallback logic so transient tile errors do not lock users onto OpenStreetMap, and reset fallback state on map style or API key updates.

## [v1.0.0-beta.11] - 2026-12-20

### Added
- **AI Location & Direction Lookup (BYOK):** Opt-in geolocation and compass heading inference from visual clues via the Rust backend (`src-tauri/src/ai_location.rs`), featuring in-memory 1280px metadata-stripped previews, local macOS Vision face blurring, optional OCR text hints, OS keyring credential storage (`keyring`), and user confirmation before writing `GPSLatitude` / `GPSLongitude` / `GPSImgDirection`.
- **Multi-Provider AI Support:** Added support for **Google Gemini (AI Studio)**, **Google Vertex AI** (`API Key` and `Project/Region` modes), **OpenAI**, **OpenRouter**, and **Custom OpenAI-compatible** endpoints (including keyless local Ollama/LM Studio instances).
- **Interactive Map Picker & Manual Location Modal:** Embedded Leaflet + OpenStreetMap map with draggable pin, live compass heading wedge, offline tile fallback, OpenStreetMap Nominatim geocoding command (`search_location_places` with compliant `User-Agent`), direct `lat, lng` paste support, and a dual-thumb filmstrip range slider (`FrameRangeSelector`) for batch-applying coordinates to contiguous frames.
- **Thumbnail Context Menu & Metadata Clipboard:** Replaced the native thumbnail right-click menu with a viewport-clamped `ThumbnailContextMenu` offering copy actions (Camera, Lens, Film, Date/Time, Location, Summary, JSON) plus lossless in-app metadata paste onto single or multi-selected frames without overwriting unrelated fields.

### Changed
- **Retina Contact Sheet Thumbnails:** Upgraded `generate_thumbnail_and_dimensions` from `200×200` (`FilterType::Triangle`, JPEG quality `78`) to `800×800` (`FilterType::CatmullRom`, JPEG quality `86`) with `decoding="async"` on thumbnail images and added Rust unit tests.
- **AI Lookup Timeout:** Increased `lookup_location_by_ai` outbound HTTP timeout from `30s` to `90s` (`AI_LOOKUP_TIMEOUT_SECS`) and set `test_api_key_connection` timeout to `20s` (`AI_CONNECTION_TEST_TIMEOUT_SECS`), updating localized timeout error messages across all 4 locales.

### Fixed
- **OpenRouter Key Validation:** Switched OpenRouter connection tests from public `/api/v1/models` to authenticated `GET /api/v1/key`, unified provider runtime/auth lookup between connection tests and image lookups, and surfaced redacted provider HTTP error details.
- **Preset Save Fallback:** Kept the **Save** button enabled in `PresetModal` when the name input is blank, falling back to the suggested placeholder name on submit.

### Maintenance
- Updated `.agent/workflows/bump-release.md` to maintain `CHANGELOG.md` alongside curated `src/data/whatsNew.ts` release highlights.
