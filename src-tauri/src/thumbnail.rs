use base64::{engine::general_purpose::STANDARD, Engine as _};
use image::{codecs::jpeg::JpegEncoder, imageops::FilterType, GenericImageView};
use std::io::Cursor;
use std::path::Path;

const MAX_THUMBNAIL_WIDTH: u32 = 800;
const MAX_THUMBNAIL_HEIGHT: u32 = 800;
const THUMBNAIL_JPEG_QUALITY: u8 = 86;

/// Generates a crisp JPEG data-URL thumbnail (max 800px width/height) and returns `(dimensions, data_url)`.
pub fn generate_thumbnail_and_dimensions(
    path: &Path,
) -> Result<((u32, u32), String), String> {
    let reader = image::ImageReader::open(path)
        .map_err(|e| format!("Failed to open image for thumbnail: {e}"))?
        .with_guessed_format()
        .map_err(|e| format!("Failed to guess image format: {e}"))?;

    let img = reader
        .decode()
        .map_err(|e| format!("Failed to decode image: {e}"))?;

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
    let mut jpeg_bytes = Vec::with_capacity(32 * 1024);
    {
        let mut cursor = Cursor::new(&mut jpeg_bytes);
        let mut encoder = JpegEncoder::new_with_quality(&mut cursor, THUMBNAIL_JPEG_QUALITY);
        encoder
            .encode_image(&rgb_thumb)
            .map_err(|e| format!("Failed to encode thumbnail JPEG: {e}"))?;
    }

    let encoded = STANDARD.encode(&jpeg_bytes);
    Ok(((width, height), format!("data:image/jpeg;base64,{encoded}")))
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::{Rgb, RgbImage};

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
}
