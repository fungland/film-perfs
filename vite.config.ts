import { execSync } from "node:child_process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tauriConf from "./src-tauri/tauri.conf.json";

const host = process.env.TAURI_DEV_HOST;

function resolveBuildNumber(): string {
  const ciBuild =
    process.env.VITE_BUILD_NUMBER?.trim() ||
    process.env.GITHUB_RUN_NUMBER?.trim();
  if (ciBuild) {
    return ciBuild;
  }
  try {
    const hash = execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
    if (hash) {
      return hash;
    }
  } catch {
    // Fallback when git metadata is unavailable
  }
  return "dev";
}

const resolvedBuildNumber = resolveBuildNumber();

export default defineConfig(async () => ({
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(tauriConf.version ?? "1.0.0"),
    __APP_BUILD_NUMBER__: JSON.stringify(resolvedBuildNumber),
    "import.meta.env.VITE_BUILD_NUMBER": JSON.stringify(resolvedBuildNumber),
  },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
}));
