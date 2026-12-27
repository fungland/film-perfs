use crate::models::{NegativeChannelStats, NegativeHint};
use base64::{engine::general_purpose::STANDARD, Engine as _};
use image::{codecs::jpeg::JpegEncoder, imageops::FilterType, GenericImageView, RgbImage};
use std::io::Cursor;
use std::path::Path;

const MAX_THUMBNAIL_WIDTH: u32 = 800;
const MAX_THUMBNAIL_HEIGHT: u32 = 800;
const THUMBNAIL_JPEG_QUALITY: u8 = 86;
const NEGATIVE_SAMPLE_MAX_DIM: u32 = 64;

fn percentile_sorted(sorted: &[f32], p: f32) -> f32 {
    if sorted.is_empty() {
        return 0.0;
    }
    let idx = ((sorted.len() - 1) as f32 * p.clamp(0.0, 1.0)).round() as usize;
    sorted[idx.min(sorted.len() - 1)]
}

fn is_orange_base_pixel(r: f32, g: f32, b: f32) -> bool {
    r > 95.0 && (r - b) >= 28.0 && (r - g) >= 10.0 && g >= b
}

/// Lightweight heuristic check on an already-downsampled RGB preview to flag likely film negatives.
/// Never reads disk or modifies pixels.
pub fn analyze_negative_from_rgb(rgb: &RgbImage) -> NegativeHint {
    let (w, h) = rgb.dimensions();
    if w == 0 || h == 0 {
        return NegativeHint {
            is_likely_negative: false,
            confidence: 0.0,
            kind: "unknown".to_string(),
            channel_stats: None,
        };
    }

    let step_x = (w / NEGATIVE_SAMPLE_MAX_DIM).max(1) as usize;
    let step_y = (h / NEGATIVE_SAMPLE_MAX_DIM).max(1) as usize;

    let border_x = ((w as f32) * 0.06).round().max(1.0) as u32;
    let border_y = ((h as f32) * 0.06).round().max(1.0) as u32;
    let top_limit = ((h as f32) * 0.30).round().max(1.0) as u32;
    let bottom_start = ((h as f32) * 0.70).round().min(h.saturating_sub(1) as f32) as u32;

    let mut samples: Vec<(f32, f32, f32, f32)> = Vec::new();
    let mut luminances: Vec<f32> = Vec::new();

    // Inner-88% channel samples for adaptive SVG negative inversion (non-black preferred).
    let mut inner_all_r: Vec<f32> = Vec::new();
    let mut inner_all_g: Vec<f32> = Vec::new();
    let mut inner_all_b: Vec<f32> = Vec::new();
    let mut inner_all_l: Vec<f32> = Vec::new();
    let mut inner_nb_r: Vec<f32> = Vec::new();
    let mut inner_nb_g: Vec<f32> = Vec::new();
    let mut inner_nb_b: Vec<f32> = Vec::new();
    let mut inner_nb_l: Vec<f32> = Vec::new();

    let mut sum_l = 0.0_f64;
    let mut sum_chroma = 0.0_f64;
    let mut dark_count_30 = 0_usize;
    let mut orange_mask_count = 0_usize;

    let mut border_count = 0_usize;
    let mut border_sum_l = 0.0_f64;
    let mut border_orange_count = 0_usize;

    let mut inner_count = 0_usize;
    let mut inner_sum_l = 0.0_f64;

    let mut top_count = 0_usize;
    let mut top_sum_l = 0.0_f64;
    let mut bottom_count = 0_usize;
    let mut bottom_sum_l = 0.0_f64;

    let mut y = 0_u32;
    while y < h {
        let mut x = 0_u32;
        while x < w {
            let p = rgb.get_pixel(x, y);
            let r = p[0] as f32;
            let g = p[1] as f32;
            let b = p[2] as f32;
            let l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            let max_c = r.max(g).max(b);
            let min_c = r.min(g).min(b);
            let chroma = max_c - min_c;
            let is_orange = is_orange_base_pixel(r, g, b);

            samples.push((l, r, g, b));
            luminances.push(l);
            sum_l += l as f64;
            sum_chroma += chroma as f64;
            if l < 30.0 {
                dark_count_30 += 1;
            }
            if is_orange {
                orange_mask_count += 1;
            }

            let is_border = x < border_x || x >= w.saturating_sub(border_x)
                || y < border_y || y >= h.saturating_sub(border_y);
            if is_border {
                border_count += 1;
                border_sum_l += l as f64;
                if is_orange {
                    border_orange_count += 1;
                }
            } else {
                inner_count += 1;
                inner_sum_l += l as f64;
                let rn = r / 255.0;
                let gn = g / 255.0;
                let bn = b / 255.0;
                let ln = l / 255.0;
                inner_all_r.push(rn);
                inner_all_g.push(gn);
                inner_all_b.push(bn);
                inner_all_l.push(ln);
                if r >= 8.0 || g >= 8.0 || b >= 8.0 {
                    inner_nb_r.push(rn);
                    inner_nb_g.push(gn);
                    inner_nb_b.push(bn);
                    inner_nb_l.push(ln);
                }
            }

            if y < top_limit {
                top_count += 1;
                top_sum_l += l as f64;
            }
            if y >= bottom_start {
                bottom_count += 1;
                bottom_sum_l += l as f64;
            }

            x += step_x as u32;
        }
        y += step_y as u32;
    }

    let n = samples.len();
    if n == 0 {
        return NegativeHint {
            is_likely_negative: false,
            confidence: 0.0,
            kind: "unknown".to_string(),
            channel_stats: None,
        };
    }

    let use_nb = inner_nb_r.len() >= 16;
    let (mut cr, mut cg, mut cb, mut cl) = if use_nb {
        (inner_nb_r, inner_nb_g, inner_nb_b, inner_nb_l)
    } else if !inner_all_r.is_empty() {
        (inner_all_r, inner_all_g, inner_all_b, inner_all_l)
    } else {
        let mut fr = Vec::with_capacity(n);
        let mut fg = Vec::with_capacity(n);
        let mut fb = Vec::with_capacity(n);
        let mut fl = Vec::with_capacity(n);
        for &(l, r, g, b) in &samples {
            fr.push(r / 255.0);
            fg.push(g / 255.0);
            fb.push(b / 255.0);
            fl.push(l / 255.0);
        }
        (fr, fg, fb, fl)
    };
    let sort_f32 = |v: &mut Vec<f32>| {
        v.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
    };
    sort_f32(&mut cr);
    sort_f32(&mut cg);
    sort_f32(&mut cb);
    sort_f32(&mut cl);
    let channel_stats = Some(NegativeChannelStats {
        r_low: percentile_sorted(&cr, 0.02),
        r_high: percentile_sorted(&cr, 0.98),
        g_low: percentile_sorted(&cg, 0.02),
        g_high: percentile_sorted(&cg, 0.98),
        b_low: percentile_sorted(&cb, 0.02),
        b_high: percentile_sorted(&cb, 0.98),
        l_low: percentile_sorted(&cl, 0.02),
        l_high: percentile_sorted(&cl, 0.98),
    });

    luminances.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
    let mean_l = (sum_l / n as f64) as f32;
    let mean_chroma = (sum_chroma / n as f64) as f32;
    let p10_l = percentile_sorted(&luminances, 0.10);
    let p25_l = percentile_sorted(&luminances, 0.25);
    let p50_l = percentile_sorted(&luminances, 0.50);
    let p75_l = percentile_sorted(&luminances, 0.75);
    let p90_l = percentile_sorted(&luminances, 0.90);

    let dark_frac_30 = dark_count_30 as f32 / n as f32;
    let orange_mask_frac = orange_mask_count as f32 / n as f32;
    let border_orange_frac = if border_count > 0 {
        border_orange_count as f32 / border_count as f32
    } else {
        0.0
    };
    let border_mean_l = if border_count > 0 {
        (border_sum_l / border_count as f64) as f32
    } else {
        mean_l
    };
    let inner_mean_l = if inner_count > 0 {
        (inner_sum_l / inner_count as f64) as f32
    } else {
        mean_l
    };
    let top_mean_l = if top_count > 0 {
        (top_sum_l / top_count as f64) as f32
    } else {
        mean_l
    };
    let bottom_mean_l = if bottom_count > 0 {
        (bottom_sum_l / bottom_count as f64) as f32
    } else {
        mean_l
    };

    // Analyze brightest 25% (shadows / rebate on negatives) and darkest 25% (highlights on negatives)
    let mut bright_count = 0_usize;
    let mut bright_orange_count = 0_usize;
    let mut dark_q_count = 0_usize;
    let mut cyan_highlight_count = 0_usize;

    for &(l, r, g, b) in &samples {
        if l >= p75_l {
            bright_count += 1;
            if is_orange_base_pixel(r, g, b) {
                bright_orange_count += 1;
            }
        }
        if l <= p25_l {
            dark_q_count += 1;
            if b >= r - 5.0 || g >= r {
                cyan_highlight_count += 1;
            }
        }
    }

    let strong_orange_shadow_frac = if bright_count > 0 {
        bright_orange_count as f32 / bright_count as f32
    } else {
        0.0
    };
    let cyan_highlight_frac = if dark_q_count > 0 {
        cyan_highlight_count as f32 / dark_q_count as f32
    } else {
        0.0
    };

    if mean_chroma < 10.0 {
        // Monochrome negative heuristic: require multiple converging cues.
        let mut score = 0.0_f32;
        if border_mean_l >= 195.0 && border_mean_l > inner_mean_l + 28.0 {
            score += 0.45;
        }
        if mean_l >= 150.0
            && p50_l >= 155.0
            && dark_frac_30 < 0.06
            && p10_l < 115.0
            && (p90_l - p10_l) >= 55.0
        {
            score += 0.40;
        }
        if bottom_mean_l - top_mean_l >= 20.0 {
            score += 0.25;
        }
        let confidence = score.clamp(0.0, 1.0);
        return NegativeHint {
            is_likely_negative: confidence >= 0.68,
            confidence,
            kind: "monochrome".to_string(),
            channel_stats,
        };
    }

    // Color negative (C-41 orange mask) heuristic.
    // Guard against warm sunsets / positive photos whose brightest pixels are neutral white.
    if strong_orange_shadow_frac < 0.30 {
        let capped = (orange_mask_frac * 0.25).clamp(0.0, 0.25);
        return NegativeHint {
            is_likely_negative: false,
            confidence: capped,
            kind: "color".to_string(),
            channel_stats,
        };
    }

    let mut score = 0.0_f32;
    if orange_mask_frac >= 0.45 {
        score += 0.35;
    } else if orange_mask_frac >= 0.30 {
        score += 0.20;
    }

    if strong_orange_shadow_frac >= 0.70 {
        score += 0.30;
    } else if strong_orange_shadow_frac >= 0.45 {
        score += 0.18;
    }

    if border_orange_frac >= 0.65 {
        score += 0.20;
    } else if border_orange_frac >= 0.40 {
        score += 0.10;
    }

    if cyan_highlight_frac >= 0.50 {
        score += 0.20;
    } else if cyan_highlight_frac >= 0.30 {
        score += 0.10;
    }

    if bottom_mean_l - top_mean_l >= 18.0 && dark_frac_30 < 0.10 {
        score += 0.10;
    }

    let confidence = score.clamp(0.0, 1.0);
    NegativeHint {
        is_likely_negative: confidence >= 0.65,
        confidence,
        kind: "color".to_string(),
        channel_stats,
    }
}

