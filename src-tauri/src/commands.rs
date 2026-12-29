use crate::catalog::{
    add_custom_gear_to_dir, bundled_catalog, delete_custom_gear_from_dir,
    ensure_database_folder_initialized, get_custom_gear_from_dir, load_local_or_bundled_catalog,
    sample_custom_gear_json, sync_catalog_with_public_apis, CatalogSyncResult,
    CustomGearMutationResult, CustomGearStore, GearCatalog,
};
use crate::exif_ops::{
    apply_frame_timestamp_override, compute_frame_sequential_datetime_with_step,
    export_roll_frame_with_gps_and_orientation, is_supported_image, load_single_image_item,
    natural_cmp, read_exif_orientation, resolve_effective_frame_config,
    sanitize_roll_subfolder_name,
};
#[cfg(test)]
use crate::exif_ops::export_roll_frame_with_options;
use crate::models::{
    AppMetadata, AppSettings, BatchFileFailure, BatchProgressEvent, DiagnosticCatalogStats,
    DiagnosticInfo, ExifPreset, ExportPreferences, ExportedRollFiles, FrameGpsOverride, ImageItem,
    ImportedRollGroup, RollExifConfig, RollExportInput, RollExportSummary,
};
use crate::presets::{
    delete_preset_from_dir, load_presets_from_dir, load_settings_from_dir, save_preset_to_dir,
    save_settings_to_dir,
};
use rayon::prelude::*;
use std::collections::{BTreeMap, HashSet};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::atomic::{AtomicUsize, Ordering};
use tauri::{AppHandle, Emitter, Manager};
use walkdir::WalkDir;

struct DiscoveredGroup {
    folder_path: Option<PathBuf>,
    folder_name: String,
    is_loose: bool,
    files: Vec<PathBuf>,
}

fn discover_roll_groups(raw_paths: &[String]) -> Vec<DiscoveredGroup> {
    let mut folder_buckets: BTreeMap<PathBuf, Vec<PathBuf>> = BTreeMap::new();
    let mut loose_files: Vec<PathBuf> = Vec::new();
    let mut seen_files: HashSet<PathBuf> = HashSet::new();

    for raw in raw_paths {
        let p = PathBuf::from(raw);
        if !p.exists() {
            continue;
        }
        if p.is_file() {
            if is_supported_image(&p) {
                let canon = p.canonicalize().unwrap_or_else(|_| p.clone());
                if seen_files.insert(canon) {
                    loose_files.push(p);
                }
            }
        } else if p.is_dir() {
            for entry in WalkDir::new(&p)
                .follow_links(false)
                .into_iter()
                .filter_entry(|e| {
                    if e.depth() > 0 && e.file_type().is_dir() {
                        if let Some(name) = e.file_name().to_str() {
                            return !name.starts_with('.');
                        }
                    }
                    true
                })
                .filter_map(Result::ok)
            {
                let ep = entry.path();
                if ep.is_file() && is_supported_image(ep) {
                    let canon = ep.canonicalize().unwrap_or_else(|_| ep.to_path_buf());
                    if seen_files.insert(canon) {
                        let parent = ep
                            .parent()
                            .map(|par| par.to_path_buf())
                            .unwrap_or_else(|| p.clone());
                        folder_buckets
                            .entry(parent)
                            .or_default()
                            .push(ep.to_path_buf());
                    }
                }
            }
        }
    }

    let mut groups: Vec<DiscoveredGroup> = Vec::new();

    for (folder_path, mut files) in folder_buckets {
        files.sort_by(|a, b| {
            let na = a.file_name().and_then(|s| s.to_str()).unwrap_or("");
            let nb = b.file_name().and_then(|s| s.to_str()).unwrap_or("");
            natural_cmp(na, nb)
        });
        let folder_name = folder_path
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("Film_Roll")
            .to_string();
        groups.push(DiscoveredGroup {
            folder_path: Some(folder_path),
            folder_name,
            is_loose: false,
            files,
        });
    }

    // Sort folder groups naturally by folder name
    groups.sort_by(|a, b| natural_cmp(&a.folder_name, &b.folder_name));

    if !loose_files.is_empty() {
        loose_files.sort_by(|a, b| {
            let na = a.file_name().and_then(|s| s.to_str()).unwrap_or("");
            let nb = b.file_name().and_then(|s| s.to_str()).unwrap_or("");
            natural_cmp(na, nb)
        });
        groups.push(DiscoveredGroup {
            folder_path: None,
            folder_name: "Roll 1 (Loose Files)".to_string(),
            is_loose: true,
            files: loose_files,
        });
    }

    groups
}

fn is_zip_file(path: &Path) -> bool {
    path.is_file()
        && path
            .extension()
            .and_then(|e| e.to_str())
            .map(|ext| ext.eq_ignore_ascii_case("zip"))
            .unwrap_or(false)
}

fn expand_input_paths_with_zips(
    raw_paths: &[String],
    zip_cache: &crate::cloud_import::TempZipCacheState,
) -> Result<Vec<String>, String> {
    let mut expanded: Vec<String> = Vec::with_capacity(raw_paths.len());
    let mut first_zip_err: Option<String> = None;

    for raw in raw_paths {
        let p = PathBuf::from(raw);
        if is_zip_file(&p) {
            match crate::cloud_import::extract_local_zip_to_temp(&p, zip_cache) {
                Ok(dirs) => {
                    for d in dirs {
                        expanded.push(d.to_string_lossy().to_string());
                    }
                }
                Err(err) => {
                    if first_zip_err.is_none() {
                        first_zip_err = Some(err);
                    }
                }
            }
        } else {
            expanded.push(raw.clone());
        }
    }

    if expanded.is_empty() {
        if let Some(err) = first_zip_err {
            return Err(err);
        }
    }

    Ok(expanded)
}

