use crate::models::{
    ExifMetadata, ExportPreferences, FieldToggle, FrameGpsOverride, FrameLensOverride, ImageItem,
    RawExifTag, RollDateConfig, RollExifConfig,
};
use crate::thumbnail::generate_thumbnail_dimensions_and_hint_with_orientation;
use chrono::{Duration, NaiveDateTime};
use little_exif::exif_tag::ExifTag;
use little_exif::filetype::FileExtension;
use little_exif::metadata::Metadata;
use little_exif::rational::uR64;
use std::cmp::Ordering;
use std::fs;
use std::path::{Path, PathBuf};

const EXIF_DATETIME_FMT: &str = "%Y:%m:%d %H:%M:%S";

pub fn is_supported_image(path: &Path) -> bool {
    let Some(ext) = path.extension().and_then(|e| e.to_str()) else {
        return false;
    };
    matches!(
        ext.to_ascii_lowercase().as_str(),
        "jpg" | "jpeg" | "tif" | "tiff" | "webp" | "png" | "dng"
    )
}

/// Natural sort comparison so `Frame_2.jpg` sorts before `Frame_10.jpg` and `0001.jpg` before `0002.jpg`.
pub fn natural_cmp(a: &str, b: &str) -> Ordering {
    let mut ia = a.chars().peekable();
    let mut ib = b.chars().peekable();

    while let (Some(&ca), Some(&cb)) = (ia.peek(), ib.peek()) {
        if ca.is_ascii_digit() && cb.is_ascii_digit() {
            let mut sa = String::new();
            while let Some(&d) = ia.peek() {
                if d.is_ascii_digit() {
                    sa.push(d);
                    ia.next();
                } else {
                    break;
                }
            }
            let mut sb = String::new();
            while let Some(&d) = ib.peek() {
                if d.is_ascii_digit() {
                    sb.push(d);
                    ib.next();
                } else {
                    break;
                }
            }
            let na = sa.trim_start_matches('0');
            let nb = sb.trim_start_matches('0');
            match na.len().cmp(&nb.len()).then_with(|| na.cmp(nb)) {
                Ordering::Equal => {
                    if sa.len() != sb.len() {
                        return sa.len().cmp(&sb.len());
                    }
                }
                non_eq => return non_eq,
            }
        } else {
            let ua = ca.to_ascii_lowercase();
            let ub = cb.to_ascii_lowercase();
            match ua.cmp(&ub) {
                Ordering::Equal => {
                    ia.next();
                    ib.next();
                }
                non_eq => return non_eq,
            }
        }
    }

    ia.count().cmp(&ib.count())
}

pub fn sanitize_roll_subfolder_name(name: &str) -> String {
    let cleaned: String = name
        .trim()
        .chars()
        .map(|c| match c {
            '/' | '\\' | ':' | '\0' | '<' | '>' | '"' | '|' | '?' | '*' => '_',
            _ => c,
        })
        .collect();
    let trimmed = cleaned.trim_matches('.').trim();
    if trimmed.is_empty() {
        "Roll_Export".to_string()
    } else {
        trimmed.to_string()
    }
}

fn gcd(mut a: u64, mut b: u64) -> u64 {
    while b != 0 {
        let t = b;
        b = a % b;
        a = t;
    }
    a.max(1)
}

pub fn float_to_ur64(value: f64) -> Result<uR64, String> {
    if !value.is_finite() || value < 0.0 {
        return Err("Numeric EXIF value must be non-negative".to_string());
    }
    let scale: u64 = 10_000;
    let scaled = (value * scale as f64).round() as u64;
    let divisor = gcd(scaled, scale);
    Ok(uR64 {
        nominator: (scaled / divisor) as u32,
        denominator: (scale / divisor) as u32,
    })
}

pub fn parse_exposure_time_to_ur64(input: &str) -> Result<uR64, String> {
    let cleaned = input.trim().trim_end_matches('s').trim_end_matches('S').trim();
    if cleaned.is_empty() {
        return Err("Shutter speed cannot be empty".to_string());
    }
    if let Some((num_str, den_str)) = cleaned.split_once('/') {
        let num: f64 = num_str
            .trim()
            .parse()
            .map_err(|_| format!("Invalid shutter numerator: '{num_str}'"))?;
        let den: f64 = den_str
            .trim()
            .parse()
            .map_err(|_| format!("Invalid shutter denominator: '{den_str}'"))?;
        if num <= 0.0 || den <= 0.0 {
            return Err("Shutter speed fraction must be positive".to_string());
        }
        if num.fract() == 0.0 && den.fract() == 0.0 {
            let n = num as u64;
            let d = den as u64;
            let g = gcd(n, d);
            return Ok(uR64 {
                nominator: (n / g) as u32,
                denominator: (d / g) as u32,
            });
        }
        return float_to_ur64(num / den);
    }

    let seconds: f64 = cleaned
        .parse()
        .map_err(|_| format!("Invalid shutter speed '{input}' (try 1/250 or 0.5)"))?;
    if seconds <= 0.0 {
        return Err("Shutter speed must be greater than zero".to_string());
    }
    float_to_ur64(seconds)
}

pub fn format_exposure_ur64(r: &uR64) -> Option<String> {
    if r.denominator == 0 || r.nominator == 0 {
        return None;
    }
    let g = gcd(r.nominator as u64, r.denominator as u64) as u32;
    let n = r.nominator / g;
    let d = r.denominator / g;
    if d == 1 {
        Some(format!("{n}"))
    } else if n == 1 {
        Some(format!("1/{d}"))
    } else {
        let val = n as f64 / d as f64;
        if val < 1.0 {
            let approx_den = (1.0 / val).round() as u32;
            if ((1.0 / approx_den as f64) - val).abs() < 0.0005 {
                return Some(format!("1/{approx_den}"));
            }
        }
        Some(format!("{:.2}", val).trim_end_matches('0').trim_end_matches('.').to_string())
    }
}

fn ur64_to_f64(r: &uR64) -> Option<f64> {
    if r.denominator == 0 {
        return None;
    }
    let val = r.nominator as f64 / r.denominator as f64;
    Some((val * 100.0).round() / 100.0)
}

fn decode_user_comment(bytes: &[u8]) -> Option<String> {
    if bytes.is_empty() {
        return None;
    }
    let payload = if bytes.len() >= 8
        && (&bytes[..8] == b"ASCII\0\0\0"
            || &bytes[..8] == b"UNICODE\0"
            || &bytes[..8] == b"\0\0\0\0\0\0\0\0")
    {
        &bytes[8..]
    } else {
        bytes
    };
    let trimmed: Vec<u8> = payload.iter().copied().filter(|b| *b != 0).collect();
    let s = String::from_utf8_lossy(&trimmed).trim().to_string();
    if s.is_empty() {
        None
    } else {
        Some(s)
    }
}

