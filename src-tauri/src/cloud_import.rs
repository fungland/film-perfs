use crate::exif_ops::is_supported_image;
use crate::gdrive::{
    default_gdrive_import_dir, emit_progress, is_response_html, run_gdrive_import,
    sanitize_fs_component, GDriveDownloadProgress,
};
use futures_util::StreamExt;
use regex::Regex;
use reqwest::Client;
use std::collections::BTreeSet;
use std::path::{Component, Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tauri::AppHandle;
use tokio::io::AsyncWriteExt;
use zip::ZipArchive;

const BROWSER_USER_AGENT: &str = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const TEMP_CACHE_SUBDIR: &str = "perfs_zip_cache";

#[derive(Default)]
pub struct TempZipCacheState(pub Arc<Mutex<Vec<PathBuf>>>);

impl TempZipCacheState {
    pub fn register_dir(&self, dir: PathBuf) {
        if let Ok(mut guard) = self.0.lock() {
            if !guard.iter().any(|existing| existing == &dir) {
                guard.push(dir);
            }
        }
    }

    pub fn cleanup_all(&self) {
        let dirs: Vec<PathBuf> = match self.0.lock() {
            Ok(mut guard) => std::mem::take(&mut *guard),
            Err(poisoned) => {
                let mut guard = poisoned.into_inner();
                std::mem::take(&mut *guard)
            }
        };
        for dir in dirs {
            if dir.exists() {
                let _ = std::fs::remove_dir_all(&dir);
            }
        }
    }

    /// Removes orphaned cache folders older than 24 hours left by prior crashes/force-quits.
    pub fn cleanup_stale_startup_cache() {
        let root = std::env::temp_dir().join(TEMP_CACHE_SUBDIR);
        let Ok(entries) = std::fs::read_dir(&root) else {
            return;
        };
        let cutoff = Duration::from_secs(24 * 60 * 60);
        let now = SystemTime::now();
        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_dir() {
                continue;
            }
            let is_stale = entry
                .metadata()
                .ok()
                .and_then(|m| m.modified().ok())
                .and_then(|mtime| now.duration_since(mtime).ok())
                .map(|age| age > cutoff)
                .unwrap_or(false);
            if is_stale {
                let _ = std::fs::remove_dir_all(&path);
            }
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CloudProvider {
    GoogleDrive { raw_input: String },
    Dropbox { download_url: String },
    Nextcloud { download_url: String },
    DirectZip { download_url: String },
}

fn strip_url_fragment(raw: &str) -> &str {
    match raw.find('#') {
        Some(idx) => &raw[..idx],
        None => raw,
    }
}

fn normalize_dropbox_download_url(raw: &str) -> String {
    let base = strip_url_fragment(raw.trim());
    static DL_RE: OnceLock<Regex> = OnceLock::new();
    let dl_re = DL_RE.get_or_init(|| Regex::new(r"(?i)([?&])dl=[^&]*").unwrap());
    if dl_re.is_match(base) {
        dl_re.replace(base, "${1}dl=1").to_string()
    } else if base.contains('?') {
        format!("{base}&dl=1")
    } else {
        format!("{base}?dl=1")
    }
}

fn normalize_nextcloud_download_url(raw: &str) -> String {
    let base = strip_url_fragment(raw.trim());
    let (path_part, query_part) = match base.find('?') {
        Some(idx) => (&base[..idx], Some(&base[idx..])),
        None => (base, None),
    };
    let clean_path = path_part.trim_end_matches('/');
    let with_download = if clean_path.to_ascii_lowercase().ends_with("/download") {
        clean_path.to_string()
    } else {
        format!("{clean_path}/download")
    };
    match query_part {
        Some(q) => format!("{with_download}{q}"),
        None => with_download,
    }
}

pub fn detect_cloud_provider(raw: &str) -> Result<CloudProvider, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("CLOUD_INVALID_URL: Please paste a supported cloud folder or ZIP link.".to_string());
    }

    let lower = trimmed.to_ascii_lowercase();

    // Friendly browser-required detection for WeTransfer & Microsoft OneDrive
    if lower.contains("we.tl/") || lower.contains("wetransfer.com/") {
        return Err(
            "CLOUD_BROWSER_REQUIRED:WETRANSFER: WeTransfer requires opening the link in your browser to download the ZIP, then dropping it into Perfs."
                .to_string(),
        );
    }
    if lower.contains("1drv.ms/")
        || lower.contains("onedrive.live.com/")
        || lower.contains("sharepoint.com/")
    {
        return Err(
            "CLOUD_BROWSER_REQUIRED:ONEDRIVE: Microsoft OneDrive requires opening the link in your browser to download the ZIP, then dropping it into Perfs."
                .to_string(),
        );
    }

    // Raw Google Drive folder ID support
    static RAW_GDRIVE_ID_RE: OnceLock<Regex> = OnceLock::new();
    let raw_id_re =
        RAW_GDRIVE_ID_RE.get_or_init(|| Regex::new(r"^[A-Za-z0-9_-]{15,64}$").unwrap());
    if lower.contains("drive.google.com") || lower.contains("docs.google.com") || raw_id_re.is_match(trimmed) {
        return Ok(CloudProvider::GoogleDrive {
            raw_input: trimmed.to_string(),
        });
    }

    if !lower.starts_with("http://") && !lower.starts_with("https://") {
        return Err(
            "CLOUD_INVALID_URL: Link must start with https:// or be a Google Drive folder ID."
                .to_string(),
        );
    }

    // Dropbox public shared folders/files (dl=1 streams folder as ZIP)
    static DROPBOX_RE: OnceLock<Regex> = OnceLock::new();
    let dropbox_re = DROPBOX_RE.get_or_init(|| {
        Regex::new(r"(?i)^https?://(?:www\.|dl\.)?dropbox(?:usercontent)?\.com/(?:scl/fo|scl/fi|sh|s)/").unwrap()
    });
    if dropbox_re.is_match(trimmed) {
        return Ok(CloudProvider::Dropbox {
            download_url: normalize_dropbox_download_url(trimmed),
        });
    }

    // Nextcloud / ownCloud public share link (/s/<token> or /index.php/s/<token>)
    static NEXTCLOUD_RE: OnceLock<Regex> = OnceLock::new();
    let nextcloud_re = NEXTCLOUD_RE.get_or_init(|| {
        Regex::new(r"(?i)^https?://[^/]+(?:/[^?#]*?)?/(?:index\.php/)?s/[A-Za-z0-9_-]+(?:/download)?/?(?:\?[^#]*)?(?:#.*)?$").unwrap()
    });
    if nextcloud_re.is_match(trimmed) {
        return Ok(CloudProvider::Nextcloud {
            download_url: normalize_nextcloud_download_url(trimmed),
        });
    }

    // Direct .zip URL (e.g., film lab direct archive download link)
    let without_fragment = strip_url_fragment(trimmed);
    let path_only = without_fragment.split('?').next().unwrap_or("");
    if path_only.to_ascii_lowercase().ends_with(".zip")
        || lower.contains("format=zip")
        || lower.contains(".zip&")
    {
        return Ok(CloudProvider::DirectZip {
            download_url: trimmed.to_string(),
        });
    }

    Err(
        "CLOUD_INVALID_URL: Unrecognized link format. Supported: Google Drive, Dropbox, Nextcloud, or a direct .zip link."
            .to_string(),
    )
}

fn percent_decode_utf8(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out: Vec<u8> = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Some(h), Some(l)) = (
                (bytes[i + 1] as char).to_digit(16),
                (bytes[i + 2] as char).to_digit(16),
            ) {
                out.push(((h << 4) | l) as u8);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).to_string()
}

