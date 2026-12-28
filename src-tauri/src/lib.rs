pub mod ai_location;
pub mod apple_photos;
pub mod catalog;
pub mod cloud_import;
pub mod commands;
pub mod date_imprint;
pub mod exif_ops;
pub mod export_targets;
pub mod gdrive;
pub mod models;
pub mod presets;
pub mod thumbnail;

use tauri::Manager;
#[cfg(any(target_os = "macos", target_os = "ios"))]
use tauri::Emitter;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .manage(commands::OpenedPathsState::default())
        .manage(gdrive::GDriveImportState::default())
        .manage(cloud_import::TempZipCacheState::default())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            cloud_import::TempZipCacheState::cleanup_stale_startup_cache();

            let startup_paths =
                commands::collect_startup_paths_from_args(std::env::args().skip(1));
            if !startup_paths.is_empty() {
                app.state::<commands::OpenedPathsState>()
                    .push_paths(&startup_paths);
            }

            #[cfg(all(target_os = "macos", debug_assertions))]
            {
                use objc2::{AnyThread, MainThreadMarker};
                use objc2_app_kit::{NSApplication, NSImage};
                use objc2_foundation::NSData;

                if let Some(mtm) = MainThreadMarker::new() {
                    let icon_bytes = include_bytes!("../icons/128x128@2x.png");
                    let icon_data = NSData::with_bytes(icon_bytes);
                    if let Some(ns_image) = NSImage::initWithData(NSImage::alloc(), &icon_data) {
                        let ns_app = NSApplication::sharedApplication(mtm);
                        unsafe {
                            ns_app.setApplicationIconImage(Some(&ns_image));
                        }
                    }
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::import_paths_into_rolls,
            commands::export_rolls,
            commands::reveal_in_finder,
            commands::get_app_settings,
            commands::save_app_settings,
            commands::list_presets,
            commands::save_preset,
            commands::delete_preset,
            commands::get_app_metadata,
            commands::load_gear_catalog,
            commands::sync_gear_catalog,
            commands::add_custom_gear_item,
            commands::get_custom_gear,
            commands::delete_custom_gear_item,
            commands::save_sample_custom_gear_json,
            commands::open_database_folder,
            commands::open_external_url,
            commands::get_diagnostic_info,
            commands::take_opened_paths,
            commands::get_default_gdrive_import_dir,
            commands::import_from_gdrive_url,
            commands::import_from_cloud_url,
            commands::cancel_gdrive_import,
            commands::cleanup_temp_zip_cache,
            commands::check_apple_photos_permission,
            commands::import_roll_to_apple_photos,
            commands::detect_date_imprints,
            commands::set_api_key,
            commands::has_api_key,
            commands::delete_api_key,
            commands::get_api_key_preview,
            commands::test_api_key,
            commands::prepare_location_lookup_image,
            commands::lookup_location_by_ai,
            commands::list_cloudflare_vision_models,
            commands::search_location_places,
            commands::fetch_carto_tile,
            export_targets::detect_export_targets,
            export_targets::write_xmp_sidecar,
            export_targets::launch_export_target,
            export_targets::reveal_in_file_manager,
        ])
        .build(tauri::generate_context!())
        .expect("error while building Perfs application");

    app.run(|app_handle, event| {
        if let tauri::RunEvent::Exit = event {
            if let Some(zip_cache) = app_handle.try_state::<cloud_import::TempZipCacheState>() {
                zip_cache.cleanup_all();
            }
        }

        #[cfg(any(target_os = "macos", target_os = "ios"))]
        if let tauri::RunEvent::Opened { urls } = event {
            let mut paths = Vec::new();
            for url in urls {
                if let Ok(file_path) = url.to_file_path() {
                    let path_str = file_path.to_string_lossy().to_string();
                    if !path_str.is_empty() && !paths.contains(&path_str) {
                        paths.push(path_str);
                    }
                }
            }

            if !paths.is_empty() {
                if let Some(state) = app_handle.try_state::<commands::OpenedPathsState>() {
                    state.push_paths(&paths);
                }

                if let Some(window) = app_handle.get_webview_window("main") {
                    let _ = window.unminimize();
                    let _ = window.show();
                    let _ = window.set_focus();
                }

                let _ = app_handle.emit("files-opened", &paths);
            }
        }
    });
}
