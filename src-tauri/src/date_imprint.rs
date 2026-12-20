use chrono::NaiveDate;
use image::imageops::FilterType;
use image::{DynamicImage, GenericImageView, GrayImage, ImageFormat, Luma, Rgb, RgbImage};
use serde::Serialize;
use std::io::Cursor;
use std::path::Path;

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

struct OcrResult {
    primary_text: String,
    candidate_texts: Vec<String>,
    lines: Vec<String>,
}

/// Runs native offline OS OCR on a full preview image to extract concise text hints
/// (street signs, storefront names, lamp post IDs) for optional inclusion in AI location lookup.
pub(crate) fn extract_local_text_hints(img: &RgbImage) -> Vec<String> {
    let Some(png_bytes) = encode_rgb_png(img) else {
        return Vec::new();
    };
    let Ok(ocr) = recognize_text_from_png(&png_bytes) else {
        return Vec::new();
    };

    let mut seen = std::collections::HashSet::new();
    let mut hints = Vec::new();
    for raw_line in ocr.lines {
        for part in raw_line.split(['\n', '\r']) {
            let trimmed = part.trim();
            if trimmed.len() < 2 {
                continue;
            }
            let cleaned: String = trimmed.chars().take(80).collect();
            let dedup_key = cleaned.to_ascii_lowercase();
            if seen.insert(dedup_key) {
                hints.push(cleaned);
                if hints.len() >= 12 {
                    return hints;
                }
            }
        }
    }
    hints
}

/// Inspects the bottom-right corner (`32%` width x `16%` height) of a scanned
/// film frame across multiple pre-processing passes, runs offline native OS OCR,
/// and returns a normalized `YYYY-MM-DD` date.
pub fn detect_single_date_imprint(path_str: &str, order: DateOrder) -> DateImprintMatch {
    let path = Path::new(path_str);
    let file_name = path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| path_str.to_string());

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

    let (roi, roi_2x) = crop_bottom_right_roi(&img);
    let mut last_raw_text: Option<String> = None;
    let chromatic_mask = build_orange_red_chromatic_mask(&roi);

    // Pass 1: Strict orange/red chromatic isolation (digits black on pure white).
    if let Some((w, h, ref mask)) = chromatic_mask {
        if let Some(png_bytes) = encode_mask_dark_on_white_png(w, h, mask, 0, false, 24) {
            if let Some(res) = run_ocr_pass(
                path_str,
                &file_name,
                "pass1_strict_chromatic",
                &png_bytes,
                order,
                &mut last_raw_text,
            ) {
                return res;
            }
        }
    }

    // Pass 2: 2px morphological dilation + Gaussian blur on chromatic mask to bridge 7-segment gaps.
    if let Some((w, h, ref mask)) = chromatic_mask {
        if let Some(png_bytes) = encode_mask_dark_on_white_png(w, h, mask, 2, true, 24) {
            if let Some(res) = run_ocr_pass(
                path_str,
                &file_name,
                "pass2_dilated_blur",
                &png_bytes,
                order,
                &mut last_raw_text,
            ) {
                return res;
            }
        }
    }

    // Pass 3A: 2x upscaled high-contrast grayscale crop of the raw ROI.
    if let Some(png_bytes) = build_contrast_grayscale_2x_png(&roi_2x, false) {
        if let Some(res) = run_ocr_pass(
            path_str,
            &file_name,
            "pass3a_grayscale_2x",
            &png_bytes,
            order,
            &mut last_raw_text,
        ) {
            return res;
        }
    }

    // Pass 3B: Inverted 2x high-contrast grayscale fallback (glowing bright digits -> dark on light).
    if let Some(png_bytes) = build_contrast_grayscale_2x_png(&roi_2x, true) {
        if let Some(res) = run_ocr_pass(
            path_str,
            &file_name,
            "pass3b_inverted_grayscale_2x",
            &png_bytes,
            order,
            &mut last_raw_text,
        ) {
            return res;
        }
    }

    DateImprintMatch {
        path: path_str.to_string(),
        detected_date: None,
        raw_text: last_raw_text,
        error: None,
    }
}

