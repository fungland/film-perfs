# Perfs

**A minimalist darkroom contact sheet & batch EXIF workflow for analog film scans on macOS.**

> 🚧 **Status: Public Beta Coming Soon**  
> Perfs is currently in final preparation for its first public beta release. Pre-built macOS `.dmg` installers will be available soon on the [Releases](https://github.com/fungland/film-perfs/releases) page.

---

## ✨ Features

- **Darkroom Contact Sheet UI:** Visual-first thumbnail grid that groups imported lab scan folders into separate film rolls automatically.
- **Offline-First Gear & Film Catalog:** Ships with a built-in database of 35mm/medium-format cameras, disposable cameras, manual lenses, and film stocks—plus optional background sync via Wikidata & Lensfun.
- **Custom Gear Support:** One-click **"+ Save to Catalog"** or bulk JSON import (`custom_gear.json`) for rare vintage lenses and custom film rolls, safe from online sync overwrites.
- **Per-Frame Lens Overrides:** Multi-select frames (`Shift + Click` / `Cmd + Click`) in the contact sheet to assign different lenses mid-roll.
- **Sequential Timestamps:** Automatically increments frame timestamps (`+1m` or custom intervals) in filename order so rolls sort chronologically in Apple Photos and Lightroom.
- **Multi-Language Interface:** Supports **English**, **繁體中文（香港）**, **繁體中文（台灣）**, and **日本語** with regional analog photography terminology, while writing standard ASCII EXIF metadata.
- **Seamless Background Updates:** Built-in background updater with one-click restart.

---

## 🛠 Tech Stack

- **Frontend:** React, TypeScript, Tailwind CSS, `i18next`
- **Backend & Native Integration:** Rust, Tauri v2, `kamadak-exif` / EXIF metadata writer
- **Platform:** macOS (Apple Silicon & Intel)

---

## 🚀 Getting Started (Public Beta)

1. Go to the [**Releases**](https://github.com/fungland/film-perfs/releases) page once the beta build is published.
2. Download the latest `Perfs_x.x.x-beta.x_universal.dmg` installer.
3. Drag **Perfs** into your **Applications** folder.
4. On first launch, if macOS displays an unverified developer prompt, right-click **Perfs.app** → **Open** (or allow it in **System Settings → Privacy & Security**).

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.