use crate::exif_ops::{
    compose_final_description, float_to_ur64, parse_exposure_time_to_ur64, parse_flexible_datetime,
};
use crate::models::{ExportPreferences, FrameGpsOverride, RollExifConfig};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

pub const TARGET_FOLDER: &str = "folder";
pub const TARGET_LIGHTROOM_CLASSIC: &str = "lightroom_classic";
pub const TARGET_LIGHTROOM: &str = "lightroom";
pub const TARGET_DARKTABLE: &str = "darktable";

const MAX_CLI_FILE_ARGS: usize = 40;
const MAX_CLI_TOTAL_CHARS: usize = 6000;

struct ExportTargetSpec {
    id: &'static str,
    label: &'static str,
    supports_xmp: bool,
}

const EXPORT_TARGET_REGISTRY: &[ExportTargetSpec] = &[
    ExportTargetSpec {
        id: TARGET_FOLDER,
        label: "Save to Folder",
        supports_xmp: false,
    },
    ExportTargetSpec {
        id: TARGET_LIGHTROOM_CLASSIC,
        label: "Adobe Lightroom Classic",
        supports_xmp: true,
    },
    ExportTargetSpec {
        id: TARGET_LIGHTROOM,
        label: "Adobe Lightroom",
        supports_xmp: false,
    },
    ExportTargetSpec {
        id: TARGET_DARKTABLE,
        label: "Darktable",
        supports_xmp: true,
    },
];

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ExportTargetStatus {
    pub id: String,
    pub label: String,
    pub detected: bool,
    pub resolved_path: Option<String>,
    pub is_custom_path: bool,
    pub supports_xmp: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct ExportMetadata {
    pub make: Option<String>,
    pub model: Option<String>,
    pub lens_make: Option<String>,
    pub lens_model: Option<String>,
    pub focal_length: Option<f64>,
    pub f_number: Option<f64>,
    pub exposure_time: Option<String>,
    pub iso: Option<u32>,
    pub date_time_original: Option<String>,
    pub create_date: Option<String>,
    pub description: Option<String>,
    pub film_stock: Option<String>,
    pub user_comment: Option<String>,
    pub gps_latitude: Option<f64>,
    pub gps_longitude: Option<f64>,
    pub gps_heading_deg: Option<f64>,
    pub location_name: Option<String>,
    #[serde(default)]
    pub orientation: Option<u16>,
}

fn find_target_spec(target_id: &str) -> Option<&'static ExportTargetSpec> {
    EXPORT_TARGET_REGISTRY
        .iter()
        .find(|spec| spec.id == target_id)
}

fn valid_custom_path(custom_paths: Option<&HashMap<String, String>>, target_id: &str) -> Option<String> {
    let raw = custom_paths?.get(target_id)?.trim();
    if raw.is_empty() {
        return None;
    }
    let path = Path::new(raw);
    if path.exists() {
        Some(raw.to_string())
    } else {
        None
    }
}

fn find_in_path_env(executable_names: &[&str]) -> Option<String> {
    let path_var = std::env::var_os("PATH")?;
    for dir in std::env::split_paths(&path_var) {
        for name in executable_names {
            let candidate = dir.join(name);
            if candidate.is_file() {
                return Some(candidate.to_string_lossy().to_string());
            }
        }
    }
    None
}

#[cfg(any(target_os = "macos", test))]
pub(crate) fn detect_macos_target_in_dirs(
    target_id: &str,
    app_dirs: &[PathBuf],
    cli_fallbacks: &[PathBuf],
) -> Option<String> {
    match target_id {
        TARGET_LIGHTROOM_CLASSIC => {
            for base in app_dirs {
                let direct = base.join("Adobe Lightroom Classic.app");
                if direct.exists() {
                    return Some(direct.to_string_lossy().to_string());
                }
                let nested = base
                    .join("Adobe Lightroom Classic")
                    .join("Adobe Lightroom Classic.app");
                if nested.exists() {
                    return Some(nested.to_string_lossy().to_string());
                }
                if let Ok(entries) = fs::read_dir(base) {
                    let mut matches: Vec<PathBuf> = Vec::new();
                    for entry in entries.flatten() {
                        let dir_path = entry.path();
                        let name = entry.file_name().to_string_lossy().to_ascii_lowercase();
                        if dir_path.is_dir() && name.starts_with("adobe lightroom classic") {
                            if name.ends_with(".app") {
                                matches.push(dir_path);
                            } else if let Ok(inner) = fs::read_dir(&dir_path) {
                                for sub in inner.flatten() {
                                    let sub_path = sub.path();
                                    let sub_name = sub.file_name().to_string_lossy().to_ascii_lowercase();
                                    if sub_path.is_dir() && sub_name.ends_with(".app") {
                                        matches.push(sub_path);
                                    }
                                }
                            }
                        }
                    }
                    matches.sort();
                    if let Some(found) = matches.into_iter().next() {
                        return Some(found.to_string_lossy().to_string());
                    }
                }
            }
            None
        }
        TARGET_LIGHTROOM => {
            for base in app_dirs {
                let direct_candidates = [
                    base.join("Adobe Lightroom.app"),
                    base.join("Adobe Lightroom CC.app"),
                    base.join("Adobe Lightroom").join("Adobe Lightroom.app"),
                    base.join("Adobe Lightroom CC").join("Adobe Lightroom CC.app"),
                ];
                for candidate in direct_candidates {
                    if candidate.exists() {
                        return Some(candidate.to_string_lossy().to_string());
                    }
                }
                if let Ok(entries) = fs::read_dir(base) {
                    let mut matches: Vec<PathBuf> = Vec::new();
                    for entry in entries.flatten() {
                        let dir_path = entry.path();
                        let name = entry.file_name().to_string_lossy().to_ascii_lowercase();
                        if !dir_path.is_dir()
                            || !name.starts_with("adobe lightroom")
                            || name.contains("classic")
                        {
                            continue;
                        }
                        if name.ends_with(".app") {
                            matches.push(dir_path);
                        } else if let Ok(inner) = fs::read_dir(&dir_path) {
                            for sub in inner.flatten() {
                                let sub_path = sub.path();
                                let sub_name = sub.file_name().to_string_lossy().to_ascii_lowercase();
                                if sub_path.is_dir()
                                    && sub_name.ends_with(".app")
                                    && !sub_name.contains("classic")
                                {
                                    matches.push(sub_path);
                                }
                            }
                        }
                    }
                    matches.sort();
                    if let Some(found) = matches.into_iter().next() {
                        return Some(found.to_string_lossy().to_string());
                    }
                }
            }
            None
        }
        TARGET_DARKTABLE => {
            for base in app_dirs {
                for name in ["darktable.app", "Darktable.app"] {
                    let candidate = base.join(name);
                    if candidate.exists() {
                        return Some(candidate.to_string_lossy().to_string());
                    }
                }
            }
            for cli in cli_fallbacks {
                if cli.is_file() {
                    return Some(cli.to_string_lossy().to_string());
                }
            }
            None
        }
        _ => None,
    }
}

