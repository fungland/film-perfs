---
description: Bump Perfs app version across config files and generate localized What's New highlights
---

1. **Determine Target Version:**
   - Read the current version from `src-tauri/tauri.conf.json`.
   - Ask the user for the new target version (or suggest the next logical increment, e.g., `1.0.0-beta.5` -> `1.0.0-beta.6` or `1.0.0`) if not already specified in the prompt.

2. **Inspect Changes Since Last Tag:**
   - Run `git describe --tags --abbrev=0` and `git log <last-tag>..HEAD --oneline` to inspect all user-facing improvements made since the previous release.

3. **Generate Curated, User-Friendly "What's New" Content (`src/data/whatsNew.ts`):**
   - Do NOT copy raw git commit messages. Summarize the changes into 2–4 clear, user-focused feature highlights with appropriate `lucide-react` icon names.
   - Write natural, localized copy for all 4 supported languages (`en`, `zh-HK`, `zh-TW`, `ja`), strictly respecting regional terminology:
     - `zh-HK`: 菲林, 相片, 相簿, 資料夾
     - `zh-TW`: 底片, 照片, 相簿, 資料夾
     - `ja`: フィルム, スキャン画像, アルバム
   - Prepend the new release entry to `src/data/whatsNew.ts` matching the exact new version string.

4. **Synchronize Version Numbers Across All Project Files:**
   - Update `"version"` in `package.json`.
   - Update `"version"` in `src-tauri/tauri.conf.json`.
   - Update `version = "..."` under `[package]` in `src-tauri/Cargo.toml` (and run `cargo check` in `src-tauri` so `Cargo.lock` updates cleanly).

5. **Build Verification & Git Summary:**
   - Run `npm run build` and `cargo check` to ensure everything compiles cleanly.
   - Output the exact `git add`, `git commit`, `git tag v<NEW_VERSION>`, and `git push origin main --tags` commands ready for the user to run when ready to trigger the GitHub Actions release build.
