import React from "react";
import {
  BookmarkPlus,
  Camera,
  Clock,
  CopyCheck,
  Film,
  MapPinOff,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  countRollActiveFields,
  type ExifPreset,
  FILM_STOCK_CATALOG,
  type FilmRoll,
  formatFilmDescriptionPreview,
  formatSequentialFramePreview,
  type RollExifConfig,
} from "../types/exif";

interface BatchInspectorProps {
  roll: FilmRoll;
  totalRolls: number;
  onChangeConfig: (next: RollExifConfig) => void;
  onResetRollConfig: () => void;
  onCopyCameraLensToAllRolls: () => void;
  presets: ExifPreset[];
  onSelectPreset: (presetId: string) => void;
  onOpenSavePresetModal: () => void;
  onDeletePreset: (presetId: string) => void;
}

export const BatchInspector: React.FC<BatchInspectorProps> = ({
  roll,
  totalRolls,
  onChangeConfig,
  onResetRollConfig,
  onCopyCameraLensToAllRolls,
  presets,
  onSelectPreset,
  onOpenSavePresetModal,
  onDeletePreset,
}) => {
  const { config, selectedPresetId, frames } = roll;
  const activeCount = countRollActiveFields(config);
  const filmPreview = formatFilmDescriptionPreview(config);

  const setStringField = (
    key: "make" | "model" | "lensMake" | "lensModel" | "exposureTime" | "userComment",
    value: string
  ) => {
    onChangeConfig({
      ...config,
      [key]: {
        enabled: value.trim().length > 0,
        value,
      },
    });
  };

  const toggleField = (
    key:
      | "make"
      | "model"
      | "lensMake"
      | "lensModel"
      | "focalLength"
      | "fNumber"
      | "exposureTime"
      | "filmStock"
      | "iso"
      | "userComment",
    enabled: boolean
  ) => {
    onChangeConfig({
      ...config,
      [key]: {
        ...config[key],
        enabled,
      },
    });
  };

  const setNumberField = (
    key: "focalLength" | "fNumber" | "iso",
    raw: string
  ) => {
    const parsed =
      raw.trim() === ""
        ? null
        : key === "iso"
        ? parseInt(raw, 10)
        : parseFloat(raw);
    const cleanVal = parsed !== null && Number.isNaN(parsed) ? null : parsed;
    onChangeConfig({
      ...config,
      [key]: {
        enabled: cleanVal !== null,
        value: cleanVal,
      },
    });
  };

  const handleSelectCatalogStock = (stockName: string) => {
    if (!stockName) return;
    const found = FILM_STOCK_CATALOG.find((s) => s.name === stockName);
    onChangeConfig({
      ...config,
      filmStock: {
        enabled: true,
        value: stockName,
      },
      iso: found
        ? {
            enabled: true,
            value: found.iso,
          }
        : config.iso,
    });
  };

  const handleCustomFilmStockInput = (value: string) => {
    const matched = FILM_STOCK_CATALOG.find(
      (s) => s.name.toLowerCase() === value.trim().toLowerCase()
    );
    onChangeConfig({
      ...config,
      filmStock: {
        enabled: value.trim().length > 0,
        value,
      },
      iso: matched
        ? {
            enabled: true,
            value: matched.iso,
          }
        : config.iso,
    });
  };

  const firstFrameTs =
    config.dateTime.enabled && frames.length > 0
      ? formatSequentialFramePreview(
          config.dateTime.baseDateTime,
          0,
          config.dateTime.autoIncrementPerFrame
        )
      : null;

  const lastFrameTs =
    config.dateTime.enabled && frames.length > 1
      ? formatSequentialFramePreview(
          config.dateTime.baseDateTime,
          frames.length - 1,
          config.dateTime.autoIncrementPerFrame
        )
      : null;

  return (
    <aside className="w-[356px] lg:w-[376px] xl:w-[408px] shrink-0 border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 flex flex-col min-h-0">
      {/* Top Roll Context & Reusable Presets Bar */}
      <div className="shrink-0 p-3.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/85 dark:bg-zinc-900/95 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-800 dark:text-zinc-100 truncate">
                Roll Settings
              </h2>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 shrink-0">
                {activeCount} active
              </span>
            </div>
            <p
              title={roll.folderName}
              className="text-[11px] font-medium text-amber-700 dark:text-amber-400 truncate mt-0.5"
            >
              {roll.folderName} ({frames.length} frames)
            </p>
          </div>

          <button
            type="button"
            onClick={onResetRollConfig}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 shrink-0 transition"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Roll
          </button>
        </div>

        {/* Preset Dropdown + Save / Delete */}
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Select Film Setup Preset"
            data-testid="preset-select"
            value={selectedPresetId}
            onChange={(e) => onSelectPreset(e.target.value)}
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 outline-none focus:border-amber-500"
          >
            <option value="">Load Camera/Film Preset…</option>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenSavePresetModal}
            title="Save this roll's setup as a reusable Preset"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 shrink-0 transition"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            Save
          </button>

          {selectedPresetId && (
            <button
              type="button"
              onClick={() => onDeletePreset(selectedPresetId)}
              title="Delete selected preset"
              aria-label="Delete selected preset"
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 transition shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Film Roll Editor Sections */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3.5">
        {/* 1. Camera & Lens */}
        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100">
              <Camera className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              Camera &amp; Lens
            </div>
            {totalRolls > 1 && (
              <button
                type="button"
                onClick={onCopyCameraLensToAllRolls}
                title="Copy Camera & Lens fields from this roll to all imported rolls"
                className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 dark:text-amber-400 hover:underline"
              >
                <CopyCheck className="w-3 h-3" />
                Copy to all rolls
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <CheckableTextField
              label="Camera Make"
              placeholder="e.g. Leica"
              enabled={config.make.enabled}
              value={config.make.value}
              onToggle={(en) => toggleField("make", en)}
              onChange={(v) => setStringField("make", v)}
            />
            <CheckableTextField
              label="Camera Model"
              placeholder="e.g. M6 TTL"
              enabled={config.model.enabled}
              value={config.model.value}
              onToggle={(en) => toggleField("model", en)}
              onChange={(v) => setStringField("model", v)}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <CheckableTextField
              label="Lens Make"
              placeholder="e.g. Leica"
              enabled={config.lensMake.enabled}
              value={config.lensMake.value}
              onToggle={(en) => toggleField("lensMake", en)}
              onChange={(v) => setStringField("lensMake", v)}
            />
            <CheckableTextField
              label="Lens Model"
              placeholder="e.g. Summicron 35mm f/2"
              enabled={config.lensModel.enabled}
              value={config.lensModel.value}
              onToggle={(en) => toggleField("lensModel", en)}
              onChange={(v) => setStringField("lensModel", v)}
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <CheckableNumberField
              label="Focal (mm)"
              placeholder="35"
              step="0.1"
              min="0"
              enabled={config.focalLength.enabled}
              value={config.focalLength.value}
              onToggle={(en) => toggleField("focalLength", en)}
              onChange={(raw) => setNumberField("focalLength", raw)}
            />
            <CheckableNumberField
              label="Default f/"
              placeholder="2.8"
              step="0.1"
              min="0"
              enabled={config.fNumber.enabled}
              value={config.fNumber.value}
              onToggle={(en) => toggleField("fNumber", en)}
              onChange={(raw) => setNumberField("fNumber", raw)}
            />
            <CheckableTextField
              label="Shutter"
              placeholder="1/250"
              enabled={config.exposureTime.enabled}
              value={config.exposureTime.value}
              onToggle={(en) => toggleField("exposureTime", en)}
              onChange={(v) => setStringField("exposureTime", v)}
            />
          </div>
        </div>

        {/* 2. Film Stock & ISO */}
        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100">
            <Film className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            Film Stock &amp; Box / Rated ISO
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-300 mb-1">
              Quick Film Stock Selector
            </label>
            <select
              aria-label="Quick Film Stock Selector"
              data-testid="film-stock-select"
              value={
                FILM_STOCK_CATALOG.some(
                  (s) => s.name === config.filmStock.value
                )
                  ? config.filmStock.value
                  : ""
              }
              onChange={(e) => handleSelectCatalogStock(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 outline-none focus:border-amber-500"
            >
              <option value="">Choose standard film stock (auto-fills ISO)…</option>
              {FILM_STOCK_CATALOG.map((stock) => (
                <option key={stock.name} value={stock.name}>
                  {stock.name} · ISO {stock.iso} ({stock.process})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <CheckableTextField
                label="Film Stock Name"
                placeholder="e.g. Fujifilm Japan 400"
                testId="film-stock-input"
                enabled={config.filmStock.enabled}
                value={config.filmStock.value}
                onToggle={(en) => toggleField("filmStock", en)}
                onChange={handleCustomFilmStockInput}
              />
            </div>
            <CheckableNumberField
              label="ISO Rating"
              placeholder="400"
              testId="film-iso-input"
              step="1"
              min="1"
              enabled={config.iso.enabled}
              value={config.iso.value}
              onToggle={(en) => toggleField("iso", en)}
              onChange={(raw) => setNumberField("iso", raw)}
            />
          </div>

          <CheckableTextField
            label="Optional Roll / Lab Note"
            placeholder="e.g. Noritsu HS-1800 · Higashiyama"
            enabled={config.userComment.enabled}
            value={config.userComment.value}
            onToggle={(en) => toggleField("userComment", en)}
            onChange={(v) => setStringField("userComment", v)}
          />

          {filmPreview && (
            <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 text-[11px] font-mono text-amber-900 dark:text-amber-200 truncate">
              Tag: {filmPreview}
            </div>
          )}
        </div>

        {/* 3. Sequential Frame Timestamp */}
        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3 space-y-2.5">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100">
              <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Sequential Roll Timestamp
            </span>
            <input
              type="checkbox"
              checked={config.dateTime.enabled}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  dateTime: {
                    ...config.dateTime,
                    enabled: e.target.checked,
                  },
                })
              }
              className="rounded border-zinc-300 dark:border-zinc-600 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
            />
          </label>

          <div>
            <span className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-300 mb-1">
              Roll Start Date &amp; Time (Frame #01)
            </span>
            <input
              type="datetime-local"
              value={config.dateTime.baseDateTime}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  dateTime: {
                    ...config.dateTime,
                    enabled: true,
                    baseDateTime: e.target.value,
                  },
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 outline-none focus:border-amber-500"
            />
          </div>

          <label className="flex items-start gap-2 p-2 rounded-lg bg-white/80 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 cursor-pointer">
            <input
              type="checkbox"
              data-testid="auto-increment-checkbox"
              checked={config.dateTime.autoIncrementPerFrame}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  dateTime: {
                    ...config.dateTime,
                    enabled: true,
                    autoIncrementPerFrame: e.target.checked,
                  },
                })
              }
              className="mt-0.5 rounded border-zinc-300 dark:border-zinc-600 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 shrink-0"
            />
            <div className="text-[11px] leading-snug">
              <div className="font-semibold text-zinc-800 dark:text-zinc-100">
                Auto-increment +1 minute per frame
              </div>
              <div className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                Preserves exact roll frame sequence in Apple Photos &amp; Lightroom.
              </div>
            </div>
          </label>

          {firstFrameTs && (
            <div className="text-[10px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400 px-1 truncate">
              #01 → {firstFrameTs}
              {lastFrameTs ? ` · #${String(frames.length).padStart(2, "0")} → ${lastFrameTs}` : ""}
            </div>
          )}
        </div>

        {/* 4. Privacy */}
        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3">
          <button
            type="button"
            role="switch"
            data-testid="strip-gps-switch"
            aria-checked={config.stripGps}
            onClick={() =>
              onChangeConfig({ ...config, stripGps: !config.stripGps })
            }
            className={`w-full flex items-center justify-between gap-2.5 p-2.5 rounded-lg border text-left transition ${
              config.stripGps
                ? "border-emerald-400 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100"
                : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-200"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <MapPinOff
                className={`w-4 h-4 shrink-0 ${
                  config.stripGps
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-zinc-400"
                }`}
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold">
                  Strip all GPS tags
                </div>
                <div className="text-[10px] opacity-80 leading-snug">
                  Enabled by default to clean lab/scanner location tags
                </div>
              </div>
            </div>
            <div
              className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                config.stripGps
                  ? "bg-emerald-600"
                  : "bg-zinc-300 dark:bg-zinc-700"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  config.stripGps ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </div>
          </button>
        </div>
      </div>
    </aside>
  );
};

interface CheckableTextFieldProps {
  label: string;
  placeholder: string;
  enabled: boolean;
  value: string;
  testId?: string;
  onToggle: (enabled: boolean) => void;
  onChange: (value: string) => void;
}

const CheckableTextField: React.FC<CheckableTextFieldProps> = ({
  label,
  placeholder,
  enabled,
  value,
  testId,
  onToggle,
  onChange,
}) => (
  <div>
    <label className="flex items-center justify-between gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 mb-1 cursor-pointer">
      <span className="truncate">{label}</span>
      <input
        type="checkbox"
        checked={enabled}
        onChange={(e) => onToggle(e.target.checked)}
        className="rounded border-zinc-300 dark:border-zinc-600 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 shrink-0"
      />
    </label>
    <input
      type="text"
      data-testid={testId}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full px-2.5 py-1.5 rounded-lg text-xs border outline-none transition ${
        enabled
          ? "bg-white dark:bg-zinc-900 border-amber-400 dark:border-amber-500 text-zinc-900 dark:text-zinc-100 ring-1 ring-amber-500/20"
          : "bg-white/70 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 placeholder-zinc-400 dark:placeholder-zinc-500"
      }`}
    />
  </div>
);

interface CheckableNumberFieldProps {
  label: string;
  placeholder: string;
  step: string;
  min: string;
  enabled: boolean;
  value: number | null;
  testId?: string;
  onToggle: (enabled: boolean) => void;
  onChange: (raw: string) => void;
}

const CheckableNumberField: React.FC<CheckableNumberFieldProps> = ({
  label,
  placeholder,
  step,
  min,
  enabled,
  value,
  testId,
  onToggle,
  onChange,
}) => (
  <div>
    <label className="flex items-center justify-between gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 mb-1 cursor-pointer">
      <span className="truncate">{label}</span>
      <input
        type="checkbox"
        checked={enabled}
        onChange={(e) => onToggle(e.target.checked)}
        className="rounded border-zinc-300 dark:border-zinc-600 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 shrink-0"
      />
    </label>
    <input
      type="number"
      data-testid={testId}
      step={step}
      min={min}
      value={value ?? ""}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums border outline-none transition ${
        enabled
          ? "bg-white dark:bg-zinc-900 border-amber-400 dark:border-amber-500 text-zinc-900 dark:text-zinc-100 ring-1 ring-amber-500/20"
          : "bg-white/70 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 placeholder-zinc-400 dark:placeholder-zinc-500"
      }`}
    />
  </div>
);