/// Applies an EXIF Orientation tag (1..=8) to an in-memory decoded image so preview thumbnails
/// render upright without touching or re-encoding the original scan file on disk.
pub fn apply_exif_orientation(
    img: image::DynamicImage,
    orientation: u16,
) -> image::DynamicImage {
    match orientation {
        2 => img.fliph(),
        3 => img.rotate180(),
        4 => img.flipv(),
        5 => img.rotate90().fliph(),
        6 => img.rotate90(),
        7 => img.rotate270().fliph(),
        8 => img.rotate270(),
        _ => img,
    }
}

/// Generates a crisp upright JPEG data-URL thumbnail (max 800px width/height) applying
/// `original_orientation` strictly in memory, returning `(dimensions, data_url, negative_hint)`.
pub fn generate_thumbnail_dimensions_and_hint_with_orientation(
    path: &Path,
    original_orientation: u16,
) -> Result<((u32, u32), String, NegativeHint), String> {
    let reader = image::ImageReader::open(path)
        .map_err(|e| format!("Failed to open image for thumbnail: {e}"))?
        .with_guessed_format()
        .map_err(|e| format!("Failed to guess image format: {e}"))?;

    let decoded = reader
        .decode()
        .map_err(|e| format!("Failed to decode image: {e}"))?;

    let img = apply_exif_orientation(decoded, original_orientation);
    let (width, height) = img.dimensions();
    let thumb = if width > MAX_THUMBNAIL_WIDTH || height > MAX_THUMBNAIL_HEIGHT {
        img.resize(
            MAX_THUMBNAIL_WIDTH,
            MAX_THUMBNAIL_HEIGHT,
            FilterType::CatmullRom,
        )
    } else {
        img
    };

    let rgb_thumb = thumb.to_rgb8();
    let negative_hint = analyze_negative_from_rgb(&rgb_thumb);

    let mut jpeg_bytes = Vec::with_capacity(32 * 1024);
    {
        let mut cursor = Cursor::new(&mut jpeg_bytes);
        let mut encoder = JpegEncoder::new_with_quality(&mut cursor, THUMBNAIL_JPEG_QUALITY);
        encoder
            .encode_image(&rgb_thumb)
            .map_err(|e| format!("Failed to encode thumbnail JPEG: {e}"))?;
    }

    let encoded = STANDARD.encode(&jpeg_bytes);
    Ok((
        (width, height),
        format!("data:image/jpeg;base64,{encoded}"),
        negative_hint,
    ))
}

