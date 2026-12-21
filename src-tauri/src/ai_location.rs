use base64::{engine::general_purpose::STANDARD as BASE64_STANDARD, Engine as _};
use image::codecs::jpeg::JpegEncoder;
use image::imageops::FilterType;
use image::{GenericImageView, ImageEncoder, RgbImage};
use keyring::Entry;
use reqwest::header::{AUTHORIZATION, CONTENT_TYPE};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::path::Path;
use std::time::Duration;

const KEYRING_SERVICE: &str = "com.fungland.film-perfs";
const AI_CONNECTION_TEST_TIMEOUT_SECS: u64 = 20;
const AI_LOOKUP_TIMEOUT_SECS: u64 = 90;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApiKeyTestResult {
    pub ok: bool,
    pub status_code: u16,
    pub message: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RedactedPreview {
    pub data_url: String,
    pub image_base64: String,
    pub width: u32,
    pub height: u32,
    pub byte_size: usize,
    pub faces_redacted_count: usize,
    pub face_detection_available: bool,
    pub face_detection_ran: bool,
    pub face_detection_note: Option<String>,
    pub ocr_hints: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct AiLocationResult {
    pub location_name: String,
    pub region: String,
    pub latitude: f64,
    pub longitude: f64,
    pub heading_deg: Option<f64>,
    pub confidence: String,
    pub reason: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct GeocodingSearchResult {
    pub display_name: String,
    pub short_name: String,
    pub region: String,
    pub latitude: f64,
    pub longitude: f64,
}

pub(crate) fn normalize_provider(
    provider: &str,
) -> Result<(&'static str, &'static str, &'static str), String> {
    match provider.trim().to_ascii_lowercase().as_str() {
        "gemini" | "google" | "google-gemini" => {
            Ok(("gemini", "gemini_api_key", "gemini-2.5-flash"))
        }
        "vertex_api_key" | "vertex-api-key" | "vertex" => {
            Ok(("vertex_api_key", "vertex_api_key", "gemini-2.5-flash"))
        }
        "vertex_project" | "vertex-project" => {
            Ok(("vertex_project", "vertex_access_token", "gemini-2.5-flash"))
        }
        "openai" | "gpt" => Ok(("openai", "openai_api_key", "gpt-4o-mini")),
        "openrouter" | "open-router" => {
            Ok(("openrouter", "openrouter_api_key", "google/gemini-2.5-flash"))
        }
        "custom" | "ollama" | "lmstudio" | "openai-compatible" => {
            Ok(("custom", "custom_api_key", ""))
        }
        other => Err(format!("Unsupported AI provider: {other}")),
    }
}

pub(crate) fn normalize_vertex_project_id(raw: Option<&str>) -> Result<String, String> {
    let trimmed = raw.map(str::trim).unwrap_or("");
    if trimmed.is_empty()
        || trimmed.contains('/')
        || trimmed.chars().any(char::is_whitespace)
    {
        return Err("AI_INVALID_CONFIG: Vertex AI Project ID is required.".to_string());
    }
    Ok(trimmed.to_string())
}

pub(crate) fn normalize_vertex_location(raw: Option<&str>) -> Result<String, String> {
    let cleaned = raw.map(str::trim).unwrap_or("").to_ascii_lowercase();
    if cleaned.is_empty()
        || !cleaned
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-')
    {
        return Err(
            "AI_INVALID_CONFIG: Vertex AI Location is required (e.g. global, us-central1)."
                .to_string(),
        );
    }
    Ok(cleaned)
}

pub(crate) fn normalize_custom_base_url(raw: Option<&str>) -> Result<String, String> {
    let trimmed = raw.map(str::trim).unwrap_or("");
    if trimmed.is_empty() {
        return Err("AI_INVALID_CONFIG: Base URL is required for custom endpoints.".to_string());
    }
    if !(trimmed.starts_with("http://") || trimmed.starts_with("https://")) {
        return Err(
            "AI_INVALID_CONFIG: Base URL must start with http:// or https://.".to_string(),
        );
    }

    let mut clean = trimmed.trim_end_matches('/').to_string();
    if let Some(prefix) = clean.strip_suffix("/chat/completions") {
        clean = prefix.trim_end_matches('/').to_string();
    } else if let Some(prefix) = clean.strip_suffix("/models") {
        clean = prefix.trim_end_matches('/').to_string();
    }

    if clean == "http:" || clean == "https:" || clean.len() <= 8 {
        return Err("AI_INVALID_CONFIG: Invalid custom endpoint Base URL.".to_string());
    }

    Ok(clean)
}

struct ProviderRuntimeConfig {
    canonical: &'static str,
    base_url: String,
    default_model: &'static str,
    secret: Option<String>,
    vertex_project_id: Option<String>,
    vertex_location: Option<String>,
}

/// Normalizes an API key by trimming whitespace/quotes, removing accidental newlines,
/// and stripping a redundant leading `"Bearer "` prefix.
pub(crate) fn sanitize_api_key(raw: &str) -> String {
    let mut s: String = raw
        .trim()
        .trim_matches('"')
        .trim_matches('\'')
        .chars()
        .filter(|c| !c.is_control())
        .collect();
    let trimmed = s.trim().to_string();
    s = if trimmed.len() >= 7 && trimmed[..7].eq_ignore_ascii_case("bearer ") {
        trimmed[7..].trim().to_string()
    } else {
        trimmed
    };
    s
}

pub fn mask_api_key(secret: &str) -> String {
    let sanitized = sanitize_api_key(secret);
    let chars: Vec<char> = sanitized.chars().collect();
    if chars.len() >= 10 {
        let head: String = chars[..4].iter().collect();
        let tail: String = chars[chars.len() - 3..].iter().collect();
        format!("{head}...{tail}")
    } else if chars.len() >= 6 {
        let head: String = chars[..2].iter().collect();
        let tail: String = chars[chars.len() - 2..].iter().collect();
        format!("{head}...{tail}")
    } else {
        "••••".to_string()
    }
}

pub(crate) fn resolve_keyring_account(provider: &str) -> Result<&'static str, String> {
    match provider.trim().to_ascii_lowercase().as_str() {
        "carto" | "carto-basemaps" => Ok("carto_api_key"),
        _ => normalize_provider(provider).map(|(_, account, _)| account),
    }
}

pub(crate) fn build_carto_tile_url(
    style: &str,
    z: u8,
    x: u32,
    y: u32,
    retina: bool,
) -> Result<String, String> {
    if z > 20 {
        return Err(format!("CARTO_TILE_FAILED: Invalid zoom level {z}."));
    }
    let layer = match style.trim().to_ascii_lowercase().as_str() {
        "carto_voyager" | "voyager" => "rastertiles/voyager",
        "carto_positron" | "positron" | "light_all" => "light_all",
        other => {
            return Err(format!("CARTO_TILE_FAILED: Unsupported CARTO style: {other}"));
        }
    };
    let scale = if retina { "@2x" } else { "" };
    Ok(format!(
        "https://basemaps.cartocdn.com/{layer}/{z}/{x}/{y}{scale}.png"
    ))
}

fn carto_key_cache() -> &'static std::sync::Mutex<Option<Option<String>>> {
    static CACHE: std::sync::OnceLock<std::sync::Mutex<Option<Option<String>>>> =
        std::sync::OnceLock::new();
    CACHE.get_or_init(|| std::sync::Mutex::new(None))
}

fn read_carto_api_key_cached() -> Result<String, String> {
    {
        let guard = carto_key_cache()
            .lock()
            .map_err(|_| "CARTO_TILE_FAILED: Key cache lock poisoned.".to_string())?;
        if let Some(cached) = guard.as_ref() {
            return cached
                .clone()
                .ok_or_else(|| "CARTO_KEY_MISSING: No CARTO API key configured.".to_string());
        }
    }

    let entry = Entry::new(KEYRING_SERVICE, "carto_api_key")
        .map_err(|e| format!("CARTO_TILE_FAILED: Keyring init failed: {e}"))?;
    let loaded = match entry.get_password() {
        Ok(val) => {
            let cleaned = sanitize_api_key(&val);
            if cleaned.is_empty() {
                None
            } else {
                Some(cleaned)
            }
        }
        Err(keyring::Error::NoEntry) => None,
        Err(e) => {
            return Err(format!("CARTO_TILE_FAILED: Keyring read failed: {e}"));
        }
    };

    if let Ok(mut guard) = carto_key_cache().lock() {
        *guard = Some(loaded.clone());
    }

    loaded.ok_or_else(|| "CARTO_KEY_MISSING: No CARTO API key configured.".to_string())
}

fn update_carto_key_cache(next: Option<String>) {
    if let Ok(mut guard) = carto_key_cache().lock() {
        *guard = Some(next);
    }
}

fn shared_carto_http_client() -> Result<&'static reqwest::Client, String> {
    static CLIENT: std::sync::OnceLock<Result<reqwest::Client, String>> =
        std::sync::OnceLock::new();
    CLIENT
        .get_or_init(|| {
            reqwest::Client::builder()
                .timeout(Duration::from_secs(10))
                .build()
                .map_err(|e| format!("CARTO_TILE_FAILED: Failed to initialize HTTP client: {e}"))
        })
        .as_ref()
        .map_err(Clone::clone)
}

