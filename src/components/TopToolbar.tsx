import React, { useEffect, useState } from "react";
import {
  ChevronDown,
  Globe,
  Loader2,
  Monitor,
  Moon,
  Plus,
  Sun,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  getCurrentLocalePreference,
  type LocalePreference,
  setLocalePreference,
  subscribeLocalePreference,
  SUPPORTED_LANGUAGES,
} from "../i18n";
import {
  type BatchProgressEvent,
  type FilmRoll,
  isRollConfigured,
  type ThemeMode,
} from "../types/exif";
import { FilmCanisterIcon } from "./FilmCanisterIcon";

interface TopToolbarProps {
  rolls: FilmRoll[];
  activeRollId: string | null;
  isBusy: boolean;
  progress: BatchProgressEvent | null;
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  onSelectRoll: (rollId: string) => void;
  onRemoveRoll: (rollId: string) => void;
  onAddRollFolders: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  rolls,
  activeRollId,
  isBusy,
  progress,
  themeMode,
  onChangeTheme,
  onSelectRoll,
  onRemoveRoll,
  onAddRollFolders,
}) => {
  const { t } = useTranslation();
  const [localePref, setLocalePref] = useState<LocalePreference>(() =>
    getCurrentLocalePreference()
  );

  useEffect(() => {
    return subscribeLocalePreference(setLocalePref);
  }, []);

  const cycleTheme = () => {
    const order: ThemeMode[] = ["dark", "light", "system"];
    const next = order[(order.indexOf(themeMode) + 1) % order.length];
    onChangeTheme(next);
  };

  const ThemeIcon =
    themeMode === "dark" ? Moon : themeMode === "light" ? Sun : Monitor;
  const themeLabel =
    themeMode === "dark"
      ? t("header.themeDark")
      : themeMode === "light"
      ? t("header.themeLight")
      : t("header.themeSystem");

  return (
    <header className="shrink-0 h-12 border-b border-zinc-200/80 dark:border-zinc-800/90 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md px-3.5 flex items-center justify-between gap-3">
      {/* Left: Minimalist Perfs Emblem + Inline Film Canister Tabs */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div className="flex items-center gap-2 shrink-0 select-none">
          <FilmCanisterIcon active size="sm" />
          <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Perfs
          </span>
        </div>

        {rolls.length > 0 && (
          <>
            <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 shrink-0" />

            <div
              role="tablist"
              aria-label={t("tabs.ariaLabel")}
              data-testid="roll-tab-bar"
              className="flex items-center gap-1.5 overflow-x-auto py-1 min-w-0"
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
                        ? "bg-zinc-900 dark:bg-zinc-800 border-zinc-800 dark:border-amber-500/60 text-white dark:text-zinc-100 shadow-sm"
                        : "bg-zinc-100/80 dark:bg-zinc-900/70 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70"
                    }`}
                  >
                    <FilmCanisterIcon
                      active={isActive}
                      configured={configured}
                      size="sm"
                    />
                    <span
                      title={roll.folderPath ?? displayName}
                      className="font-medium max-w-[140px] truncate"
                    >
                      {displayName}
                    </span>
                    <span
                      className={`text-[11px] font-mono tabular-nums ${
                        isActive
                          ? "text-amber-400"
                          : "text-zinc-400 dark:text-zinc-500"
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
                          ? "text-zinc-400 hover:text-rose-400"
                          : "opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-rose-500"
                      }`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                disabled={isBusy}
                data-testid="add-roll-btn"
                title={t("header.addRollTooltip")}
                aria-label={t("header.addRollTooltip")}
                onClick={onAddRollFolders}
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center border border-dashed border-zinc-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 transition shrink-0 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Right: Inline Progress (when busy), Compact Globe Language Dropdown & Single Theme Icon */}
      <div className="flex items-center gap-1.5 shrink-0">
        {(isBusy || progress) && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px] font-mono tabular-nums text-amber-700 dark:text-amber-300">
            <Loader2 className="w-3 h-3 animate-spin shrink-0" />
            <span>
              {progress
                ? `${progress.completed}/${progress.total}`
                : t("header.loadingRolls")}
            </span>
          </div>
        )}

        {/* Compact Globe Icon Language Selector */}
        <div
          title={t("header.languageLabel")}
          className="relative inline-flex items-center justify-center h-7 px-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 transition"
        >
          <Globe className="w-3.5 h-3.5 pointer-events-none" />
          <ChevronDown className="w-2.5 h-2.5 ml-0.5 opacity-60 pointer-events-none" />
          <select
            aria-label={t("header.languageLabel")}
            data-testid="language-switcher-select"
            value={localePref}
            onChange={(e) =>
              void setLocalePreference(e.target.value as LocalePreference)
            }
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          >
            <option value="auto">{t("header.langAutoSystem")}</option>
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        {/* Single Minimalist Theme Toggle Button */}
        <button
          type="button"
          onClick={cycleTheme}
          title={themeLabel}
          aria-label={themeLabel}
          className="w-7 h-7 rounded-lg inline-flex items-center justify-center border border-zinc-200/80 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 transition"
        >
          <ThemeIcon className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
