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
  if (count of argv) < 2 then return "OK:0:0"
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
      set importedItems to import fileList into targetAlbum skip check duplicates no
      set importedCount to 0
      try
        if importedItems is not missing value then
          if class of importedItems is list then
            set importedCount to count of importedItems
          else
            set importedCount to 1
          end if
        end if
      end try
      set albumCount to 0
      try
        set albumCount to count of media items of targetAlbum
      end try
    end tell
  end timeout
  return "OK:" & importedCount & ":" & albumCount
end run"#
}

pub fn is_permission_denied_stderr(stderr: &str) -> bool {
    let lower = stderr.to_lowercase();
    lower.contains("-1743")
        || lower.contains("-1744")
        || lower.contains("not authorized")
        || lower.contains("not permitted")
        || lower.contains("erraeeventnotpermitted")
        || lower.contains("assistive")
}

pub fn classify_permission_probe(success: bool, stderr: &str) -> &'static str {
    if is_permission_denied_stderr(stderr) {
        return "denied";
    }
    if success {
        return "authorized";
    }
    let lower = stderr.to_lowercase();
    if lower.contains("timed out") || lower.contains("-1712") || lower.contains("syntax error") {
        return "unknown";
    }
    "denied"
}

pub fn classify_osascript_error(stderr: &str, exit_code: Option<i32>) -> String {
    if is_permission_denied_stderr(stderr) {
        return "PHOTOS_PERMISSION_DENIED".to_string();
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

pub fn parse_import_stdout(stdout: &str) -> Option<(usize, usize)> {
    let trimmed = stdout.trim();
    let rest = trimmed.strip_prefix("OK:")?;
    let mut parts = rest.split(':');
    let imported = parts.next()?.trim().parse::<usize>().ok()?;
    let album_count = parts.next()?.trim().parse::<usize>().ok()?;
    if parts.next().is_some() {
        return None;
    }
    Some((imported, album_count))
}

pub fn check_apple_photos_permission_blocking() -> Result<String, String> {
    #[cfg(target_os = "macos")]
    {
        let output = std::process::Command::new("osascript")
            .arg("-e")
            .arg(r#"tell application "Photos" to count of albums"#)
            .output()
            .map_err(|e| format!("Failed to launch osascript: {e}"))?;

        let stderr = String::from_utf8_lossy(&output.stderr);
        Ok(classify_permission_probe(output.status.success(), &stderr).to_string())
    }

    #[cfg(not(target_os = "macos"))]
    {
        Ok("unsupported".to_string())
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

        let stderr = String::from_utf8_lossy(&output.stderr);
        let stdout = String::from_utf8_lossy(&output.stdout);

        if !output.status.success() || is_permission_denied_stderr(&stderr) {
            return Err(classify_osascript_error(&stderr, output.status.code()));
        }

        let Some((imported_count, album_count)) = parse_import_stdout(&stdout) else {
            let trimmed_err = stderr.trim();
            if !trimmed_err.is_empty() {
                return Err(classify_osascript_error(trimmed_err, output.status.code()));
            }
            return Err(format!(
                "APPLE_PHOTOS_IMPORT_FAILED: Unexpected response from Apple Photos: {}",
                stdout.trim()
            ));
        };

        if imported_count == 0 && album_count == 0 {
            if !stderr.trim().is_empty() {
                return Err(classify_osascript_error(&stderr, output.status.code()));
            }
            return Err(
                "APPLE_PHOTOS_IMPORT_FAILED: Apple Photos did not confirm importing any items into the target album."
                    .to_string(),
            );
        }

        Ok(ApplePhotosImportResult {
            album_name: trimmed_album,
            imported_count: if imported_count > 0 {
                imported_count
            } else {
                valid_paths.len()
            },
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
        assert!(
            script.contains("set importedItems to import fileList into targetAlbum skip check duplicates no")
        );
        assert!(script.contains("count of media items of targetAlbum"));
        assert!(script.contains("\"OK:\""));
    }

    #[test]
    fn test_classify_osascript_error_detects_permission_denied() {
        assert_eq!(
            classify_osascript_error(
                "execution error: Not authorized to send Apple events to Photos. (-1743)",
                Some(1)
            ),
            "PHOTOS_PERMISSION_DENIED"
        );
        assert_eq!(
            classify_osascript_error("errAEEventNotPermitted", Some(1)),
            "PHOTOS_PERMISSION_DENIED"
        );
        assert_eq!(
            classify_osascript_error("Application is not permitted to send Apple events", Some(1)),
            "PHOTOS_PERMISSION_DENIED"
        );
        assert_eq!(
            classify_osascript_error("Photos got an error: AppleEvent timed out.", Some(1)),
            "APPLE_PHOTOS_IMPORT_FAILED: Photos got an error: AppleEvent timed out."
        );
    }

    #[test]
    fn test_classify_permission_probe_handles_denied_unknown_and_authorized() {
        assert_eq!(classify_permission_probe(true, ""), "authorized");
        assert_eq!(
            classify_permission_probe(true, "Not authorized to send Apple events (-1743)"),
            "denied"
        );
        assert_eq!(
            classify_permission_probe(false, "User consent required (-1744)"),
            "denied"
        );
        assert_eq!(
            classify_permission_probe(false, "osascript is not allowed assistive access"),
            "denied"
        );
        assert_eq!(
            classify_permission_probe(false, "Photos got an error: AppleEvent timed out. (-1712)"),
            "unknown"
        );
        assert_eq!(
            classify_permission_probe(false, "execution error"),
            "denied"
        );
    }

    #[test]
    fn test_parse_import_stdout_validates_format() {
        assert_eq!(parse_import_stdout("OK:12:12\n"), Some((12, 12)));
        assert_eq!(parse_import_stdout("OK:0:3"), Some((0, 3)));
        assert_eq!(parse_import_stdout(""), None);
        assert_eq!(parse_import_stdout("OK:abc:1"), None);
        assert_eq!(parse_import_stdout("ERR:1:1"), None);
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