async fn send_carto_tile_request(
    client: &reqwest::Client,
    url: &str,
    secret: &str,
) -> Result<reqwest::Response, String> {
    client
        .get(url)
        .query(&[("key", secret)])
        .header(
            reqwest::header::USER_AGENT,
            format!(
                "Perfs/{} (+https://github.com/fungland/film-perfs)",
                env!("PERFS_VERSION")
            ),
        )
        .send()
        .await
        .map_err(|_| "CARTO_TILE_FAILED: Network error while loading CARTO tile.".to_string())
}

pub async fn fetch_carto_tile_async(
    style: &str,
    z: u8,
    x: u32,
    y: u32,
    retina: bool,
) -> Result<String, String> {
    let secret = read_carto_api_key_cached()?;
    let client = shared_carto_http_client()?;

    let primary_url = build_carto_tile_url(style, z, x, y, retina)?;
    let mut resp = send_carto_tile_request(client, &primary_url, &secret).await?;

    // Fallback to standard 1x tile if @2x returns 400 or 404
    if retina && (resp.status().as_u16() == 400 || resp.status().as_u16() == 404) {
        let fallback_url = build_carto_tile_url(style, z, x, y, false)?;
        resp = send_carto_tile_request(client, &fallback_url, &secret).await?;
    }

    let status = resp.status();
    if status.as_u16() == 401 || status.as_u16() == 403 {
        return Err("CARTO_KEY_INVALID: CARTO rejected the API key.".to_string());
    }
    if !status.is_success() {
        return Err(format!("CARTO_TILE_FAILED: HTTP {}", status.as_u16()));
    }

    let content_type = resp
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .map(|s| s.split(';').next().unwrap_or("").trim().to_ascii_lowercase())
        .unwrap_or_else(|| "image/png".to_string());

    if !content_type.starts_with("image/") {
        return Err("CARTO_TILE_FAILED: Unexpected non-image response from CARTO.".to_string());
    }

    let bytes = resp
        .bytes()
        .await
        .map_err(|_| "CARTO_TILE_FAILED: Failed to read CARTO tile bytes.".to_string())?;
    let encoded = BASE64_STANDARD.encode(&bytes);
    Ok(format!("data:{content_type};base64,{encoded}"))
}

pub fn set_api_key_in_keyring(provider: &str, key: &str) -> Result<(), String> {
    let account = resolve_keyring_account(provider)?;
    let cleaned = sanitize_api_key(key);
    if cleaned.is_empty() {
        return Err("API key cannot be empty.".to_string());
    }
    let entry =
        Entry::new(KEYRING_SERVICE, account).map_err(|e| format!("Keyring init failed: {e}"))?;
    entry
        .set_password(&cleaned)
        .map_err(|e| format!("Failed to save API key to OS keychain: {e}"))?;
    if account == "carto_api_key" {
        update_carto_key_cache(Some(cleaned));
    }
    Ok(())
}

pub fn has_api_key_in_keyring(provider: &str) -> Result<bool, String> {
    let account = resolve_keyring_account(provider)?;
    let entry =
        Entry::new(KEYRING_SERVICE, account).map_err(|e| format!("Keyring init failed: {e}"))?;
    match entry.get_password() {
        Ok(val) => Ok(!sanitize_api_key(&val).is_empty()),
        Err(keyring::Error::NoEntry) => Ok(false),
        Err(e) => Err(format!("Failed to check OS keychain: {e}")),
    }
}

pub fn delete_api_key_in_keyring(provider: &str) -> Result<(), String> {
    let account = resolve_keyring_account(provider)?;
    let entry =
        Entry::new(KEYRING_SERVICE, account).map_err(|e| format!("Keyring init failed: {e}"))?;
    match entry.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => {
            if account == "carto_api_key" {
                update_carto_key_cache(None);
            }
            Ok(())
        }
        Err(e) => Err(format!("Failed to remove API key from OS keychain: {e}")),
    }
}

pub fn get_api_key_preview_from_keyring(provider: &str) -> Result<Option<String>, String> {
    let account = resolve_keyring_account(provider)?;
    let entry =
        Entry::new(KEYRING_SERVICE, account).map_err(|e| format!("Keyring init failed: {e}"))?;
    match entry.get_password() {
        Ok(val) => {
            let cleaned = sanitize_api_key(&val);
            if cleaned.is_empty() {
                Ok(None)
            } else {
                Ok(Some(mask_api_key(&cleaned)))
            }
        }
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(format!("Failed to read API key preview from OS keychain: {e}")),
    }
}

fn read_optional_api_key_secret(provider: &str) -> Result<Option<String>, String> {
    let (canonical, account, _) = normalize_provider(provider)?;
    let entry =
        Entry::new(KEYRING_SERVICE, account).map_err(|e| format!("Keyring init failed: {e}"))?;
    match entry.get_password() {
        Ok(val) => {
            let cleaned = sanitize_api_key(&val);
            if !cleaned.is_empty() {
                Ok(Some(cleaned))
            } else if canonical == "custom" {
                Ok(None)
            } else {
                Err(format!(
                    "AI_KEY_MISSING: No API key configured for {canonical}."
                ))
            }
        }
        Err(keyring::Error::NoEntry) => {
            if canonical == "custom" {
                Ok(None)
            } else {
                Err(format!(
                    "AI_KEY_MISSING: No API key configured for {canonical}."
                ))
            }
        }
        Err(e) => Err(format!("Failed to read API key from OS keychain: {e}")),
    }
}