fn run_ocr_pass(
    path_str: &str,
    file_name: &str,
    pass_name: &str,
    png_bytes: &[u8],
    order: DateOrder,
    last_raw_text: &mut Option<String>,
) -> Option<DateImprintMatch> {
    match recognize_text_from_png(png_bytes) {
        Ok(ocr) => {
            if !ocr.primary_text.trim().is_empty() {
                *last_raw_text = Some(ocr.primary_text.clone());
            }

            let mut parsed: Option<(String, String)> = None;
            for candidate in &ocr.candidate_texts {
                if let Some(date) = parse_film_date(candidate, order) {
                    parsed = Some((date, candidate.clone()));
                    break;
                }
            }

            println!(
                "[date_imprint] {} | {} | raw={:?} | parsed={:?}",
                file_name,
                pass_name,
                ocr.primary_text,
                parsed.as_ref().map(|(d, _)| d.as_str())
            );

            if let Some((date, matched_text)) = parsed {
                return Some(DateImprintMatch {
                    path: path_str.to_string(),
                    detected_date: Some(date),
                    raw_text: Some(matched_text),
                    error: None,
                });
            }
            None
        }
        Err(err) => {
            println!(
                "[date_imprint] {} | {} | ocr_error={}",
                file_name, pass_name, err
            );
            Some(DateImprintMatch {
                path: path_str.to_string(),
                detected_date: None,
                raw_text: last_raw_text.clone(),
                error: Some(err),
            })
        }
    }
}

/// Crops the bottom-right `32%` width x `16%` height region, returning:
/// 1. `roi`: height normalized into `[240, 320]` (width <= 960) for chromatic masks
/// 2. `roi_2x`: clean 2x upscaled crop (width <= 1200) for grayscale OCR fallback
fn crop_bottom_right_roi(img: &DynamicImage) -> (RgbImage, RgbImage) {
    let (w, h) = img.dimensions();
    let x0 = ((w as f32) * 0.68).floor() as u32;
    let y0 = ((h as f32) * 0.84).floor() as u32;
    let roi_w = w.saturating_sub(x0).max(1);
    let roi_h = h.saturating_sub(y0).max(1);

    let cropped = img.crop_imm(
        x0.min(w.saturating_sub(1)),
        y0.min(h.saturating_sub(1)),
        roi_w,
        roi_h,
    );

    let target_h = if roi_h < 240 {
        260
    } else if roi_h > 320 {
        300
    } else {
        roi_h
    };
    let scale = (target_h as f32) / (roi_h as f32);
    let mut target_w = ((roi_w as f32) * scale).round().max(16.0) as u32;
    let mut final_h = target_h.max(16);
    if target_w > 960 {
        let down = 960.0 / (target_w as f32);
        target_w = 960;
        final_h = ((final_h as f32) * down).round().max(16.0) as u32;
    }

    let roi = if target_w == roi_w && final_h == roi_h {
        cropped.to_rgb8()
    } else {
        cropped
            .resize_exact(target_w, final_h, FilterType::Triangle)
            .to_rgb8()
    };

    // 2x upscale of the raw ROI (capped at 1200px wide for speed on huge TIFF scans)
    let mut up_w = roi_w.saturating_mul(2).max(32);
    let mut up_h = roi_h.saturating_mul(2).max(32);
    if up_w > 1200 {
        let down = 1200.0 / (up_w as f32);
        up_w = 1200;
        up_h = ((up_h as f32) * down).round().max(32.0) as u32;
    }

    let roi_2x = cropped
        .resize_exact(up_w, up_h, FilterType::Triangle)
        .to_rgb8();

    (roi, roi_2x)
}

