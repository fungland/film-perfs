pub mod catalog;
pub mod commands;
pub mod exif_ops;
pub mod models;
pub mod presets;
pub mod thumbnail;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|_app| {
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
        ])
        .run(tauri::generate_context!())
        .expect("error while running Perfs application");
}