#[tauri::command]
pub async fn import_paths_into_rolls(
    app: AppHandle,
    zip_cache: tauri::State<'_, crate::cloud_import::TempZipCacheState>,
    paths: Vec<String>,
) -> Result<Vec<ImportedRollGroup>, String> {
    let cache_handle = crate::cloud_import::TempZipCacheState(std::sync::Arc::clone(&zip_cache.inner().0));
    tauri::async_runtime::spawn_blocking(move || {
        let expanded_paths = expand_input_paths_with_zips(&paths, &cache_handle)?;
        let discovered = discover_roll_groups(&expanded_paths);
        let total: usize = discovered.iter().map(|g| g.files.len()).sum();
        if total == 0 {
            return Ok(Vec::new());
        }

        // Flatten `(group_idx, frame_idx, PathBuf)` so rayon parallelizes across all rolls at once
        let mut flat_jobs: Vec<(usize, usize, PathBuf)> = Vec::with_capacity(total);
        for (g_idx, group) in discovered.iter().enumerate() {
            for (f_idx, path) in group.files.iter().enumerate() {
                flat_jobs.push((g_idx, f_idx, path.clone()));
            }
        }

        let completed = AtomicUsize::new(0);
        let mut loaded_flat: Vec<(usize, usize, ImageItem)> = flat_jobs
            .par_iter()
            .map(|(g_idx, f_idx, path)| {
                let item = load_single_image_item(path);
                let done = completed.fetch_add(1, Ordering::Relaxed) + 1;
                let _ = app.emit(
                    "batch-progress",
                    BatchProgressEvent {
                        phase: "loading".to_string(),
                        completed: done,
                        total,
                        current_file: item.file_name.clone(),
                    },
                );
                (*g_idx, *f_idx, item)
            })
            .collect();

        loaded_flat.sort_by(|a, b| a.0.cmp(&b.0).then_with(|| a.1.cmp(&b.1)));

        let mut roll_frames: Vec<Vec<ImageItem>> =
            (0..discovered.len()).map(|_| Vec::new()).collect();
        for (g_idx, _f_idx, item) in loaded_flat {
            roll_frames[g_idx].push(item);
        }

        let out = discovered
            .into_iter()
            .zip(roll_frames)
            .map(|(g, frames)| ImportedRollGroup {
                folder_path: g.folder_path.map(|p| p.to_string_lossy().to_string()),
                folder_name: g.folder_name,
                is_loose: g.is_loose,
                frames,
            })
            .collect();

        Ok(out)
    })
    .await
    .map_err(|e| format!("Task join error while importing rolls: {e}"))?
}

struct FrameExportJob {
    roll_index: usize,
    roll_name: String,
    roll_output_dir: PathBuf,
    dest_file_prefix: Option<String>,
    frame_index: usize,
    source_path: PathBuf,
    config: RollExifConfig,
    gps_override: Option<FrameGpsOverride>,
    orientation_override: Option<u16>,
}