#[cfg(any(target_os = "windows", test))]
pub(crate) fn detect_windows_target_in_dirs(
    target_id: &str,
    program_roots: &[PathBuf],
) -> Option<String> {
    match target_id {
        TARGET_LIGHTROOM_CLASSIC => {
            for root in program_roots {
                let adobe_dir = root.join("Adobe");
                let direct_candidates = [
                    adobe_dir
                        .join("Adobe Lightroom Classic")
                        .join("Lightroom.exe"),
                    adobe_dir
                        .join("Adobe Lightroom Classic CC")
                        .join("Lightroom.exe"),
                ];
                for candidate in direct_candidates {
                    if candidate.is_file() {
                        return Some(candidate.to_string_lossy().to_string());
                    }
                }
                if let Ok(entries) = fs::read_dir(&adobe_dir) {
                    let mut matches: Vec<PathBuf> = Vec::new();
                    for entry in entries.flatten() {
                        let sub_dir = entry.path();
                        let name = entry.file_name().to_string_lossy().to_ascii_lowercase();
                        if sub_dir.is_dir() && name.starts_with("adobe lightroom classic") {
                            for exe_name in ["Lightroom.exe", "lightroom.exe"] {
                                let exe = sub_dir.join(exe_name);
                                if exe.is_file() {
                                    matches.push(exe);
                                    break;
                                }
                            }
                        }
                    }
                    matches.sort();
                    if let Some(found) = matches.into_iter().next() {
                        return Some(found.to_string_lossy().to_string());
                    }
                }
            }
            None
        }
        TARGET_LIGHTROOM => {
            for root in program_roots {
                let adobe_dir = root.join("Adobe");
                let direct_candidates = [
                    adobe_dir.join("Adobe Lightroom CC").join("lightroom.exe"),
                    adobe_dir.join("Adobe Lightroom CC").join("Lightroom.exe"),
                    adobe_dir.join("Adobe Lightroom").join("lightroom.exe"),
                    adobe_dir.join("Adobe Lightroom").join("Lightroom.exe"),
                ];
                for candidate in direct_candidates {
                    if candidate.is_file() {
                        return Some(candidate.to_string_lossy().to_string());
                    }
                }
                if let Ok(entries) = fs::read_dir(&adobe_dir) {
                    let mut matches: Vec<PathBuf> = Vec::new();
                    for entry in entries.flatten() {
                        let sub_dir = entry.path();
                        let name = entry.file_name().to_string_lossy().to_ascii_lowercase();
                        if !sub_dir.is_dir()
                            || !name.starts_with("adobe lightroom")
                            || name.contains("classic")
                        {
                            continue;
                        }
                        for exe_name in ["lightroom.exe", "Lightroom.exe"] {
                            let exe = sub_dir.join(exe_name);
                            if exe.is_file() {
                                matches.push(exe);
                                break;
                            }
                        }
                    }
                    matches.sort();
                    if let Some(found) = matches.into_iter().next() {
                        return Some(found.to_string_lossy().to_string());
                    }
                }
            }
            None
        }
        TARGET_DARKTABLE => {
            for root in program_roots {
                let candidate = root.join("darktable").join("bin").join("darktable.exe");
                if candidate.is_file() {
                    return Some(candidate.to_string_lossy().to_string());
                }
            }
            None
        }
        _ => None,
    }
}

#[cfg(any(target_os = "windows", test))]
pub(crate) fn parse_reg_query_value(output: &str, value_name: Option<&str>) -> Option<String> {
    for raw_line in output.lines() {
        let line = raw_line.trim();
        if line.is_empty() || !line.contains("REG_") {
            continue;
        }
        let matches_key = match value_name {
            Some(expected) => {
                let lower_line = line.to_ascii_lowercase();
                let lower_expected = expected.to_ascii_lowercase();
                lower_line.starts_with(&lower_expected)
                    && line
                        .as_bytes()
                        .get(expected.len())
                        .map(|b| b.is_ascii_whitespace())
                        .unwrap_or(false)
            }
            None => line.starts_with("(Default)") || line.starts_with("(default)"),
        };
        if !matches_key {
            continue;
        }
        for reg_type in ["REG_EXPAND_SZ", "REG_SZ"] {
            if let Some(idx) = line.find(reg_type) {
                let val = line[idx + reg_type.len()..]
                    .trim()
                    .trim_matches('"')
                    .trim();
                if !val.is_empty() {
                    return Some(val.to_string());
                }
            }
        }
    }
    None
}

#[cfg(target_os = "windows")]
fn query_windows_registry_value(key_path: &str, value_name: Option<&str>) -> Option<String> {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x08000000;

    let mut cmd = Command::new("reg");
    cmd.arg("query").arg(key_path);
    match value_name {
        Some(name) => {
            cmd.arg("/v").arg(name);
        }
        None => {
            cmd.arg("/ve");
        }
    }
    let output = cmd.creation_flags(CREATE_NO_WINDOW).output().ok()?;
    if !output.status.success() {
        return None;
    }
    let stdout = String::from_utf8_lossy(&output.stdout);
    parse_reg_query_value(&stdout, value_name)
}

