# Changelog

All notable changes to **Perfs** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
