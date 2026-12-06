use std::fs;

fn main() {
    println!("cargo:rerun-if-changed=tauri.conf.json");

    let mut app_version = env!("CARGO_PKG_VERSION").to_string();
    let mut build_number = "1".to_string();

    if let Ok(raw) = fs::read_to_string("tauri.conf.json") {
        if let Ok(json) = serde_json::from_str::<serde_json::Value>(&raw) {
            if let Some(v) = json.get("version").and_then(|v| v.as_str()) {
                app_version = v.to_string();
            }
            if let Some(bn) = json
                .get("bundle")
                .and_then(|b| b.get("macOS"))
                .and_then(|m| m.get("bundleVersion"))
                .and_then(|v| v.as_str())
            {
                build_number = bn.to_string();
            }
        }
    }

    println!("cargo:rustc-env=PERFS_VERSION={app_version}");
    println!("cargo:rustc-env=PERFS_BUILD_NUMBER={build_number}");

    tauri_build::build()
}