fn encode_user_comment(comment: &str) -> Vec<u8> {
    let mut buf = Vec::with_capacity(8 + comment.len());
    buf.extend_from_slice(b"ASCII\0\0\0");
    buf.extend_from_slice(comment.as_bytes());
    buf
}

pub fn parse_flexible_datetime(raw: &str) -> Result<NaiveDateTime, String> {
    let trimmed = raw.trim();
    let candidates = [
        "%Y:%m:%d %H:%M:%S",
        "%Y:%m:%d %H:%M",
        "%Y-%m-%dT%H:%M:%S",
        "%Y-%m-%dT%H:%M",
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%d %H:%M",
    ];
    for fmt in candidates {
        if let Ok(dt) = NaiveDateTime::parse_from_str(trimmed, fmt) {
            return Ok(dt);
        }
    }
    Err(format!(
        "Unrecognized date/time '{trimmed}'. Expected YYYY-MM-DDTHH:MM or YYYY:MM:DD HH:MM:SS"
    ))
}

/// Computes the frame timestamp (`T + frame_index * step_seconds` when `auto_increment` is true).
pub fn compute_frame_sequential_datetime_with_step(
    base_raw: &str,
    frame_index: usize,
    auto_increment: bool,
    step_seconds: u32,
) -> Result<String, String> {
    let base = parse_flexible_datetime(base_raw)?;
    let clean_step = if step_seconds == 0 { 60 } else { step_seconds as i64 };
    let offset_seconds = if auto_increment {
        (frame_index as i64) * clean_step
    } else {
        0
    };
    let target = base
        .checked_add_signed(Duration::seconds(offset_seconds))
        .ok_or_else(|| "Sequential frame timestamp overflowed valid date range".to_string())?;
    Ok(target.format(EXIF_DATETIME_FMT).to_string())
}

/// Computes the frame timestamp (`T + frame_index minutes` when `auto_increment` is true).
pub fn compute_frame_sequential_datetime(
    base_raw: &str,
    frame_index: usize,
    auto_increment: bool,
) -> Result<String, String> {
    compute_frame_sequential_datetime_with_step(base_raw, frame_index, auto_increment, 60)
}

pub fn compose_film_description(config: &RollExifConfig) -> Option<String> {
    let film_part = if config.film_stock.enabled {
        let s = config.film_stock.value.trim();
        if s.is_empty() {
            None
        } else if s.to_ascii_lowercase().starts_with("film:") {
            Some(s.to_string())
        } else {
            Some(format!("Film: {s}"))
        }
    } else {
        None
    };

    let note_part = if config.user_comment.enabled {
        let n = config.user_comment.value.trim();
        if n.is_empty() {
            None
        } else {
            Some(n.to_string())
        }
    } else {
        None
    };

    match (film_part, note_part) {
        (Some(f), Some(n)) => Some(format!("{f} — {n}")),
        (Some(f), None) => Some(f),
        (None, Some(n)) => Some(n),
        (None, None) => None,
    }
}

pub fn extract_scanner_label_from_metadata(metadata: &Metadata) -> Option<String> {
    let mut make: Option<String> = None;
    let mut model: Option<String> = None;
    let mut software: Option<String> = None;

    for tag in metadata {
        match tag {
            ExifTag::Make(v) => {
                if make.is_none() {
                    make = clean_exif_string(v);
                }
            }
            ExifTag::Model(v) => {
                if model.is_none() {
                    model = clean_exif_string(v);
                }
            }
            ExifTag::Software(v) => {
                if software.is_none() {
                    software = clean_exif_string(v);
                }
            }
            _ => {}
        }
    }

    // Re-export guard: skip files previously written by Perfs so film camera data is never archived as a scanner.
    if software
        .as_deref()
        .map(|s| s.eq_ignore_ascii_case("perfs"))
        .unwrap_or(false)
    {
        return None;
    }

    let device = match (make, model) {
        (Some(mk), Some(md)) => {
            if md.to_ascii_lowercase().starts_with(&mk.to_ascii_lowercase()) {
                Some(md)
            } else {
                Some(format!("{mk} {md}"))
            }
        }
        (Some(mk), None) => Some(mk),
        (None, Some(md)) => Some(md),
        (None, None) => None,
    };

    match (device, software) {
        (Some(dev), Some(sw)) => {
            if dev.to_ascii_lowercase().contains(&sw.to_ascii_lowercase()) {
                Some(dev)
            } else {
                Some(format!("{dev} ({sw})"))
            }
        }
        (Some(dev), None) => Some(dev),
        (None, Some(sw)) => Some(sw),
        (None, None) => None,
    }
}

pub fn extract_scanner_label_from_path(path: &Path) -> Option<String> {
    load_metadata_resilient(path)
        .as_ref()
        .and_then(extract_scanner_label_from_metadata)
}

pub fn compose_final_description(
    config: &RollExifConfig,
    scanner_exif_mode: &str,
    original_scanner_label: Option<&str>,
) -> Option<String> {
    let mode = scanner_exif_mode.trim();
    let base_desc = compose_film_description(config);

    if mode.eq_ignore_ascii_case("keep") {
        let cam_label = [
            if config.make.enabled {
                config.make.value.trim()
            } else {
                ""
            },
            if config.model.enabled {
                config.model.value.trim()
            } else {
                ""
            },
        ]
        .into_iter()
        .filter(|s| !s.is_empty())
        .collect::<Vec<_>>()
        .join(" ");

        match (!cam_label.is_empty(), base_desc) {
            (true, Some(d)) => Some(format!("Camera: {cam_label} · {d}")),
            (true, None) => Some(format!("Camera: {cam_label}")),
            (false, d) => d,
        }
    } else if mode.eq_ignore_ascii_case("preserve_in_description") {
        let scanner_part = original_scanner_label
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(|s| format!("Scanner: {s}"));

        match (base_desc, scanner_part) {
            (Some(d), Some(s)) => Some(format!("{d} · {s}")),
            (Some(d), None) => Some(d),
            (None, Some(s)) => Some(s),
            (None, None) => None,
        }
    } else {
        base_desc
    }
}

fn clean_exif_string(s: &str) -> Option<String> {
    let trimmed = s.trim_matches(char::from(0)).trim().to_string();
    if trimmed.is_empty() {
        None
    } else {
        Some(trimmed)
    }
}

fn is_gps_tag(tag: &ExifTag) -> bool {
    let group_name = format!("{:?}", tag.get_group()).to_ascii_uppercase();
    if group_name.contains("GPS") {
        return true;
    }
    let (variant_name, _) = describe_tag(tag);
    variant_name.starts_with("GPS")
}

fn describe_tag(tag: &ExifTag) -> (String, String) {
    let debug_repr = format!("{tag:?}");
    if let Some((variant, rest)) = debug_repr.split_once('(') {
        let val = rest.trim_end_matches(')').trim_matches('"').to_string();
        (variant.to_string(), val)
    } else {
        (debug_repr, String::new())
    }
}