fn resolve_provider_runtime(
    provider: &str,
    base_url: Option<&str>,
    vertex_project_id: Option<&str>,
    vertex_location: Option<&str>,
) -> Result<ProviderRuntimeConfig, String> {
    let (canonical, _, default_model) = normalize_provider(provider)?;
    let secret = read_optional_api_key_secret(canonical)?;

    let (resolved_base_url, resolved_project, resolved_location) = match canonical {
        "gemini" => (
            "https://generativelanguage.googleapis.com/v1beta".to_string(),
            None,
            None,
        ),
        "vertex_api_key" => ("https://aiplatform.googleapis.com/v1".to_string(), None, None),
        "vertex_project" => {
            let proj = normalize_vertex_project_id(vertex_project_id)?;
            let loc = normalize_vertex_location(vertex_location)?;
            let host = if loc == "global" {
                "https://aiplatform.googleapis.com".to_string()
            } else {
                format!("https://{loc}-aiplatform.googleapis.com")
            };
            (format!("{host}/v1"), Some(proj), Some(loc))
        }
        "openai" => ("https://api.openai.com/v1".to_string(), None, None),
        "openrouter" => ("https://openrouter.ai/api/v1".to_string(), None, None),
        "custom" => (normalize_custom_base_url(base_url)?, None, None),
        _ => unreachable!(),
    };

    Ok(ProviderRuntimeConfig {
        canonical,
        base_url: resolved_base_url,
        default_model,
        secret,
        vertex_project_id: resolved_project,
        vertex_location: resolved_location,
    })
}

/// Shared URL + auth header builder for Vertex AI (`vertex_api_key` and `vertex_project`)
/// so connection tests (`:countTokens`) and image lookups (`:generateContent`) never diverge.
fn build_vertex_model_endpoint(
    runtime: &ProviderRuntimeConfig,
    model: &str,
    action: &str,
) -> Result<(String, &'static str, String), String> {
    let clean_model = model.trim();
    if clean_model.is_empty() {
        return Err("AI_INVALID_CONFIG: Model name is required for Vertex AI.".to_string());
    }
    let secret = runtime.secret.as_deref().unwrap_or("");
    match runtime.canonical {
        "vertex_api_key" => Ok((
            format!(
                "{}/publishers/google/models/{clean_model}:{action}",
                runtime.base_url
            ),
            "x-goog-api-key",
            secret.to_string(),
        )),
        "vertex_project" => {
            let proj = runtime
                .vertex_project_id
                .as_deref()
                .ok_or_else(|| "AI_INVALID_CONFIG: Vertex AI Project ID is required.".to_string())?;
            let loc = runtime
                .vertex_location
                .as_deref()
                .ok_or_else(|| "AI_INVALID_CONFIG: Vertex AI Location is required.".to_string())?;
            Ok((
                format!(
                    "{}/projects/{proj}/locations/{loc}/publishers/google/models/{clean_model}:{action}",
                    runtime.base_url
                ),
                "authorization",
                format!("Bearer {secret}"),
            ))
        }
        other => Err(format!("Internal error: not a Vertex AI provider ({other})")),
    }
}

pub async fn test_api_key_connection(
    provider: &str,
    model: Option<&str>,
    base_url: Option<&str>,
    vertex_project_id: Option<&str>,
    vertex_location: Option<&str>,
) -> Result<ApiKeyTestResult, String> {
    let runtime =
        resolve_provider_runtime(provider, base_url, vertex_project_id, vertex_location)?;
    let secret_str = runtime.secret.as_deref().unwrap_or("");
    let chosen_model = model
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or(runtime.default_model);

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(AI_CONNECTION_TEST_TIMEOUT_SECS))
        .build()
        .map_err(|e| format!("AI_NETWORK_ERROR: Failed to create HTTP client: {e}"))?;

    let resp = match runtime.canonical {
        "gemini" => {
            client
                .get(format!("{}/models?pageSize=1", runtime.base_url))
                .header("x-goog-api-key", secret_str)
                .send()
                .await
        }
        "vertex_api_key" | "vertex_project" => {
            let (endpoint, auth_name, auth_value) =
                build_vertex_model_endpoint(&runtime, chosen_model, "countTokens")?;
            let body = json!({
                "contents": [
                    {
                        "role": "user",
                        "parts": [{ "text": "ping" }]
                    }
                ]
            });
            client
                .post(&endpoint)
                .header(auth_name, auth_value)
                .header(CONTENT_TYPE, "application/json")
                .json(&body)
                .send()
                .await
        }
        "openai" => {
            client
                .get(format!("{}/models", runtime.base_url))
                .header(AUTHORIZATION, format!("Bearer {secret_str}"))
                .send()
                .await
        }
        "openrouter" => {
            // Validate OpenRouter keys against `/api/v1/key` (unlike public `/models`, `/key` requires valid Bearer auth).
            client
                .get(format!("{}/key", runtime.base_url))
                .header(AUTHORIZATION, format!("Bearer {secret_str}"))
                .header("HTTP-Referer", "https://github.com/fungland/film-perfs")
                .header("X-Title", "Perfs")
                .send()
                .await
        }
        "custom" => {
            let mut req = client.get(format!("{}/models", runtime.base_url));
            if let Some(ref key) = runtime.secret {
                req = req.header(AUTHORIZATION, format!("Bearer {key}"));
            }
            req.send().await
        }
        _ => unreachable!(),
    };

    match resp {
        Ok(r) => {
            let status = r.status().as_u16();
            if r.status().is_success() {
                return Ok(ApiKeyTestResult {
                    ok: true,
                    status_code: status,
                    message: "Connected".to_string(),
                });
            }
            let body = r.text().await.unwrap_or_default();
            let err_msg = map_http_status_error(status, &body, secret_str);
            Ok(ApiKeyTestResult {
                ok: false,
                status_code: status,
                message: err_msg,
            })
        }
        Err(err) if err.is_timeout() => Ok(ApiKeyTestResult {
            ok: false,
            status_code: 0,
            message: "AI_TIMEOUT: Request timed out.".to_string(),
        }),
        Err(err) => Ok(ApiKeyTestResult {
            ok: false,
            status_code: 0,
            message: format!(
                "AI_NETWORK_ERROR: Network error ({})",
                redact_secret_if_present(&err.to_string(), secret_str)
            ),
        }),
    }
}

fn redact_secret_if_present(msg: &str, secret: &str) -> String {
    if secret.is_empty() {
        msg.to_string()
    } else {
        msg.replace(secret, "[REDACTED]")
    }
}