#[cfg(target_os = "windows")]
fn detect_windows_registry_target(target_id: &str) -> Option<String> {
    match target_id {
        TARGET_LIGHTROOM_CLASSIC | TARGET_LIGHTROOM => {
            let keys = [
                r"HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\Lightroom.exe",
                r"HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\Lightroom.exe",
                r"HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\lightroom.exe",
                r"HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\lightroom.exe",
            ];
            for key in keys {
                if let Some(raw_path) = query_windows_registry_value(key, None) {
                    let is_classic = raw_path.to_ascii_lowercase().contains("classic");
                    let wanted_classic = target_id == TARGET_LIGHTROOM_CLASSIC;
                    if is_classic == wanted_classic && Path::new(&raw_path).is_file() {
                        return Some(raw_path);
                    }
                }
            }
            None
        }
        TARGET_DARKTABLE => {
            let app_path_keys = [
                r"HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\darktable.exe",
                r"HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\darktable.exe",
            ];
            for key in app_path_keys {
                if let Some(raw_path) = query_windows_registry_value(key, None) {
                    if Path::new(&raw_path).is_file() {
                        return Some(raw_path);
                    }
                }
            }
            let uninstall_keys = [
                r"HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\darktable",
                r"HKLM\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\darktable",
                r"HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\darktable",
            ];
            for key in uninstall_keys {
                if let Some(install_dir) =
                    query_windows_registry_value(key, Some("InstallLocation"))
                {
                    let exe = PathBuf::from(&install_dir)
                        .join("bin")
                        .join("darktable.exe");
                    if exe.is_file() {
                        return Some(exe.to_string_lossy().to_string());
                    }
                }
            }
            None
        }
        _ => None,
    }
}

fn auto_detect_target_path(target_id: &str) -> Option<String> {
    #[cfg(target_os = "macos")]
    {
        let mut app_dirs = vec![
            PathBuf::from("/Applications"),
            PathBuf::from("/System/Applications"),
        ];
        if let Some(home) = std::env::var_os("HOME") {
            app_dirs.push(PathBuf::from(home).join("Applications"));
        }
        let cli_fallbacks = vec![
            PathBuf::from("/opt/homebrew/bin/darktable"),
            PathBuf::from("/usr/local/bin/darktable"),
        ];
        return detect_macos_target_in_dirs(target_id, &app_dirs, &cli_fallbacks).or_else(|| {
            if target_id == TARGET_DARKTABLE {
                find_in_path_env(&["darktable"])
            } else {
                None
            }
        });
    }

    #[cfg(target_os = "windows")]
    {
        let mut roots = Vec::new();
        if let Some(pf) = std::env::var_os("ProgramFiles") {
            roots.push(PathBuf::from(pf));
        } else {
            roots.push(PathBuf::from(r"C:\Program Files"));
        }
        if let Some(pf86) = std::env::var_os("ProgramFiles(x86)") {
            roots.push(PathBuf::from(pf86));
        } else {
            roots.push(PathBuf::from(r"C:\Program Files (x86)"));
        }
        if let Some(local_app_data) = std::env::var_os("LOCALAPPDATA") {
            roots.push(PathBuf::from(local_app_data).join("Programs"));
        }
        return detect_windows_target_in_dirs(target_id, &roots)
            .or_else(|| {
                if target_id == TARGET_DARKTABLE {
                    find_in_path_env(&["darktable.exe"])
                } else {
                    None
                }
            })
            .or_else(|| detect_windows_registry_target(target_id));
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        if target_id == TARGET_DARKTABLE {
            if let Some(found) = find_in_path_env(&["darktable"]) {
                return Some(found);
            }
            for candidate in ["/usr/bin/darktable", "/usr/local/bin/darktable"] {
                if Path::new(candidate).is_file() {
                    return Some(candidate.to_string());
                }
            }
        }
        None
    }
}

#[tauri::command]
pub fn detect_export_targets(
    custom_paths: Option<HashMap<String, String>>,
) -> Vec<ExportTargetStatus> {
    let custom_ref = custom_paths.as_ref();
    EXPORT_TARGET_REGISTRY
        .iter()
        .map(|spec| {
            if spec.id == TARGET_FOLDER {
                return ExportTargetStatus {
                    id: spec.id.to_string(),
                    label: spec.label.to_string(),
                    detected: true,
                    resolved_path: None,
                    is_custom_path: false,
                    supports_xmp: spec.supports_xmp,
                };
            }

            if let Some(custom) = valid_custom_path(custom_ref, spec.id) {
                return ExportTargetStatus {
                    id: spec.id.to_string(),
                    label: spec.label.to_string(),
                    detected: true,
                    resolved_path: Some(custom),
                    is_custom_path: true,
                    supports_xmp: spec.supports_xmp,
                };
            }

            let detected_path = auto_detect_target_path(spec.id);
            ExportTargetStatus {
                id: spec.id.to_string(),
                label: spec.label.to_string(),
                detected: detected_path.is_some(),
                resolved_path: detected_path,
                is_custom_path: false,
                supports_xmp: spec.supports_xmp,
            }
        })
        .collect()
}

pub fn xmp_sidecar_path(image_path: &Path) -> PathBuf {
    xmp_sidecar_path_for_target(image_path, None)
}

/// Resolves the XMP sidecar path using each target app's native naming convention:
/// - Darktable: `<filename>.<ext>.xmp` (e.g. `000005330001.jpg.xmp`)
/// - Lightroom Classic / default: `<stem>.xmp` (e.g. `000005330001.xmp`)
pub fn xmp_sidecar_path_for_target(image_path: &Path, target_id: Option<&str>) -> PathBuf {
    if target_id == Some(TARGET_DARKTABLE) {
        let mut os = image_path.as_os_str().to_os_string();
        os.push(".xmp");
        PathBuf::from(os)
    } else {
        image_path.with_extension("xmp")
    }
}

pub fn escape_xml(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for ch in input.chars() {
        let code = ch as u32;
        if code < 0x20 && !matches!(ch, '\t' | '\n' | '\r') {
            continue;
        }
        match ch {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&apos;"),
            _ => out.push(ch),
        }
    }
    out
}

pub fn format_xmp_datetime(raw: &str) -> Option<String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return None;
    }
    parse_flexible_datetime(trimmed)
        .ok()
        .map(|dt| dt.format("%Y-%m-%dT%H:%M:%S").to_string())
}

