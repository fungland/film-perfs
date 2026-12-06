use crate::models::{AppSettings, ExifPreset};
use std::fs;
use std::path::{Path, PathBuf};

const PRESETS_FILENAME: &str = "film_presets.json";
const SETTINGS_FILENAME: &str = "settings.json";

pub fn presets_file_path(app_data_dir: &Path) -> PathBuf {
    app_data_dir.join(PRESETS_FILENAME)
}

pub fn settings_file_path(app_data_dir: &Path) -> PathBuf {
    app_data_dir.join(SETTINGS_FILENAME)
}

pub fn load_presets_from_dir(app_data_dir: &Path) -> Result<Vec<ExifPreset>, String> {
    let file_path = presets_file_path(app_data_dir);
    if !file_path.exists() {
        return Ok(Vec::new());
    }
    let raw = fs::read_to_string(&file_path)
        .map_err(|e| format!("Failed to read presets file: {e}"))?;
    if raw.trim().is_empty() {
        return Ok(Vec::new());
    }
    Ok(serde_json::from_str::<Vec<ExifPreset>>(&raw).unwrap_or_default())
}

pub fn save_preset_to_dir(
    app_data_dir: &Path,
    preset: ExifPreset,
) -> Result<Vec<ExifPreset>, String> {
    fs::create_dir_all(app_data_dir)
        .map_err(|e| format!("Failed to create app_data_dir: {e}"))?;

    let mut presets = load_presets_from_dir(app_data_dir).unwrap_or_default();
    if let Some(existing) = presets
        .iter_mut()
        .find(|p| p.id == preset.id || p.name.eq_ignore_ascii_case(&preset.name))
    {
        *existing = preset;
    } else {
        presets.push(preset);
    }

    write_presets_file(app_data_dir, &presets)?;
    Ok(presets)
}

pub fn delete_preset_from_dir(
    app_data_dir: &Path,
    preset_id: &str,
) -> Result<Vec<ExifPreset>, String> {
    let mut presets = load_presets_from_dir(app_data_dir).unwrap_or_default();
    presets.retain(|p| p.id != preset_id);
    if app_data_dir.exists() {
        write_presets_file(app_data_dir, &presets)?;
    }
    Ok(presets)
}

fn write_presets_file(app_data_dir: &Path, presets: &[ExifPreset]) -> Result<(), String> {
    fs::create_dir_all(app_data_dir)
        .map_err(|e| format!("Failed to ensure app_data_dir: {e}"))?;
    let file_path = presets_file_path(app_data_dir);
    let serialized = serde_json::to_string_pretty(presets)
        .map_err(|e| format!("Failed to serialize presets: {e}"))?;
    fs::write(&file_path, serialized)
        .map_err(|e| format!("Failed to write presets file: {e}"))
}

pub fn load_settings_from_dir(app_data_dir: &Path) -> AppSettings {
    let file_path = settings_file_path(app_data_dir);
    let Ok(raw) = fs::read_to_string(file_path) else {
        return AppSettings::default();
    };
    serde_json::from_str::<AppSettings>(&raw).unwrap_or_default()
}

pub fn save_settings_to_dir(
    app_data_dir: &Path,
    settings: &AppSettings,
) -> Result<AppSettings, String> {
    fs::create_dir_all(app_data_dir)
        .map_err(|e| format!("Failed to create app_data_dir: {e}"))?;
    let file_path = settings_file_path(app_data_dir);
    let serialized = serde_json::to_string_pretty(settings)
        .map_err(|e| format!("Failed to serialize settings: {e}"))?;
    fs::write(&file_path, serialized)
        .map_err(|e| format!("Failed to write settings file: {e}"))?;
    Ok(settings.clone())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{FieldToggle, RollExifConfig};
    use tempfile::tempdir;

    #[test]
    fn test_preset_and_settings_roundtrip() {
        let dir = tempdir().unwrap();
        assert!(load_presets_from_dir(dir.path()).unwrap().is_empty());

        let mut config = RollExifConfig::default();
        config.make = FieldToggle {
            enabled: true,
            value: "Leica".to_string(),
        };
        config.film_stock = FieldToggle {
            enabled: true,
            value: "Kodak Portra 400".to_string(),
        };
        config.iso = FieldToggle {
            enabled: true,
            value: Some(400),
        };

        let preset = ExifPreset {
            id: "preset-leica-portra".to_string(),
            name: "Leica M6 + Portra 400".to_string(),
            created_at: "2026-12-05T10:30:00Z".to_string(),
            config,
        };

        let after_save = save_preset_to_dir(dir.path(), preset).unwrap();
        assert_eq!(after_save.len(), 1);
        assert_eq!(after_save[0].config.film_stock.value, "Kodak Portra 400");

        let after_delete = delete_preset_from_dir(dir.path(), "preset-leica-portra").unwrap();
        assert!(after_delete.is_empty());

        let settings = AppSettings {
            last_output_dir: Some("/Users/test/Exports".to_string()),
        };
        save_settings_to_dir(dir.path(), &settings).unwrap();
        let loaded = load_settings_from_dir(dir.path());
        assert_eq!(loaded.last_output_dir.as_deref(), Some("/Users/test/Exports"));
    }
}
