use crate::models::{ExifMetadata, ImageItem, RawExifTag, RollExifConfig};
use crate::thumbnail::generate_thumbnail_and_dimensions;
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
        "jpg" | "jpeg" | "tif" | "tiff" | "webp" | "png"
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

/// Computes the frame timestamp (`T + frame_index minutes` when `auto_increment` is true).
pub fn compute_frame_sequential_datetime(
    base_raw: &str,
    frame_index: usize,
    auto_increment: bool,
) -> Result<String, String> {
    let base = parse_flexible_datetime(base_raw)?;
    let offset_minutes = if auto_increment {
        frame_index as i64
    } else {
        0
    };
    let target = base
        .checked_add_signed(Duration::minutes(offset_minutes))
        .ok_or_else(|| "Sequential frame timestamp overflowed valid date range".to_string())?;
    Ok(target.format(EXIF_DATETIME_FMT).to_string())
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

pub fn load_single_image_item(path: &Path) -> ImageItem {
    let file_name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("unknown")
        .to_string();
    let file_size = fs::metadata(path).map(|m| m.len()).unwrap_or(0);
    let exif = read_exif_metadata(path);

    match generate_thumbnail_and_dimensions(path) {
        Ok((dims, thumb)) => ImageItem {
            path: path.to_string_lossy().to_string(),
            file_name,
            file_size,
            dimensions: Some(dims),
            thumbnail: Some(thumb),
            exif,
            error: None,
        },
        Err(err) => ImageItem {
            path: path.to_string_lossy().to_string(),
            file_name,
            file_size,
            dimensions: None,
            thumbnail: None,
            exif,
            error: Some(err),
        },
    }
}

/// Copies a single frame into `roll_output_dir` and writes the Roll's EXIF config + sequential frame timestamp.
pub fn export_roll_frame(
    source_path: &Path,
    roll_output_dir: &Path,
    frame_index: usize,
    config: &RollExifConfig,
) -> Result<PathBuf, String> {
    if !source_path.exists() {
        return Err("Source scan file does not exist".to_string());
    }
    let file_name = source_path
        .file_name()
        .ok_or_else(|| "Invalid source filename".to_string())?;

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

    let parsed_shutter = if config.exposure_time.enabled && !config.exposure_time.value.trim().is_empty() {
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

    let resolved_datetime = if config.date_time.enabled && !config.date_time.base_date_time.trim().is_empty() {
        Some(compute_frame_sequential_datetime(
            &config.date_time.base_date_time,
            frame_index,
            config.date_time.auto_increment_per_frame,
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

    let dest_path = if same_dir {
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
        roll_output_dir.join(file_name)
    };

    fs::copy(source_path, &dest_path)
        .map_err(|e| format!("Failed to copy frame to output subfolder: {e}"))?;

    let mut metadata = load_metadata_resilient(&dest_path).unwrap_or_else(Metadata::new);

    // Always stamp Software tag in standard ASCII/English for universal photo catalog compatibility
    metadata.set_tag(ExifTag::Software("Perfs".to_string()));

    if config.make.enabled && !config.make.value.trim().is_empty() {
        metadata.set_tag(ExifTag::Make(config.make.value.trim().to_string()));
    }
    if config.model.enabled && !config.model.value.trim().is_empty() {
        metadata.set_tag(ExifTag::Model(config.model.value.trim().to_string()));
    }
    if config.lens_make.enabled && !config.lens_make.value.trim().is_empty() {
        metadata.set_tag(ExifTag::LensMake(config.lens_make.value.trim().to_string()));
    }
    if config.lens_model.enabled && !config.lens_model.value.trim().is_empty() {
        metadata.set_tag(ExifTag::LensModel(config.lens_model.value.trim().to_string()));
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
        metadata.set_tag(ExifTag::CreateDate(dt_str));
    }
    if let Some(desc) = compose_film_description(config) {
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

    metadata
        .write_to_file(&dest_path)
        .map_err(|e| format!("Failed to write EXIF metadata: {e}"))?;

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
}