pub fn format_xmp_gps_coordinate(decimal_deg: f64, pos_hem: char, neg_hem: char) -> Option<String> {
    if !decimal_deg.is_finite() {
        return None;
    }
    let hem = if decimal_deg >= 0.0 { pos_hem } else { neg_hem };
    let abs_deg = decimal_deg.abs();
    let mut deg = abs_deg.floor() as u32;
    let mut mins_scaled = (((abs_deg - deg as f64) * 60.0) * 1_000_000.0).round() as u64;
    if mins_scaled >= 60_000_000 {
        mins_scaled = 0;
        deg = deg.saturating_add(1);
    }
    let whole_mins = mins_scaled / 1_000_000;
    let frac_mins = mins_scaled % 1_000_000;
    Some(format!("{deg},{whole_mins}.{frac_mins:06}{hem}"))
}

fn non_empty_trimmed(opt: &Option<String>) -> Option<&str> {
    opt.as_deref().map(str::trim).filter(|s| !s.is_empty())
}

fn resolve_xmp_description(metadata: &ExportMetadata) -> Option<String> {
    if let Some(desc) = non_empty_trimmed(&metadata.description) {
        return Some(desc.to_string());
    }
    let film = non_empty_trimmed(&metadata.film_stock).map(|s| {
        if s.to_ascii_lowercase().starts_with("film:") {
            s.to_string()
        } else {
            format!("Film: {s}")
        }
    });
    let note = non_empty_trimmed(&metadata.user_comment).map(|s| s.to_string());
    match (film, note) {
        (Some(f), Some(n)) => Some(format!("{f} — {n}")),
        (Some(f), None) => Some(f),
        (None, Some(n)) => Some(n),
        (None, None) => None,
    }
}

pub fn build_xmp_xml(metadata: &ExportMetadata) -> String {
    let mut lines: Vec<String> = Vec::new();
    lines.push("<?xpacket begin=\"\" id=\"W5M0MpCehiHzreSzNTczkc9d\"?>".to_string());
    lines.push("<x:xmpmeta xmlns:x=\"adobe:ns:meta/\" x:xmptk=\"Perfs\">".to_string());
    lines.push("  <rdf:RDF xmlns:rdf=\"http://www.w3.org/1999/02/22-rdf-syntax-ns#\">".to_string());
    lines.push(
        "    <rdf:Description rdf:about=\"\"".to_string(),
    );
    lines.push("      xmlns:dc=\"http://purl.org/dc/elements/1.1/\"".to_string());
    lines.push("      xmlns:xmp=\"http://ns.adobe.com/xap/1.0/\"".to_string());
    lines.push("      xmlns:tiff=\"http://ns.adobe.com/tiff/1.0/\"".to_string());
    lines.push("      xmlns:exif=\"http://ns.adobe.com/exif/1.0/\"".to_string());
    lines.push("      xmlns:exifEX=\"http://cipa.jp/exif/1.0/\"".to_string());
    lines.push("      xmlns:aux=\"http://ns.adobe.com/exif/1.0/aux/\">".to_string());
    lines.push("      <xmp:CreatorTool>Perfs</xmp:CreatorTool>".to_string());

    if let Some(make) = non_empty_trimmed(&metadata.make) {
        lines.push(format!("      <tiff:Make>{}</tiff:Make>", escape_xml(make)));
    }
    if let Some(model) = non_empty_trimmed(&metadata.model) {
        lines.push(format!("      <tiff:Model>{}</tiff:Model>", escape_xml(model)));
    }
    if let Some(orient) = metadata.orientation {
        if (1..=8).contains(&orient) {
            lines.push(format!("      <tiff:Orientation>{orient}</tiff:Orientation>"));
        }
    }

    let lens_make = non_empty_trimmed(&metadata.lens_make);
    let lens_model = non_empty_trimmed(&metadata.lens_model);
    if let Some(aux_lens) = lens_model.or(lens_make) {
        lines.push(format!(
            "      <aux:Lens>{}</aux:Lens>",
            escape_xml(aux_lens)
        ));
    }
    if let Some(lmk) = lens_make {
        lines.push(format!(
            "      <exifEX:LensMake>{}</exifEX:LensMake>",
            escape_xml(lmk)
        ));
    }
    if let Some(lmd) = lens_model {
        lines.push(format!(
            "      <exifEX:LensModel>{}</exifEX:LensModel>",
            escape_xml(lmd)
        ));
    }

    if let Some(fl) = metadata.focal_length {
        if let Ok(r) = float_to_ur64(fl) {
            lines.push(format!(
                "      <exif:FocalLength>{}/{}</exif:FocalLength>",
                r.nominator, r.denominator
            ));
        }
    }
    if let Some(fnum) = metadata.f_number {
        if let Ok(r) = float_to_ur64(fnum) {
            lines.push(format!(
                "      <exif:FNumber>{}/{}</exif:FNumber>",
                r.nominator, r.denominator
            ));
        }
    }
    if let Some(exp) = non_empty_trimmed(&metadata.exposure_time) {
        if let Ok(r) = parse_exposure_time_to_ur64(exp) {
            lines.push(format!(
                "      <exif:ExposureTime>{}/{}</exif:ExposureTime>",
                r.nominator, r.denominator
            ));
        }
    }
    if let Some(iso) = metadata.iso {
        if iso > 0 {
            lines.push("      <exif:ISOSpeedRatings>".to_string());
            lines.push("        <rdf:Seq>".to_string());
            lines.push(format!("          <rdf:li>{iso}</rdf:li>"));
            lines.push("        </rdf:Seq>".to_string());
            lines.push("      </exif:ISOSpeedRatings>".to_string());
        }
    }

    if let Some(dto_raw) = non_empty_trimmed(&metadata.date_time_original) {
        if let Some(iso_dt) = format_xmp_datetime(dto_raw) {
            lines.push(format!(
                "      <exif:DateTimeOriginal>{}</exif:DateTimeOriginal>",
                escape_xml(&iso_dt)
            ));
        }
    }
    let create_raw = non_empty_trimmed(&metadata.create_date)
        .or_else(|| non_empty_trimmed(&metadata.date_time_original));
    if let Some(cd_raw) = create_raw {
        if let Some(iso_dt) = format_xmp_datetime(cd_raw) {
            lines.push(format!(
                "      <xmp:CreateDate>{}</xmp:CreateDate>",
                escape_xml(&iso_dt)
            ));
        }
    }

    if let (Some(lat), Some(lon)) = (metadata.gps_latitude, metadata.gps_longitude) {
        if lat.is_finite()
            && (-90.0..=90.0).contains(&lat)
            && lon.is_finite()
            && (-180.0..=180.0).contains(&lon)
        {
            if let (Some(lat_str), Some(lon_str)) = (
                format_xmp_gps_coordinate(lat, 'N', 'S'),
                format_xmp_gps_coordinate(lon, 'E', 'W'),
            ) {
                lines.push(format!(
                    "      <exif:GPSLatitude>{lat_str}</exif:GPSLatitude>"
                ));
                lines.push(format!(
                    "      <exif:GPSLongitude>{lon_str}</exif:GPSLongitude>"
                ));
                if let Some(heading) = metadata.gps_heading_deg {
                    if heading.is_finite() && (0.0..=360.0).contains(&heading) {
                        let normalized = heading.rem_euclid(360.0);
                        let num = (normalized * 100.0).round() as u32;
                        lines.push("      <exif:GPSImgDirectionRef>T</exif:GPSImgDirectionRef>".to_string());
                        lines.push(format!(
                            "      <exif:GPSImgDirection>{num}/100</exif:GPSImgDirection>"
                        ));
                    }
                }
            }
        }
    }

    if let Some(desc) = resolve_xmp_description(metadata) {
        lines.push("      <dc:description>".to_string());
        lines.push("        <rdf:Alt>".to_string());
        lines.push(format!(
            "          <rdf:li xml:lang=\"x-default\">{}</rdf:li>",
            escape_xml(&desc)
        ));
        lines.push("        </rdf:Alt>".to_string());
        lines.push("      </dc:description>".to_string());
    }

    lines.push("    </rdf:Description>".to_string());
    lines.push("  </rdf:RDF>".to_string());
    lines.push("</x:xmpmeta>".to_string());
    lines.push("<?xpacket end=\"w\"?>".to_string());
    let mut xml = lines.join("\n");
    xml.push('\n');
    xml
}

