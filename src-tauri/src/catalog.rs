use chrono::Utc;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::Duration;

const BUNDLED_CATALOG_JSON: &str = include_str!("../../src/data/default_catalog.json");
const CATALOG_CACHE_FILENAME: &str = "gear_catalog.json";
const CUSTOM_GEAR_FILENAME: &str = "custom_gear.json";
const WIKIDATA_SPARQL_URL: &str = "https://query.wikidata.org/sparql";
const USER_AGENT: &str =
    "Perfs/1.0 (https://github.com/fungland/film-perfs; macOS analog film EXIF workflow)";

const LENSFUN_DB_FILES: &[(&str, &str)] = &[
    ("rf-leica.xml", "Leica M"),
    ("slr-nikon.xml", "Nikon F"),
    ("slr-olympus.xml", "Olympus OM"),
    ("slr-canon.xml", "Canon FD / EF"),
    ("slr-pentax.xml", "Pentax K & M42"),
    ("slr-minolta.xml", "Minolta SR / MD"),
    ("slr-contax.xml", "Contax C/Y & G"),
    ("slr-hasselblad.xml", "Hasselblad & Mamiya 120"),
    ("slr-ussr.xml", "M42 Screw Mount"),
];

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogCamera {
    pub make: String,
    pub model: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub group: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub format: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fixed_lens_model: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fixed_focal_length: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fixed_aperture: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fixed_shutter: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fixed_film: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fixed_iso: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogLens {
    pub group: String,
    pub make: String,
    pub model: String,
    #[serde(default)]
    pub focal_length: Option<f64>,
    #[serde(default)]
    pub max_aperture: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogFilm {
    pub group: String,
    pub brand: String,
    pub name: String,
    pub iso: u32,
    pub process: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GearCatalog {
    #[serde(default = "default_version")]
    pub version: u32,
    pub last_synced_at: Option<String>,
    pub cameras: Vec<CatalogCamera>,
    pub lenses: Vec<CatalogLens>,
    pub films: Vec<CatalogFilm>,
}

fn default_version() -> u32 {
    1
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogSyncResult {
    pub catalog: GearCatalog,
    pub synced: bool,
    pub added_cameras: usize,
    pub added_lenses: usize,
    pub added_films: usize,
    pub status_message: String,
}

pub fn bundled_catalog() -> GearCatalog {
    serde_json::from_str::<GearCatalog>(BUNDLED_CATALOG_JSON).unwrap_or(GearCatalog {
        version: 1,
        last_synced_at: None,
        cameras: Vec::new(),
        lenses: Vec::new(),
        films: Vec::new(),
    })
}

pub fn catalog_cache_path(app_data_dir: &Path) -> PathBuf {
    app_data_dir.join(CATALOG_CACHE_FILENAME)
}

pub fn custom_gear_path(app_data_dir: &Path) -> PathBuf {
    app_data_dir.join(CUSTOM_GEAR_FILENAME)
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct CustomGearStore {
    #[serde(default)]
    pub cameras: Vec<CatalogCamera>,
    #[serde(default)]
    pub lenses: Vec<CatalogLens>,
    #[serde(default)]
    pub films: Vec<CatalogFilm>,
}

fn normalize_key(s: &str) -> String {
    s.trim()
        .to_lowercase()
        .chars()
        .filter(|c| c.is_alphanumeric())
        .collect()
}

/// Strictly rejects digital camera bodies so only analog film cameras enter the catalog.
pub fn is_strictly_film_camera(make: &str, model: &str) -> bool {
    let m_trim = model.trim();
    if m_trim.is_empty() || make.trim().is_empty() {
        return false;
    }
    // Reject unlabelled Wikidata Q-IDs (e.g. "Q123456")
    if m_trim.starts_with('Q') && m_trim[1..].chars().all(|c| c.is_ascii_digit()) {
        return false;
    }

    let combined = format!("{} {}", make.to_lowercase(), m_trim.to_lowercase());
    let banned_substrings = [
        "digital",
        "dslr",
        "coolpix",
        "powershot",
        "cyber-shot",
        "cybershot",
        "finepix",
        "lumix",
        "ixus",
        "exilim",
        "mavica",
        "digilux",
        "v-lux",
        "d-lux",
        "leica q",
        "leica sl",
        "leica tl",
        "leica cl (digital)",
        "leica m8",
        "leica m9",
        "leica m10",
        "leica m11",
        "leica m (typ",
        "eos d",
        "eos-1d",
        "eos 1d",
        "eos 5d",
        "eos 6d",
        "eos 7d",
        "eos 10d",
        "eos 20d",
        "eos 30d",
        "eos 40d",
        "eos 50d",
        "eos 60d",
        "eos 70d",
        "eos 80d",
        "eos 90d",
        "eos r",
        "eos m",
        "rebel t",
        "rebel xt",
        "rebel xs",
        "nikon d1",
        "nikon d2",
        "nikon d3",
        "nikon d4",
        "nikon d5",
        "nikon d6",
        "nikon d7",
        "nikon d8",
        "nikon d9",
        "nikon d40",
        "nikon d50",
        "nikon d60",
        "nikon d70",
        "nikon d80",
        "nikon d90",
        "nikon z",
        "nikon 1 ",
        "ilce-",
        "nex-",
        "alpha 7",
        "a7r",
        "x-pro",
        "x-t1",
        "x-t2",
        "x-t3",
        "x-t4",
        "x-t5",
        "x-h1",
        "x-h2",
        "x100",
        "x-e1",
        "x-e2",
        "x-e3",
        "x-e4",
        "gfx",
        "om-d",
        "e-m1",
        "e-m5",
        "e-m10",
        "pen-f",
        "e-p1",
        "e-p2",
        "e-pl",
        "pentax k-1",
        "pentax k-3",
        "pentax k-5",
        "pentax k-7",
        "pentax k-r",
        "pentax k-x",
        "*ist d",
        "ricoh gr digital",
        "ricoh gr ii",
        "ricoh gr iii",
        "hasselblad x1d",
        "hasselblad x2d",
        "907x",
    ];

    !banned_substrings.iter().any(|bad| combined.contains(bad))
}

fn strip_redundant_make_prefix(make: &str, model: &str) -> String {
    let mk = make.trim();
    let md = model.trim();
    if md.len() > mk.len() && md[..mk.len()].eq_ignore_ascii_case(mk) {
        let rest = md[mk.len()..].trim_start_matches([' ', '-', '_']);
        if !rest.is_empty() {
            return rest.to_string();
        }
    }
    md.to_string()
}

fn canonicalize_make(raw_make: &str) -> String {
    let lower = raw_make.trim().to_lowercase();
    if lower.contains("nippon kogaku") || lower == "nikon corporation" || lower == "nikon" {
        "Nikon".to_string()
    } else if lower.contains("olympus") || lower.contains("om digital") {
        "Olympus".to_string()
    } else if lower.contains("ernst leitz") || lower.contains("leica") {
        "Leica".to_string()
    } else if lower.contains("canon") {
        "Canon".to_string()
    } else if lower.contains("asahi optical") || lower == "pentax" || lower.contains("ricoh imaging") {
        "Pentax".to_string()
    } else if lower.contains("minolta") {
        "Minolta".to_string()
    } else if lower.contains("fujifilm") || lower.contains("fuji photo") {
        "Fujifilm".to_string()
    } else if lower.contains("hasselblad") {
        "Hasselblad".to_string()
    } else if lower.contains("mamiya") {
        "Mamiya".to_string()
    } else if lower.contains("yashica") {
        "Yashica".to_string()
    } else if lower.contains("contax") || lower.contains("kyocera") {
        "Contax".to_string()
    } else if lower.contains("rollei") || lower.contains("franke & heidecke") {
        "Rollei".to_string()
    } else if lower.contains("voigtl") || lower.contains("cosina") {
        "Voigtländer".to_string()
    } else if lower.contains("zeiss") {
        "Carl Zeiss".to_string()
    } else if lower.contains("kodak") || lower.contains("eastman") {
        "Kodak".to_string()
    } else if lower.contains("ilford") || lower.contains("harman") {
        "Ilford".to_string()
    } else if lower.contains("konica") {
        "Konica".to_string()
    } else if lower.contains("bronica") || lower.contains("zenza") {
        "Bronica".to_string()
    } else if lower.contains("lomograph") {
        "Lomography".to_string()
    } else if lower.contains("agfa") {
        "AgfaPhoto".to_string()
    } else {
        raw_make.trim().to_string()
    }
}

pub fn merge_catalogs(base: GearCatalog, incoming: GearCatalog) -> (GearCatalog, usize, usize, usize) {
    let mut cameras = base.cameras;
    let mut seen_cameras: HashSet<(String, String)> = cameras
        .iter()
        .map(|c| (normalize_key(&c.make), normalize_key(&c.model)))
        .collect();
    let mut added_cameras = 0usize;

    for cam in incoming.cameras {
        if !is_strictly_film_camera(&cam.make, &cam.model) {
            continue;
        }
        let key = (normalize_key(&cam.make), normalize_key(&cam.model));
        if !key.0.is_empty() && !key.1.is_empty() && seen_cameras.insert(key) {
            cameras.push(cam);
            added_cameras += 1;
        }
    }

    let mut lenses = base.lenses;
    let mut seen_lenses: HashSet<(String, String)> = lenses
        .iter()
        .map(|l| (normalize_key(&l.make), normalize_key(&l.model)))
        .collect();
    let mut added_lenses = 0usize;

    for lens in incoming.lenses {
        let key = (normalize_key(&lens.make), normalize_key(&lens.model));
        if !key.0.is_empty() && !key.1.is_empty() && seen_lenses.insert(key) {
            lenses.push(lens);
            added_lenses += 1;
        }
    }

    let mut films = base.films;
    let mut seen_films: HashSet<String> = films.iter().map(|f| normalize_key(&f.name)).collect();
    let mut added_films = 0usize;

    for film in incoming.films {
        let key = normalize_key(&film.name);
        if !key.is_empty() && seen_films.insert(key) {
            films.push(film);
            added_films += 1;
        }
    }

    let merged = GearCatalog {
        version: 2,
        last_synced_at: incoming.last_synced_at.or(base.last_synced_at),
        cameras,
        lenses,
        films,
    };

    (merged, added_cameras, added_lenses, added_films)
}

fn apply_custom_gear_overlay(mut catalog: GearCatalog, custom: CustomGearStore) -> GearCatalog {
    for cam in custom.cameras {
        if let Some(existing) = catalog.cameras.iter_mut().find(|c| {
            c.make.trim().eq_ignore_ascii_case(cam.make.trim())
                && c.model.trim().eq_ignore_ascii_case(cam.model.trim())
        }) {
            if cam.group.is_some() {
                existing.group = cam.group;
            }
            if cam.format.is_some() {
                existing.format = cam.format;
            }
            if cam.fixed_lens_model.is_some() {
                existing.fixed_lens_model = cam.fixed_lens_model;
            }
            if cam.fixed_focal_length.is_some() {
                existing.fixed_focal_length = cam.fixed_focal_length;
            }
            if cam.fixed_aperture.is_some() {
                existing.fixed_aperture = cam.fixed_aperture;
            }
            if cam.fixed_shutter.is_some() {
                existing.fixed_shutter = cam.fixed_shutter;
            }
            if cam.fixed_film.is_some() {
                existing.fixed_film = cam.fixed_film;
            }
            if cam.fixed_iso.is_some() {
                existing.fixed_iso = cam.fixed_iso;
            }
        } else {
            catalog.cameras.push(cam);
        }
    }

    for lens in custom.lenses {
        if let Some(existing) = catalog.lenses.iter_mut().find(|l| {
            l.make.trim().eq_ignore_ascii_case(lens.make.trim())
                && l.model.trim().eq_ignore_ascii_case(lens.model.trim())
        }) {
            if lens.focal_length.is_some() {
                existing.focal_length = lens.focal_length;
            }
            if lens.max_aperture.is_some() {
                existing.max_aperture = lens.max_aperture;
            }
            if !lens.group.trim().is_empty() {
                existing.group = lens.group;
            }
        } else {
            catalog.lenses.push(lens);
        }
    }

    for film in custom.films {
        if let Some(existing) = catalog
            .films
            .iter_mut()
            .find(|f| f.name.trim().eq_ignore_ascii_case(film.name.trim()))
        {
            existing.iso = film.iso;
            if !film.brand.trim().is_empty() {
                existing.brand = film.brand;
            }
        } else {
            catalog.films.push(film);
        }
    }

    catalog
}

fn read_custom_gear_if_exists(app_data_dir: &Path) -> CustomGearStore {
    let path = custom_gear_path(app_data_dir);
    let Ok(raw) = fs::read_to_string(path) else {
        return CustomGearStore::default();
    };
    serde_json::from_str::<CustomGearStore>(&raw).unwrap_or_default()
}

fn load_or_init_custom_gear(app_data_dir: &Path) -> Result<CustomGearStore, String> {
    fs::create_dir_all(app_data_dir)
        .map_err(|e| format!("Failed to create app_data_dir: {e}"))?;
    let path = custom_gear_path(app_data_dir);
    if !path.exists() {
        let initial = CustomGearStore::default();
        let pretty = serde_json::to_string_pretty(&initial)
            .map_err(|e| format!("Failed to serialize initial custom_gear.json: {e}"))?;
        fs::write(&path, format!("{pretty}\n"))
            .map_err(|e| format!("Failed to create custom_gear.json: {e}"))?;
        return Ok(initial);
    }
    let raw = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read custom_gear.json: {e}"))?;
    if raw.trim().is_empty() {
        return Ok(CustomGearStore::default());
    }
    serde_json::from_str::<CustomGearStore>(&raw)
        .map_err(|e| format!("Failed to parse custom_gear.json: {e}"))
}

fn round_f32_to_f64(val: f32) -> f64 {
    ((val as f64) * 100.0).round() / 100.0
}

pub fn add_custom_gear_to_dir(
    app_data_dir: &Path,
    category: &str,
    make: &str,
    model: &str,
    focal_length: Option<f32>,
    aperture: Option<f32>,
    iso: Option<u32>,
) -> Result<GearCatalog, String> {
    let clean_model = model.trim();
    if clean_model.is_empty() {
        return Err("Model / film name cannot be empty".to_string());
    }

    let clean_make = if make.trim().is_empty() {
        "Custom".to_string()
    } else {
        make.trim().to_string()
    };

    let mut store = load_or_init_custom_gear(app_data_dir)?;

    match category.trim().to_ascii_lowercase().as_str() {
        "camera" => {
            if store.cameras.iter().all(|c| {
                !(c.make.trim().eq_ignore_ascii_case(&clean_make)
                    && c.model.trim().eq_ignore_ascii_case(clean_model))
            }) {
                store.cameras.push(CatalogCamera {
                    make: clean_make,
                    model: clean_model.to_string(),
                    group: None,
                    format: Some("Custom".to_string()),
                    fixed_lens_model: None,
                    fixed_focal_length: None,
                    fixed_aperture: None,
                    fixed_shutter: None,
                    fixed_film: None,
                    fixed_iso: None,
                });
            }
        }
        "lens" => {
            let (inferred_fl, inferred_ap) = parse_lens_optics_from_string(clean_model);
            let resolved_fl = focal_length.map(round_f32_to_f64).or(inferred_fl);
            let resolved_ap = aperture.map(round_f32_to_f64).or(inferred_ap);

            if let Some(existing) = store.lenses.iter_mut().find(|l| {
                l.make.trim().eq_ignore_ascii_case(&clean_make)
                    && l.model.trim().eq_ignore_ascii_case(clean_model)
            }) {
                if resolved_fl.is_some() {
                    existing.focal_length = resolved_fl;
                }
                if resolved_ap.is_some() {
                    existing.max_aperture = resolved_ap;
                }
            } else {
                store.lenses.push(CatalogLens {
                    group: clean_make.clone(),
                    make: clean_make,
                    model: clean_model.to_string(),
                    focal_length: resolved_fl,
                    max_aperture: resolved_ap,
                });
            }
        }
        "film" => {
            let resolved_iso = iso
                .filter(|v| *v > 0)
                .or_else(|| infer_iso_from_film_name(clean_model))
                .unwrap_or(400);

            if let Some(existing) = store.films.iter_mut().find(|f| {
                (f.brand.trim().eq_ignore_ascii_case(&clean_make)
                    && f.name.trim().eq_ignore_ascii_case(clean_model))
                    || f.name.trim().eq_ignore_ascii_case(clean_model)
            }) {
                existing.iso = resolved_iso;
            } else {
                store.films.push(CatalogFilm {
                    group: format!("{clean_make} · Custom"),
                    brand: clean_make,
                    name: clean_model.to_string(),
                    iso: resolved_iso,
                    process: "Custom".to_string(),
                });
            }
        }
        other => {
            return Err(format!(
                "Invalid gear category '{other}'. Expected 'camera', 'lens', or 'film'."
            ));
        }
    }

    let serialized = serde_json::to_string_pretty(&store)
        .map_err(|e| format!("Failed to serialize custom_gear.json: {e}"))?;
    fs::write(custom_gear_path(app_data_dir), format!("{serialized}\n"))
        .map_err(|e| format!("Failed to write custom_gear.json: {e}"))?;

    Ok(load_local_or_bundled_catalog(app_data_dir))
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomGearMutationResult {
    pub custom_gear: CustomGearStore,
    pub catalog: GearCatalog,
}

pub fn get_custom_gear_from_dir(app_data_dir: &Path) -> CustomGearStore {
    read_custom_gear_if_exists(app_data_dir)
}

pub fn delete_custom_gear_from_dir(
    app_data_dir: &Path,
    category: &str,
    make: &str,
    model: &str,
) -> Result<CustomGearMutationResult, String> {
    let mut store = load_or_init_custom_gear(app_data_dir)?;
    let clean_make = make.trim();
    let clean_model = model.trim();

    match category.trim().to_ascii_lowercase().as_str() {
        "camera" => {
            store.cameras.retain(|c| {
                !(c.make.trim().eq_ignore_ascii_case(clean_make)
                    && c.model.trim().eq_ignore_ascii_case(clean_model))
            });
        }
        "lens" => {
            store.lenses.retain(|l| {
                !(l.make.trim().eq_ignore_ascii_case(clean_make)
                    && l.model.trim().eq_ignore_ascii_case(clean_model))
            });
        }
        "film" => {
            store.films.retain(|f| {
                !(f.name.trim().eq_ignore_ascii_case(clean_model)
                    && (clean_make.is_empty()
                        || f.brand.trim().eq_ignore_ascii_case(clean_make)))
            });
        }
        other => {
            return Err(format!(
                "Invalid gear category '{other}'. Expected 'camera', 'lens', or 'film'."
            ));
        }
    }

    let serialized = serde_json::to_string_pretty(&store)
        .map_err(|e| format!("Failed to serialize custom_gear.json: {e}"))?;
    fs::write(custom_gear_path(app_data_dir), format!("{serialized}\n"))
        .map_err(|e| format!("Failed to write custom_gear.json: {e}"))?;

    Ok(CustomGearMutationResult {
        custom_gear: store,
        catalog: load_local_or_bundled_catalog(app_data_dir),
    })
}

pub fn sample_custom_gear_json() -> String {
    let sample = CustomGearStore {
        cameras: vec![CatalogCamera {
            make: "Nikon".to_string(),
            model: "S3 Year 2000 Millennium".to_string(),
            group: None,
            format: Some("35mm".to_string()),
            fixed_lens_model: None,
            fixed_focal_length: None,
            fixed_aperture: None,
            fixed_shutter: None,
            fixed_film: None,
            fixed_iso: None,
        }],
        lenses: vec![CatalogLens {
            group: "Thypoch".to_string(),
            make: "Thypoch".to_string(),
            model: "Simera 35mm f/1.4".to_string(),
            focal_length: Some(35.0),
            max_aperture: Some(1.4),
        }],
        films: vec![CatalogFilm {
            group: "Kodak · Custom".to_string(),
            brand: "Kodak".to_string(),
            name: "Kodak Aerocolor IV 2460".to_string(),
            iso: 125,
            process: "C-41".to_string(),
        }],
    };
    let pretty = serde_json::to_string_pretty(&sample).unwrap_or_else(|_| "{}".to_string());
    format!("{pretty}\n")
}

pub fn ensure_database_folder_initialized(app_data_dir: &Path) -> Result<PathBuf, String> {
    let _ = load_or_init_custom_gear(app_data_dir)?;
    Ok(app_data_dir.to_path_buf())
}

fn load_base_and_cached_catalog(app_data_dir: &Path) -> GearCatalog {
    let seed = bundled_catalog();
    let cache_path = catalog_cache_path(app_data_dir);
    if !cache_path.exists() {
        return seed;
    }
    let Ok(raw) = fs::read_to_string(&cache_path) else {
        return seed;
    };
    let Ok(cached) = serde_json::from_str::<GearCatalog>(&raw) else {
        return seed;
    };
    let (merged, _, _, _) = merge_catalogs(seed, cached);
    merged
}

pub fn load_local_or_bundled_catalog(app_data_dir: &Path) -> GearCatalog {
    let base = load_base_and_cached_catalog(app_data_dir);
    let custom = read_custom_gear_if_exists(app_data_dir);
    apply_custom_gear_overlay(base, custom)
}

fn save_catalog_to_cache(app_data_dir: &Path, catalog: &GearCatalog) -> Result<(), String> {
    fs::create_dir_all(app_data_dir)
        .map_err(|e| format!("Failed to create app_data_dir: {e}"))?;
    let serialized = serde_json::to_string_pretty(catalog)
        .map_err(|e| format!("Failed to serialize gear catalog: {e}"))?;
    fs::write(catalog_cache_path(app_data_dir), serialized)
        .map_err(|e| format!("Failed to write gear_catalog.json: {e}"))
}

#[derive(Debug, Deserialize)]
struct SparqlResponse {
    results: SparqlResults,
}

#[derive(Debug, Deserialize)]
struct SparqlResults {
    bindings: Vec<HashMap<String, SparqlValue>>,
}

#[derive(Debug, Deserialize)]
struct SparqlValue {
    value: String,
}

pub const WIKIDATA_CAMERA_SPARQL_QUERY: &str = r#"
SELECT DISTINCT ?makeLabel ?itemLabel ?isDisposable WHERE {
  VALUES ?camClass { wd:Q313600 wd:Q1228945 }
  ?item wdt:P31/wdt:P279* ?camClass ;
        wdt:P176 ?make .
  BIND(EXISTS { ?item wdt:P31/wdt:P279* wd:Q1228945 } AS ?isDisposable)
  FILTER NOT EXISTS { ?item wdt:P31/wdt:P279* wd:Q62927 }
  FILTER NOT EXISTS { ?item wdt:P31/wdt:P279* wd:Q196251 }
  FILTER NOT EXISTS { ?item wdt:P31/wdt:P279* wd:Q1377011 }
  FILTER NOT EXISTS { ?item wdt:P31/wdt:P279* wd:Q20888659 }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 400
"#;

fn parse_wikidata_camera_bindings(
    bindings: Vec<HashMap<String, SparqlValue>>,
) -> Vec<CatalogCamera> {
    let mut out: Vec<CatalogCamera> = Vec::new();
    let mut seen_idx: HashMap<(String, String), usize> = HashMap::new();

    for row in bindings {
        let Some(raw_make) = row.get("makeLabel").map(|v| v.value.as_str()) else {
            continue;
        };
        let Some(raw_model) = row.get("itemLabel").map(|v| v.value.as_str()) else {
            continue;
        };
        let is_disposable = row
            .get("isDisposable")
            .map(|v| v.value.eq_ignore_ascii_case("true") || v.value == "1")
            .unwrap_or(false);

        let make = canonicalize_make(raw_make);
        let model = strip_redundant_make_prefix(&make, raw_model);
        if !is_strictly_film_camera(&make, &model) {
            continue;
        }

        let key = (normalize_key(&make), normalize_key(&model));
        if key.0.is_empty() || key.1.is_empty() {
            continue;
        }

        if let Some(&idx) = seen_idx.get(&key) {
            if is_disposable && out[idx].format.is_none() {
                out[idx].group = Some("Disposable Cameras".to_string());
                out[idx].format = Some("Disposable".to_string());
            }
            continue;
        }

        seen_idx.insert(key, out.len());
        out.push(CatalogCamera {
            make,
            model,
            group: if is_disposable {
                Some("Disposable Cameras".to_string())
            } else {
                None
            },
            format: if is_disposable {
                Some("Disposable".to_string())
            } else {
                None
            },
            fixed_lens_model: None,
            fixed_focal_length: None,
            fixed_aperture: None,
            fixed_shutter: None,
            fixed_film: None,
            fixed_iso: None,
        });
    }

    out
}

async fn fetch_wikidata_film_cameras(client: &Client) -> Result<Vec<CatalogCamera>, String> {
    // Query instances/subclasses of both standard film cameras (wd:Q313600) and disposable
    // cameras (wd:Q1228945), while strictly excluding digital camera (wd:Q62927), DSLR
    // (wd:Q196251), mirrorless digital (wd:Q1377011), and camera phones (wd:Q20888659).
    let resp = client
        .get(WIKIDATA_SPARQL_URL)
        .header("Accept", "application/sparql-results+json")
        .query(&[("format", "json"), ("query", WIKIDATA_CAMERA_SPARQL_QUERY)])
        .send()
        .await
        .map_err(|e| format!("Wikidata camera request failed: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("Wikidata returned HTTP {}", resp.status()));
    }

    let parsed: SparqlResponse = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse Wikidata camera JSON: {e}"))?;

    Ok(parse_wikidata_camera_bindings(parsed.results.bindings))
}

fn infer_iso_from_film_name(name: &str) -> Option<u32> {
    let standard_isos = [3200u32, 1600, 800, 500, 400, 320, 250, 200, 160, 125, 100, 80, 64, 50, 25];
    let tokens: Vec<String> = name
        .split(|c: char| !c.is_ascii_digit())
        .filter(|s| !s.is_empty())
        .map(|s| s.to_string())
        .collect();
    for tok in tokens.iter().rev() {
        if let Ok(n) = tok.parse::<u32>() {
            if standard_isos.contains(&n) {
                return Some(n);
            }
        }
    }
    None
}

async fn fetch_wikidata_film_stocks(client: &Client) -> Result<Vec<CatalogFilm>, String> {
    let sparql = r#"
SELECT DISTINCT ?brandLabel ?filmLabel ?iso WHERE {
  VALUES ?cls { wd:Q11723042 wd:Q187947 }
  ?film wdt:P31/wdt:P279* ?cls ;
        wdt:P176 ?brand .
  OPTIONAL { ?film wdt:P3489 ?iso . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 200
"#;

    let resp = client
        .get(WIKIDATA_SPARQL_URL)
        .header("Accept", "application/sparql-results+json")
        .query(&[("format", "json"), ("query", sparql)])
        .send()
        .await
        .map_err(|e| format!("Wikidata film stock request failed: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("Wikidata film HTTP {}", resp.status()));
    }

    let parsed: SparqlResponse = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse Wikidata film JSON: {e}"))?;

    let mut out = Vec::new();
    for row in parsed.results.bindings {
        let Some(raw_brand) = row.get("brandLabel").map(|v| v.value.as_str()) else {
            continue;
        };
        let Some(raw_name) = row.get("filmLabel").map(|v| v.value.as_str()) else {
            continue;
        };
        if raw_name.starts_with('Q') && raw_name[1..].chars().all(|c| c.is_ascii_digit()) {
            continue;
        }
        let brand = canonicalize_make(raw_brand);
        let explicit_iso = row
            .get("iso")
            .and_then(|v| v.value.parse::<f64>().ok())
            .map(|f| f.round() as u32);
        let Some(iso) = explicit_iso.or_else(|| infer_iso_from_film_name(raw_name)) else {
            continue;
        };

        let full_name = if raw_name.to_lowercase().contains(&brand.to_lowercase()) {
            raw_name.trim().to_string()
        } else {
            format!("{brand} {}", raw_name.trim())
        };

        out.push(CatalogFilm {
            group: format!("{brand} · Synced Film"),
            brand,
            name: full_name,
            iso,
            process: "Film".to_string(),
        });
    }

    Ok(out)
}

fn extract_xml_tag_text(block: &str, tag: &str) -> Option<String> {
    let open = format!("<{tag}");
    let close = format!("</{tag}>");
    let start_idx = block.find(&open)?;
    let after_open = &block[start_idx + open.len()..];
    let gt_idx = after_open.find('>')?;
    let inner = &after_open[gt_idx + 1..];
    let end_idx = inner.find(&close)?;
    let cleaned = inner[..end_idx]
        .replace("&amp;", "&")
        .replace("&quot;", "\"")
        .trim()
        .to_string();
    if cleaned.is_empty() {
        None
    } else {
        Some(cleaned)
    }
}

fn extract_xml_attr_f64(block: &str, tag: &str, attr: &str) -> Option<f64> {
    let open = format!("<{tag}");
    let start_idx = block.find(&open)?;
    let rest = &block[start_idx..];
    let end_idx = rest.find('>')?;
    let tag_header = &rest[..end_idx];
    let needle = format!("{attr}=\"");
    let attr_start = tag_header.find(&needle)? + needle.len();
    let after = &tag_header[attr_start..];
    let quote_end = after.find('"')?;
    after[..quote_end].trim().parse::<f64>().ok()
}

pub fn parse_lens_optics_from_string(model: &str) -> (Option<f64>, Option<f64>) {
    let lower = model.to_lowercase();
    let mut focal: Option<f64> = None;
    let mut aperture: Option<f64> = None;

    // Match focal length before "mm" (e.g. "35mm", "50 mm", or zoom "28-70mm" -> 28)
    if let Some(mm_idx) = lower.find("mm") {
        let prefix = lower[..mm_idx].trim_end();
        let num_part: String = prefix
            .chars()
            .rev()
            .take_while(|c| c.is_ascii_digit() || *c == '.' || *c == '-')
            .collect::<String>()
            .chars()
            .rev()
            .collect();
        let first_seg = num_part.split('-').find(|s| !s.is_empty()).unwrap_or("");
        if let Ok(val) = first_seg.parse::<f64>() {
            if (4.0..=2000.0).contains(&val) {
                focal = Some(val);
            }
        }
    }

    // Match aperture patterns like "f/1.4", "f1.8", "1:2.8"
    for marker in ["f/", "1:", "f"] {
        if let Some(pos) = lower.find(marker) {
            let after = &lower[pos + marker.len()..];
            let num_str: String = after
                .chars()
                .take_while(|c| c.is_ascii_digit() || *c == '.')
                .collect();
            if let Ok(ap) = num_str.parse::<f64>() {
                if (0.7..=64.0).contains(&ap) {
                    aperture = Some(ap);
                    break;
                }
            }
        }
    }

    (focal, aperture)
}

pub fn parse_lensfun_xml(xml: &str, default_group: &str) -> Vec<CatalogLens> {
    let mut out = Vec::new();
    let mut cursor = xml;

    while let Some(start) = cursor.find("<lens>") {
        let after_start = &cursor[start + 6..];
        let Some(end) = after_start.find("</lens>") else {
            break;
        };
        let block = &after_start[..end];
        cursor = &after_start[end + 7..];

        let Some(raw_maker) = extract_xml_tag_text(block, "maker") else {
            continue;
        };
        let Some(raw_model) = extract_xml_tag_text(block, "model") else {
            continue;
        };

        // Filter out digital-only APS-C / mirrorless electronic lenses
        let upper_model = raw_model.to_uppercase();
        if upper_model.contains("EF-S")
            || upper_model.contains("EF-M")
            || upper_model.contains(" DX ")
            || upper_model.ends_with(" DX")
            || upper_model.starts_with("RF ")
            || upper_model.starts_with("NIKKOR Z")
            || upper_model.contains(" DT ")
            || upper_model.contains(" E PZ ")
        {
            continue;
        }

        let make = canonicalize_make(&raw_maker);
        let model = strip_redundant_make_prefix(&make, &raw_model);

        let xml_focal = extract_xml_attr_f64(block, "focal", "value")
            .or_else(|| extract_xml_attr_f64(block, "focal", "min"));
        let xml_ap = extract_xml_attr_f64(block, "aperture", "min")
            .or_else(|| extract_xml_attr_f64(block, "aperture", "value"));
        let (str_focal, str_ap) = parse_lens_optics_from_string(&model);

        out.push(CatalogLens {
            group: default_group.to_string(),
            make,
            model,
            focal_length: xml_focal.or(str_focal),
            max_aperture: xml_ap.or(str_ap),
        });
    }

    out
}

async fn fetch_lensfun_lenses(client: &Client) -> Result<Vec<CatalogLens>, String> {
    let mut all_lenses = Vec::new();
    let mut any_ok = false;

    for (file_name, group_label) in LENSFUN_DB_FILES {
        let url = format!(
            "https://raw.githubusercontent.com/lensfun/lensfun/master/data/db/{file_name}"
        );
        if let Ok(resp) = client.get(&url).send().await {
            if resp.status().is_success() {
                if let Ok(xml_text) = resp.text().await {
                    any_ok = true;
                    let parsed = parse_lensfun_xml(&xml_text, group_label);
                    // Cap per mount file so dropdown remains ultra-responsive
                    all_lenses.extend(parsed.into_iter().take(60));
                }
            }
        }
    }

    if !any_ok {
        return Err("Could not reach Lensfun GitHub dataset".to_string());
    }
    Ok(all_lenses)
}

pub async fn sync_catalog_with_public_apis(app_data_dir: &Path) -> CatalogSyncResult {
    let base_without_custom = load_base_and_cached_catalog(app_data_dir);

    let Ok(client) = Client::builder()
        .user_agent(USER_AGENT)
        .timeout(Duration::from_secs(12))
        .build()
    else {
        return CatalogSyncResult {
            catalog: load_local_or_bundled_catalog(app_data_dir),
            synced: false,
            added_cameras: 0,
            added_lenses: 0,
            added_films: 0,
            status_message: "Using offline bundled catalog".to_string(),
        };
    };

    let (cam_res, film_res, lens_res) = tokio::join!(
        fetch_wikidata_film_cameras(&client),
        fetch_wikidata_film_stocks(&client),
        fetch_lensfun_lenses(&client),
    );

    let any_succeeded = cam_res.is_ok() || film_res.is_ok() || lens_res.is_ok();
    if !any_succeeded {
        return CatalogSyncResult {
            catalog: load_local_or_bundled_catalog(app_data_dir),
            synced: false,
            added_cameras: 0,
            added_lenses: 0,
            added_films: 0,
            status_message: "Offline — using local gear catalog".to_string(),
        };
    }

    let now_iso = Utc::now().to_rfc3339();
    let incoming = GearCatalog {
        version: 1,
        last_synced_at: Some(now_iso),
        cameras: cam_res.unwrap_or_default(),
        lenses: lens_res.unwrap_or_default(),
        films: film_res.unwrap_or_default(),
    };

    let (merged, added_cameras, added_lenses, added_films) =
        merge_catalogs(base_without_custom, incoming);
    let _ = save_catalog_to_cache(app_data_dir, &merged);
    let final_catalog = apply_custom_gear_overlay(merged, read_custom_gear_if_exists(app_data_dir));

    let total_added = added_cameras + added_lenses + added_films;
    let status_message = if total_added > 0 {
        format!(
            "Synced +{added_cameras} cameras, +{added_lenses} lenses, +{added_films} films"
        )
    } else {
        "Catalog up to date".to_string()
    };

    CatalogSyncResult {
        catalog: final_catalog,
        synced: true,
        added_cameras,
        added_lenses,
        added_films,
        status_message,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn test_bundled_catalog_loads_rich_offline_seed() {
        let seed = bundled_catalog();
        assert!(seed.cameras.len() >= 90);
        assert!(seed.lenses.len() >= 55);
        assert!(seed.films.len() >= 40);
    }

    #[test]
    fn test_strict_film_camera_filter_rejects_digital_bodies() {
        assert!(is_strictly_film_camera("Nikon", "FM2n"));
        assert!(is_strictly_film_camera("Olympus", "OM-1n"));
        assert!(is_strictly_film_camera("Leica", "M6 TTL"));
        assert!(is_strictly_film_camera("Hasselblad", "500C/M"));

        assert!(!is_strictly_film_camera("Nikon", "Nikon D850"));
        assert!(!is_strictly_film_camera("Canon", "EOS 5D Mark IV"));
        assert!(!is_strictly_film_camera("Leica", "Leica M11"));
        assert!(!is_strictly_film_camera("Fujifilm", "X-T5"));
        assert!(!is_strictly_film_camera("Sony", "Cyber-shot DSC-RX100"));
    }

    #[test]
    fn test_parse_lensfun_xml_extracts_optics_and_skips_digital_apsc() {
        let sample_xml = r#"
<lensdatabase>
  <lens>
    <maker>Nikon</maker>
    <model>Nikon Nikkor 50mm f/1.4 AI-S</model>
    <mount>Nikon F AF</mount>
    <focal value="50" />
    <aperture min="1.4" max="16" />
  </lens>
  <lens>
    <maker>Nikon</maker>
    <model>Nikon AF-S DX Nikkor 18-55mm f/3.5-5.6G</model>
    <mount>Nikon F AF</mount>
  </lens>
</lensdatabase>
"#;
        let lenses = parse_lensfun_xml(sample_xml, "Nikon F");
        assert_eq!(lenses.len(), 1);
        assert_eq!(lenses[0].make, "Nikon");
        assert_eq!(lenses[0].model, "Nikkor 50mm f/1.4 AI-S");
        assert_eq!(lenses[0].focal_length, Some(50.0));
        assert_eq!(lenses[0].max_aperture, Some(1.4));
    }

    #[test]
    fn test_merge_catalog_deduplicates_and_persists_cache() {
        let dir = tempdir().unwrap();
        let base = bundled_catalog();
        let base_cam_len = base.cameras.len();

        let incoming = GearCatalog {
            version: 1,
            last_synced_at: Some("2026-12-06T10:00:00Z".to_string()),
            cameras: vec![
                // Duplicate of bundled Leica M6
                CatalogCamera {
                    make: "leica".to_string(),
                    model: "M6".to_string(),
                    group: None,
                    format: None,
                    fixed_lens_model: None,
                    fixed_focal_length: None,
                    fixed_aperture: None,
                    fixed_shutter: None,
                    fixed_film: None,
                    fixed_iso: None,
                },
                // Brand new film camera
                CatalogCamera {
                    make: "Nikon".to_string(),
                    model: "Nikkormat FTN".to_string(),
                    group: None,
                    format: Some("35mm".to_string()),
                    fixed_lens_model: None,
                    fixed_focal_length: None,
                    fixed_aperture: None,
                    fixed_shutter: None,
                    fixed_film: None,
                    fixed_iso: None,
                },
                // Digital camera should be filtered out
                CatalogCamera {
                    make: "Canon".to_string(),
                    model: "EOS R5".to_string(),
                    group: None,
                    format: None,
                    fixed_lens_model: None,
                    fixed_focal_length: None,
                    fixed_aperture: None,
                    fixed_shutter: None,
                    fixed_film: None,
                    fixed_iso: None,
                },
            ],
            lenses: Vec::new(),
            films: Vec::new(),
        };

        let (merged, added_cam, _, _) = merge_catalogs(base, incoming);
        assert_eq!(added_cam, 1);
        assert_eq!(merged.cameras.len(), base_cam_len + 1);

        save_catalog_to_cache(dir.path(), &merged).unwrap();
        let reloaded = load_local_or_bundled_catalog(dir.path());
        assert_eq!(reloaded.cameras.len(), base_cam_len + 1);
        assert_eq!(
            reloaded.last_synced_at.as_deref(),
            Some("2026-12-06T10:00:00Z")
        );
    }

    #[test]
    fn test_extract_lens_optics_from_diverse_model_strings() {
        assert_eq!(
            parse_lens_optics_from_string("OM Zuiko 28mm f/2"),
            (Some(28.0), Some(2.0))
        );
        assert_eq!(
            parse_lens_optics_from_string("Carl Zeiss Planar 80mm 1:2.8 CF"),
            (Some(80.0), Some(2.8))
        );
        assert_eq!(
            parse_lens_optics_from_string("FD 35-70mm f/4"),
            (Some(35.0), Some(4.0))
        );
    }

    #[test]
    fn test_add_custom_gear_persists_helios_group_and_deduplicates_updates() {
        let dir = tempdir().unwrap();

        // 1. Add Helios 44-2 58mm f/2 under Lens Make = Helios
        let after_add = add_custom_gear_to_dir(
            dir.path(),
            "lens",
            "Helios",
            "Helios 44-2 58mm f/2",
            Some(58.0),
            Some(2.0),
            None,
        )
        .unwrap();

        let helios = after_add
            .lenses
            .iter()
            .find(|l| l.make == "Helios" && l.model == "Helios 44-2 58mm f/2")
            .expect("Helios lens should exist in merged catalog");
        assert_eq!(helios.group, "Helios");
        assert_eq!(helios.focal_length, Some(58.0));
        assert_eq!(helios.max_aperture, Some(2.0));

        // 2. Verify custom_gear.json exists on disk and is pretty-printed
        let raw_custom = fs::read_to_string(custom_gear_path(dir.path())).unwrap();
        assert!(raw_custom.contains("\"cameras\": []"));
        assert!(raw_custom.contains("\"Helios 44-2 58mm f/2\""));

        // 3. Re-saving case-insensitively updates specs instead of duplicating
        let lens_count_before = after_add.lenses.len();
        let after_update = add_custom_gear_to_dir(
            dir.path(),
            "lens",
            "helios",
            "helios 44-2 58mm f/2",
            Some(58.0),
            Some(1.8),
            None,
        )
        .unwrap();
        assert_eq!(after_update.lenses.len(), lens_count_before);
        let updated = after_update
            .lenses
            .iter()
            .find(|l| l.make.eq_ignore_ascii_case("Helios") && l.model.eq_ignore_ascii_case("Helios 44-2 58mm f/2"))
            .unwrap();
        assert_eq!(updated.max_aperture, Some(1.8));

        // 4. Blank make falls back to "Custom", and restart reload preserves custom items
        add_custom_gear_to_dir(
            dir.path(),
            "film",
            "",
            "Bulk Vision3 250D",
            None,
            None,
            Some(250),
        )
        .unwrap();
        let after_restart = load_local_or_bundled_catalog(dir.path());
        assert!(after_restart
            .lenses
            .iter()
            .any(|l| l.group == "Helios" && l.model == "Helios 44-2 58mm f/2"));
        assert!(after_restart
            .films
            .iter()
            .any(|f| f.brand == "Custom" && f.name == "Bulk Vision3 250D" && f.iso == 250));
    }

    #[test]
    fn test_disposable_cameras_in_seed_and_sparql_dedup() {
        assert!(WIKIDATA_CAMERA_SPARQL_QUERY.contains("wd:Q313600"));
        assert!(WIKIDATA_CAMERA_SPARQL_QUERY.contains("wd:Q1228945"));

        let seed = bundled_catalog();
        let quicksnap = seed
            .cameras
            .iter()
            .find(|c| c.make == "Fujifilm" && c.model == "QuickSnap Flash 400")
            .expect("QuickSnap Flash 400 must exist in bundled seed");
        assert_eq!(quicksnap.group.as_deref(), Some("Disposable Cameras"));
        assert_eq!(quicksnap.format.as_deref(), Some("Disposable"));
        assert_eq!(quicksnap.fixed_lens_model.as_deref(), Some("32mm f/10 Fixed"));
        assert_eq!(quicksnap.fixed_focal_length, Some(32.0));
        assert_eq!(quicksnap.fixed_aperture, Some(10.0));
        assert_eq!(quicksnap.fixed_shutter.as_deref(), Some("1/140"));
        assert_eq!(
            quicksnap.fixed_film.as_deref(),
            Some("Fujifilm Superia X-TRA 400")
        );
        assert_eq!(quicksnap.fixed_iso, Some(400));

        let funsaver = seed
            .cameras
            .iter()
            .find(|c| c.make == "Kodak" && c.model == "FunSaver")
            .expect("Kodak FunSaver must exist in bundled seed");
        assert_eq!(funsaver.fixed_focal_length, Some(30.0));
        assert_eq!(funsaver.fixed_aperture, Some(10.0));
        assert_eq!(funsaver.fixed_shutter.as_deref(), Some("1/100"));
        assert_eq!(funsaver.fixed_film.as_deref(), Some("Kodak Gold 800"));
        assert_eq!(funsaver.fixed_iso, Some(800));

        // Simulate Wikidata bindings where an item appears twice (once without disposable flag, once with)
        let mut row1 = HashMap::new();
        row1.insert(
            "makeLabel".to_string(),
            SparqlValue {
                value: "Eastman Kodak".to_string(),
            },
        );
        row1.insert(
            "itemLabel".to_string(),
            SparqlValue {
                value: "Kodak Water & Sport".to_string(),
            },
        );
        row1.insert(
            "isDisposable".to_string(),
            SparqlValue {
                value: "false".to_string(),
            },
        );

        let mut row2 = HashMap::new();
        row2.insert(
            "makeLabel".to_string(),
            SparqlValue {
                value: "Kodak".to_string(),
            },
        );
        row2.insert(
            "itemLabel".to_string(),
            SparqlValue {
                value: "Water & Sport".to_string(),
            },
        );
        row2.insert(
            "isDisposable".to_string(),
            SparqlValue {
                value: "true".to_string(),
            },
        );

        let parsed = parse_wikidata_camera_bindings(vec![row1, row2]);
        assert_eq!(parsed.len(), 1);
        assert_eq!(parsed[0].make, "Kodak");
        assert_eq!(parsed[0].model, "Water & Sport");
        assert_eq!(parsed[0].group.as_deref(), Some("Disposable Cameras"));
        assert_eq!(parsed[0].format.as_deref(), Some("Disposable"));
    }
}
