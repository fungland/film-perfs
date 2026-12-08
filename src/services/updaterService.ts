import { isTauri } from "@tauri-apps/api/core";
import { relaunch } from "@tauri-apps/plugin-process";
import { check } from "@tauri-apps/plugin-updater";
import type { AppUpdateState } from "../types/exif";

let checkInFlight = false;

export const INITIAL_APP_UPDATE_STATE: AppUpdateState = {
  phase: "idle",
  availableVersion: null,
  downloadedBytes: 0,
  totalBytes: null,
};

/**
 * Checks for an available Perfs release and silently downloads + installs it in the background.
 * - When `silent` is true (background launch check), any network/offline error fails silently to `idle`.
 * - When `silent` is false (manual Settings > About check), transitions to `upToDate` or `error`.
 */
export async function checkAndDownloadAppUpdate(options: {
  silent: boolean;
  currentState: AppUpdateState;
  onStateChange: (next: AppUpdateState) => void;
}): Promise<void> {
  const { silent, currentState, onStateChange } = options;

  if (
    checkInFlight ||
    currentState.phase === "downloading" ||
    currentState.phase === "ready"
  ) {
    return;
  }

  if (!isTauri()) {
    if (!silent) {
      onStateChange({
        phase: "checking",
        availableVersion: null,
        downloadedBytes: 0,
        totalBytes: null,
      });
      await new Promise((res) => setTimeout(res, 350));
      onStateChange({
        phase: "upToDate",
        availableVersion: null,
        downloadedBytes: 0,
        totalBytes: null,
      });
    }
    return;
  }

  checkInFlight = true;
  try {
    if (!silent) {
      onStateChange({
        phase: "checking",
        availableVersion: null,
        downloadedBytes: 0,
        totalBytes: null,
      });
    }

    const update = await check();
    if (!update) {
      onStateChange({
        phase: silent ? "idle" : "upToDate",
        availableVersion: null,
        downloadedBytes: 0,
        totalBytes: null,
      });
      return;
    }

    const nextVersion = update.version;
    let downloadedBytes = 0;
    let totalBytes: number | null = null;

    onStateChange({
      phase: "downloading",
      availableVersion: nextVersion,
      downloadedBytes: 0,
      totalBytes: null,
    });

    await update.downloadAndInstall(
      (evt) => {
        if (evt.event === "Started") {
          totalBytes = evt.data.contentLength ?? null;
          onStateChange({
            phase: "downloading",
            availableVersion: nextVersion,
            downloadedBytes,
            totalBytes,
          });
        } else if (evt.event === "Progress") {
          downloadedBytes += evt.data.chunkLength;
          onStateChange({
            phase: "downloading",
            availableVersion: nextVersion,
            downloadedBytes,
            totalBytes,
          });
        }
      },
      { restartAfterInstall: false }
    );

    onStateChange({
      phase: "ready",
      availableVersion: nextVersion,
      downloadedBytes,
      totalBytes,
    });
  } catch {
    onStateChange({
      phase: silent ? "idle" : "error",
      availableVersion: null,
      downloadedBytes: 0,
      totalBytes: null,
    });
  } finally {
    checkInFlight = false;
  }
}

export async function relaunchInstalledUpdate(): Promise<void> {
  if (!isTauri()) {
    window.location.reload();
    return;
  }
  await relaunch();
}
