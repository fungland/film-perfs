import React from "react";
import { Loader2, Monitor, Moon, RotateCcw, Sun } from "lucide-react";
import type { AppMetadata, BatchProgressEvent, ThemeMode } from "../types/exif";
import { FilmCanisterIcon } from "./FilmCanisterIcon";

interface TopToolbarProps {
  rollCount: number;
  totalFrameCount: number;
  appMeta: AppMetadata | null;
  isBusy: boolean;
  progress: BatchProgressEvent | null;
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  onResetSession: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  rollCount,
  totalFrameCount,
  appMeta,
  isBusy,
  progress,
  themeMode,
  onChangeTheme,
  onResetSession,
}) => {
  const pct =
    progress && progress.total > 0
      ? Math.min(100, Math.round((progress.completed / progress.total) * 100))
      : 0;

  return (
    <header className="shrink-0 border-b border-zinc-200/90 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md px-4 py-2.5 flex items-center justify-between gap-3">
      {/* Left: Brand Identity & Session Summary */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 dark:bg-amber-400/15 border border-amber-500/30 dark:border-amber-400/30 flex items-center justify-center">
            <FilmCanisterIcon active size="md" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                Perfs
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300">
                Film Lab
              </span>
            </div>
          </div>
        </div>

        {rollCount > 0 && (
          <>
            <span className="text-zinc-300 dark:text-zinc-700">|</span>
            <span className="text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
              <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                {rollCount}
              </strong>{" "}
              {rollCount === 1 ? "roll" : "rolls"} ·{" "}
              <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                {totalFrameCount}
              </strong>{" "}
              {totalFrameCount === 1 ? "frame" : "frames"}
            </span>
            <button
              type="button"
              disabled={isBusy}
              onClick={onResetSession}
              title="Clear all rolls and return to start screen"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition disabled:opacity-40"
            >
              <RotateCcw className="w-3 h-3" />
              New Session
            </button>
          </>
        )}
      </div>

      {/* Right: Progress Bar, Version Badge & Theme Switcher */}
      <div className="flex items-center gap-2.5 shrink-0">
        {(isBusy || progress) && (
          <div className="flex items-center gap-2.5 px-3 py-1 rounded-lg bg-amber-50/90 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/70 min-w-[210px]">
            <Loader2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 animate-spin shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-[11px] font-medium text-amber-900 dark:text-amber-200">
                <span className="truncate max-w-[125px]">
                  {progress?.phase === "exporting" ? "Exporting scans…" : "Loading rolls…"}
                </span>
                <span className="tabular-nums ml-2">
                  {progress ? `${progress.completed}/${progress.total}` : ""}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-amber-200/70 dark:bg-amber-900 overflow-hidden">
                <div
                  className="h-full bg-amber-600 dark:bg-amber-400 transition-all duration-150"
                  style={{ width: `${progress ? pct : 35}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {appMeta && (
          <span
            data-testid="app-version-badge"
            title={`Perfs v${appMeta.version} (macOS Build ${appMeta.buildNumber})`}
            className="inline-flex items-center px-2 py-1 rounded-md text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400 bg-zinc-100/80 dark:bg-zinc-800/70 border border-zinc-200/70 dark:border-zinc-700/60"
          >
            v{appMeta.version} (Build {appMeta.buildNumber})
          </span>
        )}

        <div
          role="group"
          aria-label="Appearance theme"
          className="inline-flex items-center p-0.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-100/90 dark:bg-zinc-800/90"
        >
          {(
            [
              { id: "light", icon: Sun, label: "Light" },
              { id: "dark", icon: Moon, label: "Dark" },
              { id: "system", icon: Monitor, label: "System" },
            ] as const
          ).map(({ id, icon: Icon, label }) => {
            const active = themeMode === id;
            return (
              <button
                key={id}
                type="button"
                title={`${label} appearance`}
                aria-label={`${label} appearance`}
                onClick={() => onChangeTheme(id)}
                className={`p-1.5 rounded-md transition ${
                  active
                    ? "bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-sm"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
