---
description: Bump Perfs app version across config files, generate localized What's New highlights, and update CHANGELOG.md
---

1. **Determine Target Version:**
   - Read the current version from `src-tauri/tauri.conf.json`.
   - Ask the user for the new target version (or suggest the next logical increment, e.g., `1.0.0-beta.6` -> `1.0.0-beta.7` or `1.0.0`) if not already specified in the prompt.

2. **Inspect Changes Since Last Tag:**
   - Run `git describe --tags --abbrev=0` and `git log <last-tag>..HEAD --oneline` to inspect all user-facing improvements made since the previous release.

3. **Generate Curated, User-Friendly "What's New" Content (`src/data/whatsNew.ts`):**
   - Do NOT copy raw git commit messages. Summarize the changes into 2–4 clear, user-focused feature highlights with appropriate `lucide-react` icon names.
   - Write natural, localized copy for all 4 supported languages (`en`, `zh-HK`, `zh-TW`, `ja`), strictly respecting regional terminology:
     - `zh-HK`: 菲林, 相片, 相簿, 資料夾
     - `zh-TW`: 底片, 照片, 相簿, 資料夾
     - `ja`: フィルム, スキャン画像, アルバム
   - Prepend the new release entry to `src/data/whatsNew.ts` matching the exact new version string.

4. **Update Technical `CHANGELOG.md` (Keep a Changelog Style):**
   - If `CHANGELOG.md` does not exist at the repo root, create it with a standard `# Changelog` header (following Keep a Changelog format).
   - Summarize the commits from `git log <last-tag>..HEAD --oneline` into a concise new section `## [v<NEW_VERSION>] - <YYYY-MM-DD>` prepended right below the header (most recent version on top).
   - Group entries under `### Added`, `### Changed`, `### Fixed`, and `### Maintenance` (omit empty subsections and skip trivial formatting/merge commits).
   - Keep `CHANGELOG.md` strictly in concise **English** technical bullets (for contributors/maintainers), leaving `src/data/whatsNew.ts` as the localized, user-friendly highlights modal.

5. **Synchronize Version Numbers Across All Project Files:**
   - Update `"version"` in `package.json`.
   - Update `"version"` in `src-tauri/tauri.conf.json`.
   - Update `version = "..."` under `[package]` in `src-tauri/Cargo.toml` (and run `cargo check` in `src-tauri` so `Cargo.lock` updates cleanly).

6. **Update Version References Across All Localized READMEs & Landing Site:**
   - Discover `README.md` and all localized variants (`README.zh-HK.md`, `README.zh-TW.md`, `README.ja.md`, and any localized docs).
   - Replace all hardcoded version strings matching the previous version (e.g., `1.0.0-beta.8` / `v1.0.0-beta.8`) with the new target version (`<NEW_VERSION>` / `v<NEW_VERSION>`), including:
     - Direct macOS `.dmg` and Windows `.exe` / `.msi` installer download URLs or filenames (e.g., `Perfs_<OLD_VERSION>_universal.dmg` -> `Perfs_<NEW_VERSION>_universal.dmg` and `Perfs_<OLD_VERSION>_x64-setup.exe` -> `Perfs_<NEW_VERSION>_x64-setup.exe`).
     - Any plain-text version callouts or remaining shields.io badge strings (escaping hyphens as `--` inside shields.io static badge URLs if any remain).
   - Run `npm run build:landing` so `docs/` HTML pages (`index.html`, `zh-hk/`, `zh-tw/`, `ja/`), `docs/llms.md`, and `docs/llms.txt` sync with the new version in `src-tauri/tauri.conf.json`.
   - Ensure all cross-language navigation links and Markdown formatting remain intact.

7. **Build Verification & Git Summary:**
   - Run `npm run build` and `cargo check` to ensure everything compiles cleanly.
   - Output the exact `git add` (including updated config files, `src/data/whatsNew.ts`, `CHANGELOG.md`, `README*.md`, and `docs/`), `git commit`, `git tag v<NEW_VERSION>`, and `git push origin main --tags` commands ready for the user to run when ready to trigger the GitHub Actions release build.