#[tauri::command]
pub async fn export_rolls(
    app: AppHandle,
    base_output_dir: String,
    rolls: Vec<RollExportInput>,
    export_preferences: Option<ExportPreferences>,
) -> Result<RollExportSummary, String> {
    if base_output_dir.trim().is_empty() {
        return Err("Please choose an output destination folder first.".to_string());
    }
    if rolls.is_empty() {
        return Err("No rolls queued for export.".to_string());
    }

    // Persist last_output_dir in app_data_dir/settings.json
    if let Ok(app_dir) = resolve_app_data_dir(&app) {
        let _ = save_settings_to_dir(
            &app_dir,
            &AppSettings {
                last_output_dir: Some(base_output_dir.clone()),
            },
        );
    }

    let prefs = export_preferences.unwrap_or_default();

    tauri::async_runtime::spawn_blocking(move || {
        let base_path = PathBuf::from(&base_output_dir);
        let mut jobs: Vec<FrameExportJob> = Vec::new();
        let mut roll_subfolders: Vec<String> = Vec::new();
        let mut used_subfolder_names: HashSet<String> = HashSet::new();
        let multi_roll_flat = !prefs.create_roll_subfolders && rolls.len() > 1;

        let mut exported_rolls: Vec<ExportedRollFiles> = rolls
            .iter()
            .map(|r| ExportedRollFiles {
                roll_id: r.roll_id.clone(),
                roll_name: r.folder_name.clone(),
                exported_paths: Vec::new(),
            })
            .collect();

        for (roll_index, roll) in rolls.iter().enumerate() {
            let base_sub = sanitize_roll_subfolder_name(&roll.folder_name);
            let mut sub_name = base_sub.clone();
            let mut suffix = 2usize;
            while !used_subfolder_names.insert(sub_name.clone()) {
                sub_name = format!("{base_sub}_{suffix}");
                suffix += 1;
            }

            let (roll_out_dir, file_prefix) = if prefs.create_roll_subfolders {
                let dir = base_path.join(&sub_name);
                roll_subfolders.push(dir.to_string_lossy().to_string());
                (dir, None)
            } else {
                (
                    base_path.clone(),
                    if multi_roll_flat {
                        Some(sub_name)
                    } else {
                        None
                    },
                )
            };

            // Ensure frame paths are sorted in natural filename order for sequential frame timestamps
            let mut sorted_paths = roll.frame_paths.clone();
            sorted_paths.sort_by(|a, b| {
                let na = Path::new(a)
                    .file_name()
                    .and_then(|s| s.to_str())
                    .unwrap_or(a.as_str());
                let nb = Path::new(b)
                    .file_name()
                    .and_then(|s| s.to_str())
                    .unwrap_or(b.as_str());
                natural_cmp(na, nb)
            });

            for (idx, raw_path) in sorted_paths.into_iter().enumerate() {
                let mut effective_cfg = resolve_effective_frame_config(
                    &roll.config,
                    roll.frame_overrides.get(&raw_path),
                );
                apply_frame_timestamp_override(
                    &mut effective_cfg,
                    roll.frame_timestamps.get(&raw_path).map(String::as_str),
                );
                jobs.push(FrameExportJob {
                    roll_index,
                    roll_name: roll.folder_name.clone(),
                    roll_output_dir: roll_out_dir.clone(),
                    dest_file_prefix: file_prefix.clone(),
                    frame_index: idx,
                    source_path: PathBuf::from(&raw_path),
                    config: effective_cfg,
                    gps_override: roll.frame_gps.get(&raw_path).cloned(),
                    orientation_override: roll
                        .frame_orientations
                        .get(&raw_path)
                        .copied()
                        .filter(|v| (1..=8).contains(v)),
                });
            }
        }

        let total = jobs.len();
        let completed = AtomicUsize::new(0);

        let results: Vec<Result<(usize, String, bool), BatchFileFailure>> = jobs
            .par_iter()
            .map(|job| {
                let file_name = job
                    .source_path
                    .file_name()
                    .and_then(|n| n.to_str())
                    .unwrap_or("frame")
                    .to_string();

                let res = export_roll_frame_with_gps_and_orientation(
                    &job.source_path,
                    &job.roll_output_dir,
                    job.dest_file_prefix.as_deref(),
                    job.frame_index,
                    &job.config,
                    &prefs,
                    job.gps_override.as_ref(),
                    job.orientation_override,
                )
                .map(|dest_path| {
                    let mut wrote_xmp = false;
                    if prefs.generate_xmp_sidecar {
                        let resolved_datetime = if job.config.date_time.enabled
                            && !job.config.date_time.base_date_time.trim().is_empty()
                        {
                            compute_frame_sequential_datetime_with_step(
                                &job.config.date_time.base_date_time,
                                job.frame_index,
                                job.config.date_time.auto_increment_per_frame,
                                prefs.increment_step_seconds,
                            )
                            .ok()
                        } else {
                            None
                        };
                        let final_orientation = job
                            .orientation_override
                            .unwrap_or_else(|| read_exif_orientation(&dest_path));
                        let original_scanner_label = if prefs
                            .scanner_exif_mode
                            .trim()
                            .eq_ignore_ascii_case("preserve_in_description")
                        {
                            crate::exif_ops::extract_scanner_label_from_path(&job.source_path)
                        } else {
                            None
                        };
                        let xmp_meta = crate::export_targets::build_export_metadata_for_frame(
                            &job.config,
                            &prefs,
                            resolved_datetime,
                            job.gps_override.as_ref(),
                            Some(final_orientation),
                            original_scanner_label.as_deref(),
                        );
                        if crate::export_targets::write_xmp_sidecar_for_target(
                            &dest_path,
                            &xmp_meta,
                            prefs.export_target_id.as_deref(),
                        )
                        .is_ok()
                        {
                            wrote_xmp = true;
                        }
                    }
                    (
                        job.roll_index,
                        dest_path.to_string_lossy().to_string(),
                        wrote_xmp,
                    )
                })
                .map_err(|reason| BatchFileFailure {
                    roll_name: job.roll_name.clone(),
                    path: job.source_path.to_string_lossy().to_string(),
                    file_name: file_name.clone(),
                    reason,
                });

                let done = completed.fetch_add(1, Ordering::Relaxed) + 1;
                let _ = app.emit(
                    "batch-progress",
                    BatchProgressEvent {
                        phase: "exporting".to_string(),
                        completed: done,
                        total,
                        current_file: file_name,
                    },
                );

                res
            })
            .collect();

        let mut succeeded_frames = 0usize;
        let mut xmp_files_written = 0usize;
        let mut failures = Vec::new();
        for r in results {
            match r {
                Ok((roll_idx, dest_path, wrote_xmp)) => {
                    succeeded_frames += 1;
                    if wrote_xmp {
                        xmp_files_written += 1;
                    }
                    if let Some(roll_files) = exported_rolls.get_mut(roll_idx) {
                        roll_files.exported_paths.push(dest_path);
                    }
                }
                Err(f) => failures.push(f),
            }
        }

        Ok(RollExportSummary {
            rolls_processed: rolls.len(),
            total_frames: total,
            succeeded_frames,
            failed_frames: failures.len(),
            output_dir: base_output_dir,
            roll_subfolders,
            exported_rolls,
            failures,
            xmp_files_written,
        })
    })
    .await
    .map_err(|e| format!("Task join error while exporting rolls: {e}"))?
}

#[tauri::command]
pub fn reveal_in_finder(path: String) -> Result<(), String> {
    crate::export_targets::reveal_in_file_manager(path)
}

fn resolve_app_data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve Tauri app_data_dir: {e}"))
}

#[tauri::command]
pub async fn get_app_settings(app: AppHandle) -> Result<AppSettings, String> {
    let dir = resolve_app_data_dir(&app)?;
    Ok(load_settings_from_dir(&dir))
}

#[tauri::command]
pub async fn save_app_settings(
    app: AppHandle,
    settings: AppSettings,
) -> Result<AppSettings, String> {
    let dir = resolve_app_data_dir(&app)?;
    save_settings_to_dir(&dir, &settings)
}

