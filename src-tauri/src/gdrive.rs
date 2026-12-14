use crate::exif_ops::{is_supported_image, natural_cmp};
use futures_util::StreamExt;
use regex::Regex;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeSet, HashSet, VecDeque};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, OnceLock};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager};
use tokio::io::AsyncWriteExt;

const MAX_RECURSION_DEPTH: usize = 3;
const BROWSER_USER_AGENT: &str = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

#[derive(Default)]
pub struct GDriveImportState {
    pub cancel_flag: Arc<AtomicBool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GDriveDownloadProgress {
    pub phase: String,
    pub current_roll: String,
    pub file_name: String,
    pub completed_files: usize,
    pub total_files: usize,
    pub bytes_downloaded: u64,
    #[serde(default)]
    pub total_bytes: Option<u64>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DiscoveredSubfolder {
    pub folder_id: String,
    pub name: String,
    pub resource_key: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DiscoveredImageFile {
    pub file_id: String,
    pub name: String,
    pub resource_key: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParsedEmbeddedFolder {
    pub title: Option<String>,
    pub subfolders: Vec<DiscoveredSubfolder>,
    pub files: Vec<DiscoveredImageFile>,
}

#[derive(Debug, Clone)]
struct QueuedDownload {
    file_id: String,
    file_name: String,
    resource_key: Option<String>,
    rel_dir: PathBuf,
    roll_label: String,
}

pub fn decode_html_entities(input: &str) -> String {
    let mut out = input
        .replace("&amp;", "&")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace("&apos;", "'")
        .replace("&#x27;", "'")
        .replace("&nbsp;", " ");

    static DEC_RE: OnceLock<Regex> = OnceLock::new();
    let dec_re = DEC_RE.get_or_init(|| Regex::new(r"&#(\d{1,7});").unwrap());
    out = dec_re
        .replace_all(&out, |caps: &regex::Captures| {
            caps.get(1)
                .and_then(|m| m.as_str().parse::<u32>().ok())
                .and_then(char::from_u32)
                .map(|c| c.to_string())
                .unwrap_or_else(|| caps.get(0).unwrap().as_str().to_string())
        })
        .to_string();

    static HEX_RE: OnceLock<Regex> = OnceLock::new();
    let hex_re = HEX_RE.get_or_init(|| Regex::new(r"(?i)&#x([0-9a-f]{1,6});").unwrap());
    out = hex_re
        .replace_all(&out, |caps: &regex::Captures| {
            caps.get(1)
                .and_then(|m| u32::from_str_radix(m.as_str(), 16).ok())
                .and_then(char::from_u32)
                .map(|c| c.to_string())
                .unwrap_or_else(|| caps.get(0).unwrap().as_str().to_string())
        })
        .to_string();

    out
}

pub fn sanitize_fs_component(raw: &str, fallback: &str) -> String {
    let replaced: String = raw
        .trim()
        .chars()
        .map(|c| match c {
            '/' | '\\' | ':' | '\0' | '<' | '>' | '"' | '|' | '?' | '*' => '_',
            _ => c,
        })
        .collect();
    let collapsed = replaced.replace("..", "_");
    let trimmed = collapsed.trim_matches('.').trim();
    if trimmed.is_empty() {
        fallback.to_string()
    } else {
        trimmed.to_string()
    }
}

fn extract_resource_key(input: &str) -> Option<String> {
    static RK_RE: OnceLock<Regex> = OnceLock::new();
    let rk_re = RK_RE.get_or_init(|| Regex::new(r"(?i)(?:[?&])resourcekey=([A-Za-z0-9_-]+)").unwrap());
    rk_re.captures(input)
        .and_then(|c| c.get(1))
        .map(|m| m.as_str().to_string())
}

pub fn extract_gdrive_folder_id(raw_url: &str) -> Result<(String, Option<String>), String> {
    let trimmed = raw_url.trim();
    if trimmed.is_empty() {
        return Err("GDRIVE_INVALID_URL: Please enter a Google Drive folder link.".to_string());
    }

    if trimmed.contains("/file/d/") || trimmed.contains("/document/d/") || trimmed.contains("/spreadsheets/d/") {
        return Err("GDRIVE_SINGLE_FILE: Please paste a Google Drive folder link rather than a single file link.".to_string());
    }

    let resource_key = extract_resource_key(trimmed);

    static FOLDER_PATH_RE: OnceLock<Regex> = OnceLock::new();
    let folder_path_re = FOLDER_PATH_RE.get_or_init(|| {
        Regex::new(r"(?i)/drive/(?:u/\d+/)?(?:mobile/)?folders/([A-Za-z0-9_-]{10,})").unwrap()
    });
    if let Some(caps) = folder_path_re.captures(trimmed) {
        if let Some(id) = caps.get(1) {
            return Ok((id.as_str().to_string(), resource_key));
        }
    }

    static QUERY_ID_RE: OnceLock<Regex> = OnceLock::new();
    let query_id_re = QUERY_ID_RE.get_or_init(|| {
        Regex::new(r"(?i)(?:embeddedfolderview|folderview|open)\?[^#\s]*\bid=([A-Za-z0-9_-]{10,})")
            .unwrap()
    });
    if let Some(caps) = query_id_re.captures(trimmed) {
        if let Some(id) = caps.get(1) {
            return Ok((id.as_str().to_string(), resource_key));
        }
    }

    static RAW_ID_RE: OnceLock<Regex> = OnceLock::new();
    let raw_id_re = RAW_ID_RE.get_or_init(|| Regex::new(r"^[A-Za-z0-9_-]{10,128}$").unwrap());
    if raw_id_re.is_match(trimmed) {
        return Ok((trimmed.to_string(), None));
    }

    Err("GDRIVE_INVALID_URL: Unrecognized Google Drive folder link format.".to_string())
}

fn is_access_restricted_html(html: &str) -> bool {
    let lower = html.to_ascii_lowercase();
    (lower.contains("accounts.google.com/servicelogin")
        || lower.contains("accounts.google.com/v3/signin")
        || lower.contains("sign in - google accounts")
        || lower.contains("you need access"))
        && !lower.contains("flip-entry")
}

pub fn parse_embedded_folder_html(
    html: &str,
    current_folder_id: &str,
) -> Result<ParsedEmbeddedFolder, String> {
    if is_access_restricted_html(html) {
        return Err(
            "GDRIVE_PERMISSION_DENIED: This folder is private or requires sign-in. Set sharing to 'Anyone with the link'."
                .to_string(),
        );
    }

    static TITLE_RE: OnceLock<Regex> = OnceLock::new();
    let title_re = TITLE_RE.get_or_init(|| Regex::new(r"(?is)<title>(.*?)</title>").unwrap());
    static TAG_STRIP_RE: OnceLock<Regex> = OnceLock::new();
    let tag_strip_re = TAG_STRIP_RE.get_or_init(|| Regex::new(r"(?is)<[^>]+>").unwrap());

    let title = title_re.captures(html).and_then(|caps| {
        let raw = tag_strip_re.replace_all(caps.get(1)?.as_str(), "");
        let decoded = decode_html_entities(raw.as_ref());
        let cleaned = decoded
            .trim()
            .strip_suffix("- Google Drive")
            .unwrap_or(decoded.trim())
            .trim()
            .to_string();
        if cleaned.is_empty() || cleaned.eq_ignore_ascii_case("Google Drive") {
            None
        } else {
            Some(cleaned)
        }
    });

    static ENTRY_START_RE: OnceLock<Regex> = OnceLock::new();
    let entry_start_re = ENTRY_START_RE.get_or_init(|| {
        Regex::new(r#"(?is)<div\b[^>]*\bclass=["'](?:[^"']*\s)?flip-entry(?:\s[^"']*)?["'][^>]*>"#)
            .unwrap()
    });
    static HREF_RE: OnceLock<Regex> = OnceLock::new();
    let href_re = HREF_RE.get_or_init(|| Regex::new(r#"(?is)<a\b[^>]*\bhref=["']([^"']+)["']"#).unwrap());
    static ENTRY_TITLE_RE: OnceLock<Regex> = OnceLock::new();
    let entry_title_re = ENTRY_TITLE_RE.get_or_init(|| {
        Regex::new(
            r#"(?is)<div\b[^>]*\bclass=["'](?:[^"']*\s)?flip-entry-title(?:\s[^"']*)?["'][^>]*>(.*?)</div>"#,
        )
        .unwrap()
    });
    static SUBFOLDER_HREF_RE: OnceLock<Regex> = OnceLock::new();
    let subfolder_href_re = SUBFOLDER_HREF_RE.get_or_init(|| {
        Regex::new(r"(?i)(?:/drive/(?:u/\d+/)?(?:mobile/)?folders/|(?:embeddedfolderview|folderview)\?[^#\s]*\bid=)([A-Za-z0-9_-]{10,})").unwrap()
    });
    static FILE_HREF_RE: OnceLock<Regex> = OnceLock::new();
    let file_href_re = FILE_HREF_RE.get_or_init(|| {
        Regex::new(r"(?i)(?:/file/d/|open\?[^#\s]*\bid=)([A-Za-z0-9_-]{10,})").unwrap()
    });

    let starts: Vec<usize> = entry_start_re.find_iter(html).map(|m| m.start()).collect();
    let mut subfolders = Vec::new();
    let mut files = Vec::new();
    let mut seen_folders = HashSet::new();
    let mut seen_files = HashSet::new();

    for (idx, &start) in starts.iter().enumerate() {
        let end = starts.get(idx + 1).copied().unwrap_or(html.len());
        let block = &html[start..end];

        let Some(href_raw) = href_re.captures(block).and_then(|c| c.get(1)).map(|m| m.as_str())
        else {
            continue;
        };
        let href = decode_html_entities(href_raw);

        let entry_name = entry_title_re
            .captures(block)
            .and_then(|c| c.get(1))
            .map(|m| {
                let no_tags = tag_strip_re.replace_all(m.as_str(), "");
                decode_html_entities(no_tags.as_ref()).trim().to_string()
            })
            .unwrap_or_default();

        if let Some(caps) = subfolder_href_re.captures(&href) {
            if let Some(id_m) = caps.get(1) {
                let fid = id_m.as_str().to_string();
                if fid != current_folder_id && seen_folders.insert(fid.clone()) {
                    let clean_name = sanitize_fs_component(&entry_name, &format!("Folder_{fid}"));
                    subfolders.push(DiscoveredSubfolder {
                        folder_id: fid,
                        name: clean_name,
                        resource_key: extract_resource_key(&href),
                    });
                }
            }
            continue;
        }

        if let Some(caps) = file_href_re.captures(&href) {
            if let Some(id_m) = caps.get(1) {
                let file_id = id_m.as_str().to_string();
                if !entry_name.is_empty()
                    && is_supported_image(Path::new(&entry_name))
                    && seen_files.insert(file_id.clone())
                {
                    let clean_name = sanitize_fs_component(&entry_name, &format!("{file_id}.jpg"));
                    files.push(DiscoveredImageFile {
                        file_id,
                        name: clean_name,
                        resource_key: extract_resource_key(&href),
                    });
                }
            }
        }
    }

    Ok(ParsedEmbeddedFolder {
        title,
        subfolders,
        files,
    })
}

pub fn extract_confirm_download_url(html: &str) -> Option<String> {
    static FORM_ACTION_RE: OnceLock<Regex> = OnceLock::new();
    let form_action_re =
        FORM_ACTION_RE.get_or_init(|| Regex::new(r#"(?is)<form[^>]+action=["']([^"']+)["']"#).unwrap());
    static INPUT_TAG_RE: OnceLock<Regex> = OnceLock::new();
    let input_tag_re = INPUT_TAG_RE.get_or_init(|| Regex::new(r"(?is)<input\b([^>]*)>").unwrap());
    static ATTR_TYPE_RE: OnceLock<Regex> = OnceLock::new();
    let attr_type_re =
        ATTR_TYPE_RE.get_or_init(|| Regex::new(r#"(?i)\btype=["']([^"']+)["']"#).unwrap());
    static ATTR_NAME_RE: OnceLock<Regex> = OnceLock::new();
    let attr_name_re =
        ATTR_NAME_RE.get_or_init(|| Regex::new(r#"(?i)\bname=["']([^"']+)["']"#).unwrap());
    static ATTR_VALUE_RE: OnceLock<Regex> = OnceLock::new();
    let attr_value_re =
        ATTR_VALUE_RE.get_or_init(|| Regex::new(r#"(?i)\bvalue=["']([^"']*)["']"#).unwrap());

    let action_raw = form_action_re
        .captures(html)
        .and_then(|c| c.get(1))
        .map(|m| decode_html_entities(m.as_str()))
        .unwrap_or_else(|| "https://drive.usercontent.google.com/download".to_string());

    let mut params: Vec<(String, String)> = Vec::new();
    for cap in input_tag_re.captures_iter(html) {
        let attrs = cap.get(1).map(|m| m.as_str()).unwrap_or("");
        if let Some(type_cap) = attr_type_re.captures(attrs) {
            let input_type = type_cap.get(1).map(|m| m.as_str()).unwrap_or("");
            if !input_type.eq_ignore_ascii_case("hidden") {
                continue;
            }
        }
        let Some(name_val) = attr_name_re.captures(attrs).and_then(|c| c.get(1)) else {
            continue;
        };
        let value_val = attr_value_re
            .captures(attrs)
            .and_then(|c| c.get(1))
            .map(|m| decode_html_entities(m.as_str()))
            .unwrap_or_default();
        params.push((decode_html_entities(name_val.as_str()), value_val));
    }

    let has_confirm_or_uuid = params
        .iter()
        .any(|(k, v)| (k == "confirm" || k == "uuid") && !v.is_empty());

    if has_confirm_or_uuid {
        let base = if action_raw.starts_with('/') {
            format!("https://drive.google.com{action_raw}")
        } else {
            action_raw
        };
        if let Ok(url) = reqwest::Url::parse_with_params(&base, &params) {
            return Some(url.to_string());
        }
    }

    static FALLBACK_CONFIRM_RE: OnceLock<Regex> = OnceLock::new();
    let fallback_re = FALLBACK_CONFIRM_RE.get_or_init(|| {
        Regex::new(r#"(?i)href=["']((?:https://drive(?:\.usercontent)?\.google\.com)?/(?:download|uc)\?[^"']*confirm=[^"']+)["']"#)
            .unwrap()
    });
    fallback_re.captures(html).and_then(|c| c.get(1)).map(|m| {
        let decoded = decode_html_entities(m.as_str());
        if decoded.starts_with('/') {
            format!("https://drive.google.com{decoded}")
        } else {
            decoded
        }
    })
}

pub fn default_gdrive_import_dir(app: &AppHandle) -> Result<PathBuf, String> {
    if let Ok(pictures) = app.path().picture_dir() {
        return Ok(pictures.join("Perfs Imports"));
    }
    if let Ok(home) = app.path().home_dir() {
        return Ok(home.join("Pictures").join("Perfs Imports"));
    }
    if let Ok(downloads) = app.path().download_dir() {
        return Ok(downloads.join("Perfs Imports"));
    }
    Err("Failed to resolve default Pictures import directory".to_string())
}

pub fn emit_progress(app: &AppHandle, progress: GDriveDownloadProgress) {
    let _ = app.emit("gdrive-download-progress", progress);
}

fn build_embedded_view_url(folder_id: &str, resource_key: Option<&str>) -> String {
    match resource_key {
        Some(rk) if !rk.is_empty() => format!(
            "https://drive.google.com/embeddedfolderview?id={folder_id}&resourcekey={rk}#list"
        ),
        _ => format!("https://drive.google.com/embeddedfolderview?id={folder_id}#list"),
    }
}

pub fn is_response_html(resp: &reqwest::Response) -> bool {
    resp.headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .map(|ct| {
            let lower = ct.to_ascii_lowercase();
            lower.contains("text/html") || lower.contains("application/xhtml+xml")
        })
        .unwrap_or(false)
}

async fn resolve_download_response(
    client: &Client,
    file_id: &str,
    resource_key: Option<&str>,
    cancel_flag: &AtomicBool,
) -> Result<reqwest::Response, String> {
    let rk_suffix = resource_key
        .filter(|s| !s.is_empty())
        .map(|rk| format!("&resourcekey={rk}"))
        .unwrap_or_default();

    let candidates = [
        format!(
            "https://drive.usercontent.google.com/download?id={file_id}&export=download&confirm=t{rk_suffix}"
        ),
        format!(
            "https://drive.google.com/uc?export=download&confirm=t&id={file_id}{rk_suffix}"
        ),
    ];

    let mut last_err = String::new();

    for candidate_url in &candidates {
        if cancel_flag.load(Ordering::SeqCst) {
            return Err("GDRIVE_CANCELLED: Download cancelled.".to_string());
        }

        let resp = match client.get(candidate_url).send().await {
            Ok(r) => r,
            Err(e) => {
                last_err = format!("Network error downloading file: {e}");
                continue;
            }
        };

        let status = resp.status();
        if status == reqwest::StatusCode::FORBIDDEN || status == reqwest::StatusCode::UNAUTHORIZED {
            return Err(
                "GDRIVE_PERMISSION_DENIED: Access denied while downloading file. Ensure 'Anyone with the link' permission is enabled."
                    .to_string(),
            );
        }
        if !status.is_success() {
            last_err = format!("HTTP {status} while downloading file");
            continue;
        }

        if !is_response_html(&resp) {
            return Ok(resp);
        }

        let html = resp
            .text()
            .await
            .map_err(|e| format!("Failed reading Drive confirmation HTML: {e}"))?;

        if is_access_restricted_html(&html) {
            return Err(
                "GDRIVE_PERMISSION_DENIED: File requires Google sign-in or access permission."
                    .to_string(),
            );
        }

        if let Some(confirm_url) = extract_confirm_download_url(&html) {
            let confirmed = client
                .get(&confirm_url)
                .send()
                .await
                .map_err(|e| format!("Failed following Drive confirmation URL: {e}"))?;

            if confirmed.status().is_success() && !is_response_html(&confirmed) {
                return Ok(confirmed);
            }
            last_err = format!(
                "Google Drive returned confirmation page (HTTP {})",
                confirmed.status()
            );
        } else {
            last_err = "Google Drive returned HTML instead of image binary".to_string();
        }
    }

    if last_err.is_empty() {
        last_err = "Unable to download file from Google Drive".to_string();
    }
    Err(last_err)
}

async fn stream_response_to_disk(
    resp: reqwest::Response,
    dest_path: &Path,
    cancel_flag: &AtomicBool,
    app: &AppHandle,
    current_roll: &str,
    file_name: &str,
    completed_files: usize,
    total_files: usize,
    total_bytes_so_far: &mut u64,
) -> Result<(), String> {
    if let Some(parent) = dest_path.parent() {
        tokio::fs::create_dir_all(parent)
            .await
            .map_err(|e| format!("Failed creating import directory: {e}"))?;
    }

    let part_path = dest_path.with_extension(format!(
        "{}.part",
        dest_path
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or("tmp")
    ));

    let mut file = tokio::fs::File::create(&part_path)
        .await
        .map_err(|e| format!("Failed creating local file: {e}"))?;

    let mut stream = resp.bytes_stream();
    let mut last_emit = Instant::now();
    let mut bytes_since_emit: u64 = 0;

    while let Some(chunk_res) = stream.next().await {
        if cancel_flag.load(Ordering::SeqCst) {
            drop(file);
            let _ = tokio::fs::remove_file(&part_path).await;
            return Err("GDRIVE_CANCELLED: Google Drive import cancelled.".to_string());
        }

        let chunk = match chunk_res {
            Ok(c) => c,
            Err(e) => {
                drop(file);
                let _ = tokio::fs::remove_file(&part_path).await;
                return Err(format!("Stream interrupted while downloading '{file_name}': {e}"));
            }
        };

        if let Err(e) = file.write_all(&chunk).await {
            drop(file);
            let _ = tokio::fs::remove_file(&part_path).await;
            return Err(format!("Failed writing '{file_name}' to disk: {e}"));
        }

        let len = chunk.len() as u64;
        *total_bytes_so_far += len;
        bytes_since_emit += len;

        if bytes_since_emit >= 256 * 1024 || last_emit.elapsed() >= Duration::from_millis(120) {
            emit_progress(
                app,
                GDriveDownloadProgress {
                    phase: "downloading".to_string(),
                    current_roll: current_roll.to_string(),
                    file_name: file_name.to_string(),
                    completed_files,
                    total_files,
                    bytes_downloaded: *total_bytes_so_far,
                    total_bytes: None,
                },
            );
            bytes_since_emit = 0;
            last_emit = Instant::now();
        }
    }

    file.flush()
        .await
        .map_err(|e| format!("Failed flushing '{file_name}': {e}"))?;
    drop(file);

    tokio::fs::rename(&part_path, dest_path)
        .await
        .map_err(|e| format!("Failed finalizing '{file_name}': {e}"))?;

    Ok(())
}

pub async fn run_gdrive_import(
    app: &AppHandle,
    cancel_flag: &Arc<AtomicBool>,
    raw_url: &str,
    custom_dest_dir: Option<&str>,
) -> Result<Vec<String>, String> {
    cancel_flag.store(false, Ordering::SeqCst);

    let (root_folder_id, root_resource_key) = extract_gdrive_folder_id(raw_url)?;

    let client = Client::builder()
        .cookie_store(true)
        .user_agent(BROWSER_USER_AGENT)
        .redirect(reqwest::redirect::Policy::limited(10))
        .connect_timeout(Duration::from_secs(20))
        .build()
        .map_err(|e| format!("Failed initializing HTTP client: {e}"))?;

    struct FolderQueueItem {
        folder_id: String,
        resource_key: Option<String>,
        rel_dir: PathBuf,
        display_name: String,
        depth: usize,
    }

    let mut queue = VecDeque::new();
    queue.push_back(FolderQueueItem {
        folder_id: root_folder_id.clone(),
        resource_key: root_resource_key,
        rel_dir: PathBuf::new(),
        display_name: "Google Drive".to_string(),
        depth: 0,
    });

    let mut visited_folders: HashSet<String> = HashSet::new();
    let mut root_folder_name: Option<String> = None;
    let mut discovered_downloads: Vec<QueuedDownload> = Vec::new();

    while let Some(item) = queue.pop_front() {
        if cancel_flag.load(Ordering::SeqCst) {
            return Err("GDRIVE_CANCELLED: Google Drive import cancelled.".to_string());
        }
        if !visited_folders.insert(item.folder_id.clone()) {
            continue;
        }

        emit_progress(
            app,
            GDriveDownloadProgress {
                phase: "scanning".to_string(),
                current_roll: item.display_name.clone(),
                file_name: String::new(),
                completed_files: 0,
                total_files: 0,
                bytes_downloaded: 0,
                total_bytes: None,
            },
        );

        let view_url = build_embedded_view_url(&item.folder_id, item.resource_key.as_deref());
        let resp = client.get(&view_url).send().await.map_err(|e| {
            format!("Failed connecting to Google Drive: {e}")
        })?;

        let final_url = resp.url().as_str().to_ascii_lowercase();
        let status = resp.status();
        if status == reqwest::StatusCode::FORBIDDEN
            || status == reqwest::StatusCode::UNAUTHORIZED
            || final_url.contains("accounts.google.com")
        {
            return Err(
                "GDRIVE_PERMISSION_DENIED: This folder is private or restricted. Set sharing to 'Anyone with the link can view'."
                    .to_string(),
            );
        }
        if status == reqwest::StatusCode::NOT_FOUND {
            return Err(
                "GDRIVE_NOT_FOUND: Google Drive folder was not found or the link is no longer valid."
                    .to_string(),
            );
        }
        if !status.is_success() {
            return Err(format!(
                "Google Drive returned HTTP {status} while listing folder."
            ));
        }

        let html = resp
            .text()
            .await
            .map_err(|e| format!("Failed reading Google Drive folder listing: {e}"))?;

        let parsed = parse_embedded_folder_html(&html, &item.folder_id)?;

        let current_folder_label = if item.depth == 0 {
            let resolved_root = sanitize_fs_component(
                parsed.title.as_deref().unwrap_or("Google_Drive_Roll"),
                "Google_Drive_Roll",
            );
            root_folder_name = Some(resolved_root.clone());
            resolved_root
        } else {
            item.display_name.clone()
        };

        for f in parsed.files {
            discovered_downloads.push(QueuedDownload {
                file_id: f.file_id,
                file_name: f.name,
                resource_key: f.resource_key,
                rel_dir: item.rel_dir.clone(),
                roll_label: current_folder_label.clone(),
            });
        }

        if item.depth < MAX_RECURSION_DEPTH {
            let mut used_sub_names: HashSet<String> = HashSet::new();
            for sub in parsed.subfolders {
                let mut folder_dir_name = sub.name.clone();
                let mut suffix = 2usize;
                while !used_sub_names.insert(folder_dir_name.clone()) {
                    folder_dir_name = format!("{}_{}", sub.name, suffix);
                    suffix += 1;
                }
                queue.push_back(FolderQueueItem {
                    folder_id: sub.folder_id,
                    resource_key: sub.resource_key,
                    rel_dir: item.rel_dir.join(&folder_dir_name),
                    display_name: folder_dir_name,
                    depth: item.depth + 1,
                });
            }
        }
    }

    if discovered_downloads.is_empty() {
        return Err(
            "GDRIVE_NO_IMAGES: No supported film scan images (.jpg, .tif, .png, .webp, .dng) were found in this Google Drive folder."
                .to_string(),
        );
    }

    discovered_downloads.sort_by(|a, b| {
        let dir_cmp = natural_cmp(&a.rel_dir.to_string_lossy(), &b.rel_dir.to_string_lossy());
        if dir_cmp == std::cmp::Ordering::Equal {
            natural_cmp(&a.file_name, &b.file_name)
        } else {
            dir_cmp
        }
    });

    let base_dest = match custom_dest_dir.map(str::trim).filter(|s| !s.is_empty()) {
        Some(custom) => PathBuf::from(custom),
        None => default_gdrive_import_dir(app)?,
    };

    let clean_root_name = root_folder_name.unwrap_or_else(|| "Google_Drive_Roll".to_string());
    let root_dest = base_dest.join(&clean_root_name);
    tokio::fs::create_dir_all(&root_dest)
        .await
        .map_err(|e| format!("Failed creating local Google Drive import folder: {e}"))?;

    let total_files = discovered_downloads.len();
    let mut bytes_downloaded: u64 = 0;
    let mut roll_dirs: BTreeSet<PathBuf> = BTreeSet::new();

    for (idx, dl) in discovered_downloads.iter().enumerate() {
        if cancel_flag.load(Ordering::SeqCst) {
            return Err("GDRIVE_CANCELLED: Google Drive import cancelled.".to_string());
        }

        emit_progress(
            app,
            GDriveDownloadProgress {
                phase: "downloading".to_string(),
                current_roll: dl.roll_label.clone(),
                file_name: dl.file_name.clone(),
                completed_files: idx,
                total_files,
                bytes_downloaded,
                total_bytes: None,
            },
        );

        let target_dir = if dl.rel_dir.as_os_str().is_empty() {
            root_dest.clone()
        } else {
            root_dest.join(&dl.rel_dir)
        };
        let dest_path = target_dir.join(&dl.file_name);

        let resp = resolve_download_response(
            &client,
            &dl.file_id,
            dl.resource_key.as_deref(),
            cancel_flag,
        )
        .await?;

        stream_response_to_disk(
            resp,
            &dest_path,
            cancel_flag,
            app,
            &dl.roll_label,
            &dl.file_name,
            idx,
            total_files,
            &mut bytes_downloaded,
        )
        .await?;

        roll_dirs.insert(target_dir);

        emit_progress(
            app,
            GDriveDownloadProgress {
                phase: "downloading".to_string(),
                current_roll: dl.roll_label.clone(),
                file_name: dl.file_name.clone(),
                completed_files: idx + 1,
                total_files,
                bytes_downloaded,
                total_bytes: None,
            },
        );
    }

    let ordered_dirs: Vec<PathBuf> = roll_dirs.into_iter().collect();
    let has_nested_pairs = ordered_dirs.iter().enumerate().any(|(i, a)| {
        ordered_dirs
            .iter()
            .enumerate()
            .any(|(j, b)| i != j && b.starts_with(a))
    });

    if has_nested_pairs {
        Ok(vec![root_dest.to_string_lossy().to_string()])
    } else {
        Ok(ordered_dirs
            .into_iter()
            .map(|p| p.to_string_lossy().to_string())
            .collect())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_extract_gdrive_folder_id_variants() {
        assert_eq!(
            extract_gdrive_folder_id("https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz?usp=sharing").unwrap(),
            ("1AbCdEfGhIjKlMnOpQrStUvWxYz".to_string(), None)
        );
        assert_eq!(
            extract_gdrive_folder_id("https://drive.google.com/drive/u/0/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz?resourcekey=0-TestKey99").unwrap(),
            ("1AbCdEfGhIjKlMnOpQrStUvWxYz".to_string(), Some("0-TestKey99".to_string()))
        );
        assert_eq!(
            extract_gdrive_folder_id("https://drive.google.com/embeddedfolderview?id=1AbCdEfGhIjKlMnOpQrStUvWxYz#list").unwrap(),
            ("1AbCdEfGhIjKlMnOpQrStUvWxYz".to_string(), None)
        );
        assert_eq!(
            extract_gdrive_folder_id("1AbCdEfGhIjKlMnOpQrStUvWxYz").unwrap(),
            ("1AbCdEfGhIjKlMnOpQrStUvWxYz".to_string(), None)
        );

        let single_file = extract_gdrive_folder_id("https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view");
        assert!(single_file.is_err());
        assert!(single_file.unwrap_err().starts_with("GDRIVE_SINGLE_FILE"));

        let empty = extract_gdrive_folder_id("   ");
        assert!(empty.is_err());
        assert!(empty.unwrap_err().starts_with("GDRIVE_INVALID_URL"));
    }

    #[test]
    fn test_parse_embedded_folder_html_extracts_subfolders_and_supported_images() {
        let html = r#"
        <!DOCTYPE html>
        <html>
        <head><title>2026_December_Lab_Scans - Google Drive</title></head>
        <body>
          <div class="flip-entries">
            <div class="flip-entry" id="entry-1SUBFOLDERID12345">
              <div class="flip-entry-info">
                <a href="https://drive.google.com/drive/folders/1SUBFOLDERID12345?usp=drive_web">
                  <div class="flip-entry-title">Roll_01_Portra400 &amp; Friends</div>
                </a>
              </div>
            </div>
            <div class="flip-entry" id="entry-1FILEIDTIFF987654">
              <div class="flip-entry-info">
                <a href="https://drive.google.com/file/d/1FILEIDTIFF987654/view?usp=drive_web">
                  <div class="flip-entry-title">Frame_01.TIF</div>
                </a>
              </div>
            </div>
            <div class="flip-entry" id="entry-1FILEIDDNG555666">
              <div class="flip-entry-info">
                <a href="https://drive.google.com/file/d/1FILEIDDNG555666/view?usp=drive_web">
                  <div class="flip-entry-title">Frame_02.dng</div>
                </a>
              </div>
            </div>
            <div class="flip-entry" id="entry-1IGNOREDPDF111222">
              <div class="flip-entry-info">
                <a href="https://drive.google.com/file/d/1IGNOREDPDF111222/view?usp=drive_web">
                  <div class="flip-entry-title">Lab_Receipt.pdf</div>
                </a>
              </div>
            </div>
          </div>
        </body>
        </html>
        "#;

        let parsed = parse_embedded_folder_html(html, "ROOT_FOLDER_ID_12345").unwrap();
        assert_eq!(parsed.title.as_deref(), Some("2026_December_Lab_Scans"));
        assert_eq!(parsed.subfolders.len(), 1);
        assert_eq!(parsed.subfolders[0].folder_id, "1SUBFOLDERID12345");
        assert_eq!(parsed.subfolders[0].name, "Roll_01_Portra400 & Friends");

        assert_eq!(parsed.files.len(), 2);
        assert_eq!(parsed.files[0].file_id, "1FILEIDTIFF987654");
        assert_eq!(parsed.files[0].name, "Frame_01.TIF");
        assert_eq!(parsed.files[1].file_id, "1FILEIDDNG555666");
        assert_eq!(parsed.files[1].name, "Frame_02.dng");
    }

    #[test]
    fn test_extract_confirm_download_url_parses_virus_scan_bypass_form() {
        let html = r#"
        <html><body>
          <form id="download-form" action="https://drive.usercontent.google.com/download" method="get">
            <input type="hidden" name="id" value="1BIGTIFFFILEID999">
            <input type="hidden" name="export" value="download">
            <input value="t" name="confirm" type="hidden">
            <input type="hidden" name="uuid" value="abcd-1234-efgh">
          </form>
        </body></html>
        "#;

        let url = extract_confirm_download_url(html).unwrap();
        assert!(url.starts_with("https://drive.usercontent.google.com/download?"));
        assert!(url.contains("id=1BIGTIFFFILEID999"));
        assert!(url.contains("confirm=t"));
        assert!(url.contains("uuid=abcd-1234-efgh"));
    }
}
