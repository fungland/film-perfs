use chrono::NaiveDate;
use image::imageops::FilterType;
use image::{DynamicImage, GenericImageView, ImageFormat, Luma, Rgb, RgbImage};
use regex::Regex;
use serde::Serialize;
use std::io::Cursor;
use std::path::Path;
use std::sync::OnceLock;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DateOrder {
    Ymd,
    Dmy,
}

impl DateOrder {
    pub fn from_str_lossy(raw: &str) -> Self {
        let lower = raw.trim().to_ascii_lowercase();
        if lower == "dmy" || lower == "dd/mm/yy" || lower == "dd-mm-yy" || lower == "ddmmyy" {
            Self::Dmy
        } else {
            Self::Ymd
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DateImprintMatch {
    pub path: String,
    pub detected_date: Option<String>,
    pub raw_text: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DateImprintProgressEvent {
    pub completed: usize,
    pub total: usize,
    pub matched: usize,
    pub current_file: String,
}

/// Inspects the bottom-right corner of a scanned film frame, isolates quartz-back
/// digits, runs offline native OS OCR, and returns a normalized `YYYY-MM-DD` date.
pub fn detect_single_date_imprint(path_str: &str, order: DateOrder) -> DateImprintMatch {
    let path = Path::new(path_str);
    let img = match image::open(path) {
        Ok(img) => img,
        Err(err) => {
            return DateImprintMatch {
                path: path_str.to_string(),
                detected_date: None,
                raw_text: None,
                error: Some(format!("Failed to open image: {err}")),
            };
        }
    };

    let roi = crop_and_scale_bottom_right_roi(&img);
    let mut last_raw_text: Option<String> = None;

    // Pass A: High-contrast orange/red quartz LED digit isolation.
    if let Some(png_bytes) = build_orange_red_quartz_png(&roi) {
        match recognize_text_from_png(&png_bytes) {
            Ok(text) => {
                if !text.trim().is_empty() {
                    last_raw_text = Some(text.clone());
                }
                if let Some(date) = parse_film_date(&text, order) {
                    return DateImprintMatch {
                        path: path_str.to_string(),
                        detected_date: Some(date),
                        raw_text: Some(text),
                        error: None,
                    };
                }
            }
            Err(err) => {
                return DateImprintMatch {
                    path: path_str.to_string(),
                    detected_date: None,
                    raw_text: last_raw_text,
                    error: Some(err),
                };
            }
        }
    }

    // Pass B: Bright luminance isolation fallback (handles B&W film or white/yellow stamps).
    if let Some(png_bytes) = build_bright_luma_fallback_png(&roi) {
        match recognize_text_from_png(&png_bytes) {
            Ok(text) => {
                if !text.trim().is_empty() && last_raw_text.is_none() {
                    last_raw_text = Some(text.clone());
                }
                if let Some(date) = parse_film_date(&text, order) {
                    return DateImprintMatch {
                        path: path_str.to_string(),
                        detected_date: Some(date),
                        raw_text: Some(text),
                        error: None,
                    };
                }
            }
            Err(err) => {
                return DateImprintMatch {
                    path: path_str.to_string(),
                    detected_date: None,
                    raw_text: last_raw_text,
                    error: Some(err),
                };
            }
        }
    }

    // Pass C: Padded full-color ROI fallback for crisp non-segmented digital stamps.
    if let Some(png_bytes) = build_raw_padded_roi_png(&roi) {
        if let Ok(text) = recognize_text_from_png(&png_bytes) {
            if !text.trim().is_empty() && last_raw_text.is_none() {
                last_raw_text = Some(text.clone());
            }
            if let Some(date) = parse_film_date(&text, order) {
                return DateImprintMatch {
                    path: path_str.to_string(),
                    detected_date: Some(date),
                    raw_text: Some(text),
                    error: None,
                };
            }
        }
    }

    DateImprintMatch {
        path: path_str.to_string(),
        detected_date: None,
        raw_text: last_raw_text,
        error: None,
    }
}

fn crop_and_scale_bottom_right_roi(img: &DynamicImage) -> RgbImage {
    let (w, h) = img.dimensions();
    let x0 = ((w as f32) * 0.66).floor() as u32;
    let y0 = ((h as f32) * 0.82).floor() as u32;
    let roi_w = w.saturating_sub(x0).max(1);
    let roi_h = h.saturating_sub(y0).max(1);

    let cropped = img.crop_imm(x0.min(w.saturating_sub(1)), y0.min(h.saturating_sub(1)), roi_w, roi_h);

    // Normalize crop height into [220, 320] while capping width to 900px so
    // tiny thumbnails upscale cleanly and huge TIFFs process quickly.
    let target_h = if roi_h < 220 {
        240
    } else if roi_h > 320 {
        300
    } else {
        roi_h
    };
    let scale = (target_h as f32) / (roi_h as f32);
    let mut target_w = ((roi_w as f32) * scale).round().max(16.0) as u32;
    let mut final_h = target_h.max(16);
    if target_w > 900 {
        let down = 900.0 / (target_w as f32);
        target_w = 900;
        final_h = ((final_h as f32) * down).round().max(16.0) as u32;
    }

    if target_w == roi_w && final_h == roi_h {
        cropped.to_rgb8()
    } else {
        cropped
            .resize_exact(target_w, final_h, FilterType::Triangle)
            .to_rgb8()
    }
}

/// Isolates glowing orange/red quartz LED digits (`R - B` and `R - G` contrast)
/// into a dark-on-white padded binary image for OCR.
fn build_orange_red_quartz_png(roi: &RgbImage) -> Option<Vec<u8>> {
    let (w, h) = roi.dimensions();
    if w < 8 || h < 8 {
        return None;
    }

    let mut scores = vec![0.0f32; (w * h) as usize];
    let mut max_score = 0.0f32;

    for (idx, pixel) in roi.pixels().enumerate() {
        let r = pixel[0] as f32;
        let g = pixel[1] as f32;
        let b = pixel[2] as f32;
        let rb = (r - b).max(0.0);
        let rg = (r - g * 0.72).max(0.0);
        if r > 110.0 && rb > 38.0 && rg > 8.0 {
            let score = (rb * 0.65 + rg * 0.35 + (r - 110.0) * 0.35).min(255.0);
            scores[idx] = score;
            if score > max_score {
                max_score = score;
            }
        }
    }

    if max_score < 48.0 {
        return None;
    }

    let threshold = (max_score * 0.42).max(52.0);
    let mask: Vec<bool> = scores.iter().map(|&s| s >= threshold).collect();
    let fg_count = mask.iter().filter(|&&v| v).count();
    let total = mask.len();
    if fg_count < 18 || fg_count > (total * 45) / 100 {
        return None;
    }

    encode_dilated_dark_on_white_png(w, h, &mask, 24)
}

/// Bright-digit luminance mask fallback for B&W scans or white/pale-yellow imprints.
fn build_bright_luma_fallback_png(roi: &RgbImage) -> Option<Vec<u8>> {
    let (w, h) = roi.dimensions();
    if w < 8 || h < 8 {
        return None;
    }

    let gray = DynamicImage::ImageRgb8(roi.clone()).to_luma8();
    let mut max_luma = 0u8;
    for Luma([v]) in gray.pixels() {
        if *v > max_luma {
            max_luma = *v;
        }
    }

    if max_luma < 175 {
        return None;
    }

    let threshold = ((max_luma as f32) * 0.78).max(175.0) as u8;
    let mask: Vec<bool> = gray.pixels().map(|Luma([v])| *v >= threshold).collect();
    let fg_count = mask.iter().filter(|&&v| v).count();
    let total = mask.len();
    if fg_count < 18 || fg_count > (total * 45) / 100 {
        return None;
    }

    encode_dilated_dark_on_white_png(w, h, &mask, 24)
}

fn build_raw_padded_roi_png(roi: &RgbImage) -> Option<Vec<u8>> {
    let (w, h) = roi.dimensions();
    if w < 8 || h < 8 {
        return None;
    }
    let pad = 16u32;
    let mut padded = RgbImage::from_pixel(w + pad * 2, h + pad * 2, Rgb([255, 255, 255]));
    for y in 0..h {
        for x in 0..w {
            padded.put_pixel(x + pad, y + pad, *roi.get_pixel(x, y));
        }
    }
    encode_rgb_png(&padded)
}

/// Applies a 1px 3x3 morphological dilation on foreground pixels to bridge tiny
/// 7-segment LED gaps, inverts to black digits on white background, and pads.
fn encode_dilated_dark_on_white_png(w: u32, h: u32, mask: &[bool], pad: u32) -> Option<Vec<u8>> {
    let out_w = w + pad * 2;
    let out_h = h + pad * 2;
    let mut out = RgbImage::from_pixel(out_w, out_h, Rgb([255, 255, 255]));

    for y in 0..h {
        let y_min = y.saturating_sub(1);
        let y_max = (y + 1).min(h - 1);
        for x in 0..w {
            let x_min = x.saturating_sub(1);
            let x_max = (x + 1).min(w - 1);
            let mut active = false;
            'neighbor: for ny in y_min..=y_max {
                for nx in x_min..=x_max {
                    if mask[(ny * w + nx) as usize] {
                        active = true;
                        break 'neighbor;
                    }
                }
            }
            if active {
                out.put_pixel(x + pad, y + pad, Rgb([0, 0, 0]));
            }
        }
    }

    encode_rgb_png(&out)
}

fn encode_rgb_png(img: &RgbImage) -> Option<Vec<u8>> {
    let mut buf = Cursor::new(Vec::new());
    DynamicImage::ImageRgb8(img.clone())
        .write_to(&mut buf, ImageFormat::Png)
        .ok()?;
    Some(buf.into_inner())
}

#[cfg(target_os = "macos")]
fn recognize_text_from_png(png_bytes: &[u8]) -> Result<String, String> {
    use objc2::rc::autoreleasepool;
    use objc2::AnyThread;
    use objc2_foundation::{NSArray, NSData, NSDictionary};
    use objc2_vision::{
        VNImageRequestHandler, VNRecognizeTextRequest, VNRequest, VNRequestTextRecognitionLevel,
    };

    autoreleasepool(|_| unsafe {
        let ns_data = NSData::with_bytes(png_bytes);
        let options = NSDictionary::new();
        let handler = VNImageRequestHandler::initWithData_options(
            VNImageRequestHandler::alloc(),
            &ns_data,
            &options,
        );

        let text_request = VNRecognizeTextRequest::init(VNRecognizeTextRequest::alloc());
        text_request.setRecognitionLevel(VNRequestTextRecognitionLevel::Accurate);
        text_request.setUsesLanguageCorrection(false);

        let base_request: &VNRequest = text_request.as_ref();
        let requests = NSArray::from_slice(&[base_request]);
        if let Err(err) = handler.performRequests_error(&requests) {
            return Err(format!("Vision OCR failed: {err:?}"));
        }

        let mut lines = Vec::new();
        if let Some(observations) = text_request.results() {
            for observation in observations.iter() {
                let candidates = observation.topCandidates(1);
                if let Some(best) = candidates.firstObject() {
                    let s = best.string().to_string();
                    let trimmed = s.trim();
                    if !trimmed.is_empty() {
                        lines.push(trimmed.to_string());
                    }
                }
            }
        }

        Ok(lines.join(" "))
    })
}

#[cfg(target_os = "windows")]
fn recognize_text_from_png(png_bytes: &[u8]) -> Result<String, String> {
    use windows::core::HSTRING;
    use windows::Globalization::Language;
    use windows::Graphics::Imaging::BitmapDecoder;
    use windows::Media::Ocr::OcrEngine;
    use windows::Storage::Streams::{DataWriter, InMemoryRandomAccessStream};

    let stream = InMemoryRandomAccessStream::new()
        .map_err(|e| format!("Failed to create Windows OCR stream: {e}"))?;
    {
        let out_stream = stream
            .GetOutputStreamAt(0)
            .map_err(|e| format!("Failed to open OCR output stream: {e}"))?;
        let writer = DataWriter::CreateDataWriter(&out_stream)
            .map_err(|e| format!("Failed to create OCR DataWriter: {e}"))?;
        writer
            .WriteBytes(png_bytes)
            .map_err(|e| format!("Failed to write OCR PNG bytes: {e}"))?;
        writer
            .StoreAsync()
            .map_err(|e| format!("Failed to store OCR bytes: {e}"))?
            .join()
            .map_err(|e| format!("Failed to finalize OCR stream store: {e}"))?;
        writer
            .FlushAsync()
            .map_err(|e| format!("Failed to flush OCR stream: {e}"))?
            .join()
            .map_err(|e| format!("Failed to complete OCR stream flush: {e}"))?;
        let _ = writer.DetachStream();
    }
    stream
        .Seek(0)
        .map_err(|e| format!("Failed to rewind OCR stream: {e}"))?;

    let decoder = BitmapDecoder::CreateAsync(&stream)
        .map_err(|e| format!("Failed to create BitmapDecoder: {e}"))?
        .join()
        .map_err(|e| format!("Failed to decode PNG crop for OCR: {e}"))?;
    let bitmap = decoder
        .GetSoftwareBitmapAsync()
        .map_err(|e| format!("Failed to acquire SoftwareBitmap: {e}"))?
        .join()
        .map_err(|e| format!("Failed to build SoftwareBitmap: {e}"))?;

    let engine = OcrEngine::TryCreateFromUserProfileLanguages().or_else(|_| {
        let lang = Language::CreateLanguage(&HSTRING::from("en-US"))
            .map_err(|e| format!("Windows OCR language unavailable: {e}"))?;
        OcrEngine::TryCreateFromLanguage(&lang)
            .map_err(|e| format!("Windows OcrEngine unavailable: {e}"))
    })?;

    let ocr_result = engine
        .RecognizeAsync(&bitmap)
        .map_err(|e| format!("Failed to start Windows OCR: {e}"))?
        .join()
        .map_err(|e| format!("Windows OCR failed: {e}"))?;
    let text = ocr_result
        .Text()
        .map_err(|e| format!("Failed to read Windows OCR text: {e}"))?;
    Ok(text.to_string())
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
fn recognize_text_from_png(_png_bytes: &[u8]) -> Result<String, String> {
    Err("Offline OCR is only supported on macOS and Windows".to_string())
}

fn normalize_ocr_date_text(raw: &str) -> String {
    raw.chars()
        .map(|c| match c {
            'O' | 'o' | 'D' | 'Q' => '0',
            'I' | 'l' | '|' | '!' => '1',
            'Z' | 'z' => '2',
            'S' | 's' => '5',
            'G' | 'b' => '6',
            'T' => '7',
            'B' => '8',
            'g' | 'q' => '9',
            '‘' | '’' | '′' | '`' | '＇' => '\'',
            '．' | '。' => '.',
            '／' => '/',
            '－' | '–' | '—' => '-',
            other => other,
        })
        .collect()
}

fn infer_four_digit_year(num: u32) -> Option<i32> {
    if (1970..=2029).contains(&num) {
        Some(num as i32)
    } else if (70..=99).contains(&num) {
        Some((1900 + num) as i32)
    } else if num <= 29 {
        Some((2000 + num) as i32)
    } else {
        None
    }
}

fn validate_ymd(year: i32, month: u32, day: u32) -> Option<String> {
    let d = NaiveDate::from_ymd_opt(year, month, day)?;
    Some(d.format("%Y-%m-%d").to_string())
}

fn try_three_numbers(
    a: u32,
    b: u32,
    c: u32,
    a_has_quote: bool,
    c_has_quote: bool,
    a_len: usize,
    c_len: usize,
    order: DateOrder,
) -> Option<String> {
    // 4-digit year first -> always YMD
    if a_len == 4 {
        if let Some(y) = infer_four_digit_year(a) {
            if let Some(valid) = validate_ymd(y, b, c) {
                return Some(valid);
            }
        }
        return None;
    }

    // 4-digit year last -> DMY primary, MDY fallback
    if c_len == 4 {
        if let Some(y) = infer_four_digit_year(c) {
            if let Some(valid) = validate_ymd(y, b, a) {
                return Some(valid);
            }
            if let Some(valid) = validate_ymd(y, a, b) {
                return Some(valid);
            }
        }
        return None;
    }

    if a_len > 2 || b > 31 || c_len > 2 {
        return None;
    }

    // Explicit quartz apostrophe marker strongly indicates which side is the 2-digit year
    if a_has_quote && !c_has_quote {
        if let Some(y) = infer_four_digit_year(a) {
            if let Some(valid) = validate_ymd(y, b, c) {
                return Some(valid);
            }
        }
        return None;
    }

    if c_has_quote && !a_has_quote {
        if let Some(y) = infer_four_digit_year(c) {
            if let Some(valid) = validate_ymd(y, b, a) {
                return Some(valid);
            }
            if let Some(valid) = validate_ymd(y, a, b) {
                return Some(valid);
            }
        }
        return None;
    }

    let try_ymd = || infer_four_digit_year(a).and_then(|y| validate_ymd(y, b, c));
    let try_dmy = || infer_four_digit_year(c).and_then(|y| validate_ymd(y, b, a));

    match order {
        DateOrder::Ymd => try_ymd().or_else(try_dmy),
        DateOrder::Dmy => try_dmy().or_else(try_ymd),
    }
}

/// Parses common quartz date-back strings (`'98 12 16`, `16 12 '98`, `2026.12.16`, etc.)
/// into canonical `YYYY-MM-DD`, applying OCR glyph normalization and `YY/MM/DD` vs `DD/MM/YY`
/// user preference.
pub fn parse_film_date(raw_text: &str, order: DateOrder) -> Option<String> {
    static SEP_RE: OnceLock<Regex> = OnceLock::new();
    static COMPACT_RE: OnceLock<Regex> = OnceLock::new();

    let sep_re = SEP_RE.get_or_init(|| {
        Regex::new(r"('?)(\d{2,4})\s*['./:\-\s]+\s*(\d{1,2})\s*['./:\-\s]+\s*('?)(\d{2,4})")
            .expect("valid date regex")
    });
    let compact_re = COMPACT_RE
        .get_or_init(|| Regex::new(r"('?)(\d{6,8})").expect("valid compact date regex"));

    let normalized = normalize_ocr_date_text(raw_text);

    for cap in sep_re.captures_iter(&normalized) {
        let a_quote = !cap[1].is_empty();
        let a_str = &cap[2];
        let b_str = &cap[3];
        let c_quote = !cap[4].is_empty();
        let c_str = &cap[5];

        let (Ok(a), Ok(b), Ok(c)) = (
            a_str.parse::<u32>(),
            b_str.parse::<u32>(),
            c_str.parse::<u32>(),
        ) else {
            continue;
        };

        if let Some(date) = try_three_numbers(
            a,
            b,
            c,
            a_quote,
            c_quote,
            a_str.len(),
            c_str.len(),
            order,
        ) {
            return Some(date);
        }
    }

    for cap in compact_re.captures_iter(&normalized) {
        let has_quote = !cap[1].is_empty();
        let digits = &cap[2];
        if digits.len() == 8 {
            // 20261216 or 16122026
            if let (Ok(y), Ok(m), Ok(d)) = (
                digits[0..4].parse::<u32>(),
                digits[4..6].parse::<u32>(),
                digits[6..8].parse::<u32>(),
            ) {
                if let Some(valid) = try_three_numbers(y, m, d, false, false, 4, 2, order) {
                    return Some(valid);
                }
            }
            if let (Ok(d), Ok(m), Ok(y)) = (
                digits[0..2].parse::<u32>(),
                digits[2..4].parse::<u32>(),
                digits[4..8].parse::<u32>(),
            ) {
                if let Some(valid) = try_three_numbers(d, m, y, false, false, 2, 4, order) {
                    return Some(valid);
                }
            }
        } else if digits.len() == 6 {
            if let (Ok(a), Ok(b), Ok(c)) = (
                digits[0..2].parse::<u32>(),
                digits[2..4].parse::<u32>(),
                digits[4..6].parse::<u32>(),
            ) {
                if let Some(valid) = try_three_numbers(a, b, c, has_quote, false, 2, 2, order) {
                    return Some(valid);
                }
            }
        }
    }

    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_quartz_apostrophe_ymd_and_dmy() {
        assert_eq!(
            parse_film_date("'98 12 16", DateOrder::Ymd).as_deref(),
            Some("1998-12-16")
        );
        assert_eq!(
            parse_film_date("'98 12 16", DateOrder::Dmy).as_deref(),
            Some("1998-12-16")
        );
        assert_eq!(
            parse_film_date("16 12 '98", DateOrder::Ymd).as_deref(),
            Some("1998-12-16")
        );
        assert_eq!(
            parse_film_date("16 12 '98", DateOrder::Dmy).as_deref(),
            Some("1998-12-16")
        );
        assert_eq!(
            parse_film_date("20261216", DateOrder::Ymd).as_deref(),
            Some("2026-12-16")
        );
        assert_eq!(
            parse_film_date("'981216", DateOrder::Ymd).as_deref(),
            Some("1998-12-16")
        );
    }

    #[test]
    fn test_parse_ambiguous_dates_respects_user_order() {
        assert_eq!(
            parse_film_date("04 05 06", DateOrder::Ymd).as_deref(),
            Some("2004-05-06")
        );
        assert_eq!(
            parse_film_date("04 05 06", DateOrder::Dmy).as_deref(),
            Some("2006-05-04")
        );
    }

    #[test]
    fn test_parse_four_digit_and_punctuation_variants() {
        assert_eq!(
            parse_film_date("2026.12.16", DateOrder::Ymd).as_deref(),
            Some("2026-12-16")
        );
        assert_eq!(
            parse_film_date("16/12/2026", DateOrder::Ymd).as_deref(),
            Some("2026-12-16")
        );
        assert_eq!(
            parse_film_date("98 12 16", DateOrder::Ymd).as_deref(),
            Some("1998-12-16")
        );
    }

    #[test]
    fn test_parse_handles_ocr_character_glitches() {
        assert_eq!(
            parse_film_date("‘9B I2 l6", DateOrder::Ymd).as_deref(),
            Some("1998-12-16")
        );
        assert_eq!(
            parse_film_date("O2 O5 2S", DateOrder::Dmy).as_deref(),
            Some("2025-05-02")
        );
        assert_eq!(
            parse_film_date("‘0I 0S 09", DateOrder::Ymd).as_deref(),
            Some("2001-05-09")
        );
    }

    #[test]
    fn test_rejects_out_of_range_years_and_invalid_calendar_dates() {
        // Year 45 is outside 70-99 / 00-29 range when neither side is valid
        assert_eq!(parse_film_date("45 12 45", DateOrder::Ymd), None);
        // Feb 30 invalid in every ordering
        assert_eq!(parse_film_date("'98 02 30", DateOrder::Ymd), None);
        // Garbage text
        assert_eq!(parse_film_date("FUJIFILM", DateOrder::Ymd), None);
    }
}