pub fn build_export_metadata_for_frame(
    config: &RollExifConfig,
    prefs: &ExportPreferences,
    resolved_datetime: Option<String>,
    frame_gps: Option<&FrameGpsOverride>,
    orientation: Option<u16>,
    original_scanner_label: Option<&str>,
) -> ExportMetadata {
    let keep_scanner_tags = prefs.scanner_exif_mode.trim().eq_ignore_ascii_case("keep");

    let make = if !keep_scanner_tags && config.make.enabled && !config.make.value.trim().is_empty() {
        Some(config.make.value.trim().to_string())
    } else {
        None
    };
    let model =
        if !keep_scanner_tags && config.model.enabled && !config.model.value.trim().is_empty() {
            Some(config.model.value.trim().to_string())
        } else {
            None
        };

    let description =
        compose_final_description(config, &prefs.scanner_exif_mode, original_scanner_label);

    ExportMetadata {
        make,
        model,
        lens_make: (config.lens_make.enabled && !config.lens_make.value.trim().is_empty())
            .then(|| config.lens_make.value.trim().to_string()),
        lens_model: (config.lens_model.enabled && !config.lens_model.value.trim().is_empty())
            .then(|| config.lens_model.value.trim().to_string()),
        focal_length: if config.focal_length.enabled {
            config.focal_length.value
        } else {
            None
        },
        f_number: if config.f_number.enabled {
            config.f_number.value
        } else {
            None
        },
        exposure_time: (config.exposure_time.enabled
            && !config.exposure_time.value.trim().is_empty())
        .then(|| config.exposure_time.value.trim().to_string()),
        iso: if config.iso.enabled {
            config.iso.value
        } else {
            None
        },
        create_date: resolved_datetime.clone(),
        date_time_original: resolved_datetime,
        description,
        film_stock: (config.film_stock.enabled && !config.film_stock.value.trim().is_empty())
            .then(|| config.film_stock.value.trim().to_string()),
        user_comment: (config.user_comment.enabled
            && !config.user_comment.value.trim().is_empty())
        .then(|| config.user_comment.value.trim().to_string()),
        gps_latitude: frame_gps.map(|g| g.latitude),
        gps_longitude: frame_gps.map(|g| g.longitude),
        gps_heading_deg: frame_gps.and_then(|g| g.heading_deg),
        location_name: frame_gps.and_then(|g| g.location_name.clone()),
        orientation: orientation.filter(|v| (1..=8).contains(v)),
    }
}

pub fn write_xmp_sidecar_for_target(
    image_path: &Path,
    metadata: &ExportMetadata,
    target_id: Option<&str>,
) -> Result<PathBuf, String> {
    if !image_path.exists() || !image_path.is_file() {
        return Err(format!(
            "Exported image file does not exist: {}",
            image_path.display()
        ));
    }
    let xmp_path = xmp_sidecar_path_for_target(image_path, target_id);
    let xml = build_xmp_xml(metadata);
    fs::write(&xmp_path, xml.as_bytes())
        .map_err(|e| format!("Failed to write XMP sidecar file: {e}"))?;
    Ok(xmp_path)
}

pub fn write_xmp_sidecar_for_path(
    image_path: &Path,
    metadata: &ExportMetadata,
) -> Result<PathBuf, String> {
    write_xmp_sidecar_for_target(image_path, metadata, None)
}

#[tauri::command]
pub fn write_xmp_sidecar(
    image_path: String,
    metadata: ExportMetadata,
    target_id: Option<String>,
) -> Result<String, String> {
    let path = PathBuf::from(&image_path);
    let written = write_xmp_sidecar_for_target(&path, &metadata, target_id.as_deref())?;
    Ok(written.to_string_lossy().to_string())
}

pub fn resolve_launch_args(output_dir: &str, file_paths: &[String]) -> Vec<String> {
    let existing: Vec<String> = file_paths
        .iter()
        .map(|s| s.trim())
        .filter(|s| !s.is_empty() && Path::new(s).is_file())
        .map(ToOwned::to_owned)
        .collect();

    if existing.is_empty() || existing.len() > MAX_CLI_FILE_ARGS {
        return vec![output_dir.to_string()];
    }

    let total_chars: usize = existing.iter().map(|s| s.len() + 3).sum();
    if total_chars > MAX_CLI_TOTAL_CHARS {
        return vec![output_dir.to_string()];
    }

    existing
}

