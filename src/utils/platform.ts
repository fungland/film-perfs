import { isTauri } from "@tauri-apps/api/core";
import { platform } from "@tauri-apps/plugin-os";

export type AppPlatform = "macos" | "windows" | "linux" | "web";

export function getAppPlatform(): AppPlatform {
  try {
    if (isTauri()) {
      const p = platform();
      if (p === "macos") return "macos";
      if (p === "windows") return "windows";
      if (p === "linux") return "linux";
      return "web";
    }
    const hint = `${navigator.platform || ""} ${navigator.userAgent || ""}`;
    if (/Win/i.test(hint)) return "windows";
    if (/Mac/i.test(hint)) return "macos";
    if (/Linux/i.test(hint)) return "linux";
    return "web";
  } catch {
    return "web";
  }
}

export function isMacPlatform(): boolean {
  return getAppPlatform() === "macos";
}

export function isWindowsPlatform(): boolean {
  return getAppPlatform() === "windows";
}

export function getPrimaryModLabel(): "Cmd" | "Ctrl" {
  return isMacPlatform() ? "Cmd" : "Ctrl";
}

export function getSettingsShortcutLabel(): "⌘," | "Ctrl+," {
  return isMacPlatform() ? "⌘," : "Ctrl+,";
}

export function isPrimaryModifierPressed(e: {
  metaKey: boolean;
  ctrlKey: boolean;
}): boolean {
  if (isMacPlatform()) {
    return e.metaKey || e.ctrlKey;
  }
  return e.ctrlKey && !e.metaKey;
}

export function getFileManagerKey(): "macos" | "windows" | "other" {
  const p = getAppPlatform();
  if (p === "macos") return "macos";
  if (p === "windows") return "windows";
  return "other";
}