fn detect_file_extension_from_bytes(bytes: &[u8]) -> Option<FileExtension> {
    if bytes.starts_with(&[0xFF, 0xD8]) {
        Some(FileExtension::JPEG)
    } else if bytes.starts_with(b"\x89PNG\r\n\x1a\n") {
        Some(FileExtension::PNG {
            as_zTXt_chunk: false,
        })
    } else if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        Some(FileExtension::WEBP)
    } else if bytes.starts_with(b"II*\0") || bytes.starts_with(b"MM\0*") {
        Some(FileExtension::TIFF)
    } else {
        None
    }
}

fn load_metadata_resilient(path: &Path) -> Option<Metadata> {
    if let Ok(meta) = Metadata::new_from_path(path) {
        return Some(meta);
    }
    let bytes = fs::read(path).ok()?;
    let ext = detect_file_extension_from_bytes(&bytes)?;
    Metadata::new_from_vec(&bytes, ext).ok()
}

pub fn read_exif_metadata(path: &Path) -> ExifMetadata {
    let Some(metadata) = load_metadata_resilient(path) else {
        return ExifMetadata::default();
    };

    let mut out = ExifMetadata::default();
    let mut gps_parts: Vec<String> = Vec::new();

    for tag in &metadata {
        let group_str = format!("{:?}", tag.get_group());
        let (tag_name, mut tag_val) = describe_tag(tag);

        if is_gps_tag(tag) {
            out.has_gps = true;
        }

        match tag {
            ExifTag::Make(v) => {
                out.make = clean_exif_string(v);
                tag_val = out.make.clone().unwrap_or_default();
            }
            ExifTag::Model(v) => {
                out.model = clean_exif_string(v);
                tag_val = out.model.clone().unwrap_or_default();
            }
            ExifTag::LensMake(v) => {
                out.lens_make = clean_exif_string(v);
                tag_val = out.lens_make.clone().unwrap_or_default();
            }
            ExifTag::LensModel(v) => {
                out.lens_model = clean_exif_string(v);
                tag_val = out.lens_model.clone().unwrap_or_default();
            }
            ExifTag::FocalLength(vals) => {
                if let Some(first) = vals.first().and_then(ur64_to_f64) {
                    out.focal_length = Some(first);
                    tag_val = format!("{first} mm");
                }
            }
            ExifTag::FNumber(vals) => {
                if let Some(first) = vals.first().and_then(ur64_to_f64) {
                    out.f_number = Some(first);
                    tag_val = format!("f/{first}");
                }
            }
            ExifTag::ExposureTime(vals) => {
                if let Some(first) = vals.first().and_then(format_exposure_ur64) {
                    out.exposure_time = Some(first.clone());
                    tag_val = format!("{first} s");
                }
            }
            ExifTag::ISO(vals) => {
                if let Some(first) = vals.first() {
                    out.iso = Some(*first as u32);
                    tag_val = first.to_string();
                }
            }
            ExifTag::DateTimeOriginal(v) => {
                out.date_time_original = clean_exif_string(v);
                tag_val = out.date_time_original.clone().unwrap_or_default();
            }
            ExifTag::CreateDate(v) => {
                out.create_date = clean_exif_string(v);
                tag_val = out.create_date.clone().unwrap_or_default();
            }
            ExifTag::UserComment(bytes) => {
                out.user_comment = decode_user_comment(bytes);
                tag_val = out.user_comment.clone().unwrap_or_default();
            }
            ExifTag::ImageDescription(v) => {
                out.image_description = clean_exif_string(v);
                tag_val = out.image_description.clone().unwrap_or_default();
            }
            ExifTag::GPSLatitude(vals) => {
                let coords: Vec<String> = vals
                    .iter()
                    .filter_map(ur64_to_f64)
                    .map(|n| format!("{n:.4}"))
                    .collect();
                if !coords.is_empty() {
                    gps_parts.push(format!("Lat {}", coords.join("° ")));
                }
            }
            ExifTag::GPSLongitude(vals) => {
                let coords: Vec<String> = vals
                    .iter()
                    .filter_map(ur64_to_f64)
                    .map(|n| format!("{n:.4}"))
                    .collect();
                if !coords.is_empty() {
                    gps_parts.push(format!("Lon {}", coords.join("° ")));
                }
            }
            ExifTag::Orientation(vals) => {
                if let Some(&val) = vals.first() {
                    if (1..=8).contains(&val) {
                        out.orientation = Some(val);
                    }
                    tag_val = val.to_string();
                }
            }
            _ => {}
        }

        out.raw_tags.push(RawExifTag {
            group: group_str,
            name: tag_name,
            value: tag_val,
        });
    }

    if out.user_comment.is_none() && out.image_description.is_some() {
        out.user_comment = out.image_description.clone();
    }

    if out.has_gps {
        out.gps_summary = if gps_parts.is_empty() {
            Some("GPS tags present".to_string())
        } else {
            Some(gps_parts.join(", "))
        };
    }

    out
}

pub fn normalize_exif_orientation(raw: Option<u16>) -> u16 {
    match raw {
        Some(v) if (1..=8).contains(&v) => v,
        _ => 1,
    }
}

pub fn read_exif_orientation(path: &Path) -> u16 {
    normalize_exif_orientation(read_exif_metadata(path).orientation)
}

pub fn load_single_image_item(path: &Path) -> ImageItem {
    let file_name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("unknown")
        .to_string();
    let file_size = fs::metadata(path).map(|m| m.len()).unwrap_or(0);
    let exif = read_exif_metadata(path);
    let original_orientation = normalize_exif_orientation(exif.orientation);

    match generate_thumbnail_dimensions_and_hint_with_orientation(path, original_orientation) {
        Ok((dims, thumb, negative_hint)) => ImageItem {
            path: path.to_string_lossy().to_string(),
            file_name,
            file_size,
            dimensions: Some(dims),
            thumbnail: Some(thumb),
            exif,
            error: None,
            negative_hint: Some(negative_hint),
            original_orientation,
        },
        Err(err) => ImageItem {
            path: path.to_string_lossy().to_string(),
            file_name,
            file_size,
            dimensions: None,
            thumbnail: None,
            exif,
            error: Some(err),
            negative_hint: None,
            original_orientation,
        },
    }
}

/// Resolves the effective per-frame `RollExifConfig` by overlaying `frame_override` (if present)
/// onto the roll's default `RollExifConfig` (`frame.lensOverride ?? roll.defaultGear`).
pub fn resolve_effective_frame_config(
    roll_config: &RollExifConfig,
    frame_override: Option<&FrameLensOverride>,
) -> RollExifConfig {
    let Some(ov) = frame_override else {
        return roll_config.clone();
    };

    let mut effective = roll_config.clone();

    let clean_make = ov.lens_make.trim().to_string();
    effective.lens_make = FieldToggle {
        enabled: !clean_make.is_empty(),
        value: clean_make,
    };

    let clean_model = ov.lens_model.trim().to_string();
    effective.lens_model = FieldToggle {
        enabled: !clean_model.is_empty(),
        value: clean_model,
    };

    let parsed_focal = ov.focal_length.trim().parse::<f64>().ok();
    effective.focal_length = FieldToggle {
        enabled: parsed_focal.is_some(),
        value: parsed_focal,
    };

    let parsed_ap = ov.aperture.trim().parse::<f64>().ok();
    effective.f_number = FieldToggle {
        enabled: parsed_ap.is_some(),
        value: parsed_ap,
    };

    let clean_shutter = ov.shutter_speed.trim().to_string();
    effective.exposure_time = FieldToggle {
        enabled: !clean_shutter.is_empty(),
        value: clean_shutter,
    };

    effective
}