fn extract_filename_from_content_disposition(header_val: &str) -> Option<String> {
    static STAR_RE: OnceLock<Regex> = OnceLock::new();
    let star_re =
        STAR_RE.get_or_init(|| Regex::new(r#"(?i)filename\*\s*=\s*(?:UTF-8''|utf-8'')([^;\r\n"]+)"#).unwrap());
    if let Some(caps) = star_re.captures(header_val) {
        if let Some(m) = caps.get(1) {
            let decoded = percent_decode_utf8(m.as_str().trim());
            if !decoded.trim().is_empty() {
                return Some(decoded.trim().to_string());
            }
        }
    }

    static PLAIN_RE: OnceLock<Regex> = OnceLock::new();
    let plain_re =
        PLAIN_RE.get_or_init(|| Regex::new(r#"(?i)filename\s*=\s*"?([^";\r\n]+)"?"#).unwrap());
    if let Some(caps) = plain_re.captures(header_val) {
        if let Some(m) = caps.get(1) {
            let trimmed = m.as_str().trim();
            if !trimmed.is_empty() {
                return Some(trimmed.to_string());
            }
        }
    }
    None
}

fn infer_archive_label(
    content_disposition: Option<&str>,
    source_url: &str,
    fallback: &str,
) -> String {
    if let Some(cd) = content_disposition {
        if let Some(raw_name) = extract_filename_from_content_disposition(cd) {
            let stem = Path::new(&raw_name)
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or(&raw_name);
            let clean = sanitize_fs_component(stem, "");
            if !clean.is_empty() {
                return clean;
            }
        }
    }

    let path_only = strip_url_fragment(source_url).split('?').next().unwrap_or("");
    if let Some(last_seg) = path_only.rsplit('/').find(|s| !s.is_empty()) {
        let lower = last_seg.to_ascii_lowercase();
        if lower != "download" && lower != "zip" && !last_seg.starts_with("scl") {
            let decoded = percent_decode_utf8(last_seg);
            let stem = Path::new(&decoded)
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or(&decoded);
            let clean = sanitize_fs_component(stem, "");
            if !clean.is_empty() && clean.len() <= 80 {
                return clean;
            }
        }
    }

    sanitize_fs_component(fallback, "Cloud_Roll")
}

fn should_skip_zip_entry(rel_path: &Path) -> bool {
    for comp in rel_path.components() {
        match comp {
            Component::Normal(os) => {
                let s = os.to_string_lossy();
                if s == "__MACOSX" || s.starts_with('.') {
                    return true;
                }
            }
            Component::ParentDir | Component::RootDir | Component::Prefix(_) => return true,
            Component::CurDir => {}
        }
    }
    false
}

fn unique_subpath(dest_base: &Path, desired_name: &str) -> PathBuf {
    let base_clean = sanitize_fs_component(desired_name, "Film_Roll");
    let candidate = dest_base.join(&base_clean);
    if !candidate.exists() {
        return candidate;
    }
    let mut suffix = 2usize;
    loop {
        let next = dest_base.join(format!("{base_clean}_{suffix}"));
        if !next.exists() {
            return next;
        }
        suffix += 1;
    }
}

fn map_zip_open_error(err: zip::result::ZipError) -> String {
    let msg = err.to_string();
    let lower = msg.to_ascii_lowercase();
    if lower.contains("encrypted") || lower.contains("password") {
        "CLOUD_ZIP_ENCRYPTED: This ZIP archive is password-protected. Please extract it manually first.".to_string()
    } else {
        format!("CLOUD_INVALID_ARCHIVE: Could not open ZIP archive ({msg}).")
    }
}

pub fn extract_zip_to_roll_dirs(
    zip_path: &Path,
    dest_base: &Path,
    archive_label: &str,
    unique_root: bool,
    cancel_flag: Option<&AtomicBool>,
    progress_cb: Option<&dyn Fn(usize, usize, &str, &str)>,
) -> Result<(PathBuf, Vec<PathBuf>), String> {
    let file = std::fs::File::open(zip_path)
        .map_err(|e| format!("Failed opening ZIP archive '{}': {e}", zip_path.display()))?;

    let mut archive = ZipArchive::new(file).map_err(map_zip_open_error)?;

    struct ValidZipEntry {
        index: usize,
        rel_path: PathBuf,
        first_component: String,
    }

    let mut valid_entries: Vec<ValidZipEntry> = Vec::new();
    let mut encountered_encrypted = false;

    for i in 0..archive.len() {
        if cancel_flag.map(|f| f.load(Ordering::SeqCst)).unwrap_or(false) {
            return Err("CLOUD_CANCELLED: Archive extraction cancelled.".to_string());
        }

        let entry = match archive.by_index_raw(i) {
            Ok(e) => e,
            Err(zip::result::ZipError::UnsupportedArchive(_)) => {
                encountered_encrypted = true;
                continue;
            }
            Err(_) => continue,
        };

        if entry.encrypted() {
            encountered_encrypted = true;
            continue;
        }
        if entry.is_dir() {
            continue;
        }

        let Some(enclosed) = entry.enclosed_name().map(|p| p.to_path_buf()) else {
            // Zip-Slip defense: ignore unsafe entry paths
            continue;
        };

        if should_skip_zip_entry(&enclosed) || !is_supported_image(&enclosed) {
            continue;
        }

        let first_comp = enclosed
            .components()
            .next()
            .map(|c| c.as_os_str().to_string_lossy().to_string())
            .unwrap_or_default();

        valid_entries.push(ValidZipEntry {
            index: i,
            rel_path: enclosed,
            first_component: first_comp,
        });
    }

    if valid_entries.is_empty() {
        if encountered_encrypted {
            return Err(
                "CLOUD_ZIP_ENCRYPTED: This ZIP archive is password-protected. Please extract it manually first."
                    .to_string(),
            );
        }
        return Err(
            "CLOUD_NO_IMAGES: No supported film scan images (.jpg, .tif, .png, .webp, .dng) were found in this archive."
                .to_string(),
        );
    }

    // Detect if all entries share a single non-empty top-level directory so we can unwrap cleanly
    // (avoiding `Roll_01/Roll_01/001.jpg`).
    let all_nested = valid_entries
        .iter()
        .all(|e| e.rel_path.components().count() >= 2);
    let common_top: Option<String> = if all_nested {
        let first = &valid_entries[0].first_component;
        if !first.is_empty() && valid_entries.iter().all(|e| &e.first_component == first) {
            Some(first.clone())
        } else {
            None
        }
    } else {
        None
    };

    let desired_root_name = match &common_top {
        Some(top) => sanitize_fs_component(top, archive_label),
        None => sanitize_fs_component(archive_label, "Film_Roll"),
    };

    std::fs::create_dir_all(dest_base)
        .map_err(|e| format!("Failed preparing destination folder: {e}"))?;

    let root_dir = if unique_root {
        unique_subpath(dest_base, &desired_root_name)
    } else {
        dest_base.join(&desired_root_name)
    };
    std::fs::create_dir_all(&root_dir)
        .map_err(|e| format!("Failed creating extracted roll folder: {e}"))?;

    let total_files = valid_entries.len();
    let mut roll_dirs: BTreeSet<PathBuf> = BTreeSet::new();

    for (pos, item) in valid_entries.iter().enumerate() {
        if cancel_flag.map(|f| f.load(Ordering::SeqCst)).unwrap_or(false) {
            return Err("CLOUD_CANCELLED: Archive extraction cancelled.".to_string());
        }

        let effective_rel: PathBuf = if let Some(ref top) = common_top {
            item.rel_path
                .strip_prefix(top)
                .map(|p| p.to_path_buf())
                .unwrap_or_else(|_| item.rel_path.clone())
        } else {
            item.rel_path.clone()
        };

        let sanitized_rel: PathBuf = effective_rel
            .components()
            .filter_map(|c| match c {
                Component::Normal(os) => {
                    let s = os.to_string_lossy();
                    Some(sanitize_fs_component(&s, "item"))
                }
                _ => None,
            })
            .collect();

        if sanitized_rel.as_os_str().is_empty() {
            continue;
        }

        let target_path = root_dir.join(&sanitized_rel);
        let Some(parent_dir) = target_path.parent() else {
            continue;
        };
        std::fs::create_dir_all(parent_dir)
            .map_err(|e| format!("Failed creating extracted subfolder: {e}"))?;

        let roll_label = parent_dir
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or(&desired_root_name)
            .to_string();
        let file_name = target_path
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or("image")
            .to_string();

        if let Some(cb) = progress_cb {
            cb(pos, total_files, &roll_label, &file_name);
        }

        let mut zip_entry = match archive.by_index(item.index) {
            Ok(e) => e,
            Err(err) => {
                let mapped = map_zip_open_error(err);
                return Err(mapped);
            }
        };

        let mut out_file = std::fs::File::create(&target_path)
            .map_err(|e| format!("Failed writing extracted image '{file_name}': {e}"))?;
        std::io::copy(&mut zip_entry, &mut out_file)
            .map_err(|e| format!("Failed unpacking image '{file_name}': {e}"))?;

        roll_dirs.insert(parent_dir.to_path_buf());
    }

    if let Some(cb) = progress_cb {
        cb(total_files, total_files, &desired_root_name, "");
    }

    let ordered_dirs: Vec<PathBuf> = roll_dirs.into_iter().collect();
    let has_nested_pairs = ordered_dirs.iter().enumerate().any(|(i, a)| {
        ordered_dirs
            .iter()
            .enumerate()
            .any(|(j, b)| i != j && b.starts_with(a))
    });

    if ordered_dirs.is_empty() || has_nested_pairs {
        Ok((root_dir.clone(), vec![root_dir]))
    } else {
        Ok((root_dir, ordered_dirs))
    }
}

pub fn extract_local_zip_to_temp(
    zip_path: &Path,
    cache_state: &TempZipCacheState,
) -> Result<Vec<PathBuf>, String> {
    let temp_root = std::env::temp_dir().join(TEMP_CACHE_SUBDIR);
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let session_dir = temp_root.join(format!("drop_{stamp}"));

    let archive_stem = zip_path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("Film_Roll");

    let res = extract_zip_to_roll_dirs(zip_path, &session_dir, archive_stem, true, None, None);
    match res {
        Ok((_root_dir, roll_dirs)) => {
            cache_state.register_dir(session_dir);
            Ok(roll_dirs)
        }
        Err(err) => {
            let _ = std::fs::remove_dir_all(&session_dir);
            Err(err)
        }
    }
}

fn is_zip_magic(path: &Path) -> bool {
    let Ok(mut f) = std::fs::File::open(path) else {
        return false;
    };
    use std::io::Read;
    let mut header = [0u8; 4];
    let Ok(n) = f.read(&mut header) else {
        return false;
    };
    n >= 4 && header[0] == b'P' && header[1] == b'K' && matches!(header[2], 3 | 5 | 7) && matches!(header[3], 4 | 6 | 8)
}

pub async fn run_cloud_import(
    app: &AppHandle,
    cancel_flag: &Arc<AtomicBool>,
    raw_url: &str,
    custom_dest_dir: Option<&str>,
) -> Result<Vec<String>, String> {
    cancel_flag.store(false, Ordering::SeqCst);

    let provider = detect_cloud_provider(raw_url)?;
    let (provider_label, download_url) = match provider {
        CloudProvider::GoogleDrive { raw_input } => {
            return run_gdrive_import(app, cancel_flag, &raw_input, custom_dest_dir).await;
        }
        CloudProvider::Dropbox { download_url } => ("Dropbox", download_url),
        CloudProvider::Nextcloud { download_url } => ("Nextcloud", download_url),
        CloudProvider::DirectZip { download_url } => ("Cloud ZIP", download_url),
    };

    emit_progress(
        app,
        GDriveDownloadProgress {
            phase: "scanning".to_string(),
            current_roll: provider_label.to_string(),
            file_name: String::new(),
            completed_files: 0,
            total_files: 0,
            bytes_downloaded: 0,
            total_bytes: None,
        },
    );

    let client = Client::builder()
        .cookie_store(true)
        .user_agent(BROWSER_USER_AGENT)
        .redirect(reqwest::redirect::Policy::limited(10))
        .connect_timeout(Duration::from_secs(20))
        .build()
        .map_err(|e| format!("Failed initializing HTTP client: {e}"))?;

    let resp = client
        .get(&download_url)
        .send()
        .await
        .map_err(|e| format!("Failed connecting to {provider_label}: {e}"))?;

    let status = resp.status();
    if status == reqwest::StatusCode::FORBIDDEN || status == reqwest::StatusCode::UNAUTHORIZED {
        return Err(
            "CLOUD_PERMISSION_DENIED: This shared link is private or requires sign-in."
                .to_string(),
        );
    }
    if status == reqwest::StatusCode::NOT_FOUND {
        return Err(
            "CLOUD_NOT_FOUND: Shared link not found or expired."
                .to_string(),
        );
    }
    if !status.is_success() {
        return Err(format!(
            "{provider_label} returned HTTP {status} while downloading."
        ));
    }
    if is_response_html(&resp) {
        return Err(
            "CLOUD_NOT_ARCHIVE: Expected a ZIP archive or image, but received a web page instead. Verify the link is publicly shared."
                .to_string(),
        );
    }

    let content_disp = resp
        .headers()
        .get(reqwest::header::CONTENT_DISPOSITION)
        .and_then(|v| v.to_str().ok())
        .map(|s| s.to_string());
    let content_type = resp
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("")
        .to_ascii_lowercase();
    let total_bytes = resp.content_length();
    let final_url = resp.url().as_str().to_string();

    let archive_label = infer_archive_label(
        content_disp.as_deref(),
        &final_url,
        &format!("{provider_label}_Roll").replace(' ', "_"),
    );

    let base_dest = match custom_dest_dir.map(str::trim).filter(|s| !s.is_empty()) {
        Some(custom) => PathBuf::from(custom),
        None => default_gdrive_import_dir(app)?,
    };
    tokio::fs::create_dir_all(&base_dest)
        .await
        .map_err(|e| format!("Failed creating local cloud import folder: {e}"))?;

    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let part_path = base_dest.join(format!(".perfs_cloud_{stamp}.part"));

    let mut out_file = tokio::fs::File::create(&part_path)
        .await
        .map_err(|e| format!("Failed creating temporary archive file: {e}"))?;

    let mut stream = resp.bytes_stream();
    let mut bytes_downloaded: u64 = 0;
    let mut last_emit = Instant::now();
    let mut bytes_since_emit: u64 = 0;

    while let Some(chunk_res) = stream.next().await {
        if cancel_flag.load(Ordering::SeqCst) {
            drop(out_file);
            let _ = tokio::fs::remove_file(&part_path).await;
            return Err("CLOUD_CANCELLED: Cloud download cancelled.".to_string());
        }

        let chunk = match chunk_res {
            Ok(c) => c,
            Err(e) => {
                drop(out_file);
                let _ = tokio::fs::remove_file(&part_path).await;
                return Err(format!("Download interrupted while streaming from {provider_label}: {e}"));
            }
        };

        if let Err(e) = out_file.write_all(&chunk).await {
            drop(out_file);
            let _ = tokio::fs::remove_file(&part_path).await;
            return Err(format!("Failed writing downloaded archive to disk: {e}"));
        }

        let len = chunk.len() as u64;
        bytes_downloaded += len;
        bytes_since_emit += len;

        if bytes_since_emit >= 256 * 1024 || last_emit.elapsed() >= Duration::from_millis(120) {
            emit_progress(
                app,
                GDriveDownloadProgress {
                    phase: "downloading".to_string(),
                    current_roll: provider_label.to_string(),
                    file_name: archive_label.clone(),
                    completed_files: 0,
                    total_files: 0,
                    bytes_downloaded,
                    total_bytes,
                },
            );
            bytes_since_emit = 0;
            last_emit = Instant::now();
        }
    }

    out_file
        .flush()
        .await
        .map_err(|e| format!("Failed flushing downloaded archive: {e}"))?;
    drop(out_file);

    // Handle single image links (e.g. Dropbox /s/.../photo.jpg?dl=1) cleanly as well as ZIP archives
    if !is_zip_magic(&part_path) {
        let single_name = content_disp
            .as_deref()
            .and_then(extract_filename_from_content_disposition)
            .or_else(|| {
                strip_url_fragment(&final_url)
                    .split('?')
                    .next()
                    .and_then(|p| p.rsplit('/').next())
                    .map(percent_decode_utf8)
            })
            .unwrap_or_default();
        let candidate_path = PathBuf::from(&single_name);
        if is_supported_image(&candidate_path) || content_type.starts_with("image/") {
            let ext_fallback = match content_type.as_str() {
                t if t.contains("tiff") => "scan.tif",
                t if t.contains("png") => "scan.png",
                t if t.contains("webp") => "scan.webp",
                _ => "scan.jpg",
            };
            let clean_file = sanitize_fs_component(
                if is_supported_image(&candidate_path) {
                    &single_name
                } else {
                    ext_fallback
                },
                ext_fallback,
            );
            let roll_dir = base_dest.join(sanitize_fs_component(&archive_label, "Cloud_Roll"));
            tokio::fs::create_dir_all(&roll_dir)
                .await
                .map_err(|e| format!("Failed creating local roll folder: {e}"))?;
            let final_image_path = roll_dir.join(&clean_file);
            if let Err(e) = tokio::fs::rename(&part_path, &final_image_path).await {
                let _ = tokio::fs::remove_file(&part_path).await;
                return Err(format!("Failed saving downloaded image: {e}"));
            }
            return Ok(vec![roll_dir.to_string_lossy().to_string()]);
        }

        let _ = tokio::fs::remove_file(&part_path).await;
        return Err(
            "CLOUD_NOT_ARCHIVE: Downloaded file is not a valid ZIP archive or supported film scan image."
                .to_string(),
        );
    }

    let app_clone = app.clone();
    let cancel_clone = Arc::clone(cancel_flag);
    let part_clone = part_path.clone();
    let base_dest_clone = base_dest.clone();
    let label_clone = archive_label.clone();

    let extract_result = tauri::async_runtime::spawn_blocking(move || {
        extract_zip_to_roll_dirs(
            &part_clone,
            &base_dest_clone,
            &label_clone,
            false,
            Some(cancel_clone.as_ref()),
            Some(&|completed, total, roll_label, file_name| {
                emit_progress(
                    &app_clone,
                    GDriveDownloadProgress {
                        phase: "extracting".to_string(),
                        current_roll: roll_label.to_string(),
                        file_name: file_name.to_string(),
                        completed_files: completed,
                        total_files: total,
                        bytes_downloaded,
                        total_bytes,
                    },
                );
            }),
        )
    })
    .await
    .map_err(|e| format!("Task join error while extracting archive: {e}"));

    // Always clean up temporary downloaded .zip.part immediately after extraction
    let _ = tokio::fs::remove_file(&part_path).await;

    let (_root_dir, ordered_dirs) = extract_result??;
    Ok(ordered_dirs
        .into_iter()
        .map(|p| p.to_string_lossy().to_string())
        .collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    use tempfile::tempdir;
    use zip::write::SimpleFileOptions;
    use zip::ZipWriter;

    fn create_test_zip(path: &Path, entries: &[(&str, &[u8])]) {
        let f = std::fs::File::create(path).unwrap();
        let mut writer = ZipWriter::new(f);
        let opts = SimpleFileOptions::default();
        for (name, bytes) in entries {
            writer.start_file(*name, opts).unwrap();
            writer.write_all(bytes).unwrap();
        }
        writer.finish().unwrap();
    }

    #[test]
    fn test_detect_cloud_provider_variants() {
        assert_eq!(
            detect_cloud_provider("https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz").unwrap(),
            CloudProvider::GoogleDrive {
                raw_input: "https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz".to_string()
            }
        );

        assert_eq!(
            detect_cloud_provider("https://www.dropbox.com/scl/fo/abc123/xyz456?rlkey=demo&dl=0").unwrap(),
            CloudProvider::Dropbox {
                download_url: "https://www.dropbox.com/scl/fo/abc123/xyz456?rlkey=demo&dl=1".to_string()
            }
        );

        assert_eq!(
            detect_cloud_provider("https://www.dropbox.com/sh/abc123/xyz456").unwrap(),
            CloudProvider::Dropbox {
                download_url: "https://www.dropbox.com/sh/abc123/xyz456?dl=1".to_string()
            }
        );

        assert_eq!(
            detect_cloud_provider("https://cloud.example.com/s/AbCdEf12345").unwrap(),
            CloudProvider::Nextcloud {
                download_url: "https://cloud.example.com/s/AbCdEf12345/download".to_string()
            }
        );

        assert_eq!(
            detect_cloud_provider("https://lab.example.com/scans/order-2026.zip?token=1").unwrap(),
            CloudProvider::DirectZip {
                download_url: "https://lab.example.com/scans/order-2026.zip?token=1".to_string()
            }
        );

        let wt = detect_cloud_provider("https://we.tl/t-abcDEF123").unwrap_err();
        assert!(wt.starts_with("CLOUD_BROWSER_REQUIRED:WETRANSFER:"));

        let od = detect_cloud_provider("https://1drv.ms/f/s!TestShareKey").unwrap_err();
        assert!(od.starts_with("CLOUD_BROWSER_REQUIRED:ONEDRIVE:"));

        let bad = detect_cloud_provider("https://example.com/not-supported").unwrap_err();
        assert!(bad.starts_with("CLOUD_INVALID_URL:"));
    }

    #[test]
    fn test_extract_zip_unwraps_single_root_and_filters_junk() {
        let dir = tempdir().unwrap();
        let zip_path = dir.path().join("Dropbox_Download.zip");
        let dest = dir.path().join("out");

        create_test_zip(
            &zip_path,
            &[
                ("Roll_01_Portra400/0001.jpg", b"jpg-bytes-1"),
                ("Roll_01_Portra400/0002.jpg", b"jpg-bytes-2"),
                ("Roll_01_Portra400/.DS_Store", b"junk"),
                ("__MACOSX/Roll_01_Portra400/._0001.jpg", b"appledouble"),
                ("Roll_01_Portra400/receipt.pdf", b"pdf"),
            ],
        );

        let (root_dir, roll_dirs) =
            extract_zip_to_roll_dirs(&zip_path, &dest, "Dropbox_Download", false, None, None)
                .unwrap();

        assert_eq!(root_dir, dest.join("Roll_01_Portra400"));
        assert_eq!(roll_dirs, vec![dest.join("Roll_01_Portra400")]);
        assert!(dest.join("Roll_01_Portra400/0001.jpg").exists());
        assert!(dest.join("Roll_01_Portra400/0002.jpg").exists());
        assert!(!dest.join("Roll_01_Portra400/.DS_Store").exists());
        assert!(!dest.join("__MACOSX").exists());
        assert!(!dest.join("Roll_01_Portra400/receipt.pdf").exists());
    }

    #[test]
    fn test_extract_zip_multi_roll_subfolders() {
        let dir = tempdir().unwrap();
        let zip_path = dir.path().join("Lab_Batch.zip");
        let dest = dir.path().join("out");

        create_test_zip(
            &zip_path,
            &[
                ("Order_12/Roll_A/01.jpg", b"a1"),
                ("Order_12/Roll_B/01.tif", b"b1"),
            ],
        );

        let (root_dir, roll_dirs) =
            extract_zip_to_roll_dirs(&zip_path, &dest, "Lab_Batch", false, None, None).unwrap();

        assert_eq!(root_dir, dest.join("Order_12"));
        assert_eq!(
            roll_dirs,
            vec![
                dest.join("Order_12").join("Roll_A"),
                dest.join("Order_12").join("Roll_B"),
            ]
        );
    }

    #[test]
    fn test_extract_zip_flat_images_uses_archive_label() {
        let dir = tempdir().unwrap();
        let zip_path = dir.path().join("Portra_Roll.zip");
        let dest = dir.path().join("out");

        create_test_zip(
            &zip_path,
            &[("01.jpg", b"1"), ("02.jpg", b"2")],
        );

        let (root_dir, roll_dirs) =
            extract_zip_to_roll_dirs(&zip_path, &dest, "Portra_Roll", true, None, None).unwrap();

        assert_eq!(root_dir, dest.join("Portra_Roll"));
        assert_eq!(roll_dirs, vec![dest.join("Portra_Roll")]);
        assert!(dest.join("Portra_Roll/01.jpg").exists());
    }

    #[test]
    fn test_temp_zip_cache_cleanup_all() {
        let dir = tempdir().unwrap();
        let cache = TempZipCacheState::default();
        let sub = dir.path().join("temp_drop");
        std::fs::create_dir_all(&sub).unwrap();
        std::fs::write(sub.join("a.jpg"), b"abc").unwrap();
        cache.register_dir(sub.clone());
        assert!(sub.exists());
        cache.cleanup_all();
        assert!(!sub.exists());
    }
}