/// Loads `path` read-only, resizes in memory to max `1280px` long edge, extracts optional
/// offline OCR hints, detects & blurs faces (when supported and enabled), and encodes a
/// clean metadata-free JPEG preview buffer without ever touching disk files.
pub fn prepare_location_lookup_image_blocking(
    path_str: &str,
    redact_faces: bool,
) -> Result<RedactedPreview, String> {
    let path = Path::new(path_str);
    if !path.exists() {
        return Err("Source scan file does not exist.".to_string());
    }

    let img = image::open(path).map_err(|e| format!("Failed to decode image: {e}"))?;
    let (orig_w, orig_h) = img.dimensions();
    if orig_w == 0 || orig_h == 0 {
        return Err("Image has invalid dimensions.".to_string());
    }

    let long_edge = orig_w.max(orig_h);
    let mut working_rgb: RgbImage = if long_edge > 1280 {
        let scale = 1280.0 / (long_edge as f32);
        let new_w = ((orig_w as f32) * scale).round().max(1.0) as u32;
        let new_h = ((orig_h as f32) * scale).round().max(1.0) as u32;
        img.resize_exact(new_w, new_h, FilterType::Triangle).to_rgb8()
    } else {
        img.to_rgb8()
    };

    let (w, h) = working_rgb.dimensions();

    // Extract offline street-sign/shop OCR hints before redaction blurs any nearby faces.
    let ocr_hints = crate::date_imprint::extract_local_text_hints(&working_rgb);

    let (faces_redacted_count, face_detection_available, face_detection_ran, face_detection_note) =
        if redact_faces {
            redact_faces_in_memory(&mut working_rgb)
        } else {
            (
                0,
                is_local_face_detection_supported(),
                false,
                Some("DISABLED_BY_USER".to_string()),
            )
        };

    // Re-encode strictly from raw RGB buffer with JpegEncoder — strips all EXIF, GPS, filenames, and maker notes.
    let mut jpeg_bytes: Vec<u8> = Vec::new();
    let encoder = JpegEncoder::new_with_quality(&mut jpeg_bytes, 82);
    encoder
        .write_image(
            working_rgb.as_raw(),
            w,
            h,
            image::ExtendedColorType::Rgb8,
        )
        .map_err(|e| format!("Failed to encode temporary JPEG preview: {e}"))?;

    let image_base64 = BASE64_STANDARD.encode(&jpeg_bytes);
    let data_url = format!("data:image/jpeg;base64,{image_base64}");

    Ok(RedactedPreview {
        data_url,
        image_base64,
        width: w,
        height: h,
        byte_size: jpeg_bytes.len(),
        faces_redacted_count,
        face_detection_available,
        face_detection_ran,
        face_detection_note,
        ocr_hints,
    })
}

fn is_local_face_detection_supported() -> bool {
    cfg!(target_os = "macos")
}

#[cfg(target_os = "macos")]
fn redact_faces_in_memory(rgb: &mut RgbImage) -> (usize, bool, bool, Option<String>) {
    use objc2::rc::autoreleasepool;
    use objc2::AnyThread;
    use objc2_foundation::{NSArray, NSData, NSDictionary};
    use objc2_vision::{VNDetectFaceRectanglesRequest, VNImageRequestHandler, VNRequest};
    use std::io::Cursor;

    let mut png_bytes: Vec<u8> = Vec::new();
    if image::DynamicImage::ImageRgb8(rgb.clone())
        .write_to(&mut Cursor::new(&mut png_bytes), image::ImageFormat::Png)
        .is_err()
    {
        return (
            0,
            true,
            false,
            Some("FACE_DETECTION_ENCODE_ERROR".to_string()),
        );
    }

    let (img_w, img_h) = rgb.dimensions();
    let boxes_res: Result<Vec<(u32, u32, u32, u32)>, String> = autoreleasepool(|_| unsafe {
        let ns_data = NSData::with_bytes(&png_bytes);
        let options = NSDictionary::new();
        let handler = VNImageRequestHandler::initWithData_options(
            VNImageRequestHandler::alloc(),
            &ns_data,
            &options,
        );

        let face_request =
            VNDetectFaceRectanglesRequest::init(VNDetectFaceRectanglesRequest::alloc());
        let base_request: &VNRequest = face_request.as_ref();
        let requests = NSArray::from_slice(&[base_request]);
        if let Err(err) = handler.performRequests_error(&requests) {
            return Err(format!("Vision face detection failed: {err:?}"));
        }

        let mut pixel_boxes = Vec::new();
        if let Some(observations) = face_request.results() {
            for obs in observations.iter() {
                let bbox = obs.boundingBox();
                let bw = (bbox.size.width as f64) * (img_w as f64);
                let bh = (bbox.size.height as f64) * (img_h as f64);
                let bx = (bbox.origin.x as f64) * (img_w as f64);
                // Vision normalized origin is bottom-left; convert to top-left pixel space.
                let by = (1.0 - (bbox.origin.y as f64) - (bbox.size.height as f64)) * (img_h as f64);

                // Expand by 28% on each dimension for hair/jaw/side-profile coverage.
                let pad_x = bw * 0.28;
                let pad_y = bh * 0.28;

                let x0 = (bx - pad_x).floor().max(0.0) as u32;
                let y0 = (by - pad_y).floor().max(0.0) as u32;
                let x1 = (bx + bw + pad_x).ceil().min(img_w as f64) as u32;
                let y1 = (by + bh + pad_y).ceil().min(img_h as f64) as u32;

                let rw = x1.saturating_sub(x0);
                let rh = y1.saturating_sub(y0);
                if rw >= 4 && rh >= 4 {
                    pixel_boxes.push((x0, y0, rw, rh));
                }
            }
        }
        Ok(pixel_boxes)
    });

    match boxes_res {
        Ok(boxes) => {
            for (x, y, w, h) in &boxes {
                apply_mosaic_blur_patch(rgb, *x, *y, *w, *h);
            }
            (boxes.len(), true, true, None)
        }
        Err(_) => (0, true, false, Some("FACE_DETECTION_ERROR".to_string())),
    }
}

#[cfg(not(target_os = "macos"))]
fn redact_faces_in_memory(_rgb: &mut RgbImage) -> (usize, bool, bool, Option<String>) {
    (0, false, false, Some("UNAVAILABLE_ON_OS".to_string()))
}

fn apply_mosaic_blur_patch(rgb: &mut RgbImage, x0: u32, y0: u32, rw: u32, rh: u32) {
    let sub = image::imageops::crop_imm(rgb, x0, y0, rw, rh).to_image();
    let cell = (rw.min(rh) / 10).max(6);
    let small_w = (rw / cell).max(4);
    let small_h = (rh / cell).max(4);

    let down = image::imageops::resize(&sub, small_w, small_h, FilterType::Triangle);
    let mosaic = image::imageops::resize(&down, rw, rh, FilterType::Nearest);
    let blurred = image::imageops::blur(&mosaic, 2.8);

    for py in 0..rh {
        for px in 0..rw {
            let p = *blurred.get_pixel(px, py);
            rgb.put_pixel(x0 + px, y0 + py, p);
        }
    }
}

fn build_geolocation_prompt(ocr_hints: &[String]) -> String {
    let mut prompt = String::from(
        "You are an expert visual geolocation analyst specializing in street-level film photography.\n\
         Analyze this photograph carefully using architectural clues, street/shop signage, transit stops, \
         road markings, utility/lamp post numbers, vegetation, and sunlight/shadow angles to estimate \
         the most likely shooting location and camera compass heading.\n\n\
         Return ONLY a single strict JSON object with these exact keys:\n\
         {\n\
           \"location_name\": \"Specific landmark, intersection, neighborhood, or street name\",\n\
           \"region\": \"City, Region/Country\",\n\
           \"latitude\": <number between -90 and 90>,\n\
           \"longitude\": <number between -180 and 180>,\n\
           \"heading_deg\": <number 0..360 (0=N, 90=E, 180=S, 270=W) or null if direction cannot be inferred>,\n\
           \"confidence\": \"high\" | \"medium\" | \"low\",\n\
           \"reason\": \"Brief factual explanation citing visible landmarks, signs, or lamp post IDs\"\n\
         }\n\n\
         Rules:\n\
         - Never fabricate fake street names or lamp post IDs.\n\
         - Use \"low\" confidence if clues only narrow down a broad city or district.\n\
         - Set \"heading_deg\" to null unless camera orientation is reasonably clear.",
    );

    let clean_hints: Vec<String> = ocr_hints
        .iter()
        .map(|s| s.trim())
        .filter(|s| !s.is_empty())
        .take(12)
        .map(|s| s.chars().take(80).collect())
        .collect();

    if !clean_hints.is_empty() {
        prompt.push_str("\n\nLocally detected OCR text fragments from the scene (may contain minor OCR noise):\n- ");
        prompt.push_str(&clean_hints.join("\n- "));
    }

    prompt
}