/// Applies an explicit per-frame effective timestamp override onto `RollExifConfig`.
pub fn apply_frame_timestamp_override(
    config: &mut RollExifConfig,
    effective_timestamp: Option<&str>,
) {
    if let Some(raw) = effective_timestamp {
        let cleaned = raw.trim();
        if !cleaned.is_empty() {
            config.date_time = RollDateConfig {
                enabled: true,
                base_date_time: cleaned.to_string(),
                auto_increment_per_frame: false,
            };
        }
    }
}

/// Copies a single frame into `roll_output_dir` and writes the Roll's EXIF config + sequential frame timestamp.
pub fn export_roll_frame(
    source_path: &Path,
    roll_output_dir: &Path,
    frame_index: usize,
    config: &RollExifConfig,
) -> Result<PathBuf, String> {
    export_roll_frame_with_options(
        source_path,
        roll_output_dir,
        None,
        frame_index,
        config,
        &ExportPreferences::default(),
    )
}

/// Converts non-negative decimal degrees to EXIF DMS rational triples `[deg/1, min/1, sec*10000/10000]`.
fn decimal_degrees_to_dms_rationals(abs_deg: f64) -> Vec<uR64> {
    let clamped = abs_deg.abs();
    let deg = clamped.floor();
    let min_float = (clamped - deg) * 60.0;
    let mut min = min_float.floor();
    let mut sec_scaled = (((min_float - min) * 60.0) * 10_000.0).round();

    if sec_scaled >= 600_000.0 {
        sec_scaled = 0.0;
        min += 1.0;
    }
    let mut deg_u32 = deg as u32;
    if min >= 60.0 {
        min = 0.0;
        deg_u32 = deg_u32.saturating_add(1);
    }

    vec![
        uR64 {
            nominator: deg_u32,
            denominator: 1,
        },
        uR64 {
            nominator: min as u32,
            denominator: 1,
        },
        uR64 {
            nominator: sec_scaled as u32,
            denominator: 10_000,
        },
    ]
}

/// Copies a single frame into `roll_output_dir` with full export preferences (custom step seconds & scanner EXIF mode).
pub fn export_roll_frame_with_options(
    source_path: &Path,
    roll_output_dir: &Path,
    dest_file_prefix: Option<&str>,
    frame_index: usize,
    config: &RollExifConfig,
    prefs: &ExportPreferences,
) -> Result<PathBuf, String> {
    export_roll_frame_with_gps(
        source_path,
        roll_output_dir,
        dest_file_prefix,
        frame_index,
        config,
        prefs,
        None,
    )
}

/// Copies a single frame into `roll_output_dir` with export preferences and optional user-confirmed GPS coordinates/heading.
pub fn export_roll_frame_with_gps(
    source_path: &Path,
    roll_output_dir: &Path,
    dest_file_prefix: Option<&str>,
    frame_index: usize,
    config: &RollExifConfig,
    prefs: &ExportPreferences,
    frame_gps: Option<&FrameGpsOverride>,
) -> Result<PathBuf, String> {
    export_roll_frame_with_gps_and_orientation(
        source_path,
        roll_output_dir,
        dest_file_prefix,
        frame_index,
        config,
        prefs,
        frame_gps,
        None,
    )
}