#[tauri::command]
pub async fn list_presets(app: AppHandle) -> Result<Vec<ExifPreset>, String> {
    let dir = resolve_app_data_dir(&app)?;
    load_presets_from_dir(&dir)
}

#[tauri::command]
pub async fn save_preset(app: AppHandle, preset: ExifPreset) -> Result<Vec<ExifPreset>, String> {
    let dir = resolve_app_data_dir(&app)?;
    save_preset_to_dir(&dir, preset)
}

#[tauri::command]
pub async fn delete_preset(
    app: AppHandle,
    preset_id: String,
) -> Result<Vec<ExifPreset>, String> {
    let dir = resolve_app_data_dir(&app)?;
    delete_preset_from_dir(&dir, &preset_id)
}

#[tauri::command]
pub fn get_app_metadata() -> AppMetadata {
    AppMetadata {
        version: env!("PERFS_VERSION").to_string(),
        build_number: env!("PERFS_BUILD_NUMBER").to_string(),
    }
}

#[tauri::command]
pub async fn load_gear_catalog(app: AppHandle) -> Result<GearCatalog, String> {
    let dir = resolve_app_data_dir(&app)?;
    Ok(load_local_or_bundled_catalog(&dir))
}

#[tauri::command]
pub async fn sync_gear_catalog(app: AppHandle) -> Result<CatalogSyncResult, String> {
    let dir = resolve_app_data_dir(&app)?;
    Ok(sync_catalog_with_public_apis(&dir).await)
}

#[tauri::command]
pub async fn add_custom_gear_item(
    app: AppHandle,
    category: String,
    make: String,
    model: String,
    focal_length: Option<f32>,
    aperture: Option<f32>,
    iso: Option<u32>,
) -> Result<GearCatalog, String> {
    let dir = resolve_app_data_dir(&app)?;
    add_custom_gear_to_dir(
        &dir,
        &category,
        &make,
        &model,
        focal_length,
        aperture,
        iso,
    )
}

#[tauri::command]
pub async fn get_custom_gear(app: AppHandle) -> Result<CustomGearStore, String> {
    let dir = resolve_app_data_dir(&app)?;
    Ok(get_custom_gear_from_dir(&dir))
}

#[tauri::command]
pub async fn delete_custom_gear_item(
    app: AppHandle,
    category: String,
    make: String,
    model: String,
) -> Result<CustomGearMutationResult, String> {
    let dir = resolve_app_data_dir(&app)?;
    delete_custom_gear_from_dir(&dir, &category, &make, &model)
}

#[tauri::command]
pub async fn save_sample_custom_gear_json(dest_path: String) -> Result<(), String> {
    let target = PathBuf::from(&dest_path);
    if let Some(parent) = target.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create destination directory: {e}"))?;
    }
    std::fs::write(&target, sample_custom_gear_json())
        .map_err(|e| format!("Failed to save sample custom gear JSON: {e}"))
}

#[tauri::command]
pub async fn open_database_folder(app: AppHandle) -> Result<String, String> {
    let dir = resolve_app_data_dir(&app)?;
    let initialized = ensure_database_folder_initialized(&dir)?;
    let path_str = initialized.to_string_lossy().to_string();
    reveal_in_finder(path_str.clone())?;
    Ok(path_str)
}

fn is_allowed_external_url(url: &str) -> bool {
    let trimmed = url.trim();
    if trimmed.starts_with("https://") || trimmed.starts_with("http://") {
        return true;
    }
    #[cfg(target_os = "macos")]
    if trimmed.starts_with("x-apple.systempreferences:") {
        return true;
    }
    false
}

#[tauri::command]
pub fn open_external_url(url: String) -> Result<(), String> {
    let trimmed = url.trim();
    if !is_allowed_external_url(trimmed) {
        return Err("Unsupported URL scheme.".to_string());
    }

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(trimmed)
            .spawn()
            .map_err(|e| format!("Failed to open browser: {e}"))?;
    }

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;

        Command::new("cmd")
            .args(["/C", "start", "", trimmed])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| format!("Failed to open browser: {e}"))?;
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        Command::new("xdg-open")
            .arg(trimmed)
            .spawn()
            .map_err(|e| format!("Failed to open browser: {e}"))?;
    }

    Ok(())
}

fn starts_with_local_path(s: &str) -> bool {
    let prefixes = [
        "/Users/",
        "/home/",
        "/Volumes/",
        "/private/",
        "/var/",
        "/tmp/",
        "/opt/",
        "/Applications/",
        "~/",
        "file://",
    ];
    if prefixes
        .iter()
        .any(|p| s.len() >= p.len() && s[..p.len()].eq_ignore_ascii_case(p))
    {
        return true;
    }
    let bytes = s.as_bytes();
    if bytes.len() >= 3
        && bytes[0].is_ascii_alphabetic()
        && bytes[1] == b':'
        && (bytes[2] == b'\\' || bytes[2] == b'/')
    {
        return true;
    }
    false
}

