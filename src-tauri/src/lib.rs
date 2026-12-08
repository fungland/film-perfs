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
        ])
        .run(tauri::generate_context!())
        .expect("error while running Perfs application");
}
