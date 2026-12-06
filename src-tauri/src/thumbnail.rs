use base64::{engine::general_purpose::STANDARD, Engine as _};
use image::{codecs::jpeg::JpegEncoder, imageops::FilterType, GenericImageView};
use std::io::Cursor;
use std::path::Path;

const MAX_THUMBNAIL_WIDTH: u32 = 200;
const MAX_THUMBNAIL_HEIGHT: u32 = 200;

/// Generates a lightweight JPEG data-URL thumbnail (max 200px width/height) and returns `(dimensions, data_url)`.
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
        img.resize(MAX_THUMBNAIL_WIDTH, MAX_THUMBNAIL_HEIGHT, FilterType::Triangle)
    } else {
        img
    };

    let rgb_thumb = thumb.to_rgb8();
    let mut jpeg_bytes = Vec::with_capacity(8192);
    {
        let mut cursor = Cursor::new(&mut jpeg_bytes);
        let mut encoder = JpegEncoder::new_with_quality(&mut cursor, 78);
        encoder
            .encode_image(&rgb_thumb)
            .map_err(|e| format!("Failed to encode thumbnail JPEG: {e}"))?;
    }

    let encoded = STANDARD.encode(&jpeg_bytes);
    Ok(((width, height), format!("data:image/jpeg;base64,{encoded}")))
}