/// Strips local file paths (macOS `/Users/...`, `/Volumes/...`, Linux `/home/...`,
/// Windows `C:\...`, `~/...`, and `file://...`) from diagnostic strings so user privacy is protected.
pub fn sanitize_diagnostic_message(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return String::new();
    }

    let mut out = String::with_capacity(trimmed.len());
    let mut rest = trimmed;

    while !rest.is_empty() {
        let first_ch = rest.chars().next().unwrap();

        // Handle quoted paths containing spaces: "/Users/alice/My Roll/0001.jpg" or '/Volumes/Lab Scans/1.tif'
        if first_ch == '"' || first_ch == '\'' || first_ch == '`' {
            let after_quote = &rest[first_ch.len_utf8()..];
            if starts_with_local_path(after_quote) {
                if let Some(end_q) = after_quote.find(first_ch) {
                    out.push(first_ch);
                    out.push_str("<redacted-path>");
                    out.push(first_ch);
                    rest = &after_quote[end_q + first_ch.len_utf8()..];
                    continue;
                }
            }
        }

        // Handle unquoted local paths up to whitespace or delimiter
        if starts_with_local_path(rest) {
            let mut end_byte = rest.len();
            for (idx, ch) in rest.char_indices() {
                // Allow `:` at index 1 for Windows drive (`C:\`) or after `file` (`file://`), otherwise stop on delimiters
                if ch.is_whitespace()
                    || matches!(ch, '"' | '\'' | '`' | ')' | ']' | '>' | ';' | ',')
                    || (ch == ':' && idx > 5)
                {
                    end_byte = idx;
                    break;
                }
            }
            // Keep trailing period outside the redacted token if sentence-ending
            while end_byte > 0 && rest[..end_byte].ends_with('.') {
                end_byte -= 1;
            }
            out.push_str("<redacted-path>");
            rest = &rest[end_byte..];
            continue;
        }

        out.push(first_ch);
        rest = &rest[first_ch.len_utf8()..];
    }

    out
}

#[tauri::command]
pub async fn get_diagnostic_info(
    app: AppHandle,
    recent_error: Option<String>,
) -> Result<DiagnosticInfo, String> {
    let bundled = bundled_catalog();
    let (merged, custom) = match resolve_app_data_dir(&app) {
        Ok(dir) => (
            load_local_or_bundled_catalog(&dir),
            get_custom_gear_from_dir(&dir),
        ),
        Err(_) => (bundled.clone(), CustomGearStore::default()),
    };

    let synced_cameras = merged
        .cameras
        .len()
        .saturating_sub(bundled.cameras.len() + custom.cameras.len());
    let synced_lenses = merged
        .lenses
        .len()
        .saturating_sub(bundled.lenses.len() + custom.lenses.len());
    let synced_films = merged
        .films
        .len()
        .saturating_sub(bundled.films.len() + custom.films.len());

    let sanitized_error = recent_error
        .as_deref()
        .map(sanitize_diagnostic_message)
        .filter(|s| !s.is_empty());

    Ok(DiagnosticInfo {
        app_version: app.package_info().version.to_string(),
        build_number: env!("PERFS_BUILD_NUMBER").to_string(),
        os_platform: tauri_plugin_os::platform().to_string(),
        os_version: tauri_plugin_os::version().to_string(),
        cpu_arch: tauri_plugin_os::arch().to_string(),
        catalog_stats: DiagnosticCatalogStats {
            bundled_cameras: bundled.cameras.len(),
            bundled_lenses: bundled.lenses.len(),
            bundled_films: bundled.films.len(),
            synced_cameras,
            synced_lenses,
            synced_films,
            custom_cameras: custom.cameras.len(),
            custom_lenses: custom.lenses.len(),
            custom_films: custom.films.len(),
        },
        sanitized_error,
    })
}

#[derive(Default)]
pub struct OpenedPathsState(pub std::sync::Mutex<Vec<String>>);

impl OpenedPathsState {
    pub fn push_paths(&self, paths: &[String]) {
        if paths.is_empty() {
            return;
        }
        if let Ok(mut guard) = self.0.lock() {
            for p in paths {
                let trimmed = p.trim();
                if !trimmed.is_empty() && !guard.iter().any(|existing| existing == trimmed) {
                    guard.push(trimmed.to_string());
                }
            }
        }
    }

    pub fn take_all(&self) -> Vec<String> {
        match self.0.lock() {
            Ok(mut guard) => std::mem::take(&mut *guard),
            Err(poisoned) => {
                let mut guard = poisoned.into_inner();
                std::mem::take(&mut *guard)
            }
        }
    }
}

pub fn collect_startup_paths_from_args<I, S>(args: I) -> Vec<String>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    let mut out = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();

    for raw_arg in args {
        let mut candidate = raw_arg.as_ref().trim();
        if (candidate.starts_with('"') && candidate.ends_with('"') && candidate.len() >= 2)
            || (candidate.starts_with('\'') && candidate.ends_with('\'') && candidate.len() >= 2)
        {
            candidate = candidate[1..candidate.len() - 1].trim();
        }
        if candidate.is_empty() || candidate.starts_with('-') {
            continue;
        }

        let resolved_path: PathBuf = if candidate.len() >= 7
            && candidate[..7].eq_ignore_ascii_case("file://")
        {
            match tauri::Url::parse(candidate)
                .ok()
                .and_then(|u| u.to_file_path().ok())
            {
                Some(p) => p,
                None => continue,
            }
        } else {
            PathBuf::from(candidate)
        };

        if !resolved_path.exists() {
            continue;
        }
        if !(resolved_path.is_dir()
            || is_supported_image(&resolved_path)
            || is_zip_file(&resolved_path))
        {
            continue;
        }

        let path_str = resolved_path.to_string_lossy().to_string();
        if !path_str.is_empty() && seen.insert(path_str.clone()) {
            out.push(path_str);
        }
    }

    out
}

#[tauri::command]
pub fn take_opened_paths(state: tauri::State<'_, OpenedPathsState>) -> Vec<String> {
    state.take_all()
}

