use serde::{Deserialize, Serialize};
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ApplePhotosImportResult {
    pub album_name: String,
    pub imported_count: usize,
}

pub fn build_photos_import_script() -> &'static str {
    r#"on run argv
  if (count of argv) < 2 then return "OK:0"
  set albumName to item 1 of argv
  set fileList to {}
  repeat with i from 2 to count of argv
    set end of fileList to (POSIX file (item i of argv)) as alias
  end repeat
  with timeout of 600 seconds
    tell application "Photos"
      launch
      if not (exists album albumName) then
        make new album named albumName
      end if
      set targetAlbum to album albumName
      import fileList into targetAlbum skip check duplicates no
    end tell
  end timeout
  return "OK:" & (count of fileList)
end run"#
}

pub fn classify_osascript_error(stderr: &str, exit_code: Option<i32>) -> String {
    let lower = stderr.to_lowercase();
    if lower.contains("-1743")
        || lower.contains("not authorized to send apple events")
        || lower.contains("erraeeventnotpermitted")
        || lower.contains("not permitted to send apple events")
    {
        return "APPLE_PHOTOS_PERMISSION_DENIED".to_string();
    }

    let trimmed = stderr.trim();
    if !trimmed.is_empty() {
        return format!("APPLE_PHOTOS_IMPORT_FAILED: {trimmed}");
    }

    match exit_code {
        Some(code) => format!("APPLE_PHOTOS_IMPORT_FAILED: osascript exited with code {code}"),
        None => "APPLE_PHOTOS_IMPORT_FAILED: osascript terminated unexpectedly".to_string(),
    }
}

pub fn import_roll_to_apple_photos_blocking(
    album_name: String,
    file_paths: Vec<String>,
) -> Result<ApplePhotosImportResult, String> {
    let trimmed_album = album_name.trim().to_string();
    if trimmed_album.is_empty() {
        return Err("APPLE_PHOTOS_INVALID_ALBUM".to_string());
    }

    let valid_paths: Vec<String> = file_paths
        .into_iter()
        .map(|p| p.trim().to_string())
        .filter(|p| !p.is_empty() && Path::new(p).is_file())
        .collect();

    if valid_paths.is_empty() {
        return Ok(ApplePhotosImportResult {
            album_name: trimmed_album,
            imported_count: 0,
        });
    }

    #[cfg(target_os = "macos")]
    {
        let output = std::process::Command::new("osascript")
            .arg("-e")
            .arg(build_photos_import_script())
            .arg("--")
            .arg(&trimmed_album)
            .args(&valid_paths)
            .output()
            .map_err(|e| format!("APPLE_PHOTOS_IMPORT_FAILED: Failed to launch osascript: {e}"))?;

        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            return Err(classify_osascript_error(&stderr, output.status.code()));
        }

        Ok(ApplePhotosImportResult {
            album_name: trimmed_album,
            imported_count: valid_paths.len(),
        })
    }

    #[cfg(not(target_os = "macos"))]
    {
        let _ = valid_paths;
        Err("APPLE_PHOTOS_UNSUPPORTED".to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_build_photos_import_script_has_expected_clauses() {
        let script = build_photos_import_script();
        assert!(script.contains("on run argv"));
        assert!(script.contains("exists album albumName"));
        assert!(script.contains("make new album named albumName"));
        assert!(script.contains("import fileList into targetAlbum skip check duplicates no"));
    }

    #[test]
    fn test_classify_osascript_error_detects_permission_denied() {
        assert_eq!(
            classify_osascript_error(
                "execution error: Not authorized to send Apple events to Photos. (-1743)",
                Some(1)
            ),
            "APPLE_PHOTOS_PERMISSION_DENIED"
        );
        assert_eq!(
            classify_osascript_error("errAEEventNotPermitted", Some(1)),
            "APPLE_PHOTOS_PERMISSION_DENIED"
        );
        assert_eq!(
            classify_osascript_error("Photos got an error: AppleEvent timed out.", Some(1)),
            "APPLE_PHOTOS_IMPORT_FAILED: Photos got an error: AppleEvent timed out."
        );
    }

    #[test]
    fn test_import_validates_album_and_empty_paths() {
        let err = import_roll_to_apple_photos_blocking("   ".to_string(), vec![]).unwrap_err();
        assert_eq!(err, "APPLE_PHOTOS_INVALID_ALBUM");

        let ok = import_roll_to_apple_photos_blocking(
            "Roll_01_Portra400".to_string(),
            vec!["/nonexistent/path/0001.jpg".to_string()],
        )
        .unwrap();
        assert_eq!(ok.album_name, "Roll_01_Portra400");
        assert_eq!(ok.imported_count, 0);
    }
}