fn strip_markdown_json_fences(raw: &str) -> &str {
    let trimmed = raw.trim();
    if let Some(after_open) = trimmed.strip_prefix("```") {
        let after_lang = after_open
            .find('\n')
            .map(|idx| &after_open[idx + 1..])
            .unwrap_or(after_open);
        if let Some(before_close) = after_lang.rfind("```") {
            return after_lang[..before_close].trim();
        }
        return after_lang.trim();
    }
    trimmed
}

#[derive(Debug, Deserialize)]
struct RawAiLocationPayload {
    location_name: Option<String>,
    region: Option<String>,
    latitude: Option<f64>,
    longitude: Option<f64>,
    heading_deg: Option<f64>,
    confidence: Option<String>,
    reason: Option<String>,
}

pub fn parse_and_validate_ai_location_json(raw_text: &str) -> Result<AiLocationResult, String> {
    let cleaned = strip_markdown_json_fences(raw_text);
    let parsed: RawAiLocationPayload = serde_json::from_str(cleaned).or_else(|first_err| {
        if let (Some(start), Some(end)) = (cleaned.find('{'), cleaned.rfind('}')) {
            if start < end {
                return serde_json::from_str::<RawAiLocationPayload>(&cleaned[start..=end]);
            }
        }
        Err(first_err)
    }).map_err(|e| format!("AI_PARSE_ERROR: Provider returned invalid JSON ({e})"))?;

    let latitude = parsed
        .latitude
        .ok_or_else(|| "AI_PARSE_ERROR: Missing latitude in AI response.".to_string())?;
    let longitude = parsed
        .longitude
        .ok_or_else(|| "AI_PARSE_ERROR: Missing longitude in AI response.".to_string())?;

    if !latitude.is_finite() || !(-90.0..=90.0).contains(&latitude) {
        return Err(format!(
            "AI_PARSE_ERROR: Latitude out of valid range [-90, 90]: {latitude}"
        ));
    }
    if !longitude.is_finite() || !(-180.0..=180.0).contains(&longitude) {
        return Err(format!(
            "AI_PARSE_ERROR: Longitude out of valid range [-180, 180]: {longitude}"
        ));
    }

    let heading_deg = match parsed.heading_deg {
        Some(h) => {
            if !h.is_finite() || !(0.0..=360.0).contains(&h) {
                return Err(format!(
                    "AI_PARSE_ERROR: Heading out of valid range [0, 360]: {h}"
                ));
            }
            let normalized = if (h - 360.0).abs() < 1e-6 { 0.0 } else { h };
            Some((normalized * 10.0).round() / 10.0)
        }
        None => None,
    };

    let confidence = match parsed
        .confidence
        .as_deref()
        .unwrap_or("low")
        .trim()
        .to_ascii_lowercase()
        .as_str()
    {
        "high" => "high".to_string(),
        "medium" => "medium".to_string(),
        _ => "low".to_string(),
    };

    let location_name = parsed
        .location_name
        .unwrap_or_default()
        .trim()
        .to_string();
    let region = parsed.region.unwrap_or_default().trim().to_string();
    let reason = parsed.reason.unwrap_or_default().trim().to_string();

    if location_name.is_empty() && region.is_empty() {
        return Err("AI_PARSE_ERROR: Missing location description in AI response.".to_string());
    }

    Ok(AiLocationResult {
        location_name: if location_name.is_empty() {
            region.clone()
        } else {
            location_name
        },
        region,
        latitude,
        longitude,
        heading_deg,
        confidence,
        reason,
    })
}

pub async fn lookup_location_by_ai_async(
    image_base64: &str,
    provider: &str,
    model: Option<&str>,
    base_url: Option<&str>,
    vertex_project_id: Option<&str>,
    vertex_location: Option<&str>,
    ocr_hints: Option<Vec<String>>,
) -> Result<AiLocationResult, String> {
    let trimmed_b64 = image_base64.trim();
    if trimmed_b64.is_empty() {
        return Err("Preview image payload is empty.".to_string());
    }

    let runtime =
        resolve_provider_runtime(provider, base_url, vertex_project_id, vertex_location)?;
    let chosen_model = model
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or(runtime.default_model);

    if runtime.canonical == "custom" && chosen_model.is_empty() {
        return Err("AI_INVALID_CONFIG: Model name is required for custom endpoints.".to_string());
    }

    let secret_str = runtime.secret.as_deref().unwrap_or("");
    let prompt = build_geolocation_prompt(&ocr_hints.unwrap_or_default());

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(AI_LOOKUP_TIMEOUT_SECS))
        .build()
        .map_err(|e| format!("AI_NETWORK_ERROR: Failed to initialize HTTP client: {e}"))?;

    let raw_model_text = match runtime.canonical {
        "gemini" | "vertex_api_key" | "vertex_project" => {
            let (endpoint, auth_header, auth_value) = if runtime.canonical == "gemini" {
                (
                    format!(
                        "{}/models/{chosen_model}:generateContent",
                        runtime.base_url
                    ),
                    "x-goog-api-key",
                    secret_str.to_string(),
                )
            } else {
                build_vertex_model_endpoint(&runtime, chosen_model, "generateContent")?
            };

            let body = json!({
                "contents": [{
                    "role": "user",
                    "parts": [
                        { "text": prompt },
                        {
                            "inlineData": {
                                "mimeType": "image/jpeg",
                                "data": trimmed_b64
                            }
                        }
                    ]
                }],
                "generationConfig": {
                    "temperature": 0.2,
                    "responseMimeType": "application/json",
                    "responseSchema": {
                        "type": "OBJECT",
                        "properties": {
                            "location_name": { "type": "STRING" },
                            "region": { "type": "STRING" },
                            "latitude": { "type": "NUMBER" },
                            "longitude": { "type": "NUMBER" },
                            "heading_deg": { "type": "NUMBER", "nullable": true },
                            "confidence": { "type": "STRING", "enum": ["high", "medium", "low"] },
                            "reason": { "type": "STRING" }
                        },
                        "required": ["location_name", "region", "latitude", "longitude", "confidence", "reason"]
                    }
                }
            });

            let resp = client
                .post(&endpoint)
                .header(auth_header, auth_value)
                .header(CONTENT_TYPE, "application/json")
                .json(&body)
                .send()
                .await
                .map_err(|e| map_reqwest_error(e, secret_str))?;

            let status = resp.status();
            let resp_text = resp
                .text()
                .await
                .map_err(|e| format!("AI_NETWORK_ERROR: Failed to read response body: {e}"))?;

            if !status.is_success() {
                return Err(map_http_status_error(status.as_u16(), &resp_text, secret_str));
            }

            let val: Value = serde_json::from_str(&resp_text)
                .map_err(|e| format!("AI_PARSE_ERROR: Invalid Gemini envelope: {e}"))?;

            val.pointer("/candidates/0/content/parts/0/text")
                .and_then(|v| v.as_str())
                .map(ToString::to_string)
                .ok_or_else(|| {
                    "AI_PARSE_ERROR: Gemini returned no candidate text for this image.".to_string()
                })?
        }
        "openai" | "openrouter" | "custom" => {
            let endpoint = format!("{}/chat/completions", runtime.base_url);

            call_openai_compatible_vision(
                &client,
                runtime.canonical,
                &endpoint,
                chosen_model,
                runtime.secret.as_deref(),
                &prompt,
                trimmed_b64,
            )
            .await?
        }
        _ => unreachable!(),
    };

    parse_and_validate_ai_location_json(&raw_model_text)
}

