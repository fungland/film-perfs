use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct RawExifTag {
    pub group: String,
    pub name: String,
    pub value: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct ExifMetadata {
    pub make: Option<String>,
    pub model: Option<String>,
    pub lens_make: Option<String>,
    pub lens_model: Option<String>,
    pub focal_length: Option<f64>,
    pub f_number: Option<f64>,
    pub exposure_time: Option<String>,
    pub iso: Option<u32>,
    pub date_time_original: Option<String>,
    pub create_date: Option<String>,
    pub user_comment: Option<String>,
    pub image_description: Option<String>,
    pub has_gps: bool,
    pub gps_summary: Option<String>,
    #[serde(default)]
    pub orientation: Option<u16>,
    pub raw_tags: Vec<RawExifTag>,
}

fn default_orientation() -> u16 {
    1
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NegativeChannelStats {
    pub r_low: f32,
    pub r_high: f32,
    pub g_low: f32,
    pub g_high: f32,
    pub b_low: f32,
    pub b_high: f32,
    pub l_low: f32,
    pub l_high: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NegativeHint {
    pub is_likely_negative: bool,
    pub confidence: f32,
    pub kind: String,
    #[serde(default)]
    pub channel_stats: Option<NegativeChannelStats>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImageItem {
    pub path: String,
    pub file_name: String,
    pub file_size: u64,
    pub dimensions: Option<(u32, u32)>,
    pub thumbnail: Option<String>,
    pub exif: ExifMetadata,
    pub error: Option<String>,
    #[serde(default)]
    pub negative_hint: Option<NegativeHint>,
    #[serde(default = "default_orientation")]
    pub original_orientation: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct FieldToggle<T> {
    #[serde(default)]
    pub enabled: bool,
    #[serde(default)]
    pub value: T,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RollDateConfig {
    #[serde(default)]
    pub enabled: bool,
    #[serde(default)]
    pub base_date_time: String,
    #[serde(default = "default_true")]
    pub auto_increment_per_frame: bool,
}

fn default_true() -> bool {
    true
}

impl Default for RollDateConfig {
    fn default() -> Self {
        Self {
            enabled: false,
            base_date_time: String::new(),
            auto_increment_per_frame: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RollExifConfig {
    #[serde(default)]
    pub make: FieldToggle<String>,
    #[serde(default)]
    pub model: FieldToggle<String>,
    #[serde(default)]
    pub lens_make: FieldToggle<String>,
    #[serde(default)]
    pub lens_model: FieldToggle<String>,
    #[serde(default)]
    pub focal_length: FieldToggle<Option<f64>>,
    #[serde(default)]
    pub f_number: FieldToggle<Option<f64>>,
    #[serde(default)]
    pub exposure_time: FieldToggle<String>,
    #[serde(default)]
    pub film_stock: FieldToggle<String>,
    #[serde(default)]
    pub iso: FieldToggle<Option<u32>>,
    #[serde(default)]
    pub date_time: RollDateConfig,
    #[serde(default)]
    pub user_comment: FieldToggle<String>,
    #[serde(default = "default_true")]
    pub strip_gps: bool,
}

impl Default for RollExifConfig {
    fn default() -> Self {
        Self {
            make: FieldToggle::default(),
            model: FieldToggle::default(),
            lens_make: FieldToggle::default(),
            lens_model: FieldToggle::default(),
            focal_length: FieldToggle::default(),
            f_number: FieldToggle::default(),
            exposure_time: FieldToggle::default(),
            film_stock: FieldToggle::default(),
            iso: FieldToggle::default(),
            date_time: RollDateConfig::default(),
            user_comment: FieldToggle::default(),
            strip_gps: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportedRollGroup {
    pub folder_path: Option<String>,
    pub folder_name: String,
    pub is_loose: bool,
    pub frames: Vec<ImageItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportPreferences {
    #[serde(default = "default_true")]
    pub create_roll_subfolders: bool,
    #[serde(default = "default_increment_step_seconds")]
    pub increment_step_seconds: u32,
    #[serde(default = "default_scanner_exif_mode")]
    pub scanner_exif_mode: String,
    #[serde(default)]
    pub generate_xmp_sidecar: bool,
    #[serde(default)]
    pub export_target_id: Option<String>,
}

fn default_increment_step_seconds() -> u32 {
    60
}

fn default_scanner_exif_mode() -> String {
    "replace".to_string()
}

impl Default for ExportPreferences {
    fn default() -> Self {
        Self {
            create_roll_subfolders: true,
            increment_step_seconds: 60,
            scanner_exif_mode: "replace".to_string(),
            generate_xmp_sidecar: false,
            export_target_id: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct FrameLensOverride {
    #[serde(default)]
    pub lens_make: String,
    #[serde(default)]
    pub lens_model: String,
    #[serde(default)]
    pub focal_length: String,
    #[serde(default)]
    pub aperture: String,
    #[serde(default)]
    pub shutter_speed: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct FrameGpsOverride {
    pub latitude: f64,
    pub longitude: f64,
    #[serde(default)]
    pub heading_deg: Option<f64>,
    #[serde(default)]
    pub location_name: Option<String>,
    #[serde(default)]
    pub region: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RollExportInput {
    pub roll_id: String,
    pub folder_name: String,
    pub frame_paths: Vec<String>,
    pub config: RollExifConfig,
    #[serde(default)]
    pub frame_overrides: std::collections::HashMap<String, FrameLensOverride>,
    #[serde(default)]
    pub frame_timestamps: std::collections::HashMap<String, String>,
    #[serde(default)]
    pub frame_gps: std::collections::HashMap<String, FrameGpsOverride>,
    #[serde(default)]
    pub frame_orientations: std::collections::HashMap<String, u16>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BatchFileFailure {
    pub roll_name: String,
    pub path: String,
    pub file_name: String,
    pub reason: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportedRollFiles {
    pub roll_id: String,
    pub roll_name: String,
    pub exported_paths: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RollExportSummary {
    pub rolls_processed: usize,
    pub total_frames: usize,
    pub succeeded_frames: usize,
    pub failed_frames: usize,
    pub output_dir: String,
    pub roll_subfolders: Vec<String>,
    pub exported_rolls: Vec<ExportedRollFiles>,
    pub failures: Vec<BatchFileFailure>,
    #[serde(default)]
    pub xmp_files_written: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExifPreset {
    pub id: String,
    pub name: String,
    pub created_at: String,
    pub config: RollExifConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub last_output_dir: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BatchProgressEvent {
    pub phase: String,
    pub completed: usize,
    pub total: usize,
    pub current_file: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppMetadata {
    pub version: String,
    pub build_number: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiagnosticCatalogStats {
    pub bundled_cameras: usize,
    pub bundled_lenses: usize,
    pub bundled_films: usize,
    pub synced_cameras: usize,
    pub synced_lenses: usize,
    pub synced_films: usize,
    pub custom_cameras: usize,
    pub custom_lenses: usize,
    pub custom_films: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiagnosticInfo {
    pub app_version: String,
    pub build_number: String,
    pub os_platform: String,
    pub os_version: String,
    pub cpu_arch: String,
    pub catalog_stats: DiagnosticCatalogStats,
    pub sanitized_error: Option<String>,
}
