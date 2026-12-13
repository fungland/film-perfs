use std::fs;
use std::process::Command;

fn resolve_git_short_hash() -> Option<String> {
    let output = Command::new("git")
        .args(["rev-parse", "--short", "HEAD"])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    let hash = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if hash.is_empty() {
        None
    } else {
        Some(hash)
    }
}

fn main() {
    println!("cargo:rerun-if-changed=tauri.conf.json");
    println!("cargo:rerun-if-changed=../.git/HEAD");
    println!("cargo:rerun-if-env-changed=GITHUB_RUN_NUMBER");
    println!("cargo:rerun-if-env-changed=VITE_BUILD_NUMBER");

    let mut app_version = env!("CARGO_PKG_VERSION").to_string();
    let mut conf_build_number: Option<String> = None;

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
                let trimmed = bn.trim();
                if !trimmed.is_empty() {
                    conf_build_number = Some(trimmed.to_string());
                }
            }
        }
    }

    let ci_build = std::env::var("VITE_BUILD_NUMBER")
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .or_else(|| {
            std::env::var("GITHUB_RUN_NUMBER")
                .ok()
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
        });

    let build_number = ci_build
        .or_else(resolve_git_short_hash)
        .or(conf_build_number)
        .unwrap_or_else(|| "dev".to_string());

    println!("cargo:rustc-env=PERFS_VERSION={app_version}");
    println!("cargo:rustc-env=PERFS_BUILD_NUMBER={build_number}");

    tauri_build::build()
}