async fn call_openai_compatible_vision(
    client: &reqwest::Client,
    canonical_provider: &str,
    endpoint: &str,
    model: &str,
    secret: Option<&str>,
    prompt: &str,
    image_base64: &str,
) -> Result<String, String> {
    let secret_str = secret.unwrap_or("");
    let send_once = |with_response_format: bool| {
        let mut body = json!({
            "model": model,
            "temperature": 0.2,
            "messages": [
                {
                    "role": "user",
                    "content": [
                        { "type": "text", "text": prompt },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": format!("data:image/jpeg;base64,{image_base64}")
                            }
                        }
                    ]
                }
            ]
        });
        if with_response_format {
            body["response_format"] = json!({ "type": "json_object" });
        }

        let mut req = client
            .post(endpoint)
            .header(CONTENT_TYPE, "application/json")
            .json(&body);
        if let Some(key) = secret {
            req = req.header(AUTHORIZATION, format!("Bearer {key}"));
        }
        if canonical_provider == "openrouter" {
            req = req
                .header("HTTP-Referer", "https://github.com/fungland/film-perfs")
                .header("X-Title", "Perfs");
        }
        req.send()
    };

    let resp = send_once(true)
        .await
        .map_err(|e| map_reqwest_error(e, secret_str))?;

    let mut status = resp.status();
    let mut resp_text = resp
        .text()
        .await
        .map_err(|e| format!("AI_NETWORK_ERROR: Failed to read response body: {e}"))?;

    // Some local OpenAI-compatible servers reject `response_format`; retry once without it.
    if canonical_provider == "custom"
        && status.as_u16() == 400
        && resp_text.to_ascii_lowercase().contains("response_format")
    {
        let retry_resp = send_once(false)
            .await
            .map_err(|e| map_reqwest_error(e, secret_str))?;
        status = retry_resp.status();
        resp_text = retry_resp
            .text()
            .await
            .map_err(|e| format!("AI_NETWORK_ERROR: Failed to read response body: {e}"))?;
    }

    if !status.is_success() {
        return Err(map_http_status_error(
            status.as_u16(),
            &resp_text,
            secret_str,
        ));
    }

    let val: Value = serde_json::from_str(&resp_text)
        .map_err(|e| format!("AI_PARSE_ERROR: Invalid OpenAI-compatible envelope: {e}"))?;

    val.pointer("/choices/0/message/content")
        .and_then(|v| v.as_str())
        .map(ToString::to_string)
        .ok_or_else(|| {
            "AI_PARSE_ERROR: Provider returned no message content for this image.".to_string()
        })
}

fn map_reqwest_error(err: reqwest::Error, secret: &str) -> String {
    if err.is_timeout() {
        format!("AI_TIMEOUT: Request timed out after {AI_LOOKUP_TIMEOUT_SECS}s.")
    } else {
        format!(
            "AI_NETWORK_ERROR: {}",
            redact_secret_if_present(&err.to_string(), secret)
        )
    }
}

fn parse_nominatim_search_response(body: &str) -> Result<Vec<GeocodingSearchResult>, String> {
    let val: Value = serde_json::from_str(body)
        .map_err(|e| format!("GEOCODE_ERROR: Failed to parse geocoding response: {e}"))?;
    let Some(items) = val.as_array() else {
        return Err("GEOCODE_ERROR: Unexpected geocoding response format.".to_string());
    };

    let mut out = Vec::with_capacity(items.len());
    for item in items {
        let lat = item
            .get("lat")
            .and_then(|v| {
                v.as_str()
                    .and_then(|s| s.trim().parse::<f64>().ok())
                    .or_else(|| v.as_f64())
            });
        let lon = item
            .get("lon")
            .and_then(|v| {
                v.as_str()
                    .and_then(|s| s.trim().parse::<f64>().ok())
                    .or_else(|| v.as_f64())
            });

        let (Some(latitude), Some(longitude)) = (lat, lon) else {
            continue;
        };
        if !latitude.is_finite()
            || !longitude.is_finite()
            || !(-90.0..=90.0).contains(&latitude)
            || !(-180.0..=180.0).contains(&longitude)
        {
            continue;
        }

        let display_name = item
            .get("display_name")
            .and_then(|v| v.as_str())
            .map(str::trim)
            .unwrap_or("")
            .to_string();
        if display_name.is_empty() {
            continue;
        }

        let explicit_name = item
            .get("name")
            .and_then(|v| v.as_str())
            .map(str::trim)
            .unwrap_or("");
        let parts: Vec<&str> = display_name
            .split(',')
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .collect();
        let short_name = if !explicit_name.is_empty() {
            explicit_name.to_string()
        } else {
            parts.first().copied().unwrap_or(&display_name).to_string()
        };

        let mut region_parts: Vec<String> = Vec::new();
        if let Some(addr) = item.get("address").and_then(|v| v.as_object()) {
            let locality = ["city", "town", "village", "municipality", "county"]
                .iter()
                .find_map(|k| {
                    addr.get(*k)
                        .and_then(|v| v.as_str())
                        .map(str::trim)
                        .filter(|s| !s.is_empty())
                });
            let state = addr
                .get("state")
                .and_then(|v| v.as_str())
                .map(str::trim)
                .filter(|s| !s.is_empty());
            let country = addr
                .get("country")
                .and_then(|v| v.as_str())
                .map(str::trim)
                .filter(|s| !s.is_empty());

            for candidate in [locality, state, country].into_iter().flatten() {
                if candidate != short_name && !region_parts.iter().any(|p| p == candidate) {
                    region_parts.push(candidate.to_string());
                }
            }
        }
        if region_parts.is_empty() && parts.len() > 1 {
            region_parts = parts
                .iter()
                .skip(1)
                .take(3)
                .map(|s| (*s).to_string())
                .collect();
        }

        out.push(GeocodingSearchResult {
            display_name,
            short_name,
            region: region_parts.join(", "),
            latitude: (latitude * 1_000_000.0).round() / 1_000_000.0,
            longitude: (longitude * 1_000_000.0).round() / 1_000_000.0,
        });
    }

    Ok(out)
}

pub async fn search_location_places_async(
    query: &str,
    accept_language: Option<&str>,
) -> Result<Vec<GeocodingSearchResult>, String> {
    let trimmed = query.trim();
    if trimmed.is_empty() {
        return Ok(Vec::new());
    }

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(10))
        .build()
        .map_err(|e| format!("GEOCODE_ERROR: Failed to initialize HTTP client: {e}"))?;

    let mut req = client
        .get("https://nominatim.openstreetmap.org/search")
        .query(&[
            ("q", trimmed),
            ("format", "jsonv2"),
            ("limit", "6"),
            ("addressdetails", "1"),
        ])
        .header(
            reqwest::header::USER_AGENT,
            format!(
                "Perfs/{} (+https://github.com/fungland/film-perfs)",
                env!("PERFS_VERSION")
            ),
        );

    if let Some(lang) = accept_language.map(str::trim).filter(|s| !s.is_empty()) {
        req = req.header(reqwest::header::ACCEPT_LANGUAGE, lang);
    }

    let resp = req.send().await.map_err(|err| {
        if err.is_timeout() || err.is_connect() {
            format!("GEOCODE_OFFLINE: {err}")
        } else {
            format!("GEOCODE_ERROR: {err}")
        }
    })?;

    let status = resp.status();
    let body = resp
        .text()
        .await
        .map_err(|e| format!("GEOCODE_ERROR: Failed to read geocoding response: {e}"))?;

    if !status.is_success() {
        return Err(format!("GEOCODE_ERROR: HTTP {}", status.as_u16()));
    }

    parse_nominatim_search_response(&body)
}

