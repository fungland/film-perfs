import React from "react";
import { ImagePlus, Plus, X } from "lucide-react";
import { type FilmRoll, isRollConfigured } from "../types/exif";
import { FilmCanisterIcon } from "./FilmCanisterIcon";

interface RollTabBarProps {
  rolls: FilmRoll[];
  activeRollId: string | null;
  isBusy: boolean;
  onSelectRoll: (rollId: string) => void;
  onRemoveRoll: (rollId: string) => void;
  onAddRollFolders: () => void;
  onAddLoosePhotos: () => void;
}

export const RollTabBar: React.FC<RollTabBarProps> = ({
  rolls,
  activeRollId,
  isBusy,
  onSelectRoll,
  onRemoveRoll,
  onAddRollFolders,
  onAddLoosePhotos,
}) => {
  return (
    <div
      data-testid="roll-tab-bar"
      className="shrink-0 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/90 dark:bg-zinc-900/95 px-3 py-2 flex items-center gap-2 overflow-x-auto"
    >
      <div
        role="tablist"
        aria-label="Imported Film Rolls"
        className="flex items-center gap-1.5 min-w-0"
      >
        {rolls.map((roll) => {
          const isActive = roll.id === activeRollId;
          const configured = isRollConfigured(roll.config);

          return (
            <div
              key={roll.id}
              role="tab"
              aria-selected={isActive}
              data-testid={`roll-tab-${roll.folderName}`}
              onClick={() => onSelectRoll(roll.id)}
              className={`group inline-flex items-center gap-2 pl-2.5 pr-1.5 py-1.5 rounded-xl border text-xs cursor-pointer transition select-none shrink-0 ${
                isActive
                  ? "bg-white dark:bg-zinc-800 border-amber-400/90 dark:border-amber-500/80 text-zinc-900 dark:text-zinc-100 shadow-sm ring-1 ring-amber-500/20"
                  : "bg-zinc-200/55 dark:bg-zinc-950/55 border-zinc-200/90 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-white/70 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
            >
              <FilmCanisterIcon
                active={isActive}
                configured={configured}
                size="md"
              />

              <span
                title={roll.folderPath ?? roll.folderName}
                className="font-semibold max-w-[180px] truncate"
              >
                {roll.folderName}
              </span>

              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium tabular-nums ${
                  isActive
                    ? "bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300"
                    : "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {roll.frames.length} {roll.frames.length === 1 ? "frame" : "frames"}
              </span>

              <button
                type="button"
                disabled={isBusy}
                aria-label={`Close ${roll.folderName}`}
                title={`Remove ${roll.folderName} from session`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveRoll(roll.id);
                }}
                className="p-0.5 rounded-md text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-700/70 transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* + Add Roll Actions */}
      <div className="flex items-center gap-1.5 pl-1 shrink-0">
        <button
          type="button"
          disabled={isBusy}
          onClick={onAddRollFolders}
          data-testid="add-roll-btn"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-dashed border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-amber-500 dark:hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-300 bg-white/60 dark:bg-zinc-900/60 transition disabled:opacity-40"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Roll
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={onAddLoosePhotos}
          title="Import loose image files into a Loose Files roll"
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition disabled:opacity-40"
        >
          <ImagePlus className="w-3.5 h-3.5" />
          Loose Files
        </button>
      </div>
    </div>
  );
};