/// Generates a crisp JPEG data-URL thumbnail (max 800px width/height) and returns
/// `(dimensions, data_url, negative_hint)`.
pub fn generate_thumbnail_dimensions_and_hint(
    path: &Path,
) -> Result<((u32, u32), String, NegativeHint), String> {
    generate_thumbnail_dimensions_and_hint_with_orientation(path, 1)
}

#[cfg(test)]
/// Generates a crisp JPEG data-URL thumbnail (max 800px width/height) and returns `(dimensions, data_url)`.
pub fn generate_thumbnail_and_dimensions(path: &Path) -> Result<((u32, u32), String), String> {
    generate_thumbnail_dimensions_and_hint(path).map(|(dims, data_url, _)| (dims, data_url))
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::Rgb;

    fn decode_data_url_dimensions(data_url: &str) -> (u32, u32) {
        let b64 = data_url
            .strip_prefix("data:image/jpeg;base64,")
            .expect("expected JPEG data URL prefix");
        let bytes = STANDARD.decode(b64).expect("valid base64 JPEG");
        let img = image::load_from_memory(&bytes).expect("decodable JPEG");
        img.dimensions()
    }

    #[test]
    fn test_generate_thumbnail_downscales_to_retina_size() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("large.jpg");
        let src = RgbImage::from_pixel(2400, 1600, Rgb([120, 140, 160]));
        src.save(&path).unwrap();

        let (orig_dims, data_url) = generate_thumbnail_and_dimensions(&path).unwrap();
        assert_eq!(orig_dims, (2400, 1600));
        assert_eq!(decode_data_url_dimensions(&data_url), (800, 533));
    }

    #[test]
    fn test_generate_thumbnail_does_not_upscale_small_image() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("small.jpg");
        let src = RgbImage::from_pixel(400, 300, Rgb([90, 110, 130]));
        src.save(&path).unwrap();

        let (orig_dims, data_url) = generate_thumbnail_and_dimensions(&path).unwrap();
        assert_eq!(orig_dims, (400, 300));
        assert_eq!(decode_data_url_dimensions(&data_url), (400, 300));
    }

    #[test]
    fn test_detects_c41_color_negative() {
        let mut img = RgbImage::new(120, 80);
        for y in 0..80 {
            for x in 0..120 {
                let is_border = x < 8 || x >= 112 || y < 6 || y >= 74;
                if is_border {
                    // Bright orange C-41 film base rebate
                    img.put_pixel(x, y, Rgb([218, 138, 86]));
                } else if y < 30 {
                    // Inverted sky (dark cyan-blue)
                    img.put_pixel(x, y, Rgb([42, 78, 108]));
                } else {
                    // Inverted midtones/shadows (warm orange base)
                    img.put_pixel(x, y, Rgb([195, 128, 82]));
                }
            }
        }
        let hint = analyze_negative_from_rgb(&img);
        assert!(hint.is_likely_negative, "expected color negative: {hint:?}");
        assert_eq!(hint.kind, "color");
    }

    #[test]
    fn test_detects_monochrome_negative() {
        let mut img = RgbImage::new(120, 80);
        for y in 0..80 {
            for x in 0..120 {
                let is_border = x < 8 || x >= 112 || y < 6 || y >= 74;
                let v = if is_border {
                    238 // Bright clear film base rebate
                } else if y < 28 {
                    92 // Dark inverted sky
                } else if y < 56 {
                    178 // Bright mid-shadows
                } else {
                    192 // Bright foreground shadows
                };
                img.put_pixel(x, y, Rgb([v, v, v]));
            }
        }
        let hint = analyze_negative_from_rgb(&img);
        assert!(hint.is_likely_negative, "expected mono negative: {hint:?}");
        assert_eq!(hint.kind, "monochrome");
    }

    #[test]
    fn test_positive_landscape_not_flagged() {
        let mut img = RgbImage::new(120, 80);
        for y in 0..80 {
            for x in 0..120 {
                if y < 35 {
                    img.put_pixel(x, y, Rgb([145, 185, 225])); // Bright blue sky
                } else {
                    img.put_pixel(x, y, Rgb([55, 82, 48])); // Darker green ground
                }
            }
        }
        let hint = analyze_negative_from_rgb(&img);
        assert!(!hint.is_likely_negative, "positive landscape should not flag: {hint:?}");
    }

    #[test]
    fn test_warm_sunset_positive_not_flagged() {
        let mut img = RgbImage::new(120, 80);
        for y in 0..80 {
            for x in 0..120 {
                if (x as i32 - 60).pow(2) + (y as i32 - 28).pow(2) < 28 * 28 {
                    // Bright neutral white/yellow sun disk in brightest quartile
                    img.put_pixel(x, y, Rgb([250, 246, 232]));
                } else if y < 48 {
                    // Warm orange sunset sky
                    img.put_pixel(x, y, Rgb([220, 128, 60]));
                } else {
                    // Dark silhouette foreground
                    img.put_pixel(x, y, Rgb([28, 22, 18]));
                }
            }
        }
        let hint = analyze_negative_from_rgb(&img);
        assert!(!hint.is_likely_negative, "warm sunset should not flag: {hint:?}");
    }

    #[test]
    fn test_channel_stats_captures_c41_orange_base_ignoring_black_border() {
        let mut img = RgbImage::new(120, 80);
        for y in 0..80 {
            for x in 0..120 {
                let is_outer_mask = x < 4 || x >= 116 || y < 3 || y >= 77;
                if is_outer_mask {
                    // Pure black scanner mask around the frame
                    img.put_pixel(x, y, Rgb([0, 0, 0]));
                } else if y < 30 {
                    // Inverted sky (dark cyan-blue highlights)
                    img.put_pixel(x, y, Rgb([48, 86, 118]));
                } else {
                    // C-41 orange film base shadows
                    img.put_pixel(x, y, Rgb([218, 138, 86]));
                }
            }
        }
        let hint = analyze_negative_from_rgb(&img);
        let stats = hint.channel_stats.expect("expected channel stats");
        assert!(
            stats.r_high > stats.g_high && stats.g_high > stats.b_high,
            "expected C-41 orange mask ordering r_high > g_high > b_high: {stats:?}"
        );
        assert!(
            stats.r_low > 0.10 && stats.g_low > 0.20 && stats.b_low > 0.25,
            "black scanner mask should not drag inner low percentiles to zero: {stats:?}"
        );
    }

    #[test]
    fn test_apply_exif_orientation_all_variants() {
        // 3x2 asymmetric test image with a distinct red marker at top-left (0, 0)
        let mut raw = RgbImage::from_pixel(3, 2, Rgb([10, 20, 30]));
        raw.put_pixel(0, 0, Rgb([255, 0, 0]));
        let base = image::DynamicImage::ImageRgb8(raw);

        // 1: identity -> (0,0) stays (0,0), dims 3x2
        let o1 = apply_exif_orientation(base.clone(), 1);
        assert_eq!(o1.dimensions(), (3, 2));
        assert_eq!(o1.to_rgb8().get_pixel(0, 0), &Rgb([255, 0, 0]));

        // 2: fliph -> (0,0) moves to (2,0), dims 3x2
        let o2 = apply_exif_orientation(base.clone(), 2);
        assert_eq!(o2.dimensions(), (3, 2));
        assert_eq!(o2.to_rgb8().get_pixel(2, 0), &Rgb([255, 0, 0]));

        // 3: 180 -> (0,0) moves to (2,1), dims 3x2
        let o3 = apply_exif_orientation(base.clone(), 3);
        assert_eq!(o3.dimensions(), (3, 2));
        assert_eq!(o3.to_rgb8().get_pixel(2, 1), &Rgb([255, 0, 0]));

        // 4: flipv -> (0,0) moves to (0,1), dims 3x2
        let o4 = apply_exif_orientation(base.clone(), 4);
        assert_eq!(o4.dimensions(), (3, 2));
        assert_eq!(o4.to_rgb8().get_pixel(0, 1), &Rgb([255, 0, 0]));

        // 5: transpose -> (0,0) stays (0,0), dims 2x3
        let o5 = apply_exif_orientation(base.clone(), 5);
        assert_eq!(o5.dimensions(), (2, 3));
        assert_eq!(o5.to_rgb8().get_pixel(0, 0), &Rgb([255, 0, 0]));

        // 6: 90 CW -> (0,0) moves to (1,0), dims 2x3
        let o6 = apply_exif_orientation(base.clone(), 6);
        assert_eq!(o6.dimensions(), (2, 3));
        assert_eq!(o6.to_rgb8().get_pixel(1, 0), &Rgb([255, 0, 0]));

        // 7: transverse -> (0,0) moves to (1,2), dims 2x3
        let o7 = apply_exif_orientation(base.clone(), 7);
        assert_eq!(o7.dimensions(), (2, 3));
        assert_eq!(o7.to_rgb8().get_pixel(1, 2), &Rgb([255, 0, 0]));

        // 8: 270 CW / 90 CCW -> (0,0) moves to (0,2), dims 2x3
        let o8 = apply_exif_orientation(base, 8);
        assert_eq!(o8.dimensions(), (2, 3));
        assert_eq!(o8.to_rgb8().get_pixel(0, 2), &Rgb([255, 0, 0]));
    }
}