fn extract_provider_error_detail(body: &str, secret: &str) -> Option<String> {
    let trimmed = body.trim();
    if trimmed.is_empty() {
        return None;
    }

    let raw_detail = if let Ok(v) = serde_json::from_str::<Value>(trimmed) {
        let msg = v
            .pointer("/error/message")
            .or_else(|| v.pointer("/message"))
            .and_then(|m| m.as_str())
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(ToString::to_string);

        let code = v
            .pointer("/error/code")
            .or_else(|| v.pointer("/code"))
            .and_then(|c| {
                c.as_str()
                    .map(ToString::to_string)
                    .or_else(|| c.as_i64().map(|n| n.to_string()))
            });

        match (msg, code) {
            (Some(m), Some(c)) if !m.contains(&c) => Some(format!("{m} [{c}]")),
            (Some(m), _) => Some(m),
            (None, Some(c)) => Some(c),
            (None, None) => None,
        }
    } else {
        Some(trimmed.chars().take(160).collect::<String>())
    };

    raw_detail.map(|d| {
        let safe = redact_secret_if_present(&d, secret);
        safe.chars().take(180).collect()
    })
}

fn map_http_status_error(status: u16, body: &str, secret: &str) -> String {
    let detail = extract_provider_error_detail(body, secret);

    if status == 401 || status == 403 {
        return match detail {
            Some(d) => format!("AI_KEY_INVALID: API key was rejected (HTTP {status}: {d})"),
            None => format!("AI_KEY_INVALID: API key was rejected by provider (HTTP {status})."),
        };
    }
    if status == 404 {
        return match detail {
            Some(d) => format!(
                "AI_MODEL_UNAVAILABLE: Model or regional endpoint not found (HTTP 404: {d})"
            ),
            None => "AI_MODEL_UNAVAILABLE: Model or regional endpoint not found (HTTP 404)."
                .to_string(),
        };
    }
    if status == 429 {
        return match detail {
            Some(d) => format!("AI_RATE_LIMITED: Rate limit or quota exceeded (HTTP 429: {d})"),
            None => "AI_RATE_LIMITED: API rate limit or quota exceeded (HTTP 429).".to_string(),
        };
    }
    match detail {
        Some(d) => format!("AI_NETWORK_ERROR: HTTP {status}: {d}"),
        None => format!("AI_NETWORK_ERROR: HTTP {status}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::exif_ops::read_exif_metadata;
    use image::Rgb;
    use little_exif::exif_tag::ExifTag;
    use little_exif::metadata::Metadata;
    use little_exif::rational::uR64;
    use std::fs;
    use tempfile::tempdir;

    #[test]
    fn test_mask_api_key_never_exposes_full_secret() {
        assert_eq!(mask_api_key("AIzaSyDemoSecret123456789xQ"), "AIza...9xQ");
        assert_eq!(mask_api_key("sk-short"), "••••".to_string().replace("••••", "sk...rt"));
        assert_eq!(mask_api_key("1234"), "••••");
    }

    #[test]
    fn test_parse_and_validate_ai_location_json_valid_and_nullable_heading() {
        let json_str = r#"```json
        {
          "location_name": "Des Voeux Road Central, Central",
          "region": "Hong Kong",
          "latitude": 22.2819,
          "longitude": 114.1585,
          "heading_deg": 315,
          "confidence": "HIGH",
          "reason": "Visible tramway tracks and Bank of China Tower silhouette."
        }
        ```"#;
        let parsed = parse_and_validate_ai_location_json(json_str).unwrap();
        assert_eq!(parsed.location_name, "Des Voeux Road Central, Central");
        assert_eq!(parsed.region, "Hong Kong");
        assert!((parsed.latitude - 22.2819).abs() < 1e-6);
        assert!((parsed.longitude - 114.1585).abs() < 1e-6);
        assert_eq!(parsed.heading_deg, Some(315.0));
        assert_eq!(parsed.confidence, "high");

        let nullable = r#"{
          "location_name": "Shinjuku Crossing",
          "region": "Tokyo, Japan",
          "latitude": 35.6915,
          "longitude": 139.7003,
          "heading_deg": null,
          "confidence": "medium",
          "reason": "Signage matches west exit."
        }"#;
        let parsed_null = parse_and_validate_ai_location_json(nullable).unwrap();
        assert_eq!(parsed_null.heading_deg, None);
        assert_eq!(parsed_null.confidence, "medium");
    }

    #[test]
    fn test_parse_and_validate_ai_location_json_rejects_out_of_range() {
        let bad_lat = r#"{
          "location_name": "Nowhere",
          "region": "Earth",
          "latitude": 91.5,
          "longitude": 114.0,
          "heading_deg": 90,
          "confidence": "low",
          "reason": "Test"
        }"#;
        assert!(parse_and_validate_ai_location_json(bad_lat)
            .unwrap_err()
            .contains("AI_PARSE_ERROR"));

        let bad_heading = r#"{
          "location_name": "Nowhere",
          "region": "Earth",
          "latitude": 22.0,
          "longitude": 114.0,
          "heading_deg": 405,
          "confidence": "low",
          "reason": "Test"
        }"#;
        assert!(parse_and_validate_ai_location_json(bad_heading)
            .unwrap_err()
            .contains("AI_PARSE_ERROR"));
    }

    #[test]
    fn test_prepare_location_lookup_image_resizes_strips_metadata_and_keeps_original_intact() {
        let dir = tempdir().unwrap();
        let src_path = dir.path().join("original_scan_2400x1600.jpg");
        let img = RgbImage::from_pixel(2400, 1600, Rgb([110, 130, 160]));
        img.save(&src_path).unwrap();

        // Seed sensitive EXIF + GPS metadata onto the original file
        let mut meta = Metadata::new();
        meta.set_tag(ExifTag::Make("Noritsu Lab".to_string()));
        meta.set_tag(ExifTag::Model("HS-1800".to_string()));
        meta.set_tag(ExifTag::GPSLatitudeRef("N".to_string()));
        meta.set_tag(ExifTag::GPSLatitude(vec![
            uR64 { nominator: 22, denominator: 1 },
            uR64 { nominator: 16, denominator: 1 },
            uR64 { nominator: 0, denominator: 1 },
        ]));
        meta.write_to_file(&src_path).unwrap();

        let original_bytes = fs::read(&src_path).unwrap();
        assert!(read_exif_metadata(&src_path).has_gps);

        let preview =
            prepare_location_lookup_image_blocking(&src_path.to_string_lossy(), false).unwrap();
        assert_eq!(preview.width, 1280);
        assert_eq!(preview.height, 853);
        assert!(preview.data_url.starts_with("data:image/jpeg;base64,"));

        // Verify original file bytes and EXIF are 100% unchanged
        assert_eq!(fs::read(&src_path).unwrap(), original_bytes);
        assert!(read_exif_metadata(&src_path).has_gps);

        // Verify encoded temporary preview JPEG has ZERO EXIF/GPS metadata
        let preview_bytes = BASE64_STANDARD.decode(&preview.image_base64).unwrap();
        let preview_file = dir.path().join("decoded_preview.jpg");
        fs::write(&preview_file, &preview_bytes).unwrap();
        let preview_exif = read_exif_metadata(&preview_file);
        assert!(!preview_exif.has_gps);
        assert_eq!(preview_exif.make, None);
        assert_eq!(preview_exif.model, None);
    }

    #[test]
    fn test_normalize_provider_and_base_url() {
        assert_eq!(
            normalize_provider("openrouter").unwrap(),
            ("openrouter", "openrouter_api_key", "google/gemini-2.5-flash")
        );
        assert_eq!(
            normalize_provider("custom").unwrap(),
            ("custom", "custom_api_key", "")
        );
        assert_eq!(
            normalize_custom_base_url(Some("http://localhost:11434/v1/")).unwrap(),
            "http://localhost:11434/v1"
        );
        assert_eq!(
            normalize_custom_base_url(Some("https://example.com/v1/chat/completions")).unwrap(),
            "https://example.com/v1"
        );
        assert!(normalize_custom_base_url(Some(""))
            .unwrap_err()
            .contains("AI_INVALID_CONFIG"));
        assert!(normalize_custom_base_url(Some("ftp://example.com/v1"))
            .unwrap_err()
            .contains("AI_INVALID_CONFIG"));
    }

    #[test]
    fn test_sanitize_api_key_and_openrouter_401_error_detail() {
        assert_eq!(
            sanitize_api_key("  \"Bearer sk-or-v1-abc123\n\"  "),
            "sk-or-v1-abc123"
        );
        assert_eq!(sanitize_api_key("bearer sk-proj-xyz"), "sk-proj-xyz");

        let secret = "sk-or-v1-secret-value";
        let body = r#"{"error":{"message":"User not found. Bad sk-or-v1-secret-value","code":401}}"#;
        let msg = map_http_status_error(401, body, secret);
        assert!(msg.starts_with("AI_KEY_INVALID:"));
        assert!(msg.contains("User not found."));
        assert!(msg.contains("[REDACTED]"));
        assert!(!msg.contains(secret));
    }

    #[test]
    fn test_vertex_endpoint_builder_and_404_error_detail() {
        assert_eq!(
            normalize_provider("vertex_api_key").unwrap(),
            ("vertex_api_key", "vertex_api_key", "gemini-2.5-flash")
        );
        assert_eq!(
            normalize_provider("vertex_project").unwrap(),
            ("vertex_project", "vertex_access_token", "gemini-2.5-flash")
        );

        let rt_key = ProviderRuntimeConfig {
            canonical: "vertex_api_key",
            base_url: "https://aiplatform.googleapis.com/v1".to_string(),
            default_model: "gemini-2.5-flash",
            secret: Some("vkey-demo".to_string()),
            vertex_project_id: None,
            vertex_location: None,
        };
        let (url_k, hdr_k, val_k) =
            build_vertex_model_endpoint(&rt_key, "gemini-2.5-flash", "generateContent").unwrap();
        assert_eq!(
            url_k,
            "https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent"
        );
        assert_eq!(hdr_k, "x-goog-api-key");
        assert_eq!(val_k, "vkey-demo");

        let rt_proj = ProviderRuntimeConfig {
            canonical: "vertex_project",
            base_url: "https://us-central1-aiplatform.googleapis.com/v1".to_string(),
            default_model: "gemini-2.5-flash",
            secret: Some("ya29.tok".to_string()),
            vertex_project_id: Some("my-proj".to_string()),
            vertex_location: Some("us-central1".to_string()),
        };
        let (url_p, hdr_p, val_p) =
            build_vertex_model_endpoint(&rt_proj, "gemini-2.5-flash", "countTokens").unwrap();
        assert_eq!(
            url_p,
            "https://us-central1-aiplatform.googleapis.com/v1/projects/my-proj/locations/us-central1/publishers/google/models/gemini-2.5-flash:countTokens"
        );
        assert_eq!(hdr_p, "authorization");
        assert_eq!(val_p, "Bearer ya29.tok");

        assert!(normalize_vertex_project_id(Some(""))
            .unwrap_err()
            .contains("AI_INVALID_CONFIG"));
        assert!(normalize_vertex_location(Some("us central!"))
            .unwrap_err()
            .contains("AI_INVALID_CONFIG"));
        assert_eq!(normalize_vertex_location(Some("Global")).unwrap(), "global");

        let err404 = map_http_status_error(
            404,
            r#"{"error":{"message":"Publisher model not found in region","code":404}}"#,
            "secret",
        );
        assert!(err404.starts_with("AI_MODEL_UNAVAILABLE:"));
        assert!(err404.contains("Publisher model not found in region"));
    }

    #[test]
    fn test_parse_nominatim_search_response() {
        let sample = r#"[
            {
                "name": "Star Ferry Pier",
                "display_name": "Star Ferry Pier, Salisbury Road, Tsim Sha Tsui, Kowloon, Hong Kong",
                "lat": "22.2937012",
                "lon": "114.1686944",
                "address": {
                    "city": "Kowloon",
                    "country": "Hong Kong"
                }
            },
            {
                "name": "",
                "display_name": "Shibuya Crossing, Shibuya, Tokyo, Japan",
                "lat": "35.6594945",
                "lon": "139.7005536",
                "address": {
                    "city": "Shibuya",
                    "state": "Tokyo",
                    "country": "Japan"
                }
            },
            {
                "name": "Invalid Out of Bounds",
                "display_name": "Nowhere, Earth",
                "lat": "999.0",
                "lon": "10.0"
            }
        ]"#;

        let parsed = parse_nominatim_search_response(sample).unwrap();
        assert_eq!(parsed.len(), 2);

        assert_eq!(parsed[0].short_name, "Star Ferry Pier");
        assert_eq!(parsed[0].region, "Kowloon, Hong Kong");
        assert!((parsed[0].latitude - 22.293701).abs() < 1e-6);
        assert!((parsed[0].longitude - 114.168694).abs() < 1e-6);

        assert_eq!(parsed[1].short_name, "Shibuya Crossing");
        assert_eq!(parsed[1].region, "Shibuya, Tokyo, Japan");
        assert!((parsed[1].latitude - 35.659495).abs() < 1e-6);
        assert!((parsed[1].longitude - 139.700554).abs() < 1e-6);
    }

    #[test]
    fn test_carto_keyring_account_and_tile_url() {
        assert_eq!(resolve_keyring_account("carto").unwrap(), "carto_api_key");
        assert_eq!(
            resolve_keyring_account("carto-basemaps").unwrap(),
            "carto_api_key"
        );
        // `carto` must NOT be accepted as an AI vision provider
        assert!(normalize_provider("carto").is_err());

        assert_eq!(
            build_carto_tile_url("carto_voyager", 14, 13456, 7124, false).unwrap(),
            "https://basemaps.cartocdn.com/rastertiles/voyager/14/13456/7124.png"
        );
        assert_eq!(
            build_carto_tile_url("carto_positron", 15, 1, 2, true).unwrap(),
            "https://basemaps.cartocdn.com/light_all/15/1/2@2x.png"
        );
        assert!(build_carto_tile_url("unknown_style", 10, 0, 0, false).is_err());
        assert!(build_carto_tile_url("carto_voyager", 25, 0, 0, false).is_err());
    }
}