/// Filters glowing orange-red quartz LED pixels (`R > 160 && R - G > 35 && R - B > 60`),
/// tuning out bright green/yellow leaves where `G` is high and neutral highlights where `R - B` is low.
/// Falls back to a slightly looser warm-red filter only if almost no pixels pass the strict cut.
fn build_orange_red_chromatic_mask(roi: &RgbImage) -> Option<(u32, u32, Vec<bool>)> {
    let (w, h) = roi.dimensions();
    if w < 8 || h < 8 {
        return None;
    }

    let total = (w * h) as usize;
    let strict_mask: Vec<bool> = roi
        .pixels()
        .map(|pixel| {
            let r = pixel[0] as i32;
            let g = pixel[1] as i32;
            let b = pixel[2] as i32;
            r > 160 && (r - g) > 35 && (r - b) > 60
        })
        .collect();

    let strict_fg = strict_mask.iter().filter(|&&v| v).count();
    if strict_fg >= 15 {
        if strict_fg <= (total * 45) / 100 {
            return Some((w, h, strict_mask));
        }
        return None;
    }

    let relaxed_mask: Vec<bool> = roi
        .pixels()
        .map(|pixel| {
            let r = pixel[0] as i32;
            let g = pixel[1] as i32;
            let b = pixel[2] as i32;
            r > 140 && (r - g) > 28 && (r - b) > 50
        })
        .collect();

    let relaxed_fg = relaxed_mask.iter().filter(|&&v| v).count();
    if relaxed_fg >= 12 && relaxed_fg <= (total * 45) / 100 {
        Some((w, h, relaxed_mask))
    } else {
        None
    }
}

/// Renders a foreground boolean mask into a padded dark-on-white RGB PNG, optionally
/// applying morphological dilation (`radius` pixels) and light Gaussian smoothing
/// to solidify segmented LED strokes.
fn encode_mask_dark_on_white_png(
    w: u32,
    h: u32,
    mask: &[bool],
    dilation_radius: i32,
    apply_blur: bool,
    pad: u32,
) -> Option<Vec<u8>> {
    let out_w = w + pad * 2;
    let out_h = h + pad * 2;
    let mut out = RgbImage::from_pixel(out_w, out_h, Rgb([255, 255, 255]));

    for y in 0..h {
        let y_min = (y as i32 - dilation_radius).max(0) as u32;
        let y_max = (y as i32 + dilation_radius).min(h as i32 - 1) as u32;
        for x in 0..w {
            let active = if dilation_radius <= 0 {
                mask[(y * w + x) as usize]
            } else {
                let x_min = (x as i32 - dilation_radius).max(0) as u32;
                let x_max = (x as i32 + dilation_radius).min(w as i32 - 1) as u32;
                let mut hit = false;
                'neighbor: for ny in y_min..=y_max {
                    for nx in x_min..=x_max {
                        if mask[(ny * w + nx) as usize] {
                            hit = true;
                            break 'neighbor;
                        }
                    }
                }
                hit
            };

            if active {
                out.put_pixel(x + pad, y + pad, Rgb([0, 0, 0]));
            }
        }
    }

    let final_img = if apply_blur {
        image::imageops::blur(&out, 0.9)
    } else {
        out
    };

    encode_rgb_png(&final_img)
}