#[tauri::command]
pub fn reveal_in_file_manager(path: String) -> Result<(), String> {
    let target = PathBuf::from(&path);
    if !target.exists() {
        return Err(format!("Path does not exist: {path}"));
    }

    #[cfg(target_os = "macos")]
    {
        let mut cmd = Command::new("open");
        if target.is_file() {
            cmd.arg("-R").arg(&target);
        } else {
            cmd.arg(&target);
        }
        cmd.spawn()
            .map_err(|e| format!("Failed to open Finder: {e}"))?;
    }

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;

        let mut cmd = Command::new("explorer");
        if target.is_file() {
            let safe_path = target.to_string_lossy().replace('"', "");
            cmd.raw_arg(format!("/select,\"{safe_path}\""));
        } else {
            cmd.arg(&target);
        }
        cmd.creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| format!("Failed to open File Explorer: {e}"))?;
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        let open_target = if target.is_file() {
            target.parent().unwrap_or(&target)
        } else {
            &target
        };
        Command::new("xdg-open")
            .arg(open_target)
            .spawn()
            .map_err(|e| format!("Failed to open file manager: {e}"))?;
    }

    Ok(())
}

#[tauri::command]
pub fn launch_export_target(
    target_id: String,
    output_dir: String,
    file_paths: Vec<String>,
    custom_path: Option<String>,
) -> Result<(), String> {
    let clean_output_dir = output_dir.trim();
    if clean_output_dir.is_empty() || !Path::new(clean_output_dir).exists() {
        return Err(format!("Output folder does not exist: {output_dir}"));
    }

    let Some(spec) = find_target_spec(&target_id) else {
        return Err(format!("Unknown export target: {target_id}"));
    };

    if target_id == TARGET_FOLDER {
        return reveal_in_file_manager(clean_output_dir.to_string());
    }

    let resolved_path = match custom_path.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        Some(custom) => {
            if !Path::new(custom).exists() {
                return Err(format!(
                    "Custom path for {} does not exist: {custom}",
                    spec.label
                ));
            }
            custom.to_string()
        }
        None => auto_detect_target_path(&target_id)
            .ok_or_else(|| format!("{} is not detected on this system.", spec.label))?,
    };

    let launch_args = resolve_launch_args(clean_output_dir, &file_paths);

    #[cfg(target_os = "macos")]
    {
        let is_app_bundle = resolved_path.to_ascii_lowercase().ends_with(".app");
        if is_app_bundle {
            if !Path::new(&resolved_path).is_dir() {
                return Err(format!(
                    "Application bundle for {} is invalid: {resolved_path}",
                    spec.label
                ));
            }
            Command::new("open")
                .arg("-a")
                .arg(&resolved_path)
                .args(&launch_args)
                .spawn()
                .map_err(|e| format!("Failed to launch {}: {e}", spec.label))?;
        } else {
            if !Path::new(&resolved_path).is_file() {
                return Err(format!(
                    "Executable for {} is not a file: {resolved_path}",
                    spec.label
                ));
            }
            Command::new(&resolved_path)
                .args(&launch_args)
                .spawn()
                .map_err(|e| format!("Failed to launch {}: {e}", spec.label))?;
        }
    }

    #[cfg(not(target_os = "macos"))]
    {
        if !Path::new(&resolved_path).is_file() {
            return Err(format!(
                "Executable for {} does not exist or is not a file: {resolved_path}",
                spec.label
            ));
        }
        Command::new(&resolved_path)
            .args(&launch_args)
            .spawn()
            .map_err(|e| format!("Failed to launch {}: {e}", spec.label))?;
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::exif_ops::export_roll_frame_with_gps;
    use crate::models::{FieldToggle, RollDateConfig};
    use image::{Rgb, RgbImage};
    use tempfile::tempdir;

    fn make_sample_jpg(path: &Path) {
        let img = RgbImage::from_pixel(64, 48, Rgb([140, 120, 100]));
        img.save(path).unwrap();
    }

    #[test]
    fn test_registry_ordering_and_xmp_flags() {
        let statuses = detect_export_targets(None);
        let ids: Vec<&str> = statuses.iter().map(|s| s.id.as_str()).collect();
        assert_eq!(
            ids,
            vec![
                TARGET_FOLDER,
                TARGET_LIGHTROOM_CLASSIC,
                TARGET_LIGHTROOM,
                TARGET_DARKTABLE
            ]
        );
        assert!(statuses[0].detected);
        assert!(!statuses[0].supports_xmp);
        assert!(statuses[1].supports_xmp);
        assert!(!statuses[2].supports_xmp);
        assert!(statuses[3].supports_xmp);
    }

    #[test]
    fn test_custom_path_override_and_missing_fallback() {
        let tmp = tempdir().unwrap();
        let fake_app = tmp.path().join("fake_darktable");
        fs::write(&fake_app, b"#!/bin/sh\n").unwrap();

        let mut custom = HashMap::new();
        custom.insert(
            TARGET_DARKTABLE.to_string(),
            fake_app.to_string_lossy().to_string(),
        );
        let statuses = detect_export_targets(Some(custom));
        let dt = statuses.iter().find(|s| s.id == TARGET_DARKTABLE).unwrap();
        assert!(dt.detected);
        assert!(dt.is_custom_path);
        assert_eq!(
            dt.resolved_path.as_deref(),
            Some(fake_app.to_string_lossy().as_ref())
        );

        let mut missing = HashMap::new();
        missing.insert(
            TARGET_LIGHTROOM_CLASSIC.to_string(),
            tmp.path()
                .join("missing.app")
                .to_string_lossy()
                .to_string(),
        );
        let statuses_missing = detect_export_targets(Some(missing));
        let lrc = statuses_missing
            .iter()
            .find(|s| s.id == TARGET_LIGHTROOM_CLASSIC)
            .unwrap();
        assert!(!lrc.is_custom_path);
    }

    #[test]
    fn test_macos_detection_handles_nested_classic_cc_and_cli() {
        let tmp = tempdir().unwrap();
        let apps = tmp.path().join("Applications");
        let lrc_nested = apps
            .join("Adobe Lightroom Classic")
            .join("Adobe Lightroom Classic.app");
        let lr_cc = apps.join("Adobe Lightroom CC.app");
        let dt_cli = tmp.path().join("darktable");

        fs::create_dir_all(&lrc_nested).unwrap();
        fs::create_dir_all(&lr_cc).unwrap();
        fs::write(&dt_cli, b"bin").unwrap();

        let found_lrc = detect_macos_target_in_dirs(
            TARGET_LIGHTROOM_CLASSIC,
            std::slice::from_ref(&apps),
            &[],
        );
        assert_eq!(
            found_lrc.as_deref(),
            Some(lrc_nested.to_string_lossy().as_ref())
        );

        let found_lr = detect_macos_target_in_dirs(
            TARGET_LIGHTROOM,
            std::slice::from_ref(&apps),
            &[],
        );
        assert_eq!(found_lr.as_deref(), Some(lr_cc.to_string_lossy().as_ref()));

        let found_dt = detect_macos_target_in_dirs(
            TARGET_DARKTABLE,
            std::slice::from_ref(&apps),
            std::slice::from_ref(&dt_cli),
        );
        assert_eq!(found_dt.as_deref(), Some(dt_cli.to_string_lossy().as_ref()));
    }

    #[test]
    fn test_windows_detection_and_reg_parser() {
        let tmp = tempdir().unwrap();
        let pf = tmp.path().join("Program Files");
        let lrc_exe = pf
            .join("Adobe")
            .join("Adobe Lightroom Classic")
            .join("Lightroom.exe");
        let lr_exe = pf.join("Adobe").join("Adobe Lightroom CC").join("lightroom.exe");
        let dt_exe = pf.join("darktable").join("bin").join("darktable.exe");

        fs::create_dir_all(lrc_exe.parent().unwrap()).unwrap();
        fs::create_dir_all(lr_exe.parent().unwrap()).unwrap();
        fs::create_dir_all(dt_exe.parent().unwrap()).unwrap();
        fs::write(&lrc_exe, b"mz").unwrap();
        fs::write(&lr_exe, b"mz").unwrap();
        fs::write(&dt_exe, b"mz").unwrap();

        assert_eq!(
            detect_windows_target_in_dirs(TARGET_LIGHTROOM_CLASSIC, std::slice::from_ref(&pf))
                .as_deref(),
            Some(lrc_exe.to_string_lossy().as_ref())
        );
        assert_eq!(
            detect_windows_target_in_dirs(TARGET_LIGHTROOM, std::slice::from_ref(&pf)).as_deref(),
            Some(lr_exe.to_string_lossy().as_ref())
        );
        assert_eq!(
            detect_windows_target_in_dirs(TARGET_DARKTABLE, std::slice::from_ref(&pf)).as_deref(),
            Some(dt_exe.to_string_lossy().as_ref())
        );

        let sample_reg = r#"
HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\Lightroom.exe
    (Default)    REG_SZ    "C:\Program Files\Adobe\Adobe Lightroom Classic\Lightroom.exe"
"#;
        assert_eq!(
            parse_reg_query_value(sample_reg, None).as_deref(),
            Some(r"C:\Program Files\Adobe\Adobe Lightroom Classic\Lightroom.exe")
        );

        let sample_uninstall = r#"
HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\darktable
    InstallLocation    REG_SZ    C:\Program Files\darktable
"#;
        assert_eq!(
            parse_reg_query_value(sample_uninstall, Some("InstallLocation")).as_deref(),
            Some(r"C:\Program Files\darktable")
        );
    }

    #[test]
    fn test_xmp_xml_escapes_special_chars_and_formats_datetime_gps() {
        let meta = ExportMetadata {
            make: Some("Leica & Co.".to_string()),
            model: Some("M6 <TTL>".to_string()),
            lens_make: Some("Leica".to_string()),
            lens_model: Some("Summicron \"35mm\" f/2".to_string()),
            focal_length: Some(35.0),
            f_number: Some(2.0),
            exposure_time: Some("1/250".to_string()),
            iso: Some(400),
            date_time_original: Some("2026:12:25 09:30:15".to_string()),
            create_date: Some("2026:12:25 09:30:15".to_string()),
            description: Some("Film: Portra 400 — Tom's \"Cafe\" <A&B>".to_string()),
            gps_latitude: Some(22.2819),
            gps_longitude: Some(-114.1585),
            gps_heading_deg: Some(180.5),
            ..Default::default()
        };

        let xml = build_xmp_xml(&meta);
        assert!(xml.contains("<tiff:Make>Leica &amp; Co.</tiff:Make>"));
        assert!(xml.contains("<tiff:Model>M6 &lt;TTL&gt;</tiff:Model>"));
        assert!(xml.contains("<aux:Lens>Summicron &quot;35mm&quot; f/2</aux:Lens>"));
        assert!(xml.contains("<exif:FocalLength>35/1</exif:FocalLength>"));
        assert!(xml.contains("<exif:FNumber>2/1</exif:FNumber>"));
        assert!(xml.contains("<exif:ExposureTime>1/250</exif:ExposureTime>"));
        assert!(xml.contains("<rdf:li>400</rdf:li>"));
        assert!(xml.contains("<exif:DateTimeOriginal>2026-12-25T09:30:15</exif:DateTimeOriginal>"));
        assert!(xml.contains("<xmp:CreateDate>2026-12-25T09:30:15</xmp:CreateDate>"));
        assert!(xml.contains("<exif:GPSLatitude>22,16.914000N</exif:GPSLatitude>"));
        assert!(xml.contains("<exif:GPSLongitude>114,9.510000W</exif:GPSLongitude>"));
        assert!(xml.contains("<exif:GPSImgDirectionRef>T</exif:GPSImgDirectionRef>"));
        assert!(xml.contains("<exif:GPSImgDirection>18050/100</exif:GPSImgDirection>"));
        assert!(xml.contains("Tom&apos;s &quot;Cafe&quot; &lt;A&amp;B&gt;"));
    }

    #[test]
    fn test_xmp_sidecar_written_beside_export_copy_only_original_untouched() {
        let src_dir = tempdir().unwrap();
        let out_dir = tempdir().unwrap();

        let src_img = src_dir.path().join("0001.jpg");
        make_sample_jpg(&src_img);
        let original_bytes = fs::read(&src_img).unwrap();
        let original_mtime = fs::metadata(&src_img).unwrap().modified().unwrap();

        let cfg = RollExifConfig {
            make: FieldToggle {
                enabled: true,
                value: "Nikon".to_string(),
            },
            model: FieldToggle {
                enabled: true,
                value: "FM2".to_string(),
            },
            lens_model: FieldToggle {
                enabled: true,
                value: "Nikkor 50mm f/1.4".to_string(),
            },
            film_stock: FieldToggle {
                enabled: true,
                value: "Kodak Gold 200".to_string(),
            },
            date_time: RollDateConfig {
                enabled: true,
                base_date_time: "2026-12-25T10:00".to_string(),
                auto_increment_per_frame: false,
            },
            ..Default::default()
        };
        let gps = FrameGpsOverride {
            latitude: 22.3193,
            longitude: 114.1694,
            heading_deg: Some(90.0),
            location_name: Some("Mong Kok".to_string()),
            region: Some("Hong Kong".to_string()),
        };
        let prefs = ExportPreferences {
            generate_xmp_sidecar: true,
            ..Default::default()
        };

        let exported = export_roll_frame_with_gps(
            &src_img,
            out_dir.path(),
            None,
            0,
            &cfg,
            &prefs,
            Some(&gps),
        )
        .unwrap();
        let meta = build_export_metadata_for_frame(
            &cfg,
            &prefs,
            Some("2026:12:25 10:00:00".to_string()),
            Some(&gps),
            Some(6),
            None,
        );
        let xmp_path = write_xmp_sidecar_for_path(&exported, &meta).unwrap();

        assert!(xmp_path.exists());
        assert_eq!(xmp_path, out_dir.path().join("0001.xmp"));
        let xmp_content = fs::read_to_string(&xmp_path).unwrap();
        assert!(xmp_content.contains("<tiff:Orientation>6</tiff:Orientation>"));
        assert!(!src_dir.path().join("0001.xmp").exists());
        assert_eq!(fs::read(&src_img).unwrap(), original_bytes);
        assert_eq!(
            fs::metadata(&src_img).unwrap().modified().unwrap(),
            original_mtime
        );
    }

    #[test]
    fn test_resolve_launch_args_falls_back_to_output_dir_for_large_batches() {
        let tmp = tempdir().unwrap();
        let out_str = tmp.path().to_string_lossy().to_string();
        let mut files = Vec::new();
        for i in 0..45 {
            let p = tmp.path().join(format!("{i:03}.jpg"));
            fs::write(&p, b"x").unwrap();
            files.push(p.to_string_lossy().to_string());
        }

        let small = resolve_launch_args(&out_str, &files[..3]);
        assert_eq!(small.len(), 3);

        let large = resolve_launch_args(&out_str, &files);
        assert_eq!(large, vec![out_str.clone()]);

        let empty = resolve_launch_args(&out_str, &[]);
        assert_eq!(empty, vec![out_str]);
    }

    #[test]
    fn test_launch_failure_keeps_exported_files_intact() {
        let tmp = tempdir().unwrap();
        let img = tmp.path().join("0001.jpg");
        make_sample_jpg(&img);

        let result = launch_export_target(
            TARGET_LIGHTROOM_CLASSIC.to_string(),
            tmp.path().to_string_lossy().to_string(),
            vec![img.to_string_lossy().to_string()],
            Some(tmp.path().join("nonexistent_app").to_string_lossy().to_string()),
        );
        assert!(result.is_err());
        assert!(img.exists());
    }

    #[test]
    fn test_xmp_sidecar_path_respects_darktable_and_lightroom_conventions() {
        let tmp = tempdir().unwrap();
        let img = tmp.path().join("000005330001.jpg");
        make_sample_jpg(&img);

        assert_eq!(
            xmp_sidecar_path_for_target(&img, Some(TARGET_DARKTABLE)),
            tmp.path().join("000005330001.jpg.xmp")
        );
        assert_eq!(
            xmp_sidecar_path_for_target(&img, Some(TARGET_LIGHTROOM_CLASSIC)),
            tmp.path().join("000005330001.xmp")
        );
        assert_eq!(
            xmp_sidecar_path_for_target(&img, None),
            tmp.path().join("000005330001.xmp")
        );

        let written = write_xmp_sidecar_for_target(
            &img,
            &ExportMetadata::default(),
            Some(TARGET_DARKTABLE),
        )
        .unwrap();
        assert_eq!(written, tmp.path().join("000005330001.jpg.xmp"));
        assert!(tmp.path().join("000005330001.jpg.xmp").exists());
        assert!(!tmp.path().join("000005330001.xmp").exists());
    }

    #[test]
    fn test_xmp_sidecar_includes_archived_scanner_in_preserve_in_description_mode() {
        let mut cfg = RollExifConfig::default();
        cfg.make = FieldToggle {
            enabled: true,
            value: "Nikon".to_string(),
        };
        cfg.model = FieldToggle {
            enabled: true,
            value: "F3".to_string(),
        };
        cfg.film_stock = FieldToggle {
            enabled: true,
            value: "Kodak Portra 400".to_string(),
        };

        let prefs = ExportPreferences {
            scanner_exif_mode: "preserve_in_description".to_string(),
            generate_xmp_sidecar: true,
            ..Default::default()
        };

        let meta = build_export_metadata_for_frame(
            &cfg,
            &prefs,
            Some("2026:12:29 10:00:00".to_string()),
            None,
            Some(1),
            Some("NORITSU KOKI QSS-32_33 (EZ Controller)"),
        );
        let xml = build_xmp_xml(&meta);

        assert!(xml.contains("<tiff:Make>Nikon</tiff:Make>"));
        assert!(xml.contains("<tiff:Model>F3</tiff:Model>"));
        assert!(xml.contains(
            "<rdf:li xml:lang=\"x-default\">Film: Kodak Portra 400 · Scanner: NORITSU KOKI QSS-32_33 (EZ Controller)</rdf:li>"
        ));
    }
}
