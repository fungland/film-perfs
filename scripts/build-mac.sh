#!/usr/bin/env bash
set -euo pipefail

# Resolve repository root regardless of working directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${ROOT_DIR}"

# Ensure Cargo is on PATH when invoked from non-interactive shells
if ! command -v cargo >/dev/null 2>&1 && [[ -d "${HOME}/.cargo/bin" ]]; then
  export PATH="${HOME}/.cargo/bin:${PATH}"
fi

# Ensure Node >= 18 is active (auto-select newest NVM Node >= 18 if current node is older)
ensure_modern_node() {
  local major=0
  if command -v node >/dev/null 2>&1; then
    major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
  fi
  if (( major < 18 )) && [[ -d "${HOME}/.nvm/versions/node" ]]; then
    local latest_nvm
    latest_nvm="$(ls -1d "${HOME}/.nvm/versions/node"/v* 2>/dev/null | sort -V | tail -n 1 || true)"
    if [[ -n "${latest_nvm}" && -x "${latest_nvm}/bin/node" ]]; then
      export PATH="${latest_nvm}/bin:${PATH}"
    fi
  fi
}
ensure_modern_node

NEW_VERSION=""
BUMP_ONLY=false
EXTRA_TAURI_ARGS=()

usage() {
  cat <<EOF
Usage: bash scripts/build-mac.sh [options]

Options:
  --version X.Y.Z   Update marketing version across package.json, Cargo.toml, and tauri.conf.json
  --bump-only       Increment bundleVersion (and optional --version) without running tauri build
  -h, --help        Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --version|-v)
      if [[ $# -lt 2 || -z "${2:-}" ]]; then
        echo "Error: --version requires a semantic version argument (e.g. --version 1.1.0)" >&2
        exit 1
      fi
      NEW_VERSION="$2"
      shift 2
      ;;
    --version=*)
      NEW_VERSION="${1#*=}"
      shift
      ;;
    --bump-only)
      BUMP_ONLY=true
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      EXTRA_TAURI_ARGS+=("$1")
      shift
      ;;
  esac
done

if [[ -n "${NEW_VERSION}" ]]; then
  if [[ ! "${NEW_VERSION}" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]]; then
    echo "Error: Invalid semantic version '${NEW_VERSION}'. Expected X.Y.Z (e.g. 1.0.0)." >&2
    exit 1
  fi
fi

# Atomically update version (if requested) and increment bundle.macOS.bundleVersion (+1)
BUMP_OUTPUT="$(python3 - "${NEW_VERSION}" <<'PY'
import json
import pathlib
import re
import sys

new_version = sys.argv[1].strip()
pkg_path = pathlib.Path("package.json")
tauri_path = pathlib.Path("src-tauri/tauri.conf.json")
cargo_path = pathlib.Path("src-tauri/Cargo.toml")

tauri_conf = json.loads(tauri_path.read_text(encoding="utf-8"))
pkg_json = json.loads(pkg_path.read_text(encoding="utf-8"))

version = new_version if new_version else tauri_conf.get("version", pkg_json.get("version", "1.0.0"))

bundle = tauri_conf.setdefault("bundle", {})
macos = bundle.setdefault("macOS", {})
raw_build = str(macos.get("bundleVersion", "0")).strip()
prev_build = int(raw_build) if raw_build.isdigit() else 0
next_build = str(prev_build + 1)

tauri_conf["version"] = version
macos["bundleVersion"] = next_build
tauri_path.write_text(json.dumps(tauri_conf, indent=2) + "\n", encoding="utf-8")

if new_version or pkg_json.get("version") != version:
    pkg_json["version"] = version
    pkg_path.write_text(json.dumps(pkg_json, indent=2) + "\n", encoding="utf-8")

cargo_text = cargo_path.read_text(encoding="utf-8")
# Replace only the version field inside the [package] section
updated_cargo = re.sub(
    r'(\[package\][\s\S]*?^version\s*=\s*")[^"]+(")',
    rf'\g<1>{version}\2',
    cargo_text,
    count=1,
    flags=re.MULTILINE,
)
if updated_cargo != cargo_text:
    cargo_path.write_text(updated_cargo, encoding="utf-8")

print(f"{version}|{prev_build}|{next_build}")
PY
)"

IFS='|' read -r FINAL_VERSION PREV_BUILD NEXT_BUILD <<< "${BUMP_OUTPUT}"

echo "============================================================"
echo " Perfs macOS Build Preparation"
echo "------------------------------------------------------------"
echo " Marketing Version : v${FINAL_VERSION}"
echo " Build Number      : ${PREV_BUILD} -> ${NEXT_BUILD} (CFBundleVersion)"
echo "============================================================"

if [[ "${BUMP_ONLY}" == "true" ]]; then
  echo "Skipping Tauri compilation (--bump-only)."
  exit 0
fi

echo ""
echo "Running Tauri release build (macOS .app & .dmg)..."
if [[ ${#EXTRA_TAURI_ARGS[@]} -gt 0 ]]; then
  npm run tauri -- build "${EXTRA_TAURI_ARGS[@]}"
else
  npm run tauri build
fi

BUNDLE_ROOT="${ROOT_DIR}/src-tauri/target/release/bundle"
APP_PATHS=()
DMG_PATHS=()

if [[ -d "${BUNDLE_ROOT}/macos" ]]; then
  while IFS= read -r line; do
    [[ -n "${line}" ]] && APP_PATHS+=("${line}")
  done < <(find "${BUNDLE_ROOT}/macos" -maxdepth 1 -name "*.app" | sort)
fi

if [[ -d "${BUNDLE_ROOT}/dmg" ]]; then
  while IFS= read -r line; do
    [[ -n "${line}" ]] && DMG_PATHS+=("${line}")
  done < <(find "${BUNDLE_ROOT}/dmg" -maxdepth 1 -name "*.dmg" | sort)
fi

echo ""
echo "============================================================"
echo " Perfs Build Complete"
echo "------------------------------------------------------------"
echo " Version (CFBundleShortVersionString) : ${FINAL_VERSION}"
echo " Build   (CFBundleVersion)            : ${NEXT_BUILD}"
echo " Bundle Directory                     : ${BUNDLE_ROOT}"
if [[ ${#APP_PATHS[@]} -gt 0 ]]; then
  for p in "${APP_PATHS[@]}"; do
    echo " macOS .app                           : ${p}"
  done
fi
if [[ ${#DMG_PATHS[@]} -gt 0 ]]; then
  for p in "${DMG_PATHS[@]}"; do
    echo " macOS .dmg                           : ${p}"
  done
fi
echo "============================================================"