/// Builds a contrast-stretched grayscale crop (optionally inverted) from the 2x ROI
/// and pads it cleanly for native OCR fallback.
fn build_contrast_grayscale_2x_png(roi_2x: &RgbImage, invert: bool) -> Option<Vec<u8>> {
    let (w, h) = roi_2x.dimensions();
    if w < 8 || h < 8 {
        return None;
    }

    let gray: GrayImage = DynamicImage::ImageRgb8(roi_2x.clone()).to_luma8();
    let mut min_v = 255u8;
    let mut max_v = 0u8;
    for Luma([v]) in gray.pixels() {
        if *v < min_v {
            min_v = *v;
        }
        if *v > max_v {
            max_v = *v;
        }
    }

    let span = (max_v.saturating_sub(min_v)).max(1) as f32;
    let pad = 20u32;
    let fill = if invert {
        Rgb([255, 255, 255])
    } else {
        Rgb([240, 240, 240])
    };
    let mut out = RgbImage::from_pixel(w + pad * 2, h + pad * 2, fill);

    for y in 0..h {
        for x in 0..w {
            let v = gray.get_pixel(x, y)[0];
            let stretched = (((v.saturating_sub(min_v)) as f32 / span) * 255.0)
                .round()
                .clamp(0.0, 255.0) as u8;
            let val = if invert { 255 - stretched } else { stretched };
            out.put_pixel(x + pad, y + pad, Rgb([val, val, val]));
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
fn recognize_text_from_png(png_bytes: &[u8]) -> Result<OcrResult, String> {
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

        let mut per_obs_candidates: Vec<Vec<String>> = Vec::new();
        if let Some(observations) = text_request.results() {
            for observation in observations.iter() {
                let candidates = observation.topCandidates(3);
                let mut obs_strs = Vec::new();
                for cand in candidates.iter() {
                    let s = cand.string().to_string();
                    let trimmed = s.trim();
                    if !trimmed.is_empty() {
                        obs_strs.push(trimmed.to_string());
                    }
                }
                if !obs_strs.is_empty() {
                    per_obs_candidates.push(obs_strs);
                }
            }
        }

        let primary_text = per_obs_candidates
            .iter()
            .filter_map(|cands| cands.first().cloned())
            .collect::<Vec<_>>()
            .join(" ");

        let mut candidate_texts = Vec::new();
        if !primary_text.is_empty() {
            candidate_texts.push(primary_text.clone());
        }

        for rank in 1..3 {
            let joined = per_obs_candidates
                .iter()
                .filter_map(|cands| cands.get(rank).or_else(|| cands.first()).cloned())
                .collect::<Vec<_>>()
                .join(" ");
            if !joined.is_empty() && !candidate_texts.contains(&joined) {
                candidate_texts.push(joined);
            }
        }

        for obs_cands in &per_obs_candidates {
            for cand in obs_cands {
                if !candidate_texts.contains(cand) {
                    candidate_texts.push(cand.clone());
                }
            }
        }

        let lines: Vec<String> = per_obs_candidates
            .iter()
            .filter_map(|cands| cands.first().cloned())
            .collect();

        Ok(OcrResult {
            primary_text,
            candidate_texts,
            lines,
        })
    })
}

#[cfg(target_os = "windows")]
fn recognize_text_from_png(png_bytes: &[u8]) -> Result<OcrResult, String> {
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
        .map_err(|e| format!("Failed to read Windows OCR text: {e}"))?
        .to_string();
    let candidate_texts = if text.trim().is_empty() {
        Vec::new()
    } else {
        vec![text.clone()]
    };
    let lines: Vec<String> = text
        .lines()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToString::to_string)
        .collect();
    Ok(OcrResult {
        primary_text: text,
        candidate_texts,
        lines,
    })
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
fn recognize_text_from_png(_png_bytes: &[u8]) -> Result<OcrResult, String> {
    Err("Offline OCR is only supported on macOS and Windows".to_string())
}

#[derive(Debug, Clone)]
struct DateToken {
    digits: String,
    has_leading_quote: bool,
}

fn normalize_ocr_date_text(raw: &str) -> String {
    let chars: Vec<char> = raw.chars().collect();
    let mut out = String::with_capacity(raw.len());

    for (i, &c) in chars.iter().enumerate() {
        let mapped = match c {
            'O' | 'o' | 'D' | 'Q' => '0',
            'I' | 'l' | '!' => '1',
            '|' => {
                // Treat `|` before a 2-digit year (`|26  8 28` / `28 8 |26`) as quote marker when followed by digits
                let next_is_digit = chars.get(i + 1).is_some_and(|n| n.is_ascii_digit());
                if next_is_digit {
                    '\''
                } else {
                    '1'
                }
            }
            'Z' | 'z' => '2',
            'S' | 's' => '5',
            'G' | 'b' => '6',
            'T' => '7',
            'B' => '8',
            'g' | 'q' => '9',
            '‘' | '’' | '′' | '`' | '´' | '＇' | '^' => '\'',
            '．' | '。' => '.',
            '／' => '/',
            '－' | '–' | '—' => '-',
            other => other,
        };
        out.push(mapped);
    }

    out
}

fn tokenize_date_candidates(normalized: &str) -> Vec<DateToken> {
    let mut tokens = Vec::new();
    let mut current_digits = String::new();
    let mut pending_quote = false;
    let mut current_has_quote = false;

    for ch in normalized.chars() {
        if ch.is_ascii_digit() {
            if current_digits.is_empty() {
                current_has_quote = pending_quote;
                pending_quote = false;
            }
            current_digits.push(ch);
        } else {
            if !current_digits.is_empty() {
                tokens.push(DateToken {
                    digits: std::mem::take(&mut current_digits),
                    has_leading_quote: current_has_quote,
                });
                current_has_quote = false;
            }

            if ch == '\'' {
                pending_quote = true;
            } else if !ch.is_whitespace() {
                // Punctuation separators like `.`, `/`, `-` clear stale pending quotes
                pending_quote = false;
            }
        }
    }

    if !current_digits.is_empty() {
        tokens.push(DateToken {
            digits: current_digits,
            has_leading_quote: current_has_quote,
        });
    }

    tokens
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

/// Normalizes a year-candidate digit slice. If OCR misread a leading `'` or `|` as `1`
/// directly attached to a 2-digit year (e.g. `126` or `198`), strips the stray `'1'`.
fn parse_year_token_digits(digits: &str, had_quote: bool) -> Option<(u32, usize, bool)> {
    if digits.len() == 4 {
        let num = digits.parse::<u32>().ok()?;
        Some((num, 4, false))
    } else if digits.len() == 3 && digits.starts_with('1') {
        let stripped = digits[1..].parse::<u32>().ok()?;
        Some((stripped, 2, true))
    } else if digits.len() <= 2 && !digits.is_empty() {
        let num = digits.parse::<u32>().ok()?;
        Some((num, digits.len(), had_quote))
    } else {
        None
    }
}

fn try_three_tokens(a_tok: &DateToken, b_tok: &DateToken, c_tok: &DateToken, order: DateOrder) -> Option<String> {
    // Allow 1-2 digit month and 1-2 digit day
    let b = if !b_tok.digits.is_empty() && b_tok.digits.len() <= 2 {
        b_tok.digits.parse::<u32>().ok()?
    } else {
        return None;
    };

    // 4-digit year first -> always YMD
    if a_tok.digits.len() == 4 {
        if c_tok.digits.len() > 2 || c_tok.digits.is_empty() {
            return None;
        }
        let a = a_tok.digits.parse::<u32>().ok()?;
        let c = c_tok.digits.parse::<u32>().ok()?;
        let y = infer_four_digit_year(a)?;
        return validate_ymd(y, b, c);
    }

    // 4-digit year last -> DMY primary, MDY fallback
    if c_tok.digits.len() == 4 {
        if a_tok.digits.len() > 2 || a_tok.digits.is_empty() {
            return None;
        }
        let a = a_tok.digits.parse::<u32>().ok()?;
        let c = c_tok.digits.parse::<u32>().ok()?;
        let y = infer_four_digit_year(c)?;
        return validate_ymd(y, b, a).or_else(|| validate_ymd(y, a, b));
    }

    let (a, a_len, a_has_quote) = parse_year_token_digits(&a_tok.digits, a_tok.has_leading_quote)?;
    let (c, c_len, c_has_quote) = parse_year_token_digits(&c_tok.digits, c_tok.has_leading_quote)?;

    if a_len > 2 || c_len > 2 {
        return None;
    }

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

/// Parses common quartz date-back strings (`'26  8 28`, `'98 12 16`, `16 12 '98`,
/// `2026.12.16`, `' 26   8  5`, etc.) into canonical `YYYY-MM-DD`, applying OCR glyph
/// normalization, stray quote/`1` stripping, and `YY/MM/DD` vs `DD/MM/YY` preference.
pub fn parse_film_date(raw_text: &str, order: DateOrder) -> Option<String> {
    let normalized = normalize_ocr_date_text(raw_text);
    let tokens = tokenize_date_candidates(&normalized);

    // Sliding window across all 3-token spans handles stray separated prefixes like "1 26  8 28".
    if tokens.len() >= 3 {
        for window in tokens.windows(3) {
            if let Some(valid) = try_three_tokens(&window[0], &window[1], &window[2], order) {
                return Some(valid);
            }
        }
    }

    // Compact 6/7/8-digit fallback when OCR collapses whitespace (e.g., "20260828", "'981216", "1260828").
    for tok in &tokens {
        let digits = tok.digits.as_str();
        if digits.len() == 8 {
            let a = DateToken {
                digits: digits[0..4].to_string(),
                has_leading_quote: false,
            };
            let b = DateToken {
                digits: digits[4..6].to_string(),
                has_leading_quote: false,
            };
            let c = DateToken {
                digits: digits[6..8].to_string(),
                has_leading_quote: false,
            };
            if let Some(valid) = try_three_tokens(&a, &b, &c, order) {
                return Some(valid);
            }

            let d = DateToken {
                digits: digits[0..2].to_string(),
                has_leading_quote: false,
            };
            let m = DateToken {
                digits: digits[2..4].to_string(),
                has_leading_quote: false,
            };
            let y = DateToken {
                digits: digits[4..8].to_string(),
                has_leading_quote: false,
            };
            if let Some(valid) = try_three_tokens(&d, &m, &y, order) {
                return Some(valid);
            }
        } else if digits.len() == 7 && digits.starts_with('1') {
            let rest = &digits[1..];
            let a = DateToken {
                digits: rest[0..2].to_string(),
                has_leading_quote: true,
            };
            let b = DateToken {
                digits: rest[2..4].to_string(),
                has_leading_quote: false,
            };
            let c = DateToken {
                digits: rest[4..6].to_string(),
                has_leading_quote: false,
            };
            if let Some(valid) = try_three_tokens(&a, &b, &c, order) {
                return Some(valid);
            }
        } else if digits.len() == 6 {
            let a = DateToken {
                digits: digits[0..2].to_string(),
                has_leading_quote: tok.has_leading_quote,
            };
            let b = DateToken {
                digits: digits[2..4].to_string(),
                has_leading_quote: false,
            };
            let c = DateToken {
                digits: digits[4..6].to_string(),
                has_leading_quote: false,
            };
            if let Some(valid) = try_three_tokens(&a, &b, &c, order) {
                return Some(valid);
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
    fn test_parse_irregular_spacing_single_digits_and_stray_quote_prefixes() {
        assert_eq!(
            parse_film_date("'26  8 28", DateOrder::Ymd).as_deref(),
            Some("2026-08-28")
        );
        assert_eq!(
            parse_film_date("'26   8   28", DateOrder::Dmy).as_deref(),
            Some("2026-08-28")
        );
        assert_eq!(
            parse_film_date("' 26   8  28", DateOrder::Ymd).as_deref(),
            Some("2026-08-28")
        );
        assert_eq!(
            parse_film_date("|26  8 28", DateOrder::Ymd).as_deref(),
            Some("2026-08-28")
        );
        assert_eq!(
            parse_film_date("126  8 28", DateOrder::Ymd).as_deref(),
            Some("2026-08-28")
        );
        assert_eq!(
            parse_film_date("1 26   8  28", DateOrder::Ymd).as_deref(),
            Some("2026-08-28")
        );
        assert_eq!(
            parse_film_date("28  8  '26", DateOrder::Ymd).as_deref(),
            Some("2026-08-28")
        );
        assert_eq!(
            parse_film_date("28  8  |26", DateOrder::Dmy).as_deref(),
            Some("2026-08-28")
        );
        assert_eq!(
            parse_film_date("'26  8  5", DateOrder::Ymd).as_deref(),
            Some("2026-08-05")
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
        assert_eq!(parse_film_date("45 12 45", DateOrder::Ymd), None);
        assert_eq!(parse_film_date("'98 02 30", DateOrder::Ymd), None);
        assert_eq!(parse_film_date("FUJIFILM", DateOrder::Ymd), None);
    }

    #[test]
    fn test_strict_chromatic_mask_rejects_bright_foliage_and_white_highlights() {
        // 40x20 ROI filled with bright yellow-green foliage (R=195, G=205, B=85)
        // plus neutral white highlight patch (R=245, G=240, B=230), and a 20px orange-red stamp patch.
        let mut roi = RgbImage::from_pixel(40, 20, Rgb([195, 205, 85]));
        for y in 0..8 {
            for x in 0..15 {
                roi.put_pixel(x, y, Rgb([245, 240, 230]));
            }
        }
        for y in 12..16 {
            for x in 20..25 {
                roi.put_pixel(x, y, Rgb([245, 110, 40]));
            }
        }

        let (w, h, mask) = build_orange_red_chromatic_mask(&roi).expect("expected orange-red mask");
        assert_eq!((w, h), (40, 20));
        let active_count = mask.iter().filter(|&&v| v).count();
        assert_eq!(active_count, 20);
        // Verify no foliage or white highlight pixel was selected
        assert!(!mask[0]);
        assert!(!mask[(19 * w + 39) as usize]);
        // Verify orange-red digit pixel was selected
        assert!(mask[(13 * w + 22) as usize]);
    }

    #[cfg(target_os = "macos")]
    #[test]
    fn test_macos_vision_detects_orange_red_quartz_26_8_28_on_bright_foliage() {
        let dir = tempfile::tempdir().unwrap();
        let img_path = dir.path().join("quartz_foliage_26_8_28.png");

        // 1200x800 landscape scan with bright yellow-green foliage & white highlight noise in bottom-right
        let mut img = RgbImage::from_pixel(1200, 800, Rgb([175, 195, 78]));
        for y in 690..790 {
            for x in 860..1180 {
                if (x + y) % 13 < 4 {
                    img.put_pixel(x, y, Rgb([242, 238, 224]));
                }
            }
        }

        // 7-segment bitmask helper: segments a(top), b(tr), c(br), d(bottom), e(bl), f(tl), g(mid)
        let mut draw_rect = |rx: u32, ry: u32, rw: u32, rh: u32| {
            for py in ry..(ry + rh) {
                for px in rx..(rx + rw) {
                    img.put_pixel(px, py, Rgb([250, 96, 32]));
                }
            }
        };
        let draw_seg_digit = |draw: &mut dyn FnMut(u32, u32, u32, u32), x0: u32, y0: u32, segs: u8| {
            let t = 4u32;
            let dw = 20u32;
            let dh = 36u32;
            let half = dh / 2;
            if segs & 0b1000000 != 0 { draw(x0 + 2, y0, dw - 4, t); } // a
            if segs & 0b0100000 != 0 { draw(x0 + dw - t, y0 + 2, t, half - 2); } // b
            if segs & 0b0010000 != 0 { draw(x0 + dw - t, y0 + half + 1, t, half - 2); } // c
            if segs & 0b0001000 != 0 { draw(x0 + 2, y0 + dh - t, dw - 4, t); } // d
            if segs & 0b0000100 != 0 { draw(x0, y0 + half + 1, t, half - 2); } // e
            if segs & 0b0000010 != 0 { draw(x0, y0 + 2, t, half - 2); } // f
            if segs & 0b0000001 != 0 { draw(x0 + 2, y0 + half - t / 2, dw - 4, t); } // g
        };

        let seg_2 = 0b1101101;
        let seg_6 = 0b1011111;
        let seg_8 = 0b1111111;

        let base_y = 735;
        // Apostrophe '
        draw_rect(900, base_y, 4, 10);
        // '26  8 28
        draw_seg_digit(&mut draw_rect, 910, base_y, seg_2);
        draw_seg_digit(&mut draw_rect, 938, base_y, seg_6);
        draw_seg_digit(&mut draw_rect, 988, base_y, seg_8);
        draw_seg_digit(&mut draw_rect, 1030, base_y, seg_2);
        draw_seg_digit(&mut draw_rect, 1058, base_y, seg_8);

        img.save(&img_path).unwrap();

        let res = detect_single_date_imprint(&img_path.to_string_lossy(), DateOrder::Ymd);
        assert_eq!(res.error, None);
        assert_eq!(res.detected_date.as_deref(), Some("2026-08-28"));
    }
}