#[tauri::command]
pub fn get_default_gdrive_import_dir(app: AppHandle) -> Result<String, String> {
    crate::gdrive::default_gdrive_import_dir(&app)
        .map(|p| p.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn import_from_gdrive_url(
    app: AppHandle,
    state: tauri::State<'_, crate::gdrive::GDriveImportState>,
    url: String,
    custom_dest_dir: Option<String>,
) -> Result<Vec<String>, String> {
    crate::cloud_import::run_cloud_import(
        &app,
        &state.cancel_flag,
        &url,
        custom_dest_dir.as_deref(),
    )
    .await
}

#[tauri::command]
pub async fn import_from_cloud_url(
    app: AppHandle,
    state: tauri::State<'_, crate::gdrive::GDriveImportState>,
    url: String,
    custom_dest_dir: Option<String>,
) -> Result<Vec<String>, String> {
    crate::cloud_import::run_cloud_import(
        &app,
        &state.cancel_flag,
        &url,
        custom_dest_dir.as_deref(),
    )
    .await
}

#[tauri::command]
pub fn cancel_gdrive_import(
    state: tauri::State<'_, crate::gdrive::GDriveImportState>,
) -> Result<(), String> {
    state
        .cancel_flag
        .store(true, std::sync::atomic::Ordering::SeqCst);
    Ok(())
}

#[tauri::command]
pub fn cleanup_temp_zip_cache(
    state: tauri::State<'_, crate::cloud_import::TempZipCacheState>,
) -> Result<(), String> {
    state.cleanup_all();
    Ok(())
}

#[tauri::command]
pub async fn check_apple_photos_permission() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(
        crate::apple_photos::check_apple_photos_permission_blocking,
    )
    .await
    .map_err(|e| format!("Task join error while checking Apple Photos permission: {e}"))?
}

#[tauri::command]
pub async fn import_roll_to_apple_photos(
    album_name: String,
    file_paths: Vec<String>,
) -> Result<crate::apple_photos::ApplePhotosImportResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        crate::apple_photos::import_roll_to_apple_photos_blocking(album_name, file_paths)
    })
    .await
    .map_err(|e| format!("Task join error while importing to Apple Photos: {e}"))?
}

#[tauri::command]
pub async fn detect_date_imprints(
    app: AppHandle,
    paths: Vec<String>,
    date_order: String,
) -> Result<Vec<crate::date_imprint::DateImprintMatch>, String> {
    use tauri::Emitter;

    let order = crate::date_imprint::DateOrder::from_str_lossy(&date_order);
    let total = paths.len();

    tauri::async_runtime::spawn_blocking(move || {
        let mut results = Vec::with_capacity(total);
        let mut matched = 0usize;

        for (idx, path) in paths.iter().enumerate() {
            let file_name = Path::new(path)
                .file_name()
                .map(|n| n.to_string_lossy().to_string())
                .unwrap_or_else(|| path.clone());

            let item = crate::date_imprint::detect_single_date_imprint(path, order);
            if item.detected_date.is_some() {
                matched += 1;
            }
            results.push(item);

            let _ = app.emit(
                "date-imprint-progress",
                crate::date_imprint::DateImprintProgressEvent {
                    completed: idx + 1,
                    total,
                    matched,
                    current_file: file_name,
                },
            );
        }

        results
    })
    .await
    .map_err(|e| format!("Task join error during date imprint detection: {e}"))
}

#[tauri::command]
pub fn set_api_key(provider: String, key: String) -> Result<(), String> {
    crate::ai_location::set_api_key_in_keyring(&provider, &key)
}

#[tauri::command]
pub fn has_api_key(provider: String) -> Result<bool, String> {
    crate::ai_location::has_api_key_in_keyring(&provider)
}

#[tauri::command]
pub fn delete_api_key(provider: String) -> Result<(), String> {
    crate::ai_location::delete_api_key_in_keyring(&provider)
}

#[tauri::command]
pub fn get_api_key_preview(provider: String) -> Result<Option<String>, String> {
    crate::ai_location::get_api_key_preview_from_keyring(&provider)
}

#[tauri::command]
pub async fn test_api_key(
    provider: String,
    model: Option<String>,
    base_url: Option<String>,
    vertex_project_id: Option<String>,
    vertex_location: Option<String>,
    cloudflare_account_id: Option<String>,
    cloudflare_gateway_id: Option<String>,
) -> Result<crate::ai_location::ApiKeyTestResult, String> {
    crate::ai_location::test_api_key_connection(
        &provider,
        model.as_deref(),
        base_url.as_deref(),
        vertex_project_id.as_deref(),
        vertex_location.as_deref(),
        cloudflare_account_id.as_deref(),
        cloudflare_gateway_id.as_deref(),
    )
    .await
}

#[tauri::command]
pub async fn prepare_location_lookup_image(
    path: String,
    redact_faces: bool,
) -> Result<crate::ai_location::RedactedPreview, String> {
    tauri::async_runtime::spawn_blocking(move || {
        crate::ai_location::prepare_location_lookup_image_blocking(&path, redact_faces)
    })
    .await
    .map_err(|e| format!("Task join error while preparing preview image: {e}"))?
}

#[tauri::command]
pub async fn lookup_location_by_ai(
    image_base64: String,
    provider: String,
    model: Option<String>,
    base_url: Option<String>,
    vertex_project_id: Option<String>,
    vertex_location: Option<String>,
    cloudflare_account_id: Option<String>,
    cloudflare_gateway_id: Option<String>,
    ocr_hints: Option<Vec<String>>,
) -> Result<crate::ai_location::AiLocationResult, String> {
    crate::ai_location::lookup_location_by_ai_async(
        &image_base64,
        &provider,
        model.as_deref(),
        base_url.as_deref(),
        vertex_project_id.as_deref(),
        vertex_location.as_deref(),
        cloudflare_account_id.as_deref(),
        cloudflare_gateway_id.as_deref(),
        ocr_hints,
    )
    .await
}

