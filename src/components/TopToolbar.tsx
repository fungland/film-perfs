import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpCircle,
  CloudDownload,
  Film,
  FolderPlus,
  Plus,
  Settings,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  type AppUpdateState,
  type FilmRoll,
  isRollConfigured,
} from "../types/exif";

interface TopToolbarProps {
  rolls: FilmRoll[];
  activeRollId: string | null;
  isBusy: boolean;
  updateState: AppUpdateState;
  onRestartToUpdate: () => void;
  onOpenSettings: () => void;
  onSelectRoll: (rollId: string) => void;
  onRemoveRoll: (rollId: string) => void;
  onAddRollFolders: () => void;
  onOpenGDriveImport: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  rolls,
  activeRollId,
  isBusy,
  updateState,
  onRestartToUpdate,
  onOpenSettings,
  onSelectRoll,
  onRemoveRoll,
  onAddRollFolders,
  onOpenGDriveImport,
}) => {
  const { t } = useTranslation();
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [menuAlignRight, setMenuAlignRight] = useState(false);
  const addMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isAddMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setIsAddMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAddMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isAddMenuOpen]);

  return (
    <header
      data-tauri-drag-region
      className="shrink-0 min-h-[2.6rem] py-1.5 border-b border-[#B89F82] dark:border-zinc-800/90 bg-[#FAF7F2]/95 dark:bg-zinc-950/90 backdrop-blur-md pl-[78px] pr-3.5 flex items-center justify-between gap-3"
    >
      {/* Left: Roll Tabs + Floating Add Roll Menu */}
      <div
        data-tauri-drag-region
        className="flex items-center gap-1.5 min-w-0 flex-1"
      >
        {rolls.length > 0 && (
          <>
            <div
              role="tablist"
              aria-label={t("tabs.ariaLabel")}
              data-testid="roll-tab-bar"
              className="flex items-center gap-1.5 overflow-x-auto py-0.5 min-w-0"
            >
              {rolls.map((roll) => {
                const isActive = roll.id === activeRollId;
                const configured = isRollConfigured(roll.config);
                const displayName = roll.isLoose
                  ? t("tabs.looseRollDisplayName", {
                      index: roll.looseIndex ?? 1,
                    })
                  : roll.folderName;

                return (
                  <div
                    key={roll.id}
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`roll-tab-${roll.folderName}`}
                    onClick={() => onSelectRoll(roll.id)}
                    className={`group inline-flex items-center gap-1.5 pl-2 pr-1.5 py-1 rounded-lg border text-xs cursor-pointer transition select-none shrink-0 ${
                      isActive
                        ? "bg-white dark:bg-zinc-800 border-[#B89F82] dark:border-amber-500/60 text-[#2C2218] dark:text-zinc-100 shadow-sm"
                        : "bg-[#F5F0E8] dark:bg-zinc-900/70 border-[#B89F82]/70 dark:border-zinc-800 text-[#5C4936] dark:text-zinc-400 hover:text-[#2C2218] dark:hover:text-zinc-200 hover:bg-[#ECE4D6] dark:hover:bg-zinc-800/70"
                    }`}
                  >
                    <Film
                      className={`w-3.5 h-3.5 shrink-0 ${
                        configured
                          ? "text-emerald-600 dark:text-emerald-400"
                          : isActive
                            ? "text-[#8C5A1E] dark:text-amber-400"
                            : "text-[#8B7355] dark:text-zinc-500"
                      }`}
                    />
                    <span
                      title={roll.folderPath ?? displayName}
                      className="font-medium max-w-[10rem] truncate"
                    >
                      {displayName}
                    </span>
                    <span
                      className={`text-[0.6875rem] font-mono tabular-nums ${
                        isActive
                          ? "text-[#8C5A1E] dark:text-amber-400"
                          : "text-[#8B7355] dark:text-zinc-500"
                      }`}
                    >
                      · {roll.frames.length}
                    </span>
                    <button
                      type="button"
                      disabled={isBusy}
                      aria-label={t("tabs.closeRoll", { name: displayName })}
                      title={t("tabs.closeRoll", { name: displayName })}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveRoll(roll.id);
                      }}
                      className={`p-0.5 rounded transition ${
                        isActive
                          ? "text-[#7A634A] hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400"
                          : "opacity-0 group-hover:opacity-100 text-[#7A634A] hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-500"
                      }`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Placed outside overflow-x-auto tablist so dropdown menu never clips */}
            <div ref={addMenuRef} className="relative shrink-0">
              <button
                type="button"
                disabled={isBusy}
                data-testid="add-roll-btn"
                title={t("header.addRollTooltip")}
                aria-label={t("header.addRollTooltip")}
                aria-expanded={isAddMenuOpen}
                onClick={() => {
                  const rect = addMenuRef.current?.getBoundingClientRect();
                  if (rect) {
                    setMenuAlignRight(window.innerWidth - rect.left < 320);
                  }
                  setIsAddMenuOpen((v) => !v);
                }}
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center border border-dashed border-[#B89F82] dark:border-zinc-700 text-[#6E4A22] dark:text-zinc-400 hover:border-amber-600 hover:text-amber-700 dark:hover:border-amber-500 dark:hover:text-amber-400 transition disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>

              {isAddMenuOpen && (
                <div
                  data-testid="add-roll-dropdown"
                  className={`absolute top-8 z-50 w-max min-w-[14rem] rounded-xl border border-[#B89F82] dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl py-1.5 text-xs ${
                    menuAlignRight ? "right-0" : "left-0"
                  }`}
                >
                  <button
                    type="button"
                    data-testid="add-roll-folder-option"
                    onClick={() => {
                      setIsAddMenuOpen(false);
                      onAddRollFolders();
                    }}
                    className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-[#2C2218] dark:text-zinc-100 hover:bg-[#F5F0E8] dark:hover:bg-zinc-800 transition"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
                    <span>{t("header.addRollFolderOption")}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="add-roll-gdrive-option"
                    onClick={() => {
                      setIsAddMenuOpen(false);
                      onOpenGDriveImport();
                    }}
                    className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-[#2C2218] dark:text-zinc-100 hover:bg-[#F5F0E8] dark:hover:bg-zinc-800 transition"
                  >
                    <CloudDownload className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
                    <span>{t("header.addRollGDriveOption")}</span>
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Right: Chrome-Style "Restart to Update" Pill & Settings Gear (Cmd + ,) */}
      <div className="flex items-center gap-1.5 shrink-0">
        {updateState.phase === "ready" && updateState.availableVersion && (
          <button
            type="button"
            data-testid="restart-to-update-pill"
            onClick={onRestartToUpdate}
            title={t("header.restartToUpdateTooltip", {
              version: updateState.availableVersion,
            })}
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[0.6875rem] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/45 text-emerald-700 dark:text-emerald-300 shadow-sm transition"
          >
            <ArrowUpCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-500 shrink-0" />
            <span>
              {t("header.restartToUpdate", {
                version: updateState.availableVersion,
              })}
            </span>
          </button>
        )}

        <button
          type="button"
          data-testid="open-settings-btn"
          onClick={onOpenSettings}
          title={t("header.settingsTooltip")}
          aria-label={t("header.settingsTooltip")}
          className="w-7 h-7 rounded-lg inline-flex items-center justify-center border border-[#B89F82] dark:border-zinc-800 bg-[#F5F0E8] dark:bg-zinc-900 hover:bg-[#ECE4D6] dark:hover:bg-zinc-800 text-[#2C2218] dark:text-zinc-300 hover:text-amber-700 dark:hover:text-amber-400 transition"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