/// Copies a single frame into `roll_output_dir` with export preferences, optional GPS coordinates/heading,
/// and an optional lossless EXIF Orientation override (written only when the user changed orientation).
pub fn export_roll_frame_with_gps_and_orientation(
    source_path: &Path,
    roll_output_dir: &Path,
    dest_file_prefix: Option<&str>,
    frame_index: usize,
    config: &RollExifConfig,
    prefs: &ExportPreferences,
    frame_gps: Option<&FrameGpsOverride>,
    orientation_override: Option<u16>,
) -> Result<PathBuf, String> {
    if !source_path.exists() {
        return Err("Source scan file does not exist".to_string());
    }
    let raw_file_name = source_path
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or_else(|| "Invalid source filename".to_string())?;
    let target_file_name = match dest_file_prefix {
        Some(prefix) if !prefix.is_empty() => format!("{prefix}_{raw_file_name}"),
        _ => raw_file_name.to_string(),
    };

    let parsed_focal = if config.focal_length.enabled {
        match config.focal_length.value {
            Some(val) => Some(float_to_ur64(val)?),
            None => None,
        }
    } else {
        None
    };

    let parsed_fnumber = if config.f_number.enabled {
        match config.f_number.value {
            Some(val) => Some(float_to_ur64(val)?),
            None => None,
        }
    } else {
        None
    };

    let parsed_shutter =
        if config.exposure_time.enabled && !config.exposure_time.value.trim().is_empty() {
            Some(parse_exposure_time_to_ur64(&config.exposure_time.value)?)
        } else {
            None
        };

    let parsed_iso = if config.iso.enabled {
        match config.iso.value {
            Some(val) => {
                if val == 0 || val > u16::MAX as u32 {
                    return Err(format!("ISO must be between 1 and {}", u16::MAX));
                }
                Some(val as u16)
            }
            None => None,
        }
    } else {
        None
    };

    let resolved_datetime =
        if config.date_time.enabled && !config.date_time.base_date_time.trim().is_empty() {
            Some(compute_frame_sequential_datetime_with_step(
                &config.date_time.base_date_time,
                frame_index,
                config.date_time.auto_increment_per_frame,
                prefs.increment_step_seconds,
            )?)
        } else {
            None
        };

    fs::create_dir_all(roll_output_dir)
        .map_err(|e| format!("Failed to create roll output directory: {e}"))?;

    let same_dir = source_path
        .parent()
        .and_then(|p| p.canonicalize().ok())
        .zip(roll_output_dir.canonicalize().ok())
        .map(|(a, b)| a == b)
        .unwrap_or(false);

    let dest_path = if same_dir && dest_file_prefix.is_none() {
        let stem = source_path
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("frame");
        let ext = source_path
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or("jpg");
        roll_output_dir.join(format!("{stem}_exif.{ext}"))
    } else {
        roll_output_dir.join(&target_file_name)
    };

    fs::copy(source_path, &dest_path)
        .map_err(|e| format!("Failed to copy frame to output folder: {e}"))?;

    let mut metadata = load_metadata_resilient(&dest_path).unwrap_or_else(Metadata::new);
    let scanner_mode = prefs.scanner_exif_mode.trim();
    let keep_scanner_tags = scanner_mode.eq_ignore_ascii_case("keep");
    let original_scanner_label = if scanner_mode.eq_ignore_ascii_case("preserve_in_description") {
        extract_scanner_label_from_metadata(&metadata)
    } else {
        None
    };

    if !keep_scanner_tags {
        // Always stamp Software tag in standard ASCII/English when replacing scanner tags
        metadata.set_tag(ExifTag::Software("Perfs".to_string()));

        if config.make.enabled && !config.make.value.trim().is_empty() {
            metadata.set_tag(ExifTag::Make(config.make.value.trim().to_string()));
        }
        if config.model.enabled && !config.model.value.trim().is_empty() {
            metadata.set_tag(ExifTag::Model(config.model.value.trim().to_string()));
        }
    }

    if config.lens_make.enabled && !config.lens_make.value.trim().is_empty() {
        metadata.set_tag(ExifTag::LensMake(config.lens_make.value.trim().to_string()));
    }
    if config.lens_model.enabled && !config.lens_model.value.trim().is_empty() {
        metadata.set_tag(ExifTag::LensModel(
            config.lens_model.value.trim().to_string(),
        ));
    }
    if let Some(fl) = parsed_focal {
        metadata.set_tag(ExifTag::FocalLength(vec![fl]));
    }
    if let Some(fn_val) = parsed_fnumber {
        metadata.set_tag(ExifTag::FNumber(vec![fn_val]));
    }
    if let Some(exp) = parsed_shutter {
        metadata.set_tag(ExifTag::ExposureTime(vec![exp]));
    }
    if let Some(iso_val) = parsed_iso {
        metadata.set_tag(ExifTag::ISO(vec![iso_val]));
    }
    if let Some(dt_str) = resolved_datetime {
        metadata.set_tag(ExifTag::DateTimeOriginal(dt_str.clone()));
        metadata.set_tag(ExifTag::CreateDate(dt_str.clone()));
        metadata.set_tag(ExifTag::ModifyDate(dt_str));
    }

    let final_desc = compose_final_description(
        config,
        &prefs.scanner_exif_mode,
        original_scanner_label.as_deref(),
    );

    if let Some(desc) = final_desc {
        metadata.set_tag(ExifTag::UserComment(encode_user_comment(&desc)));
        metadata.set_tag(ExifTag::ImageDescription(desc));
    }

    if config.strip_gps {
        let gps_tags: Vec<ExifTag> = (&metadata)
            .into_iter()
            .filter(|t| is_gps_tag(t))
            .cloned()
            .collect();
        for gps_tag in gps_tags {
            metadata.remove_tag(gps_tag);
        }
        metadata.remove_tag(ExifTag::GPSInfo(Vec::new()));
    }

    if let Some(gps) = frame_gps {
        if gps.latitude.is_finite()
            && (-90.0..=90.0).contains(&gps.latitude)
            && gps.longitude.is_finite()
            && (-180.0..=180.0).contains(&gps.longitude)
        {
            metadata.set_tag(ExifTag::GPSLatitudeRef(if gps.latitude >= 0.0 {
                "N".to_string()
            } else {
                "S".to_string()
            }));
            metadata.set_tag(ExifTag::GPSLatitude(decimal_degrees_to_dms_rationals(
                gps.latitude,
            )));
            metadata.set_tag(ExifTag::GPSLongitudeRef(if gps.longitude >= 0.0 {
                "E".to_string()
            } else {
                "W".to_string()
            }));
            metadata.set_tag(ExifTag::GPSLongitude(decimal_degrees_to_dms_rationals(
                gps.longitude,
            )));

            if let Some(heading) = gps.heading_deg {
                if heading.is_finite() && (0.0..=360.0).contains(&heading) {
                    let normalized = heading.rem_euclid(360.0);
                    metadata.set_tag(ExifTag::GPSImgDirectionRef("T".to_string()));
                    metadata.set_tag(ExifTag::GPSImgDirection(vec![uR64 {
                        nominator: (normalized * 100.0).round() as u32,
                        denominator: 100,
                    }]));
                }
            }
        }
    }

    if let Some(orient) = orientation_override {
        if (1..=8).contains(&orient) {
            metadata.set_tag(ExifTag::Orientation(vec![orient]));
        }
    }

    if let Err(primary_err) = metadata.write_to_file(&dest_path) {
        let mut raw_bytes = fs::read(&dest_path)
            .map_err(|e| format!("Failed to read destination frame for EXIF write: {e}"))?;
        if let Some(detected_ext) = detect_file_extension_from_bytes(&raw_bytes) {
            metadata
                .write_to_vec(&mut raw_bytes, detected_ext)
                .map_err(|e| format!("Failed to write EXIF metadata: {e}"))?;
            fs::write(&dest_path, &raw_bytes)
                .map_err(|e| format!("Failed to save updated frame: {e}"))?;
        } else {
            return Err(format!("Failed to write EXIF metadata: {primary_err}"));
        }
    }

    Ok(dest_path)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{FieldToggle, RollDateConfig};
    use image::{Rgb, RgbImage};
    use tempfile::tempdir;

    fn create_sample_jpeg(path: &Path) {
        let mut img = RgbImage::new(240, 160);
        for (x, y, pixel) in img.enumerate_pixels_mut() {
            *pixel = Rgb([(x % 255) as u8, (y % 255) as u8, 180]);
        }
        img.save(path).unwrap();
    }

    #[test]
    fn test_natural_filename_order() {
        let mut names = vec!["Frame_10.jpg", "Frame_2.jpg", "Frame_1.jpg", "Frame_20.jpg"];
        names.sort_by(|a, b| natural_cmp(a, b));
        assert_eq!(
            names,
            vec!["Frame_1.jpg", "Frame_2.jpg", "Frame_10.jpg", "Frame_20.jpg"]
        );
    }

    #[test]
    fn test_sequential_frame_timestamps() {
        let f0 = compute_frame_sequential_datetime("2026-12-05T09:58", 0, true).unwrap();
        let f1 = compute_frame_sequential_datetime("2026-12-05T09:58", 1, true).unwrap();
        let f5 = compute_frame_sequential_datetime("2026-12-05T09:58", 5, true).unwrap();
        let fixed = compute_frame_sequential_datetime("2026-12-05T09:58", 5, false).unwrap();

        assert_eq!(f0, "2026:12:05 09:58:00");
        assert_eq!(f1, "2026:12:05 09:59:00");
        assert_eq!(f5, "2026:12:05 10:03:00");
        assert_eq!(fixed, "2026:12:05 09:58:00");
    }

    #[test]
    fn test_film_roll_frame_export_writes_film_stock_sequential_date_and_strips_gps() {
        let src_dir = tempdir().unwrap();
        let out_dir = tempdir().unwrap();

        let frame1 = src_dir.path().join("0001.jpg");
        let frame2 = src_dir.path().join("0002.jpg");
        create_sample_jpeg(&frame1);
        create_sample_jpeg(&frame2);

        // Seed GPS on frame1 to ensure strip_gps removes it
        let mut seed = Metadata::new();
        seed.set_tag(ExifTag::GPSLatitude(vec![
            uR64 { nominator: 35, denominator: 1 },
            uR64 { nominator: 40, denominator: 1 },
            uR64 { nominator: 0, denominator: 1 },
        ]));
        seed.write_to_file(&frame1).unwrap();
        assert!(read_exif_metadata(&frame1).has_gps);

        let config = RollExifConfig {
            make: FieldToggle {
                enabled: true,
                value: "Leica".to_string(),
            },
            model: FieldToggle {
                enabled: true,
                value: "M6 TTL".to_string(),
            },
            lens_make: FieldToggle {
                enabled: true,
                value: "Leica".to_string(),
            },
            lens_model: FieldToggle {
                enabled: true,
                value: "Summicron-M 35mm f/2 ASPH".to_string(),
            },
            focal_length: FieldToggle {
                enabled: true,
                value: Some(35.0),
            },
            f_number: FieldToggle {
                enabled: true,
                value: Some(2.8),
            },
            exposure_time: FieldToggle {
                enabled: true,
                value: "1/250".to_string(),
            },
            film_stock: FieldToggle {
                enabled: true,
                value: "Fujifilm Japan 400".to_string(),
            },
            iso: FieldToggle {
                enabled: true,
                value: Some(400),
            },
            date_time: RollDateConfig {
                enabled: true,
                base_date_time: "2026-12-05T14:00".to_string(),
                auto_increment_per_frame: true,
            },
            user_comment: FieldToggle {
                enabled: false,
                value: String::new(),
            },
            strip_gps: true,
        };

        let roll_sub = out_dir.path().join("Roll_01_Fuji400");
        let out1 = export_roll_frame(&frame1, &roll_sub, 0, &config).unwrap();
        let out2 = export_roll_frame(&frame2, &roll_sub, 1, &config).unwrap();

        let exif1 = read_exif_metadata(&out1);
        let exif2 = read_exif_metadata(&out2);

        assert_eq!(exif1.make.as_deref(), Some("Leica"));
        assert_eq!(exif1.model.as_deref(), Some("M6 TTL"));
        assert_eq!(exif1.focal_length, Some(35.0));
        assert_eq!(exif1.iso, Some(400));
        assert_eq!(
            exif1.user_comment.as_deref(),
            Some("Film: Fujifilm Japan 400")
        );
        assert_eq!(
            exif1.date_time_original.as_deref(),
            Some("2026:12:05 14:00:00")
        );
        assert_eq!(
            exif2.date_time_original.as_deref(),
            Some("2026:12:05 14:01:00")
        );
        assert!(!exif1.has_gps);
    }

    #[test]
    fn test_export_preferences_custom_step_and_keep_scanner_tags() {
        let src_dir = tempdir().unwrap();
        let out_dir = tempdir().unwrap();

        let frame1 = src_dir.path().join("0001.jpg");
        let frame2 = src_dir.path().join("0002.jpg");
        create_sample_jpeg(&frame1);
        create_sample_jpeg(&frame2);

        // Seed Noritsu scanner Make/Model on frame1 & frame2
        for p in [&frame1, &frame2] {
            let mut m = Metadata::new();
            m.set_tag(ExifTag::Make("NORITSU KOKI".to_string()));
            m.set_tag(ExifTag::Model("QSS-32_33".to_string()));
            m.write_to_file(p).unwrap();
        }

        let mut config = RollExifConfig::default();
        config.make = FieldToggle {
            enabled: true,
            value: "Nikon".to_string(),
        };
        config.model = FieldToggle {
            enabled: true,
            value: "F3".to_string(),
        };
        config.film_stock = FieldToggle {
            enabled: true,
            value: "Kodak Portra 400".to_string(),
        };
        config.date_time = RollDateConfig {
            enabled: true,
            base_date_time: "2026-12-07T10:00:00".to_string(),
            auto_increment_per_frame: true,
        };

        let prefs = ExportPreferences {
            create_roll_subfolders: false,
            increment_step_seconds: 30,
            scanner_exif_mode: "keep".to_string(),
            generate_xmp_sidecar: false,
            export_target_id: None,
        };

        let out1 =
            export_roll_frame_with_options(&frame1, out_dir.path(), None, 0, &config, &prefs)
                .unwrap();
        let out2 =
            export_roll_frame_with_options(&frame2, out_dir.path(), None, 1, &config, &prefs)
                .unwrap();

        let e1 = read_exif_metadata(&out1);
        let e2 = read_exif_metadata(&out2);

        assert_eq!(e1.make.as_deref(), Some("NORITSU KOKI"));
        assert_eq!(e1.model.as_deref(), Some("QSS-32_33"));
        assert_eq!(
            e1.user_comment.as_deref(),
            Some("Camera: Nikon F3 · Film: Kodak Portra 400")
        );
        assert_eq!(
            e1.date_time_original.as_deref(),
            Some("2026:12:07 10:00:00")
        );
        assert_eq!(
            e2.date_time_original.as_deref(),
            Some("2026:12:07 10:00:30")
        );
    }

    #[test]
    fn test_per_frame_lens_override_replaces_only_overridden_frame_optics() {
        let src_dir = tempdir().unwrap();
        let out_dir = tempdir().unwrap();

        let frame1 = src_dir.path().join("0001.jpg");
        let frame2 = src_dir.path().join("0002.jpg");
        create_sample_jpeg(&frame1);
        create_sample_jpeg(&frame2);

        let mut roll_cfg = RollExifConfig::default();
        roll_cfg.make = FieldToggle {
            enabled: true,
            value: "Nikon".to_string(),
        };
        roll_cfg.model = FieldToggle {
            enabled: true,
            value: "F3".to_string(),
        };
        roll_cfg.lens_make = FieldToggle {
            enabled: true,
            value: "Nikon".to_string(),
        };
        roll_cfg.lens_model = FieldToggle {
            enabled: true,
            value: "AI-S Nikkor 50mm f/1.4".to_string(),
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
        roll_cfg.film_stock = FieldToggle {
            enabled: true,
            value: "Kodak Portra 400".to_string(),
        };

        let ov28 = FrameLensOverride {
            lens_make: "Nikon".to_string(),
            lens_model: "AI-S Nikkor 28mm f/2.8".to_string(),
            focal_length: "28".to_string(),
            aperture: "2.8".to_string(),
            shutter_speed: "1/500".to_string(),
        };

        let cfg1 = resolve_effective_frame_config(&roll_cfg, None);
        let cfg2 = resolve_effective_frame_config(&roll_cfg, Some(&ov28));

        let out1 = export_roll_frame(&frame1, out_dir.path(), 0, &cfg1).unwrap();
        let out2 = export_roll_frame(&frame2, out_dir.path(), 1, &cfg2).unwrap();

        let exif1 = read_exif_metadata(&out1);
        let exif2 = read_exif_metadata(&out2);

        // Frame 1 inherits roll default 50mm f/1.4
        assert_eq!(exif1.make.as_deref(), Some("Nikon"));
        assert_eq!(
            exif1.lens_model.as_deref(),
            Some("AI-S Nikkor 50mm f/1.4")
        );
        assert_eq!(exif1.focal_length, Some(50.0));
        assert_eq!(exif1.f_number, Some(1.4));
        assert_eq!(exif1.exposure_time.as_deref(), Some("1/250"));

        // Frame 2 uses 28mm f/2.8 override while keeping roll camera & film stock
        assert_eq!(exif2.make.as_deref(), Some("Nikon"));
        assert_eq!(exif2.model.as_deref(), Some("F3"));
        assert_eq!(
            exif2.lens_model.as_deref(),
            Some("AI-S Nikkor 28mm f/2.8")
        );
        assert_eq!(exif2.focal_length, Some(28.0));
        assert_eq!(exif2.f_number, Some(2.8));
        assert_eq!(exif2.exposure_time.as_deref(), Some("1/500"));
        assert_eq!(
            exif2.user_comment.as_deref(),
            Some("Film: Kodak Portra 400")
        );
    }

    #[test]
    fn test_per_frame_timestamp_override_writes_original_create_and_modify_dates() {
        let in_dir = tempdir().unwrap();
        let out_dir = tempdir().unwrap();

        let frame1 = in_dir.path().join("0001.jpg");
        let frame2 = in_dir.path().join("0002.jpg");
        create_sample_jpeg(&frame1);
        create_sample_jpeg(&frame2);

        let mut roll_cfg = RollExifConfig::default();
        roll_cfg.date_time = RollDateConfig {
            enabled: true,
            base_date_time: "2026-12-09T10:00".to_string(),
            auto_increment_per_frame: true,
        };

        let mut cfg1 = resolve_effective_frame_config(&roll_cfg, None);
        apply_frame_timestamp_override(&mut cfg1, Some("2026:12:09 10:00:00"));

        let mut cfg2 = resolve_effective_frame_config(&roll_cfg, None);
        apply_frame_timestamp_override(&mut cfg2, Some("2026:12:09 14:35:00"));

        let out1 = export_roll_frame(&frame1, out_dir.path(), 0, &cfg1).unwrap();
        let out2 = export_roll_frame(&frame2, out_dir.path(), 1, &cfg2).unwrap();

        let exif1 = read_exif_metadata(&out1);
        let exif2 = read_exif_metadata(&out2);

        assert_eq!(exif1.date_time_original.as_deref(), Some("2026:12:09 10:00:00"));
        assert_eq!(exif1.create_date.as_deref(), Some("2026:12:09 10:00:00"));
        assert!(exif1
            .raw_tags
            .iter()
            .any(|t| t.name == "ModifyDate" && t.value == "2026:12:09 10:00:00"));

        assert_eq!(exif2.date_time_original.as_deref(), Some("2026:12:09 14:35:00"));
        assert_eq!(exif2.create_date.as_deref(), Some("2026:12:09 14:35:00"));
        assert!(exif2
            .raw_tags
            .iter()
            .any(|t| t.name == "ModifyDate" && t.value == "2026:12:09 14:35:00"));
    }

    #[test]
    fn test_export_writes_gps_and_direction_without_modifying_original() {
        let in_dir = tempdir().unwrap();
        let out_dir = tempdir().unwrap();

        let src = in_dir.path().join("scan_001.jpg");
        create_sample_jpeg(&src);
        let original_bytes = fs::read(&src).unwrap();

        let gps = FrameGpsOverride {
            latitude: 22.2819,
            longitude: 114.1585,
            heading_deg: Some(315.0),
            location_name: Some("Central, Hong Kong".to_string()),
            region: Some("Hong Kong".to_string()),
        };

        let cfg = RollExifConfig::default();
        let exported = export_roll_frame_with_gps(
            &src,
            out_dir.path(),
            None,
            0,
            &cfg,
            &ExportPreferences::default(),
            Some(&gps),
        )
        .unwrap();

        assert_eq!(fs::read(&src).unwrap(), original_bytes);
        assert!(!read_exif_metadata(&src).has_gps);

        let exported_exif = read_exif_metadata(&exported);
        assert!(exported_exif.has_gps);
        assert!(exported_exif
            .raw_tags
            .iter()
            .any(|t| t.name == "GPSLatitudeRef" && t.value.contains('N')));
        assert!(exported_exif
            .raw_tags
            .iter()
            .any(|t| t.name == "GPSLongitudeRef" && t.value.contains('E')));
        assert!(exported_exif
            .raw_tags
            .iter()
            .any(|t| t.name == "GPSImgDirection"));
    }

    #[test]
    fn test_orientation_read_thumbnail_and_non_destructive_export() {
        let in_dir = tempdir().unwrap();
        let out_dir = tempdir().unwrap();

        let src = in_dir.path().join("portrait_tag6.jpg");
        create_sample_jpeg(&src);

        // Seed EXIF Orientation = 6 (90° CW) on the 240x160 sample JPEG
        let mut seed = Metadata::new();
        seed.set_tag(ExifTag::Orientation(vec![6]));
        seed.write_to_file(&src).unwrap();

        let original_bytes = fs::read(&src).unwrap();
        let original_mtime = fs::metadata(&src).unwrap().modified().unwrap();

        let loaded = load_single_image_item(&src);
        assert_eq!(loaded.exif.orientation, Some(6));
        assert_eq!(loaded.original_orientation, 6);
        // Orientation 6 swaps 240x160 -> 160x240 in memory for upright thumbnail preview
        assert_eq!(loaded.dimensions, Some((160, 240)));

        let cfg = RollExifConfig::default();
        let prefs = ExportPreferences::default();

        // 1) Export without override preserves existing Orientation = 6
        let unchanged_dir = out_dir.path().join("unchanged");
        let unchanged_copy = export_roll_frame_with_gps_and_orientation(
            &src,
            &unchanged_dir,
            None,
            0,
            &cfg,
            &prefs,
            None,
            None,
        )
        .unwrap();
        assert_eq!(read_exif_metadata(&unchanged_copy).orientation, Some(6));

        // 2) Export with override = 3 overwrites Orientation to 3 on copy only
        let rotated_dir = out_dir.path().join("rotated");
        let rotated_copy = export_roll_frame_with_gps_and_orientation(
            &src,
            &rotated_dir,
            None,
            0,
            &cfg,
            &prefs,
            None,
            Some(3),
        )
        .unwrap();
        assert_eq!(read_exif_metadata(&rotated_copy).orientation, Some(3));

        // Source file must remain completely untouched (bytes, mtime, and Orientation = 6)
        assert_eq!(fs::read(&src).unwrap(), original_bytes);
        assert_eq!(
            fs::metadata(&src).unwrap().modified().unwrap(),
            original_mtime
        );
        assert_eq!(read_exif_metadata(&src).orientation, Some(6));
    }

    #[test]
    fn test_extract_scanner_label_deduplication_and_guards() {
        // 1) Standard Make + Model + Software
        let mut m1 = Metadata::new();
        m1.set_tag(ExifTag::Make("NORITSU KOKI".to_string()));
        m1.set_tag(ExifTag::Model("QSS-32_33".to_string()));
        m1.set_tag(ExifTag::Software("EZ Controller".to_string()));
        assert_eq!(
            extract_scanner_label_from_metadata(&m1).as_deref(),
            Some("NORITSU KOKI QSS-32_33 (EZ Controller)")
        );

        // 2) Model already starts with Make (case-insensitive)
        let mut m2 = Metadata::new();
        m2.set_tag(ExifTag::Make("NORITSU KOKI".to_string()));
        m2.set_tag(ExifTag::Model("Noritsu Koki EZ Controller".to_string()));
        assert_eq!(
            extract_scanner_label_from_metadata(&m2).as_deref(),
            Some("Noritsu Koki EZ Controller")
        );

        // 3) Software already contained inside Model
        let mut m3 = Metadata::new();
        m3.set_tag(ExifTag::Make("NORITSU KOKI".to_string()));
        m3.set_tag(ExifTag::Model("EZ Controller".to_string()));
        m3.set_tag(ExifTag::Software("EZ Controller".to_string()));
        assert_eq!(
            extract_scanner_label_from_metadata(&m3).as_deref(),
            Some("NORITSU KOKI EZ Controller")
        );

        // 4) Software only (no stray parentheses)
        let mut m4 = Metadata::new();
        m4.set_tag(ExifTag::Software("VueScan 9".to_string()));
        assert_eq!(
            extract_scanner_label_from_metadata(&m4).as_deref(),
            Some("VueScan 9")
        );

        // 5) Re-export guard: Software == "Perfs" (case-insensitive)
        let mut m5 = Metadata::new();
        m5.set_tag(ExifTag::Make("Leica".to_string()));
        m5.set_tag(ExifTag::Model("M6".to_string()));
        m5.set_tag(ExifTag::Software("perfs".to_string()));
        assert_eq!(extract_scanner_label_from_metadata(&m5), None);

        // 6) Empty metadata
        let m6 = Metadata::new();
        assert_eq!(extract_scanner_label_from_metadata(&m6), None);
    }

    #[test]
    fn test_preserve_scanner_in_description_mode() {
        let src_dir = tempdir().unwrap();
        let out_dir = tempdir().unwrap();

        let scan_with_tags = src_dir.path().join("0001_noritsu.jpg");
        let scan_without_tags = src_dir.path().join("0002_plain.jpg");
        create_sample_jpeg(&scan_with_tags);
        create_sample_jpeg(&scan_without_tags);

        let mut m = Metadata::new();
        m.set_tag(ExifTag::Make("NORITSU KOKI".to_string()));
        m.set_tag(ExifTag::Model("QSS-32_33".to_string()));
        m.set_tag(ExifTag::Software("EZ Controller".to_string()));
        m.write_to_file(&scan_with_tags).unwrap();

        let prefs = ExportPreferences {
            create_roll_subfolders: false,
            increment_step_seconds: 60,
            scanner_exif_mode: "preserve_in_description".to_string(),
            generate_xmp_sidecar: false,
            export_target_id: None,
        };

        // Case 1: With film & note -> IFD0 replaced, Software="Perfs", Scanner appended
        let mut cfg_full = RollExifConfig::default();
        cfg_full.make = FieldToggle {
            enabled: true,
            value: "Nikon".to_string(),
        };
        cfg_full.model = FieldToggle {
            enabled: true,
            value: "F3".to_string(),
        };
        cfg_full.film_stock = FieldToggle {
            enabled: true,
            value: "Kodak Portra 400".to_string(),
        };
        cfg_full.user_comment = FieldToggle {
            enabled: true,
            value: "Color Six Lab".to_string(),
        };

        let out1 = export_roll_frame_with_options(
            &scan_with_tags,
            &out_dir.path().join("case1"),
            None,
            0,
            &cfg_full,
            &prefs,
        )
        .unwrap();
        let e1 = read_exif_metadata(&out1);
        assert_eq!(e1.make.as_deref(), Some("Nikon"));
        assert_eq!(e1.model.as_deref(), Some("F3"));
        let expected_full =
            "Film: Kodak Portra 400 — Color Six Lab · Scanner: NORITSU KOKI QSS-32_33 (EZ Controller)";
        assert_eq!(e1.image_description.as_deref(), Some(expected_full));
        assert_eq!(e1.user_comment.as_deref(), Some(expected_full));
        let meta1 = load_metadata_resilient(&out1).unwrap();
        let sw1 = meta1.into_iter().find_map(|t| match t {
            ExifTag::Software(v) => clean_exif_string(v),
            _ => None,
        });
        assert_eq!(sw1.as_deref(), Some("Perfs"));

        // Case 2: Without film/note -> only Scanner label written
        let mut cfg_cam_only = RollExifConfig::default();
        cfg_cam_only.make = FieldToggle {
            enabled: true,
            value: "Leica".to_string(),
        };
        cfg_cam_only.model = FieldToggle {
            enabled: true,
            value: "M6".to_string(),
        };
        let out2 = export_roll_frame_with_options(
            &scan_with_tags,
            &out_dir.path().join("case2"),
            None,
            0,
            &cfg_cam_only,
            &prefs,
        )
        .unwrap();
        let e2 = read_exif_metadata(&out2);
        assert_eq!(
            e2.image_description.as_deref(),
            Some("Scanner: NORITSU KOKI QSS-32_33 (EZ Controller)")
        );
        assert_eq!(
            e2.user_comment.as_deref(),
            Some("Scanner: NORITSU KOKI QSS-32_33 (EZ Controller)")
        );

        // Case 3: Without scanner tags -> film/note only
        let out3 = export_roll_frame_with_options(
            &scan_without_tags,
            &out_dir.path().join("case3"),
            None,
            0,
            &cfg_full,
            &prefs,
        )
        .unwrap();
        let e3 = read_exif_metadata(&out3);
        assert_eq!(
            e3.image_description.as_deref(),
            Some("Film: Kodak Portra 400 — Color Six Lab")
        );

        // Case 4: Re-exporting an already exported Perfs file does NOT append film camera as Scanner
        let out4 = export_roll_frame_with_options(
            &out1,
            &out_dir.path().join("case4"),
            None,
            0,
            &cfg_full,
            &prefs,
        )
        .unwrap();
        let e4 = read_exif_metadata(&out4);
        assert_eq!(
            e4.image_description.as_deref(),
            Some("Film: Kodak Portra 400 — Color Six Lab")
        );
        assert_eq!(
            e4.user_comment.as_deref(),
            Some("Film: Kodak Portra 400 — Color Six Lab")
        );
    }
}