#[tauri::command]
pub async fn list_cloudflare_vision_models(
    cloudflare_account_id: String,
) -> Result<Vec<crate::ai_location::CloudflareModelOption>, String> {
    crate::ai_location::list_cloudflare_vision_models_async(&cloudflare_account_id).await
}

#[tauri::command]
pub async fn search_location_places(
    query: String,
    accept_language: Option<String>,
) -> Result<Vec<crate::ai_location::GeocodingSearchResult>, String> {
    crate::ai_location::search_location_places_async(&query, accept_language.as_deref()).await
}

#[tauri::command]
pub async fn fetch_carto_tile(
    style: String,
    z: u8,
    x: u32,
    y: u32,
    retina: bool,
) -> Result<String, String> {
    crate::ai_location::fetch_carto_tile_async(&style, z, x, y, retina).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::{Rgb, RgbImage};
    use tempfile::tempdir;

    fn make_jpg(path: &Path) {
        let img = RgbImage::from_pixel(64, 48, Rgb([120, 140, 180]));
        img.save(path).unwrap();
    }

    #[test]
    fn test_get_app_metadata_returns_version_and_build() {
        let meta = get_app_metadata();
        assert!(!meta.version.is_empty());
        assert!(!meta.build_number.is_empty());
    }

    #[test]
    fn test_is_allowed_external_url_scheme_validation() {
        assert!(is_allowed_external_url("https://github.com/fungland/film-perfs"));
        assert!(!is_allowed_external_url("file:///etc/passwd"));
        #[cfg(target_os = "macos")]
        assert!(is_allowed_external_url(
            "x-apple.systempreferences:com.apple.preference.security?Privacy_Automation"
        ));
    }

    #[test]
    fn test_opened_paths_state_queues_deduplicates_and_drains() {
        let state = OpenedPathsState::default();
        assert!(state.take_all().is_empty());

        state.push_paths(&[
            "/Users/test/Scans/Roll_01".to_string(),
            "/Users/test/Scans/0001.jpg".to_string(),
            "/Users/test/Scans/Roll_01".to_string(),
        ]);
        state.push_paths(&["/Users/test/Scans/Roll_02".to_string()]);

        let drained = state.take_all();
        assert_eq!(
            drained,
            vec![
                "/Users/test/Scans/Roll_01".to_string(),
                "/Users/test/Scans/0001.jpg".to_string(),
                "/Users/test/Scans/Roll_02".to_string(),
            ]
        );
        assert!(state.take_all().is_empty());
    }

    #[test]
    fn test_collect_startup_paths_from_args_filters_flags_and_accepts_rolls_images_zips() {
        let tmp = tempdir().unwrap();
        let roll_dir = tmp.path().join("Roll_01");
        std::fs::create_dir_all(&roll_dir).unwrap();
        let img_path = tmp.path().join("0001.jpg");
        make_jpg(&img_path);
        let zip_path = tmp.path().join("scans.zip");
        std::fs::write(&zip_path, b"PK\x05\x06").unwrap();
        let txt_path = tmp.path().join("notes.txt");
        std::fs::write(&txt_path, b"ignored").unwrap();
        let missing_path = tmp.path().join("does_not_exist.jpg");

        let quoted_roll = format!("\"{}\"", roll_dir.display());
        let args = vec![
            "--devtools".to_string(),
            "-psn_0_12345".to_string(),
            quoted_roll,
            img_path.to_string_lossy().to_string(),
            zip_path.to_string_lossy().to_string(),
            txt_path.to_string_lossy().to_string(),
            missing_path.to_string_lossy().to_string(),
            img_path.to_string_lossy().to_string(),
        ];

        let collected = collect_startup_paths_from_args(args);
        assert_eq!(
            collected,
            vec![
                roll_dir.to_string_lossy().to_string(),
                img_path.to_string_lossy().to_string(),
                zip_path.to_string_lossy().to_string(),
            ]
        );
    }

    #[test]
    fn test_sanitize_diagnostic_message_strips_all_local_paths() {
        let err1 = "Failed to write EXIF to /Users/fungland/Pictures/LabScans/0001.jpg: Permission denied.";
        assert_eq!(
            sanitize_diagnostic_message(err1),
            "Failed to write EXIF to <redacted-path>: Permission denied."
        );

        let err2 = "Directory does not exist: \"/Volumes/Film Vault/Private Client/Roll 02\"";
        assert_eq!(
            sanitize_diagnostic_message(err2),
            "Directory does not exist: \"<redacted-path>\""
        );

        let err3 = r"Read failed on C:\Users\Alice\Photos\scan.tif and ~/Desktop/test.jpg";
        assert_eq!(
            sanitize_diagnostic_message(err3),
            "Read failed on <redacted-path> and <redacted-path>"
        );
    }

    #[test]
    fn test_discover_roll_groups_separates_subfolders_and_loose_files() {
        let root = tempdir().unwrap();
        let parent_scans = root.path().join("2026_12_Lab_Scans");
        let roll1 = parent_scans.join("Roll_01_Portra400");
        let roll2 = parent_scans.join("Roll_02_HP5");
        std::fs::create_dir_all(&roll1).unwrap();
        std::fs::create_dir_all(&roll2).unwrap();

        make_jpg(&roll1.join("0002.jpg"));
        make_jpg(&roll1.join("0001.jpg"));
        make_jpg(&roll2.join("frame1.jpg"));

        let loose = root.path().join("loose_scan.jpg");
        make_jpg(&loose);

        let groups = discover_roll_groups(&[
            parent_scans.to_string_lossy().to_string(),
            loose.to_string_lossy().to_string(),
        ]);

        assert_eq!(groups.len(), 3);
        assert_eq!(groups[0].folder_name, "Roll_01_Portra400");
        assert_eq!(groups[0].frames_len_for_test(), 2);
        assert!(groups[0].files[0].ends_with("0001.jpg"));
        assert_eq!(groups[1].folder_name, "Roll_02_HP5");
        assert_eq!(groups[2].folder_name, "Roll 1 (Loose Files)");
        assert!(groups[2].is_loose);
    }

    #[test]
    fn test_batch_frames_10_to_20_lens_override_export() {
        use crate::exif_ops::read_exif_metadata;
        use crate::models::{FieldToggle, FrameLensOverride};
        use std::collections::HashMap;

        let src = tempdir().unwrap();
        let out = tempdir().unwrap();

        let mut frame_paths = Vec::new();
        let mut overrides: HashMap<String, FrameLensOverride> = HashMap::new();

        for i in 1..=24usize {
            let p = src.path().join(format!("{i:04}.jpg"));
            make_jpg(&p);
            let p_str = p.to_string_lossy().to_string();
            if (10..=20).contains(&i) {
                overrides.insert(
                    p_str.clone(),
                    FrameLensOverride {
                        lens_make: "Olympus".to_string(),
                        lens_model: "OM Zuiko 28mm f/2.8".to_string(),
                        focal_length: "28".to_string(),
                        aperture: "2.8".to_string(),
                        shutter_speed: "1/500".to_string(),
                    },
                );
            }
            frame_paths.push(p_str);
        }

        let mut roll_cfg = RollExifConfig::default();
        roll_cfg.make = FieldToggle {
            enabled: true,
            value: "Olympus".to_string(),
        };
        roll_cfg.model = FieldToggle {
            enabled: true,
            value: "OM-1n".to_string(),
        };
        roll_cfg.lens_make = FieldToggle {
            enabled: true,
            value: "Olympus".to_string(),
        };
        roll_cfg.lens_model = FieldToggle {
            enabled: true,
            value: "OM Zuiko 50mm f/1.4".to_string(),
        };
        roll_cfg.focal_length = FieldToggle {
            enabled: true,
            value: Some(50.0),
        };
        roll_cfg.f_number = FieldToggle {
            enabled: true,
            value: Some(1.4),
        };
        roll_cfg.exposure_time = FieldToggle {
            enabled: true,
            value: "1/250".to_string(),
        };

        let prefs = ExportPreferences::default();
        for (idx, raw_path) in frame_paths.iter().enumerate() {
            let frame_no = idx + 1;
            let eff_cfg = resolve_effective_frame_config(&roll_cfg, overrides.get(raw_path));
            let exported = export_roll_frame_with_options(
                Path::new(raw_path),
                out.path(),
                None,
                idx,
                &eff_cfg,
                &prefs,
            )
            .unwrap();
            let exif = read_exif_metadata(&exported);
            assert_eq!(exif.make.as_deref(), Some("Olympus"));
            assert_eq!(exif.model.as_deref(), Some("OM-1n"));
            if (10..=20).contains(&frame_no) {
                assert_eq!(exif.lens_model.as_deref(), Some("OM Zuiko 28mm f/2.8"));
                assert_eq!(exif.focal_length, Some(28.0));
                assert_eq!(exif.f_number, Some(2.8));
                assert_eq!(exif.exposure_time.as_deref(), Some("1/500"));
            } else {
                assert_eq!(exif.lens_model.as_deref(), Some("OM Zuiko 50mm f/1.4"));
                assert_eq!(exif.focal_length, Some(50.0));
                assert_eq!(exif.f_number, Some(1.4));
                assert_eq!(exif.exposure_time.as_deref(), Some("1/250"));
            }
        }
    }

    #[test]
    fn test_expand_input_paths_with_zips_splits_rolls_and_cleans_up() {
        use std::io::Write;
        use zip::write::SimpleFileOptions;
        use zip::ZipWriter;

        let dir = tempdir().unwrap();
        let zip_path = dir.path().join("Lab_Rolls.zip");
        let jpg_a = dir.path().join("a.jpg");
        let jpg_b = dir.path().join("b.jpg");
        make_jpg(&jpg_a);
        make_jpg(&jpg_b);
        let bytes_a = std::fs::read(&jpg_a).unwrap();
        let bytes_b = std::fs::read(&jpg_b).unwrap();

        {
            let f = std::fs::File::create(&zip_path).unwrap();
            let mut writer = ZipWriter::new(f);
            let opts = SimpleFileOptions::default();
            writer.start_file("Order_01/Roll_A/0001.jpg", opts).unwrap();
            writer.write_all(&bytes_a).unwrap();
            writer.start_file("Order_01/Roll_B/0001.jpg", opts).unwrap();
            writer.write_all(&bytes_b).unwrap();
            writer.finish().unwrap();
        }

        let cache = crate::cloud_import::TempZipCacheState::default();
        let expanded =
            expand_input_paths_with_zips(&[zip_path.to_string_lossy().to_string()], &cache)
                .unwrap();
        assert_eq!(expanded.len(), 2);

        let groups = discover_roll_groups(&expanded);
        assert_eq!(groups.len(), 2);
        assert_eq!(groups[0].folder_name, "Roll_A");
        assert_eq!(groups[1].folder_name, "Roll_B");

        let extracted_path = PathBuf::from(&expanded[0]);
        assert!(extracted_path.exists());
        cache.cleanup_all();
        assert!(!extracted_path.exists());
        assert!(zip_path.exists());
    }

    impl DiscoveredGroup {
        fn frames_len_for_test(&self) -> usize {
            self.files.len()
        }
    }
}
