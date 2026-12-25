import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  FilePenLine,
  Folder,
  Images,
  Loader2,
  Settings2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  ApplePhotosPermissionStatus,
  ExportTargetId,
  ExportTargetStatus,
} from "../types/exif";

interface BottomActionBarProps {
  baseOutputDir: string;
  totalRollsCount: number;
  isBusy: boolean;
  isMacOS: boolean;
  importToApplePhotos: boolean;
  applePhotosPermissionStatus: ApplePhotosPermissionStatus | "idle";
  busyStatusLabel?: string | null;
  exportTargets: ExportTargetStatus[];
  lastExportTargetId: ExportTargetId;
  onToggleImportToApplePhotos: () => void;
  onOpenApplePhotosSettings: () => void;
  onOpenExportSettings: () => void;
  onChooseBaseOutputDir: () => void;
  onExportWithTarget: (targetId: ExportTargetId) => void;
}

function getFolderBasename(dirPath: string): string {
  const cleaned = dirPath.trim().replace(/[\\/]+$/, "");
  if (!cleaned) return "";
  const parts = cleaned.split(/[\\/]/).filter(Boolean);
  return parts[parts.length - 1] ?? cleaned;
}

export const BottomActionBar: React.FC<BottomActionBarProps> = ({
  baseOutputDir,
  totalRollsCount,
  isBusy,
  isMacOS,
  importToApplePhotos,
  applePhotosPermissionStatus,
  busyStatusLabel,
  exportTargets,
  lastExportTargetId,
  onToggleImportToApplePhotos,
  onOpenApplePhotosSettings,
  onOpenExportSettings,
  onChooseBaseOutputDir,
  onExportWithTarget,
}) => {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const splitRef = useRef<HTMLDivElement | null>(null);
  const folderShort = getFolderBasename(baseOutputDir);

  useEffect(() => {
    if (isBusy && menuOpen) {
      setMenuOpen(false);
    }
  }, [isBusy, menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (splitRef.current && !splitRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const showPhotosPermissionWarning =
    isMacOS &&
    importToApplePhotos &&
    (applePhotosPermissionStatus === "denied" ||
      applePhotosPermissionStatus === "unknown");

  const effectiveTarget = useMemo(() => {
    if (lastExportTargetId === "folder") return null;
    const found = exportTargets.find(
      (target) => target.id === lastExportTargetId && target.detected
    );
    return found ?? null;
  }, [exportTargets, lastExportTargetId]);

  const effectiveTargetId: ExportTargetId = effectiveTarget?.id ?? "folder";

  const ctaLabel =
    isBusy && busyStatusLabel
      ? busyStatusLabel
      : effectiveTarget
        ? t("export.splitButton.openIn", { target: effectiveTarget.label })
        : t("export.splitButton.folder");

  const orderedTargets = useMemo(() => {
    const folderTarget = exportTargets.find((target) => target.id === "folder") ?? {
      id: "folder" as ExportTargetId,
      label: t("export.target.folder"),
      detected: true,
      resolvedPath: null,
      isCustomPath: false,
      supportsXmp: false,
    };
    const others = exportTargets.filter((target) => target.id !== "folder");
    return [folderTarget, ...others];
  }, [exportTargets, t]);

  return (
    <footer className="shrink-0 min-h-[2.6rem] py-1.5 border-t border-[#8B7355]/20 dark:border-[#2C2621] bg-[#FAF7F2]/90 dark:bg-[#161310]/90 backdrop-blur-md px-4 flex items-center justify-between gap-3 min-h-14">
      {/* Left: Compact Clickable Folder Pill */}
      <button
        type="button"
        disabled={isBusy}
        onClick={onChooseBaseOutputDir}
        title={
          baseOutputDir
            ? t("exportBar.changeFolderTooltip", { path: baseOutputDir })
            : t("exportBar.chooseFolder")
        }
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium bg-[#EFE8DC]/70 dark:bg-[#1D1915] hover:bg-[#E8DFCF] dark:hover:bg-[#25201B] text-[#2C2218] dark:text-[#F4EFE6] transition-colors max-w-[46%] min-w-0 disabled:opacity-50"
      >
        <Folder className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
        <span className="truncate">
          {folderShort || t("exportBar.chooseFolder")}
        </span>
      </button>

      {/* Right: Unified Export Split CTA (Apple Photos integrated in menu) */}
      <div className="flex items-center gap-2 shrink-0">
        <div ref={splitRef} className="relative inline-flex shrink-0">
          <div className="inline-flex items-stretch rounded-full bg-amber-500 text-zinc-950 shadow-sm overflow-hidden">
            <button
              type="button"
              disabled={isBusy || totalRollsCount === 0}
              data-testid="primary-export-btn"
              title={
                showPhotosPermissionWarning
                  ? t("exportBar.applePhotosPermissionWarningTooltip")
                  : isMacOS && importToApplePhotos
                    ? t("exportBar.applePhotosToggleTooltip")
                    : undefined
              }
              onClick={() => onExportWithTarget(effectiveTargetId)}
              className="inline-flex items-center gap-2 pl-4 pr-3 py-1.5 text-sm font-semibold hover:bg-amber-400 active:bg-amber-600 transition-colors transform-gpu disabled:opacity-45 tabular-nums whitespace-nowrap"
            >
              <Loader2
                className={`w-3.5 h-3.5 animate-spin ${isBusy ? "block" : "hidden"}`}
              />
              <FilePenLine
                className={`w-3.5 h-3.5 ${isBusy ? "hidden" : "block"}`}
              />
              <span className="max-w-[18rem] truncate">{ctaLabel}</span>
              {isMacOS && importToApplePhotos && !isBusy && (
                <Images
                  aria-hidden="true"
                  className="w-3.5 h-3.5 opacity-85 shrink-0"
                />
              )}
            </button>
            <button
              type="button"
              disabled={isBusy || totalRollsCount === 0}
              data-testid="export-target-dropdown-btn"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={t("export.splitButton.menuAria")}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-center pl-2 pr-2.5 py-1.5 border-l border-zinc-950/15 hover:bg-amber-400 active:bg-amber-600 transition-colors disabled:opacity-45"
            >
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  menuOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>
          {showPhotosPermissionWarning && (
            <span
              data-testid="footer-apple-photos-warning-badge"
              aria-hidden="true"
              className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-[#FAF7F2] dark:ring-[#161310] pointer-events-none"
            />
          )}

          {menuOpen && (
            <div
              role="menu"
              data-testid="export-target-menu"
              className="absolute bottom-full right-0 mb-2 z-50 w-72 rounded-xl border border-[#8B7355]/25 dark:border-white/[0.1] bg-[#FAF7F2] dark:bg-[#1A1613] shadow-2xl overflow-hidden py-1"
            >
              {orderedTargets.map((target) => {
                const isFolder = target.id === "folder";
                const isCurrent = target.id === effectiveTargetId;
                const displayLabel = isFolder
                  ? t("export.target.folder")
                  : target.label;

                return (
                  <button
                    key={target.id}
                    type="button"
                    role="menuitem"
                    data-testid={`export-target-option-${target.id}`}
                    title={
                      !target.detected
                        ? t("export.target.notDetectedHint")
                        : target.resolvedPath ?? undefined
                    }
                    onClick={() => {
                      setMenuOpen(false);
                      if (target.detected) {
                        onExportWithTarget(target.id);
                      } else {
                        onOpenExportSettings();
                      }
                    }}
                    className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                      target.detected
                        ? "text-[#2C2218] dark:text-[#F4EFE6] hover:bg-[#EFE8DC] dark:hover:bg-[#25201B]"
                        : "text-[#8B7355]/75 dark:text-[#786D61] hover:bg-[#EFE8DC]/60 dark:hover:bg-[#25201B]/60"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-3.5 h-3.5 inline-flex items-center justify-center shrink-0">
                        {isCurrent && (
                          <Check className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
                        )}
                      </span>
                      <span className="truncate font-medium">
                        {displayLabel}
                      </span>
                    </span>

                    {!target.detected && (
                      <span className="text-[0.625rem] text-[#8B7355]/85 dark:text-[#786D61] shrink-0">
                        {t("export.target.notDetected")}
                      </span>
                    )}
                  </button>
                );
              })}

              {isMacOS && (
                <>
                  <div className="my-1 border-t border-[#8B7355]/15 dark:border-[#2C2621]" />
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={importToApplePhotos}
                    data-testid="export-menu-apple-photos-toggle"
                    title={
                      showPhotosPermissionWarning
                        ? t("exportBar.applePhotosPermissionWarningTooltip")
                        : t("exportBar.applePhotosToggleTooltip")
                    }
                    onClick={() => {
                      if (showPhotosPermissionWarning) {
                        setMenuOpen(false);
                        onOpenApplePhotosSettings();
                      } else {
                        onToggleImportToApplePhotos();
                      }
                    }}
                    className="w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 text-[#2C2218] dark:text-[#F4EFE6] hover:bg-[#EFE8DC] dark:hover:bg-[#25201B] transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Images
                        className={`w-3.5 h-3.5 shrink-0 ${
                          showPhotosPermissionWarning
                            ? "text-rose-500 dark:text-rose-400"
                            : importToApplePhotos
                              ? "text-[#8C5A1E] dark:text-amber-400"
                              : "text-[#8B7355] dark:text-[#786D61]"
                        }`}
                      />
                      <span className="truncate font-medium">
                        {t("export.target.applePhotosMenuLabel")}
                      </span>
                    </span>

                    {showPhotosPermissionWarning ? (
                      <span className="inline-flex items-center gap-1 text-[0.625rem] font-medium text-rose-600 dark:text-rose-400 shrink-0 whitespace-nowrap">
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0"
                        />
                        {t("export.target.permissionNeeded")}
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                          importToApplePhotos
                            ? "bg-amber-500"
                            : "bg-[#DCD2C3] dark:bg-[#2C2621]"
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition-transform ${
                            importToApplePhotos
                              ? "translate-x-3.5"
                              : "translate-x-0.5"
                          }`}
                        />
                      </span>
                    )}
                  </button>
                </>
              )}

              <div className="my-1 border-t border-[#8B7355]/15 dark:border-[#2C2621]" />

              <button
                type="button"
                role="menuitem"
                data-testid="export-target-settings-btn"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenExportSettings();
                }}
                className="w-full px-3 py-2 text-left text-xs flex items-center gap-2 text-[#5C4936] dark:text-[#C5B9AB] hover:bg-[#EFE8DC] dark:hover:bg-[#25201B] hover:text-[#2C2218] dark:hover:text-[#F4EFE6] transition-colors"
              >
                <Settings2 className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
                <span className="font-medium">
                  {t("export.target.settings")}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};
