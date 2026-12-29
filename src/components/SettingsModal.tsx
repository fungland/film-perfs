import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpCircle,
  Bookmark,
  BookOpen,
  Bug,
  CheckCircle2,
  ChevronDown,
  Database,
  Download,
  ExternalLink,
  FileUp,
  Folder,
  FolderOpen,
  Globe,
  Info,
  KeyRound,
  Loader2,
  Map as MapIcon,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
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
  deleteApiKeyCommand,
  listCloudflareVisionModelsCommand,
  setApiKeyCommand,
  testApiKeyCommand,
} from "../services/tauriBridge";
import {
  type AiProviderId,
  type CloudflareBackendMode,
  type CloudflareModelOption,
  CURATED_AI_VISION_MODELS,
  type ApiKeyTestResult,
  APPLE_PHOTOS_ALBUM_PRESETS,
  APPLE_PHOTOS_ALBUM_TOKENS,
  APPLE_PHOTOS_AUTOMATION_SETTINGS_URL,
  type ApplePhotosPermissionStatus,
  type AppMetadata,
  type AppPreferences,
  type AppUpdateState,
  type CatalogSyncResult,
  type CustomGearCategory,
  type CustomGearStore,
  type ExifPreset,
  type ExportTargetStatus,
  type ExternalExportTargetId,
  formatApplePhotosAlbumName,
  formatStepShortLabel,
  type GearCatalog,
  type GeminiBackendMode,
  type MapStyleId,
  resolveEffectiveAiProvider,
  type ScannerExifMode,
  type ThemeMode,
  type TimeIncrementStepSeconds,
} from "../types/exif";
import { getFileManagerKey } from "../utils/platform";
import { GroupedCombobox, type ComboboxGroup } from "./GroupedCombobox";
import { PerfsLogo } from "./PerfsLogo";

export type SettingsTabId = "general" | "export" | "catalog" | "ai" | "about";

interface SettingsModalProps {
  isOpen: boolean;
  initialTab?: SettingsTabId;
  onClose: () => void;
  isMacOS: boolean;
  applePhotosPermissionStatus: ApplePhotosPermissionStatus | "idle";
  isCheckingPhotosPermission: boolean;
  onRecheckApplePhotosPermission: () => void;
  preferences: AppPreferences;
  onUpdatePreferences: (patch: Partial<AppPreferences>) => void;
  baseOutputDir: string;
  onChooseBaseOutputDir: () => void;
  defaultGDriveImportDir: string;
  onChooseGDriveImportDir: () => void;
  gearCatalog: GearCatalog;
  customGear: CustomGearStore;
  isCatalogSyncing: boolean;
  lastSyncResult: CatalogSyncResult | null;
  onSyncCatalog: () => void;
  onImportCustomJsonFile: (file: File) => void;
  onSaveSampleJson: () => void;
  onOpenDatabaseFolder: () => void;
  onDeleteCustomGearItem: (
    category: CustomGearCategory,
    make: string,
    model: string
  ) => void;
  presets: ExifPreset[];
  onDeletePreset: (presetId: string) => void;
  appMeta: AppMetadata | null;
  updateState: AppUpdateState;
  onCheckForUpdates: () => void;
  onRestartToUpdate: () => void;
  onOpenReportIssue: () => void;
  onOpenExternalUrl: (url: string) => void;
  onOpenOnboardingGuide: () => void;
  onResetOnboardingAndTips: () => void;
  hasAiApiKey: boolean;
  aiApiKeyPreview: string | null;
  onAiKeyStateChanged: () => void;
  hasCartoApiKey: boolean;
  cartoApiKeyPreview: string | null;
  onCartoKeyStateChanged: () => void;
  onResetAiLocationTutorial: () => void;
  exportTargets: ExportTargetStatus[];
  isScanningExportTargets: boolean;
  onRescanExportTargets: () => void;
  onLocateExportTarget: (targetId: ExternalExportTargetId) => void;
  onClearCustomExportTarget: (targetId: ExternalExportTargetId) => void;
}

const STEP_OPTIONS: TimeIncrementStepSeconds[] = [10, 30, 60, 120, 300];
const GITHUB_REPO_URL = "https://github.com/fungland/film-perfs";

interface SwitchToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  testId?: string;
  ariaLabel: string;
}

const SwitchToggle: React.FC<SwitchToggleProps> = ({
  checked,
  onChange,
  testId,
  ariaLabel,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    data-testid={testId}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
      checked
        ? "bg-amber-500 border-amber-500"
        : "bg-[#DCD2C3] dark:bg-[#2C2621] border-transparent"
    }`}
  >
    <span
      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
        checked ? "translate-x-4" : "translate-x-0.5"
      }`}
    />
  </button>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  initialTab = "general",
  onClose,
  isMacOS,
  applePhotosPermissionStatus,
  isCheckingPhotosPermission,
  onRecheckApplePhotosPermission,
  preferences,
  onUpdatePreferences,
  baseOutputDir,
  onChooseBaseOutputDir,
  defaultGDriveImportDir,
  onChooseGDriveImportDir,
  gearCatalog,
  customGear,
  isCatalogSyncing,
  lastSyncResult,
  onSyncCatalog,
  onImportCustomJsonFile,
  onSaveSampleJson,
  onOpenDatabaseFolder,
  onDeleteCustomGearItem,
  presets,
  onDeletePreset,
  appMeta,
  updateState,
  onCheckForUpdates,
  onRestartToUpdate,
  onOpenReportIssue,
  onOpenExternalUrl,
  onOpenOnboardingGuide,
  onResetOnboardingAndTips,
  hasAiApiKey,
  aiApiKeyPreview,
  onAiKeyStateChanged,
  hasCartoApiKey,
  cartoApiKeyPreview,
  onCartoKeyStateChanged,
  onResetAiLocationTutorial,
  exportTargets,
  isScanningExportTargets,
  onRescanExportTargets,
  onLocateExportTarget,
  onClearCustomExportTarget,
}) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [localePref, setLocalePref] = useState<LocalePreference>(() =>
    getCurrentLocalePreference()
  );
  const [tipsResetConfirm, setTipsResetConfirm] = useState<boolean>(false);
  const [aiTutorialResetConfirm, setAiTutorialResetConfirm] =
    useState<boolean>(false);
  const [apiKeyDraft, setApiKeyDraft] = useState<string>("");
  const [isSavingApiKey, setIsSavingApiKey] = useState<boolean>(false);
  const [isTestingApiKey, setIsTestingApiKey] = useState<boolean>(false);
  const [apiKeyFeedback, setApiKeyFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [fetchedCfModels, setFetchedCfModels] = useState<
    CloudflareModelOption[]
  >([]);
  const [isFetchingCfModels, setIsFetchingCfModels] = useState<boolean>(false);
  const [cfModelsFeedback, setCfModelsFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [cartoKeyDraft, setCartoKeyDraft] = useState<string>("");
  const [isSavingCartoKey, setIsSavingCartoKey] = useState<boolean>(false);
  const [cartoKeyFeedback, setCartoKeyFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const tipsResetTimerRef = useRef<number | null>(null);
  const aiTutorialResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (tipsResetTimerRef.current != null) {
        window.clearTimeout(tipsResetTimerRef.current);
      }
      if (aiTutorialResetTimerRef.current != null) {
        window.clearTimeout(aiTutorialResetTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (
      isOpen &&
      activeTab === "export" &&
      isMacOS &&
      preferences.importToApplePhotosAfterExport
    ) {
      onRecheckApplePhotosPermission();
    }
  }, [
    activeTab,
    isMacOS,
    isOpen,
    onRecheckApplePhotosPermission,
    preferences.importToApplePhotosAfterExport,
  ]);

  useEffect(() => {
    return subscribeLocalePreference(setLocalePref);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setApiKeyFeedback(null);
      setApiKeyDraft("");
      setCfModelsFeedback(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const catalogStatusLabel = useMemo(() => {
    if (lastSyncResult && !lastSyncResult.synced) {
      return t("inspector.catalogOffline");
    }
    if (gearCatalog.lastSyncedAt) {
      const d = new Date(gearCatalog.lastSyncedAt);
      if (!Number.isNaN(d.getTime())) {
        const timeStr = d.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
        return t("inspector.catalogSyncedAt", { time: timeStr });
      }
    }
    return t("inspector.catalogBundled");
  }, [gearCatalog.lastSyncedAt, lastSyncResult, t]);

  const flatCustomItems = useMemo(() => {
    const items: Array<{
      key: string;
      category: CustomGearCategory;
      categoryLabel: string;
      make: string;
      model: string;
      detail: string;
    }> = [];

    for (const cam of customGear.cameras) {
      items.push({
        key: `cam-${cam.make}-${cam.model}`,
        category: "camera",
        categoryLabel: t("settings.catalog.categoryCamera"),
        make: cam.make,
        model: cam.model,
        detail: `${cam.make} ${cam.model}`,
      });
    }
    for (const lens of customGear.lenses) {
      const specs = [
        lens.focalLength != null ? `${lens.focalLength}mm` : "",
        lens.maxAperture != null ? `f/${lens.maxAperture}` : "",
      ]
        .filter(Boolean)
        .join(" ");
      items.push({
        key: `lens-${lens.make}-${lens.model}`,
        category: "lens",
        categoryLabel: t("settings.catalog.categoryLens"),
        make: lens.make,
        model: lens.model,
        detail: `${lens.make} ${lens.model}${specs ? ` · ${specs}` : ""}`,
      });
    }
    for (const film of customGear.films) {
      items.push({
        key: `film-${film.brand}-${film.name}`,
        category: "film",
        categoryLabel: t("settings.catalog.categoryFilm"),
        make: film.brand,
        model: film.name,
        detail: `${film.name} · ISO ${film.iso}`,
      });
    }
    return items;
  }, [customGear, t]);

  const selectedLanguageLabel = useMemo(() => {
    if (localePref === "auto") return t("header.langAutoSystem");
    return (
      SUPPORTED_LANGUAGES.find((l) => l.code === localePref)?.label ??
      t("header.langAutoSystem")
    );
  }, [localePref, t]);

  const resolvedVersion =
    appMeta?.version ??
    (typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "1.0.0");
  const resolvedBuild =
    import.meta.env.VITE_BUILD_NUMBER ||
    appMeta?.buildNumber ||
    (typeof __APP_BUILD_NUMBER__ !== "undefined" ? __APP_BUILD_NUMBER__ : "dev");
  const isBeta = resolvedVersion.toLowerCase().includes("beta");

  if (!isOpen) return null;

  const tabs: Array<{
    id: SettingsTabId;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: "general",
      label: t("settings.tabs.general"),
      icon: SlidersHorizontal,
    },
    {
      id: "export",
      label: t("settings.tabs.export"),
      icon: FolderOpen,
    },
    {
      id: "catalog",
      label: t("settings.tabs.catalog"),
      icon: Database,
    },
    {
      id: "ai",
      label: t("settings.tabs.ai"),
      icon: Sparkles,
    },
    {
      id: "about",
      label: t("settings.tabs.about"),
      icon: Info,
    },
  ];

  const themeOptions: Array<{
    mode: ThemeMode;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { mode: "system", label: t("header.themeSystem"), icon: Monitor },
    { mode: "light", label: t("header.themeLight"), icon: Sun },
    { mode: "dark", label: t("header.themeDark"), icon: Moon },
  ];

  const scannerModes: Array<{
    mode: ScannerExifMode;
    title: string;
    desc: string;
  }> = [
    {
      mode: "replace",
      title: t("settings.export.scannerReplaceLabel"),
      desc: t("settings.export.scannerReplaceDesc"),
    },
    {
      mode: "preserve_in_description",
      title: t("settings.export.scannerPreserveInDescLabel"),
      desc: t("settings.export.scannerPreserveInDescDesc"),
    },
    {
      mode: "keep",
      title: t("settings.export.scannerKeepLabel"),
      desc: t("settings.export.scannerKeepDesc"),
    },
  ];

  return (
    <div
      data-testid="settings-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
    >
      <input
        ref={jsonInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onImportCustomJsonFile(file);
            e.target.value = "";
          }
        }}
      />

      <div className="w-full max-w-4xl h-[34rem] max-h-[88vh] rounded-2xl border border-[#8B7355]/25 dark:border-white/[0.09] bg-white dark:bg-[#161310] shadow-2xl overflow-hidden flex flex-col">
        {/* Top Title Bar */}
        <div className="shrink-0 min-h-[2.6rem] py-1.5 px-4 border-b border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#120F0D] flex items-center justify-between">
          <div className="flex items-center gap-2 select-none">
            <PerfsLogo size="sm" className="shadow-sm" />
            <h2 className="text-xs font-semibold tracking-tight text-[#2C2218] dark:text-[#F4EFE6]">
              {t("settings.title")}
            </h2>
          </div>
          <button
            type="button"
            data-testid="close-settings-btn"
            onClick={onClose}
            aria-label={t("settings.closeAria")}
            title={t("settings.closeAria")}
            className="p-1 rounded-lg text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] hover:bg-[#EFE8DC] dark:hover:bg-[#1D1915] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sidebar + Content Pane */}
        <div className="flex-1 min-h-0 flex">
          {/* Left Sidebar */}
          <nav
            aria-label={t("settings.title")}
            className="w-48 shrink-0 border-r border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#120F0D] p-2.5 space-y-1"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`settings-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-colors text-left ${
                    isActive
                      ? "bg-amber-500/15 dark:bg-amber-500/15 text-[#8C5A1E] dark:text-amber-300 font-semibold"
                      : "text-[#5C4936] dark:text-[#A89C8E] font-medium hover:text-[#2C2218] dark:hover:text-[#F4EFE6] hover:bg-[#EFE8DC]/70 dark:hover:bg-[#1D1915]"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive
                        ? "text-[#8C5A1E] dark:text-amber-400"
                        : "text-[#8B7355] dark:text-[#786D61]"
                    }`}
                  />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Scrollable Content Pane */}
          <div className="flex-1 min-w-0 overflow-y-auto p-5 space-y-5 text-xs">
            {activeTab === "general" && (
              <>
                {/* Appearance Group */}
                <section className="space-y-2.5">
                  <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                    {t("settings.general.appearanceTitle")}
                  </h3>

                  <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 divide-y divide-[#8B7355]/15 dark:divide-[#2C2621]">
                    {/* Theme Segmented Control */}
                    <div className="p-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                          {t("settings.general.themeLabel")}
                        </div>
                        <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] mt-0.5">
                          {t("settings.general.themeDesc")}
                        </p>
                      </div>

                      <div
                        role="radiogroup"
                        aria-label={t("settings.general.themeLabel")}
                        className="inline-flex items-center p-0.5 rounded-lg bg-[#EFE8DC]/80 dark:bg-[#120F0D] shrink-0"
                      >
                        {themeOptions.map((opt) => {
                          const Icon = opt.icon;
                          const active = preferences.themeMode === opt.mode;
                          return (
                            <button
                              key={opt.mode}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              data-testid={`theme-option-${opt.mode}`}
                              onClick={() =>
                                onUpdatePreferences({ themeMode: opt.mode })
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[0.6875rem] font-medium transition-colors ${
                                active
                                  ? "bg-white dark:bg-[#25201B] text-[#2C2218] dark:text-amber-300 shadow-[0_1px_2px_rgba(44,34,24,0.08)]"
                                  : "text-[#6E563D] dark:text-[#A89C8E] hover:text-[#2C2218] dark:hover:text-[#F4EFE6]"
                              }`}
                            >
                              <Icon className="w-3 h-3" />
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Language Dropdown */}
                    <div className="p-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                          {t("settings.general.languageLabel")}
                        </div>
                        <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] mt-0.5">
                          {t("settings.general.languageDesc")}
                        </p>
                      </div>

                      <div className="relative shrink-0 min-w-[11rem] flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#25201B] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] shadow-[0_1px_2px_rgba(44,34,24,0.05)] text-[#2C2218] dark:text-[#F4EFE6]">
                        <Globe className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500 shrink-0 pointer-events-none" />
                        <span className="flex-1 truncate pointer-events-none font-medium">
                          {selectedLanguageLabel}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 text-[#8B7355] dark:text-[#A89C8E] shrink-0 pointer-events-none" />
                        <select
                          aria-label={t("settings.general.languageLabel")}
                          data-testid="language-switcher-select"
                          value={localePref}
                          onChange={(e) =>
                            void setLocalePreference(
                              e.target.value as LocalePreference
                            )
                          }
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        >
                          <option value="auto">
                            {t("header.langAutoSystem")}
                          </option>
                          {SUPPORTED_LANGUAGES.map((lang) => (
                            <option key={lang.code} value={lang.code}>
                              {lang.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Map Style */}
                <section
                  data-testid="settings-map-style-section"
                  className="space-y-2.5"
                >
                  <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                    {t("settings.general.mapStyleTitle")}
                  </h3>

                  <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 divide-y divide-[#8B7355]/15 dark:divide-[#2C2621]">
                    <div className="p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6] inline-flex items-center gap-1.5">
                            <MapIcon className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
                            <span>{t("settings.general.mapStyleLabel")}</span>
                          </div>
                          <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] mt-0.5">
                            {preferences.mapStyle === "carto_voyager"
                              ? t("settings.general.mapStyleDescVoyager")
                              : preferences.mapStyle === "carto_positron"
                                ? t("settings.general.mapStyleDescPositron")
                                : t("settings.general.mapStyleDescOsm")}
                          </p>
                        </div>
                      </div>

                      <div
                        role="radiogroup"
                        aria-label={t("settings.general.mapStyleLabel")}
                        className="grid grid-cols-1 sm:grid-cols-3 gap-1 p-0.5 rounded-lg bg-[#EFE8DC]/80 dark:bg-[#120F0D]"
                      >
                        {(
                          [
                            {
                              id: "osm" as MapStyleId,
                              label: t("settings.general.mapStyleOsm"),
                            },
                            {
                              id: "carto_voyager" as MapStyleId,
                              label: t("settings.general.mapStyleCartoVoyager"),
                            },
                            {
                              id: "carto_positron" as MapStyleId,
                              label: t(
                                "settings.general.mapStyleCartoPositron"
                              ),
                            },
                          ] as const
                        ).map((opt) => {
                          const active = preferences.mapStyle === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              data-testid={`map-style-option-${opt.id}`}
                              onClick={() => {
                                setCartoKeyFeedback(null);
                                onUpdatePreferences({ mapStyle: opt.id });
                              }}
                              className={`px-2.5 py-1.5 rounded-md text-[0.6875rem] font-medium text-center transition-colors truncate ${
                                active
                                  ? "bg-white dark:bg-[#25201B] text-[#2C2218] dark:text-amber-300 shadow-[0_1px_2px_rgba(44,34,24,0.08)]"
                                  : "text-[#6E563D] dark:text-[#A89C8E] hover:text-[#2C2218] dark:hover:text-[#F4EFE6]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {preferences.mapStyle !== "osm" && (
                      <div className="p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor="carto-api-key-input"
                            className="font-medium text-[#2C2218] dark:text-[#F4EFE6] inline-flex items-center gap-1.5"
                          >
                            <KeyRound className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
                            <span>{t("settings.general.cartoKeyLabel")}</span>
                          </label>

                          {hasCartoApiKey ? (
                            <span
                              data-testid="carto-key-saved-badge"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.625rem] font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            >
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                              <span>
                                {t("settings.general.cartoKeySavedBadge", {
                                  preview: cartoApiKeyPreview ?? "••••",
                                })}
                              </span>
                            </span>
                          ) : (
                            <span
                              data-testid="carto-key-fallback-badge"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.625rem] font-medium bg-amber-500/15 text-[#8C5A1E] dark:text-amber-300"
                            >
                              {t("settings.general.cartoKeyFallbackBadge")}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <input
                            id="carto-api-key-input"
                            type="password"
                            autoComplete="off"
                            spellCheck={false}
                            data-testid="carto-api-key-input"
                            value={cartoKeyDraft}
                            onChange={(e) => {
                              setCartoKeyDraft(e.target.value);
                              setCartoKeyFeedback(null);
                            }}
                            placeholder={t(
                              "settings.general.cartoKeyPlaceholder"
                            )}
                            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] text-xs font-mono text-[#2C2218] dark:text-[#F4EFE6] placeholder:text-[#8B7355]/60 dark:placeholder:text-[#786D61] focus:outline-none focus:ring-1 focus:ring-amber-500"
                          />
                          <button
                            type="button"
                            data-testid="carto-save-key-btn"
                            disabled={isSavingCartoKey || !cartoKeyDraft.trim()}
                            onClick={async () => {
                              const cleaned = cartoKeyDraft.trim();
                              if (!cleaned) return;
                              setIsSavingCartoKey(true);
                              setCartoKeyFeedback(null);
                              try {
                                await setApiKeyCommand("carto", cleaned);
                                setCartoKeyDraft("");
                                onCartoKeyStateChanged();
                                setCartoKeyFeedback({
                                  ok: true,
                                  message: t(
                                    "settings.general.cartoKeySavedSuccess"
                                  ),
                                });
                              } catch (err) {
                                setCartoKeyFeedback({
                                  ok: false,
                                  message: String(err),
                                });
                              } finally {
                                setIsSavingCartoKey(false);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[0.6875rem] font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 disabled:opacity-45 disabled:cursor-not-allowed transition-colors shrink-0"
                          >
                            {isSavingCartoKey && (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            )}
                            <span>{t("settings.ai.saveKeyBtn")}</span>
                          </button>
                          {hasCartoApiKey && (
                            <button
                              type="button"
                              data-testid="carto-remove-key-btn"
                              onClick={async () => {
                                setCartoKeyFeedback(null);
                                try {
                                  await deleteApiKeyCommand("carto");
                                  setCartoKeyDraft("");
                                  onCartoKeyStateChanged();
                                  setCartoKeyFeedback({
                                    ok: true,
                                    message: t(
                                      "settings.general.cartoKeyRemovedSuccess"
                                    ),
                                  });
                                } catch (err) {
                                  setCartoKeyFeedback({
                                    ok: false,
                                    message: String(err),
                                  });
                                }
                              }}
                              title={t(
                                "settings.general.cartoKeyRemoveTooltip"
                              )}
                              aria-label={t(
                                "settings.general.cartoKeyRemoveTooltip"
                              )}
                              className="p-1.5 rounded-lg text-[#8B7355] dark:text-[#A89C8E] hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] leading-relaxed">
                          {t("settings.general.cartoKeyHelper")}
                        </p>

                        {cartoKeyFeedback && (
                          <p
                            className={`text-[0.6875rem] ${
                              cartoKeyFeedback.ok
                                ? "text-emerald-700 dark:text-emerald-300"
                                : "text-rose-600 dark:text-rose-300"
                            }`}
                          >
                            {cartoKeyFeedback.message}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </section>

                {/* Help & Guide */}
                <section
                  data-testid="settings-help-guide-section"
                  className="space-y-2.5"
                >
                  <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                    {t("settings.general.helpAndGuideTitle")}
                  </h3>

                  <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 divide-y divide-[#8B7355]/15 dark:divide-[#2C2621]">
                    <div className="p-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                          {t("settings.general.walkthroughLabel")}
                        </div>
                        <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] mt-0.5">
                          {t("settings.general.walkthroughDesc")}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="settings-view-guide-btn"
                        onClick={onOpenOnboardingGuide}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors shrink-0 whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
                        <span>{t("settings.general.viewGuideButton")}</span>
                      </button>
                    </div>

                    <div className="p-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                          {t("settings.general.resetTipsLabel")}
                        </div>
                        <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] mt-0.5">
                          {t("settings.general.resetTipsDesc")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {tipsResetConfirm && (
                          <span
                            data-testid="settings-reset-tips-confirm"
                            className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            {t("settings.general.resetTipsDone")}
                          </span>
                        )}
                        <button
                          type="button"
                          data-testid="settings-reset-tips-btn"
                          onClick={() => {
                            onResetOnboardingAndTips();
                            setTipsResetConfirm(true);
                            if (tipsResetTimerRef.current != null) {
                              window.clearTimeout(tipsResetTimerRef.current);
                            }
                            tipsResetTimerRef.current = window.setTimeout(() => {
                              setTipsResetConfirm(false);
                            }, 2500);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors shrink-0 whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
                          <span>{t("settings.general.resetTipsButton")}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )}

            {activeTab === "export" && (
              <>
                {/* Default Output Directory & Subfolder Toggle */}
                <section className="space-y-2.5">
                  <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                    {t("settings.export.destinationTitle")}
                  </h3>

                  <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 divide-y divide-[#8B7355]/15 dark:divide-[#2C2621]">
                    <div className="p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Folder className="w-4 h-4 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
                        <span
                          title={baseOutputDir || undefined}
                          className={`font-mono text-[0.6875rem] truncate ${
                            baseOutputDir
                              ? "text-[#2C2218] dark:text-[#F4EFE6]"
                              : "text-[#8B7355] dark:text-[#786D61] italic"
                          }`}
                        >
                          {baseOutputDir || t("settings.export.notSet")}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={onChooseBaseOutputDir}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors shrink-0"
                      >
                        {t("settings.export.changeFolder")}
                      </button>
                    </div>

                    <div className="p-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                          {t("settings.export.createSubfolderLabel")}
                        </div>
                        <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] mt-0.5">
                          {t("settings.export.createSubfolderDesc")}
                        </p>
                      </div>
                      <SwitchToggle
                        checked={preferences.createRollSubfolders}
                        ariaLabel={t("settings.export.createSubfolderLabel")}
                        testId="toggle-create-roll-subfolders"
                        onChange={(next) =>
                          onUpdatePreferences({ createRollSubfolders: next })
                        }
                      />
                    </div>

                    <div className="p-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                          {t("settings.general.revealAfterExportLabel", {
                            fileManager: t(
                              `platform.fileManager.${getFileManagerKey()}`
                            ),
                          })}
                        </div>
                        <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] mt-0.5">
                          {t("settings.general.revealAfterExportDesc")}
                        </p>
                      </div>
                      <SwitchToggle
                        checked={preferences.revealInFinderAfterExport}
                        ariaLabel={t("settings.general.revealAfterExportLabel", {
                          fileManager: t(
                            `platform.fileManager.${getFileManagerKey()}`
                          ),
                        })}
                        testId="toggle-reveal-after-export"
                        onChange={(next) =>
                          onUpdatePreferences({
                            revealInFinderAfterExport: next,
                          })
                        }
                      />
                    </div>

                    <div className="p-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                          {t("settings.export.showModalLabel")}
                        </div>
                        <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] mt-0.5">
                          {t("settings.export.showModalDesc")}
                        </p>
                      </div>
                      <SwitchToggle
                        checked={!preferences.skipExportModal}
                        ariaLabel={t("settings.export.showModalLabel")}
                        testId="toggle-show-export-modal"
                        onChange={(next) =>
                          onUpdatePreferences({
                            skipExportModal: !next,
                          })
                        }
                      />
                    </div>
                  </div>
                </section>

                {/* Export Destinations */}
                <section
                  data-testid="settings-export-destinations-section"
                  className="space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                      {t("settings.export.title")}
                    </h3>
                    <button
                      type="button"
                      disabled={isScanningExportTargets}
                      data-testid="export-targets-rescan-btn"
                      onClick={onRescanExportTargets}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[0.6875rem] font-semibold bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3 h-3 text-[#8C5A1E] dark:text-amber-500 ${
                          isScanningExportTargets ? "animate-spin" : ""
                        }`}
                      />
                      <span>{t("settings.export.rescan")}</span>
                    </button>
                  </div>

                  <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 divide-y divide-[#8B7355]/15 dark:divide-[#2C2621]">
                    {isMacOS && (() => {
                      const photosNeedsPermission =
                        preferences.importToApplePhotosAfterExport &&
                        (applePhotosPermissionStatus === "denied" ||
                          applePhotosPermissionStatus === "unknown");
                      const photosStatusColor =
                        !preferences.importToApplePhotosAfterExport
                          ? "bg-[#B7A997] dark:bg-[#5E5449]"
                          : photosNeedsPermission
                            ? "bg-rose-500"
                            : "bg-emerald-600 dark:bg-emerald-400";
                      const photosStatusTextColor =
                        !preferences.importToApplePhotosAfterExport
                          ? "text-[#8B7355] dark:text-[#786D61]"
                          : photosNeedsPermission
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-emerald-700 dark:text-emerald-400";
                      const photosStatusLabel =
                        !preferences.importToApplePhotosAfterExport
                          ? t("settings.export.applePhotosStatusOff")
                          : photosNeedsPermission
                            ? t("settings.export.applePhotosStatusPermissionNeeded")
                            : t("settings.export.applePhotosStatusReady");

                      return (
                        <div
                          data-testid="settings-apple-photos-section"
                          className="p-3.5 space-y-3.5"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  aria-hidden="true"
                                  className={`w-2 h-2 rounded-full shrink-0 ${photosStatusColor}`}
                                />
                                <span className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                                  {t("exportBar.applePhotosToggle")}
                                </span>
                                <span
                                  className={`text-[0.625rem] font-medium ${photosStatusTextColor}`}
                                >
                                  {photosStatusLabel}
                                </span>
                              </div>
                              <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E]">
                                {t("settings.export.importApplePhotosDesc")}
                              </p>
                            </div>
                            <SwitchToggle
                              checked={preferences.importToApplePhotosAfterExport}
                              ariaLabel={t("settings.export.importApplePhotosLabel")}
                              testId="toggle-import-apple-photos"
                              onChange={(next) =>
                                onUpdatePreferences({
                                  importToApplePhotosAfterExport: next,
                                })
                              }
                            />
                          </div>

                          {preferences.importToApplePhotosAfterExport && (
                            <div className="space-y-3.5">
                              {/* Permission Revoked/Unconfirmed Banner vs Normal Notice */}
                              {applePhotosPermissionStatus === "denied" ||
                              applePhotosPermissionStatus === "unknown" ? (
                                <div
                                  data-testid="apple-photos-permission-revoked-banner"
                                  className="rounded-r-lg border-l-2 border-rose-500 bg-rose-500/[0.08] dark:bg-rose-500/[0.12] px-3.5 py-3 space-y-2.5"
                                >
                                  <div className="flex items-start gap-2 text-rose-900 dark:text-rose-200">
                                    <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                                    <div className="space-y-1 min-w-0">
                                      <div className="text-xs font-semibold">
                                        {t("settings.export.applePhotosRevokedTitle")}
                                      </div>
                                      <p className="text-[0.6875rem] leading-relaxed text-rose-800 dark:text-rose-200/90">
                                        {t("settings.export.applePhotosRevokedDesc")}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      data-testid="open-automation-settings-btn"
                                      onClick={() =>
                                        onOpenExternalUrl(
                                          APPLE_PHOTOS_AUTOMATION_SETTINGS_URL
                                        )
                                      }
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[0.6875rem] font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition-colors"
                                    >
                                      <ExternalLink className="w-3 h-3 shrink-0" />
                                      <span>
                                        {t("settings.export.openAutomationSettings")}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isCheckingPhotosPermission}
                                      data-testid="recheck-apple-photos-permission-btn"
                                      onClick={onRecheckApplePhotosPermission}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[0.6875rem] font-semibold bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors disabled:opacity-50"
                                    >
                                      <RefreshCw
                                        className={`w-3 h-3 shrink-0 ${
                                          isCheckingPhotosPermission
                                            ? "animate-spin"
                                            : ""
                                        }`}
                                      />
                                      <span>
                                        {t("settings.export.recheckPermission")}
                                      </span>
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div
                                  data-testid="apple-photos-permission-notice"
                                  className="rounded-r-lg border-l-2 border-amber-500 bg-amber-500/[0.08] dark:bg-amber-500/[0.12] px-3.5 py-3 space-y-2"
                                >
                                  <div className="flex items-start gap-2 text-[0.6875rem] leading-relaxed text-[#5C4936] dark:text-amber-200/90">
                                    <ShieldAlert className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0 mt-0.5" />
                                    <span>
                                      {t(
                                        "settings.export.applePhotosPermissionNotice"
                                      )}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <button
                                      type="button"
                                      data-testid="open-automation-settings-btn"
                                      onClick={() =>
                                        onOpenExternalUrl(
                                          APPLE_PHOTOS_AUTOMATION_SETTINGS_URL
                                        )
                                      }
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[0.6875rem] font-semibold bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#8C5A1E] dark:text-amber-300 ring-1 ring-amber-500/30 transition-colors"
                                    >
                                      <ExternalLink className="w-3 h-3 shrink-0" />
                                      <span>
                                        {t("settings.export.openAutomationSettings")}
                                      </span>
                                    </button>
                                    {applePhotosPermissionStatus === "authorized" && (
                                      <span
                                        data-testid="apple-photos-authorized-badge"
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.625rem] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                      >
                                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                                        {t(
                                          "settings.export.applePhotosAuthorizedBadge"
                                        )}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              )}

                              {/* Customizable Album Naming Format */}
                              <div
                                data-testid="apple-photos-album-template-section"
                                className="space-y-2"
                              >
                                <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                                  {t("settings.export.albumTemplateLabel")}
                                </div>

                                {/* Preset Quick-Select Pills */}
                                <div className="flex flex-wrap gap-1.5">
                                  {APPLE_PHOTOS_ALBUM_PRESETS.map((preset) => {
                                    const isActive =
                                      (preferences.applePhotosAlbumTemplate.trim() ||
                                        "{roll}") === preset;
                                    return (
                                      <button
                                        key={preset}
                                        type="button"
                                        onClick={() =>
                                          onUpdatePreferences({
                                            applePhotosAlbumTemplate: preset,
                                          })
                                        }
                                        className={`px-2 py-1 rounded-md text-[0.6875rem] font-mono transition-colors ${
                                          isActive
                                            ? "bg-amber-500 text-zinc-950 font-semibold shadow-sm"
                                            : "bg-white dark:bg-[#25201B] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.07] text-[#5C4936] dark:text-[#A89C8E] hover:text-[#2C2218] dark:hover:text-[#F4EFE6]"
                                        }`}
                                      >
                                        {preset}
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* Editable Template Input */}
                                <input
                                  type="text"
                                  data-testid="apple-photos-album-template-input"
                                  value={preferences.applePhotosAlbumTemplate}
                                  placeholder={t(
                                    "settings.export.albumTemplatePlaceholder"
                                  )}
                                  onChange={(e) =>
                                    onUpdatePreferences({
                                      applePhotosAlbumTemplate: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-1.5 rounded-lg text-xs font-mono bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] text-[#2C2218] dark:text-[#F4EFE6] placeholder-[#8B7355]/80 dark:placeholder-[#786D61] outline-none focus:border-amber-500/65 transition-colors"
                                />

                                {/* Clickable Token Chips */}
                                <div className="flex flex-wrap items-center gap-1.5 text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E]">
                                  <span>
                                    {t("settings.export.albumTemplateTokensHint")}
                                  </span>
                                  {APPLE_PHOTOS_ALBUM_TOKENS.map((token) => (
                                    <button
                                      key={token}
                                      type="button"
                                      onClick={() => {
                                        const current =
                                          preferences.applePhotosAlbumTemplate;
                                        const sep =
                                          current.length === 0 ||
                                          /[\s\-|·/([（【]$/.test(current)
                                            ? ""
                                            : " - ";
                                        onUpdatePreferences({
                                          applePhotosAlbumTemplate: `${current}${sep}${token}`,
                                        });
                                      }}
                                      className="px-1.5 py-0.5 rounded bg-[#EFE8DC] dark:bg-[#25201B] hover:bg-amber-500/20 text-[#2C2218] dark:text-[#F4EFE6] font-mono transition-colors"
                                    >
                                      {token}
                                    </button>
                                  ))}
                                </div>

                                {/* Live Preview */}
                                <div
                                  data-testid="apple-photos-album-preview"
                                  className="px-3 py-1.5 rounded-lg bg-[#EFE8DC]/60 dark:bg-[#161310]/85 font-mono text-[0.6875rem] text-[#5C4936] dark:text-[#A89C8E] truncate"
                                >
                                  {t("settings.export.albumTemplatePreview", {
                                    preview: formatApplePhotosAlbumName(
                                      preferences.applePhotosAlbumTemplate,
                                      {
                                        roll: "Roll 01",
                                        date: "2026-12-13",
                                        film: "Kodak Portra 400",
                                        camera: "Olympus OM-10",
                                        lab: "Color Six",
                                      }
                                    ),
                                  })}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                    {exportTargets
                      .filter((target) => target.id !== "folder")
                      .map((target) => {
                        const extId = target.id as ExternalExportTargetId;
                        const savedCustomPath =
                          preferences.customExportTargetPaths[extId]?.trim() ||
                          "";
                        const displayPath =
                          target.resolvedPath || savedCustomPath || "";

                        return (
                          <div
                            key={target.id}
                            data-testid={`export-destination-row-${target.id}`}
                            className="p-3.5 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  aria-hidden="true"
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    target.detected
                                      ? "bg-emerald-600 dark:bg-emerald-400"
                                      : "bg-[#B7A997] dark:bg-[#5E5449]"
                                  }`}
                                />
                                <span className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                                  {target.label}
                                </span>
                                <span
                                  className={`text-[0.625rem] font-medium ${
                                    target.detected
                                      ? "text-emerald-700 dark:text-emerald-400"
                                      : "text-[#8B7355] dark:text-[#786D61]"
                                  }`}
                                >
                                  {target.detected
                                    ? t("settings.export.detected")
                                    : t("settings.export.notFound")}
                                </span>
                                {target.isCustomPath && (
                                  <span className="px-1.5 py-0.5 rounded-md text-[0.625rem] font-medium bg-amber-500/15 text-[#8C5A1E] dark:text-amber-300">
                                    {t("settings.export.customPathBadge")}
                                  </span>
                                )}
                              </div>
                              <div
                                title={displayPath || undefined}
                                className={`font-mono text-[0.6875rem] truncate ${
                                  displayPath
                                    ? "text-[#5C4936] dark:text-[#A89C8E]"
                                    : "text-[#8B7355]/75 dark:text-[#786D61]"
                                }`}
                              >
                                {displayPath || "—"}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {savedCustomPath && (
                                <button
                                  type="button"
                                  data-testid={`clear-export-target-${target.id}`}
                                  onClick={() =>
                                    onClearCustomExportTarget(extId)
                                  }
                                  className="px-2.5 py-1.5 rounded-lg text-[0.6875rem] font-medium text-[#6E563D] dark:text-[#A89C8E] hover:bg-[#EFE8DC] dark:hover:bg-[#25201B] transition-colors"
                                >
                                  {t("settings.export.clearCustomPath")}
                                </button>
                              )}
                              <button
                                type="button"
                                data-testid={`locate-export-target-${target.id}`}
                                onClick={() => onLocateExportTarget(extId)}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors whitespace-nowrap"
                              >
                                {t("settings.export.locateManually")}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </section>

                {/* Google Drive Import Folder */}
                <section className="space-y-2.5">
                  <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                    {t("settings.general.gdriveImportDirLabel")}
                  </h3>

                  <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E]">
                        {t("settings.general.gdriveImportDirDesc")}
                      </p>
                      <div className="flex items-center gap-2 min-w-0">
                        <Folder className="w-4 h-4 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
                        <span
                          title={
                            preferences.gdriveImportDir ||
                            defaultGDriveImportDir
                          }
                          className="font-mono text-[0.6875rem] text-[#2C2218] dark:text-[#F4EFE6] truncate"
                        >
                          {preferences.gdriveImportDir ||
                            defaultGDriveImportDir ||
                            (isMacOS
                              ? "~/Pictures/Perfs Imports"
                              : "Pictures\\Perfs Imports")}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {preferences.gdriveImportDir && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePreferences({ gdriveImportDir: "" })
                          }
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#6E563D] dark:text-[#A89C8E] hover:bg-[#EFE8DC] dark:hover:bg-[#25201B] transition-colors"
                        >
                          {t("settings.general.resetDefaultDir")}
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid="choose-gdrive-import-dir-btn"
                        onClick={onChooseGDriveImportDir}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors"
                      >
                        {t("settings.export.changeFolder")}
                      </button>
                    </div>
                  </div>
                </section>

                {/* Sequence Timestamp Increment */}
                <section className="space-y-2.5">
                  <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                    {t("settings.export.sequenceTitle")}
                  </h3>

                  <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 p-3.5 space-y-2.5">
                    <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E]">
                      {t("settings.export.sequenceDesc")}
                    </p>
                    <div className="inline-flex items-center gap-1.5 flex-wrap">
                      {STEP_OPTIONS.map((step) => {
                        const active =
                          preferences.incrementStepSeconds === step;
                        const label = formatStepShortLabel(step);
                        return (
                          <button
                            key={step}
                            type="button"
                            data-testid={`step-option-${step}`}
                            onClick={() =>
                              onUpdatePreferences({
                                incrementStepSeconds: step,
                              })
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors ${
                              active
                                ? "bg-amber-500 text-zinc-950 shadow-sm"
                                : "bg-white dark:bg-[#25201B] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.07] text-[#2C2218] dark:text-[#F4EFE6] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822]"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* Scanner EXIF Handling */}
                <section className="space-y-2.5">
                  <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                    {t("settings.export.scannerTitle")}
                  </h3>

                  <div className="grid grid-cols-1 gap-2">
                    {scannerModes.map((item) => {
                      const active = preferences.scannerExifMode === item.mode;
                      return (
                        <button
                          key={item.mode}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          data-testid={`scanner-mode-${item.mode}`}
                          onClick={() =>
                            onUpdatePreferences({ scannerExifMode: item.mode })
                          }
                          className={`w-full text-left p-3 rounded-xl transition-colors flex items-start gap-3 ${
                            active
                              ? "bg-amber-500/[0.1] dark:bg-amber-500/[0.12] ring-1 ring-amber-500/45"
                              : "bg-[#FAF7F2] dark:bg-[#1D1915]/80 hover:bg-[#EFE8DC]/85 dark:hover:bg-[#25201B]"
                          }`}
                        >
                          <span
                            className={`mt-0.5 w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                              active
                                ? "border-amber-500 bg-amber-500"
                                : "border-[#8B7355]/50 dark:border-[#786D61]"
                            }`}
                          >
                            {active && (
                              <span className="w-1.5 h-1.5 rounded-full bg-zinc-950" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                              {item.title}
                            </div>
                            <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] mt-0.5">
                              {item.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Default Roll Note */}
                <section className="space-y-2.5">
                  <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                    {t("settings.export.defaultNoteTitle")}
                  </h3>
                  <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 p-3.5 space-y-2">
                    <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E]">
                      {t("settings.export.defaultNoteDesc")}
                    </p>
                    <input
                      type="text"
                      data-testid="default-roll-note-input"
                      value={preferences.defaultNote}
                      placeholder={t("settings.export.defaultNotePlaceholder")}
                      onChange={(e) =>
                        onUpdatePreferences({ defaultNote: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-lg text-xs bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] text-[#2C2218] dark:text-[#F4EFE6] placeholder-[#8B7355]/80 dark:placeholder-[#786D61] outline-none focus:border-amber-500/65 transition-colors"
                    />
                  </div>
                </section>
              </>
            )}

            {activeTab === "catalog" && (
              <>
                {/* Online Sync */}
                <section className="space-y-2.5">
                  <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                    {t("settings.catalog.onlineSyncTitle")}
                  </h3>

                  <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 divide-y divide-[#8B7355]/15 dark:divide-[#2C2621]">
                    <div className="p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                          {catalogStatusLabel}
                        </div>
                        <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] mt-0.5">
                          {t("settings.catalog.onlineSyncDesc")}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isCatalogSyncing}
                        data-testid="sync-catalog-btn"
                        onClick={onSyncCatalog}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-sm transition-colors shrink-0 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            isCatalogSyncing ? "animate-spin" : ""
                          }`}
                        />
                        {isCatalogSyncing
                          ? t("inspector.syncing")
                          : t("settings.catalog.syncNow")}
                      </button>
                    </div>

                    <div className="p-3.5 flex items-center justify-between gap-4">
                      <span className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                        {t("settings.catalog.autoSyncLabel")}
                      </span>
                      <SwitchToggle
                        checked={preferences.autoSyncCatalogOnLaunch}
                        ariaLabel={t("settings.catalog.autoSyncLabel")}
                        testId="toggle-auto-sync-catalog"
                        onChange={(next) =>
                          onUpdatePreferences({ autoSyncCatalogOnLaunch: next })
                        }
                      />
                    </div>
                  </div>
                </section>

                {/* Custom Gear (custom_gear.json) */}
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                      {t("settings.catalog.customGearTitle")}
                    </h3>
                    <span className="text-[0.6875rem] font-mono tabular-nums text-[#8B7355] dark:text-[#A89C8E]">
                      {flatCustomItems.length}
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 p-3.5 space-y-3">
                    <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E]">
                      {t("settings.catalog.customGearDesc")}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-testid="import-custom-json-btn"
                        onClick={() => jsonInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors"
                      >
                        <FileUp className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500" />
                        {t("settings.catalog.importJson")}
                      </button>

                      <button
                        type="button"
                        data-testid="save-sample-json-btn"
                        onClick={onSaveSampleJson}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500" />
                        {t("settings.catalog.saveSampleJson")}
                      </button>

                      <button
                        type="button"
                        data-testid="open-db-folder-btn"
                        onClick={onOpenDatabaseFolder}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors"
                      >
                        <FolderOpen className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500" />
                        {t("settings.catalog.openDbFolder")}
                      </button>
                    </div>

                    {flatCustomItems.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[#8B7355]/25 dark:border-[#2C2621] px-3 py-3 text-[0.6875rem] text-[#8B7355] dark:text-[#786D61]">
                        {t("settings.catalog.emptyCustomGear")}
                      </div>
                    ) : (
                      <ul className="max-h-36 overflow-y-auto rounded-lg bg-white/80 dark:bg-[#161310]/70 divide-y divide-[#8B7355]/15 dark:divide-[#2C2621]">
                        {flatCustomItems.map((item) => (
                          <li
                            key={item.key}
                            className="px-3 py-1.5 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="px-1.5 py-0.5 rounded text-[0.625rem] font-mono bg-amber-500/15 text-[#8C5A1E] dark:text-amber-300 shrink-0">
                                {item.categoryLabel}
                              </span>
                              <span className="truncate text-[#2C2218] dark:text-[#F4EFE6]">
                                {item.detail}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onDeleteCustomGearItem(
                                  item.category,
                                  item.make,
                                  item.model
                                )
                              }
                              aria-label={t("settings.catalog.deleteItemAria", {
                                name: item.model,
                              })}
                              title={t("settings.catalog.deleteItemAria", {
                                name: item.model,
                              })}
                              className="p-1 rounded text-[#8B7355] dark:text-[#A89C8E] hover:text-rose-500 transition-colors shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>

                {/* Saved Presets */}
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                      {t("settings.catalog.savedPresetsTitle")}
                    </h3>
                    <span className="text-[0.6875rem] font-mono tabular-nums text-[#8B7355] dark:text-[#A89C8E]">
                      {presets.length}
                    </span>
                  </div>

                  {presets.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#8B7355]/25 dark:border-[#2C2621] px-3.5 py-3 text-[0.6875rem] text-[#8B7355] dark:text-[#786D61]">
                      {t("settings.catalog.emptyPresets")}
                    </div>
                  ) : (
                    <ul className="max-h-36 overflow-y-auto rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 divide-y divide-[#8B7355]/15 dark:divide-[#2C2621]">
                      {presets.map((preset) => (
                        <li
                          key={preset.id}
                          className="px-3.5 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Bookmark className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
                            <span className="truncate font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                              {preset.name}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeletePreset(preset.id)}
                            aria-label={t("settings.catalog.deleteItemAria", {
                              name: preset.name,
                            })}
                            title={t("settings.catalog.deleteItemAria", {
                              name: preset.name,
                            })}
                            className="p-1 rounded text-[#8B7355] dark:text-[#A89C8E] hover:text-rose-500 transition-colors shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </>
            )}

            {activeTab === "ai" && (
              <>
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                      {t("settings.ai.sectionTitle")}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[0.625rem] font-semibold bg-amber-500/15 text-[#8C5A1E] dark:text-amber-300">
                      BYOK
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 p-3.5 space-y-3">
                    {/* Provider segmented selector */}
                    <div className="space-y-1.5">
                      <label className="block font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                        {t("settings.ai.providerLabel")}
                      </label>
                      <div className="inline-flex flex-wrap rounded-lg p-0.5 bg-[#EFE8DC]/80 dark:bg-[#14110E] border border-[#8B7355]/15 dark:border-[#2C2621]">
                        {(
                          [
                            "gemini",
                            "openai",
                            "openrouter",
                            "cloudflare",
                            "custom",
                          ] as AiProviderId[]
                        ).map((prov) => {
                          const active = preferences.aiProvider === prov;
                          const label =
                            prov === "gemini"
                              ? "Google Gemini"
                              : prov === "openai"
                                ? "OpenAI"
                                : prov === "openrouter"
                                  ? "OpenRouter"
                                  : prov === "cloudflare"
                                    ? "Cloudflare"
                                    : t("settings.ai.providerCustom");
                          return (
                            <button
                              key={prov}
                              type="button"
                              data-testid={`ai-provider-${prov}`}
                              onClick={() => {
                                setApiKeyDraft("");
                                setApiKeyFeedback(null);
                                onUpdatePreferences({ aiProvider: prov });
                              }}
                              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                                active
                                  ? "bg-white dark:bg-[#2A241E] text-[#8C5A1E] dark:text-amber-300 shadow-sm"
                                  : "text-[#6E563D] dark:text-[#A89C8E] hover:text-[#2C2218] dark:hover:text-[#F4EFE6]"
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Google Gemini / Vertex AI sub-mode toggle */}
                    {preferences.aiProvider === "gemini" && (
                      <div className="space-y-1.5">
                        <label className="block font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                          {t("settings.ai.geminiModeLabel")}
                        </label>
                        <div className="inline-flex flex-wrap rounded-lg p-0.5 bg-[#EFE8DC]/80 dark:bg-[#14110E] border border-[#8B7355]/15 dark:border-[#2C2621]">
                          {(
                            [
                              {
                                mode: "ai_studio",
                                label: t("settings.ai.modeAiStudio"),
                              },
                              {
                                mode: "vertex_api_key",
                                label: t("settings.ai.modeVertexApiKey"),
                              },
                              {
                                mode: "vertex_project",
                                label: t("settings.ai.modeVertexProject"),
                              },
                            ] as Array<{
                              mode: GeminiBackendMode;
                              label: string;
                            }>
                          ).map((item) => {
                            const active =
                              preferences.aiGeminiMode === item.mode;
                            return (
                              <button
                                key={item.mode}
                                type="button"
                                data-testid={`ai-gemini-mode-${item.mode}`}
                                onClick={() => {
                                  setApiKeyDraft("");
                                  setApiKeyFeedback(null);
                                  onUpdatePreferences({
                                    aiGeminiMode: item.mode,
                                  });
                                }}
                                className={`px-2.5 py-1 rounded-md text-[0.6875rem] font-medium transition-colors ${
                                  active
                                    ? "bg-white dark:bg-[#2A241E] text-[#8C5A1E] dark:text-amber-300 shadow-sm"
                                    : "text-[#6E563D] dark:text-[#A89C8E] hover:text-[#2C2218] dark:hover:text-[#F4EFE6]"
                                }`}
                              >
                                {item.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Vertex AI Project ID & Location (OAuth Bearer mode) */}
                    {preferences.aiProvider === "gemini" &&
                      preferences.aiGeminiMode === "vertex_project" && (
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="space-y-1">
                            <label className="block font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                              {t("settings.ai.vertexProjectLabel")}
                            </label>
                            <input
                              type="text"
                              spellCheck={false}
                              data-testid="ai-vertex-project-input"
                              value={preferences.aiVertexProjectId}
                              onChange={(e) =>
                                onUpdatePreferences({
                                  aiVertexProjectId: e.target.value,
                                })
                              }
                              placeholder={t(
                                "settings.ai.vertexProjectPlaceholder"
                              )}
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] text-[#2C2218] dark:text-[#F4EFE6] outline-none focus:border-amber-500/60"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                              {t("settings.ai.vertexLocationLabel")}
                            </label>
                            <input
                              type="text"
                              spellCheck={false}
                              data-testid="ai-vertex-location-input"
                              value={preferences.aiVertexLocation}
                              onChange={(e) =>
                                onUpdatePreferences({
                                  aiVertexLocation: e.target.value,
                                })
                              }
                              placeholder={t(
                                "settings.ai.vertexLocationPlaceholder"
                              )}
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] text-[#2C2218] dark:text-[#F4EFE6] outline-none focus:border-amber-500/60"
                            />
                          </div>
                        </div>
                      )}

                    {/* Cloudflare Workers AI / AI Gateway sub-mode toggle & IDs */}
                    {preferences.aiProvider === "cloudflare" && (
                      <>
                        <div className="space-y-1.5">
                          <label className="block font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                            {t("settings.ai.cloudflareModeLabel")}
                          </label>
                          <div className="inline-flex flex-wrap rounded-lg p-0.5 bg-[#EFE8DC]/80 dark:bg-[#14110E] border border-[#8B7355]/15 dark:border-[#2C2621]">
                            {(
                              [
                                {
                                  mode: "workers_ai",
                                  label: t(
                                    "settings.ai.modeCloudflareWorkersAi"
                                  ),
                                },
                                {
                                  mode: "ai_gateway",
                                  label: t(
                                    "settings.ai.modeCloudflareAiGateway"
                                  ),
                                },
                              ] as Array<{
                                mode: CloudflareBackendMode;
                                label: string;
                              }>
                            ).map((item) => {
                              const active =
                                preferences.aiCloudflareMode === item.mode;
                              return (
                                <button
                                  key={item.mode}
                                  type="button"
                                  data-testid={`ai-cloudflare-mode-${item.mode}`}
                                  onClick={() => {
                                    setApiKeyDraft("");
                                    setApiKeyFeedback(null);
                                    onUpdatePreferences({
                                      aiCloudflareMode: item.mode,
                                    });
                                  }}
                                  className={`px-2.5 py-1 rounded-md text-[0.6875rem] font-medium transition-colors ${
                                    active
                                      ? "bg-white dark:bg-[#2A241E] text-[#8C5A1E] dark:text-amber-300 shadow-sm"
                                      : "text-[#6E563D] dark:text-[#A89C8E] hover:text-[#2C2218] dark:hover:text-[#F4EFE6]"
                                  }`}
                                >
                                  {item.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {preferences.aiCloudflareMode === "ai_gateway" ? (
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="space-y-1">
                              <label className="block font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                                {t("settings.ai.cloudflareAccountIdLabel")}
                              </label>
                              <input
                                type="text"
                                spellCheck={false}
                                data-testid="ai-cloudflare-account-input"
                                value={preferences.aiCloudflareAccountId}
                                onChange={(e) =>
                                  onUpdatePreferences({
                                    aiCloudflareAccountId: e.target.value,
                                  })
                                }
                                placeholder={t(
                                  "settings.ai.cloudflareAccountIdPlaceholder"
                                )}
                                className="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] text-[#2C2218] dark:text-[#F4EFE6] outline-none focus:border-amber-500/60"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="block font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                                {t("settings.ai.cloudflareGatewayIdLabel")}
                              </label>
                              <input
                                type="text"
                                spellCheck={false}
                                data-testid="ai-cloudflare-gateway-input"
                                value={preferences.aiCloudflareGatewayId}
                                onChange={(e) =>
                                  onUpdatePreferences({
                                    aiCloudflareGatewayId: e.target.value,
                                  })
                                }
                                placeholder={t(
                                  "settings.ai.cloudflareGatewayIdPlaceholder"
                                )}
                                className="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] text-[#2C2218] dark:text-[#F4EFE6] outline-none focus:border-amber-500/60"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <label className="block font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                              {t("settings.ai.cloudflareAccountIdLabel")}
                            </label>
                            <input
                              type="text"
                              spellCheck={false}
                              data-testid="ai-cloudflare-account-input"
                              value={preferences.aiCloudflareAccountId}
                              onChange={(e) =>
                                onUpdatePreferences({
                                  aiCloudflareAccountId: e.target.value,
                                })
                              }
                              placeholder={t(
                                "settings.ai.cloudflareAccountIdPlaceholder"
                              )}
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] text-[#2C2218] dark:text-[#F4EFE6] outline-none focus:border-amber-500/60"
                            />
                          </div>
                        )}
                      </>
                    )}

                    {/* Custom Base URL (OpenAI-compatible / Ollama / LM Studio) */}
                    {preferences.aiProvider === "custom" && (
                      <div className="space-y-1.5">
                        <label className="block font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                          {t("settings.ai.baseUrlLabel")}
                        </label>
                        <input
                          type="url"
                          spellCheck={false}
                          data-testid="ai-base-url-input"
                          value={preferences.aiCustomBaseUrl}
                          onChange={(e) =>
                            onUpdatePreferences({
                              aiCustomBaseUrl: e.target.value,
                            })
                          }
                          placeholder={t("settings.ai.baseUrlPlaceholder")}
                          className="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] text-[#2C2218] dark:text-[#F4EFE6] outline-none focus:border-amber-500/60"
                        />
                      </div>
                    )}

                    {/* Model name + curated vision quick-picks + optional manual Cloudflare fetch */}
                    {(() => {
                      const effectiveProvider =
                        resolveEffectiveAiProvider(preferences);
                      const isCloudflareWorkersAi =
                        effectiveProvider === "cloudflare_workers_ai";
                      const curatedModels =
                        CURATED_AI_VISION_MODELS[effectiveProvider] ?? [];
                      const curatedSet = new Set(curatedModels);
                      const modelPlaceholder =
                        preferences.aiProvider === "openai"
                          ? "gpt-4o-mini"
                          : preferences.aiProvider === "openrouter"
                            ? "google/gemini-2.5-flash"
                            : preferences.aiProvider === "cloudflare"
                              ? preferences.aiCloudflareMode === "ai_gateway"
                                ? "workers-ai/@cf/meta/llama-4-scout-17b-16e-instruct"
                                : "@cf/meta/llama-4-scout-17b-16e-instruct"
                              : preferences.aiProvider === "custom"
                                ? "llava / qwen2.5vl"
                                : "gemini-2.5-flash";

                      const modelGroups: ComboboxGroup[] = [];
                      if (curatedModels.length > 0) {
                        modelGroups.push({
                          label: t("settings.ai.suggestedModelsGroupLabel"),
                          options: curatedModels.map((modelId, idx) => ({
                            id: `curated:${modelId}`,
                            label: modelId,
                            value: modelId,
                            badge:
                              idx === 0
                                ? t("settings.ai.defaultModelBadge")
                                : undefined,
                          })),
                        });
                      }
                      if (isCloudflareWorkersAi && fetchedCfModels.length > 0) {
                        const extraFetched = fetchedCfModels.filter(
                          (m) => !curatedSet.has(m.id)
                        );
                        if (extraFetched.length > 0) {
                          modelGroups.push({
                            label: t("settings.ai.fetchedModelsGroupLabel"),
                            options: extraFetched.map((m) => ({
                              id: `cf:${m.id}`,
                              label: m.id,
                              value: m.id,
                              searchKeywords: m.description,
                            })),
                          });
                        }
                      }

                      return (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <label className="block font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                              {preferences.aiProvider === "custom"
                                ? t("settings.ai.modelLabelRequired")
                                : t("settings.ai.modelLabel")}
                            </label>

                            {isCloudflareWorkersAi && (
                              <button
                                type="button"
                                data-testid="ai-fetch-cf-models-btn"
                                disabled={
                                  isFetchingCfModels ||
                                  !hasAiApiKey ||
                                  !preferences.aiCloudflareAccountId.trim()
                                }
                                title={t("settings.ai.fetchModelsTooltip")}
                                onClick={async () => {
                                  setIsFetchingCfModels(true);
                                  setCfModelsFeedback(null);
                                  try {
                                    const models =
                                      await listCloudflareVisionModelsCommand(
                                        preferences.aiCloudflareAccountId
                                      );
                                    setFetchedCfModels(models);
                                    setCfModelsFeedback(
                                      models.length > 0
                                        ? {
                                            ok: true,
                                            message: t(
                                              "settings.ai.fetchModelsCount",
                                              { count: models.length }
                                            ),
                                          }
                                        : {
                                            ok: false,
                                            message: t(
                                              "settings.ai.fetchModelsEmpty"
                                            ),
                                          }
                                    );
                                  } catch (err) {
                                    setCfModelsFeedback({
                                      ok: false,
                                      message: String(err).replace(
                                        /^AI_[A-Z_]+:\s*/,
                                        ""
                                      ),
                                    });
                                  } finally {
                                    setIsFetchingCfModels(false);
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[0.6875rem] font-medium bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#6E563D] dark:text-[#D5C9BA] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] disabled:opacity-45 disabled:cursor-not-allowed transition-colors shrink-0"
                              >
                                <RefreshCw
                                  className={`w-3 h-3 ${
                                    isFetchingCfModels ? "animate-spin" : ""
                                  }`}
                                />
                                <span>
                                  {isFetchingCfModels
                                    ? t("settings.ai.fetchingModelsBtn")
                                    : t("settings.ai.fetchModelsBtn")}
                                </span>
                              </button>
                            )}
                          </div>

                          {modelGroups.length > 0 ? (
                            <GroupedCombobox
                              ariaLabel={t("settings.ai.modelLabel")}
                              placeholder={modelPlaceholder}
                              value={preferences.aiModel}
                              groups={modelGroups}
                              testId="ai-model-input"
                              containerClassName="w-full"
                              inputClassName="font-mono"
                              dropdownClassName="z-[60] font-mono"
                              spellCheck={false}
                              matchTriggerWidth
                              allowClear
                              showCatalogStatus={false}
                              onInputChange={(rawValue) =>
                                onUpdatePreferences({ aiModel: rawValue })
                              }
                              onSelectOption={(opt) =>
                                onUpdatePreferences({ aiModel: opt.value })
                              }
                            />
                          ) : (
                            <input
                              type="text"
                              spellCheck={false}
                              data-testid="ai-model-input"
                              value={preferences.aiModel}
                              onChange={(e) =>
                                onUpdatePreferences({ aiModel: e.target.value })
                              }
                              placeholder={modelPlaceholder}
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] text-[#2C2218] dark:text-[#F4EFE6] outline-none focus:border-amber-500/60"
                            />
                          )}

                          {isCloudflareWorkersAi && cfModelsFeedback && (
                            <p
                              className={`text-[0.6875rem] ${
                                cfModelsFeedback.ok
                                  ? "text-emerald-700 dark:text-emerald-300"
                                  : "text-rose-600 dark:text-rose-300"
                              }`}
                            >
                              {cfModelsFeedback.message}
                            </p>
                          )}
                        </div>
                      );
                    })()}

                    {/* OS Keychain / Credential Manager API Key / OAuth Token */}
                    {(() => {
                      const effectiveProvider =
                        resolveEffectiveAiProvider(preferences);
                      const isVertexProjectMode =
                        effectiveProvider === "vertex_project";
                      const isCloudflareWorkersAi =
                        effectiveProvider === "cloudflare_workers_ai";
                      const isCloudflareAiGateway =
                        effectiveProvider === "cloudflare_ai_gateway";
                      return (
                        <div className="space-y-1.5 pt-1 border-t border-[#8B7355]/15 dark:border-[#2C2621]">
                          <div className="flex items-center justify-between gap-2">
                            <label className="font-medium text-[#2C2218] dark:text-[#F4EFE6] inline-flex items-center gap-1.5">
                              <KeyRound className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
                              <span>
                                {isVertexProjectMode
                                  ? t("settings.ai.vertexTokenLabel")
                                  : isCloudflareWorkersAi
                                    ? t("settings.ai.cloudflareApiTokenLabel")
                                    : isCloudflareAiGateway
                                      ? t(
                                          "settings.ai.cloudflareGatewayTokenLabel"
                                        )
                                      : t("settings.ai.apiKeyLabel")}
                              </span>
                            </label>
                            {hasAiApiKey && aiApiKeyPreview ? (
                              <span
                                data-testid="ai-key-preview-badge"
                                className="px-2 py-0.5 rounded-full text-[0.625rem] font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              >
                                {t("settings.ai.keySavedBadge", {
                                  preview: aiApiKeyPreview,
                                })}
                              </span>
                            ) : (
                              <span className="text-[0.625rem] text-[#8B7355] dark:text-[#786D61]">
                                {t("settings.ai.keyNotSaved")}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="password"
                              autoComplete="off"
                              spellCheck={false}
                              data-testid="ai-api-key-input"
                              value={apiKeyDraft}
                              onChange={(e) => setApiKeyDraft(e.target.value)}
                              placeholder={
                                hasAiApiKey
                                  ? t("settings.ai.apiKeyReplacePlaceholder")
                                  : isVertexProjectMode
                                    ? t("settings.ai.vertexTokenPlaceholder")
                                    : isCloudflareWorkersAi
                                      ? t(
                                          "settings.ai.cloudflareApiTokenPlaceholder"
                                        )
                                      : isCloudflareAiGateway
                                        ? t(
                                            "settings.ai.cloudflareGatewayTokenPlaceholder"
                                          )
                                        : t("settings.ai.apiKeyPlaceholder")
                              }
                              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-mono bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] text-[#2C2218] dark:text-[#F4EFE6] outline-none focus:border-amber-500/60"
                            />

                            <button
                              type="button"
                              data-testid="ai-save-key-btn"
                              disabled={isSavingApiKey || !apiKeyDraft.trim()}
                              onClick={async () => {
                                setIsSavingApiKey(true);
                                setApiKeyFeedback(null);
                                try {
                                  await setApiKeyCommand(
                                    effectiveProvider,
                                    apiKeyDraft
                                  );
                                  setApiKeyDraft("");
                                  onAiKeyStateChanged();
                                  setApiKeyFeedback({
                                    ok: true,
                                    message: t("settings.ai.keySavedSuccess"),
                                  });
                                } catch (err) {
                                  setApiKeyFeedback({
                                    ok: false,
                                    message: String(err),
                                  });
                                } finally {
                                  setIsSavingApiKey(false);
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 disabled:opacity-45 disabled:cursor-not-allowed transition-colors shrink-0"
                            >
                              {t("settings.ai.saveKeyBtn")}
                            </button>

                            <button
                              type="button"
                              data-testid="ai-test-key-btn"
                              disabled={
                                isTestingApiKey ||
                                (effectiveProvider === "custom"
                                  ? !preferences.aiCustomBaseUrl.trim()
                                  : effectiveProvider === "vertex_project"
                                    ? !hasAiApiKey ||
                                      !preferences.aiVertexProjectId.trim() ||
                                      !preferences.aiVertexLocation.trim()
                                    : effectiveProvider ===
                                        "cloudflare_workers_ai"
                                      ? !hasAiApiKey ||
                                        !preferences.aiCloudflareAccountId.trim()
                                      : effectiveProvider ===
                                          "cloudflare_ai_gateway"
                                        ? !preferences.aiCloudflareAccountId.trim() ||
                                          !preferences.aiCloudflareGatewayId.trim()
                                        : !hasAiApiKey)
                              }
                              onClick={async () => {
                                setIsTestingApiKey(true);
                                setApiKeyFeedback(null);
                                try {
                                  const res: ApiKeyTestResult =
                                    await testApiKeyCommand(
                                      effectiveProvider,
                                      preferences.aiModel,
                                      preferences.aiCustomBaseUrl,
                                      preferences.aiVertexProjectId,
                                      preferences.aiVertexLocation,
                                      preferences.aiCloudflareAccountId,
                                      preferences.aiCloudflareGatewayId
                                    );
                                  setApiKeyFeedback({
                                    ok: res.ok,
                                    message: res.ok
                                      ? t("settings.ai.testKeySuccess")
                                      : res.message.replace(
                                          /^AI_[A-Z_]+:\s*/,
                                          ""
                                        ),
                                  });
                                } catch (err) {
                                  setApiKeyFeedback({
                                    ok: false,
                                    message: String(err),
                                  });
                                } finally {
                                  setIsTestingApiKey(false);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] disabled:opacity-45 disabled:cursor-not-allowed transition-colors shrink-0"
                            >
                              {isTestingApiKey && (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              )}
                              <span>
                                {effectiveProvider === "custom" ||
                                isVertexProjectMode ||
                                isCloudflareWorkersAi ||
                                isCloudflareAiGateway
                                  ? t("settings.ai.testConnectionBtn")
                                  : t("settings.ai.testKeyBtn")}
                              </span>
                            </button>

                            {hasAiApiKey && (
                              <button
                                type="button"
                                data-testid="ai-remove-key-btn"
                                onClick={async () => {
                                  setApiKeyFeedback(null);
                                  try {
                                    await deleteApiKeyCommand(
                                      effectiveProvider
                                    );
                                    setApiKeyDraft("");
                                    onAiKeyStateChanged();
                                    setApiKeyFeedback({
                                      ok: true,
                                      message: t(
                                        "settings.ai.keyRemovedSuccess"
                                      ),
                                    });
                                  } catch (err) {
                                    setApiKeyFeedback({
                                      ok: false,
                                      message: String(err),
                                    });
                                  }
                                }}
                                title={t("settings.ai.removeKeyBtn")}
                                aria-label={t("settings.ai.removeKeyBtn")}
                                className="p-1.5 rounded-lg text-[#8B7355] dark:text-[#A89C8E] hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {effectiveProvider === "custom" && (
                            <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E]">
                              {t("settings.ai.apiKeyOptionalHint")}
                            </p>
                          )}

                          {isVertexProjectMode && (
                            <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E]">
                              {t("settings.ai.vertexTokenHint")}
                            </p>
                          )}

                          {isCloudflareWorkersAi && (
                            <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E]">
                              {t("settings.ai.cloudflareApiTokenHint")}
                            </p>
                          )}

                          {isCloudflareAiGateway && (
                            <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E]">
                              {t("settings.ai.cloudflareGatewayTokenHint")}
                            </p>
                          )}

                          {apiKeyFeedback && (
                            <p
                              className={`text-[0.6875rem] ${
                                apiKeyFeedback.ok
                                  ? "text-emerald-700 dark:text-emerald-300"
                                  : "text-rose-600 dark:text-rose-300"
                              }`}
                            >
                              {apiKeyFeedback.message}
                            </p>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </section>

                {/* Privacy & Face Redaction */}
                <section className="space-y-2.5">
                  <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                    {t("settings.ai.privacyTitle")}
                  </h3>

                  <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                          {t("settings.ai.redactFacesLabel")}
                        </div>
                        <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] mt-0.5">
                          {t("settings.ai.redactFacesDesc")}
                        </p>
                      </div>
                      <SwitchToggle
                        checked={preferences.aiRedactFaces}
                        onChange={(next) =>
                          onUpdatePreferences({ aiRedactFaces: next })
                        }
                        testId="toggle-ai-redact-faces"
                        ariaLabel={t("settings.ai.redactFacesLabel")}
                      />
                    </div>

                    <div className="rounded-lg bg-amber-500/[0.08] dark:bg-amber-500/[0.11] border border-amber-500/20 p-3 space-y-1.5 text-[0.6875rem] text-[#6E563D] dark:text-[#D5C9BA] leading-relaxed">
                      <div className="flex items-center gap-1.5 font-semibold text-[#8C5A1E] dark:text-amber-300">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        <span>{t("settings.ai.disclosureTitle")}</span>
                      </div>
                      <ul className="list-disc pl-4 space-y-1">
                        <li>{t("settings.ai.disclosureOffline")}</li>
                        <li>{t("settings.ai.disclosurePreview")}</li>
                        <li>{t("settings.ai.disclosureBackground")}</li>
                        <li>{t("settings.ai.disclosureSpending")}</li>
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-[#8B7355]/15 dark:border-[#2C2621] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                          {t("settings.ai.resetTutorialLabel")}
                        </div>
                        <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] mt-0.5">
                          {aiTutorialResetConfirm
                            ? t("settings.ai.resetTutorialToast")
                            : t("settings.ai.resetTutorialDesc")}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="reset-ai-tutorial-btn"
                        onClick={() => {
                          onResetAiLocationTutorial();
                          setAiTutorialResetConfirm(true);
                          if (aiTutorialResetTimerRef.current != null) {
                            window.clearTimeout(
                              aiTutorialResetTimerRef.current
                            );
                          }
                          aiTutorialResetTimerRef.current = window.setTimeout(
                            () => setAiTutorialResetConfirm(false),
                            2800
                          );
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[0.6875rem] font-medium bg-white dark:bg-[#25201B] border border-[#8B7355]/20 dark:border-[#2C2621] text-[#5C4934] dark:text-[#D5C9BA] hover:bg-[#EFE8DC] dark:hover:bg-[#302922] hover:text-[#2C2218] dark:hover:text-[#F4EFE6] transition-colors shrink-0"
                      >
                        <RotateCcw className="w-3 h-3 shrink-0" />
                        <span className="whitespace-nowrap">
                          {aiTutorialResetConfirm
                            ? t("settings.ai.resetTutorialDone")
                            : t("settings.ai.resetTutorialBtn")}
                        </span>
                      </button>
                    </div>
                  </div>
                </section>
              </>
            )}

            {activeTab === "about" && (
              <div className="h-full flex flex-col items-center justify-center text-center py-4 space-y-4">
                <PerfsLogo
                  size="md"
                  className="rounded-[11px] shadow-lg shadow-amber-950/35"
                />

                <div className="space-y-1">
                  <h3 className="text-lg font-semibold tracking-tight text-[#2C2218] dark:text-[#F4EFE6]">
                    Perfs
                  </h3>
                  <div className="inline-flex items-center justify-center gap-2">
                    <p className="text-xs font-mono text-[#8C5A1E] dark:text-amber-400">
                      {t("settings.about.versionLabel", {
                        version: resolvedVersion,
                        build: resolvedBuild,
                      })}
                    </p>
                    {isBeta && (
                      <span
                        data-testid="about-beta-badge"
                        className="bg-amber-500/15 text-[#8C5A1E] dark:text-amber-400 text-[0.625rem] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full leading-none select-none"
                      >
                        BETA
                      </span>
                    )}
                  </div>
                </div>

                <p className="max-w-sm text-xs text-[#6E563D] dark:text-[#A89C8E] leading-relaxed">
                  {t("settings.about.tagline")}
                </p>

                {/* Auto-Update Status, Manual Check & Background Toggle */}
                <div className="w-full max-w-lg rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 divide-y divide-[#8B7355]/15 dark:divide-[#2C2621] text-left">
                  <div className="p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex items-center">
                      {updateState.phase === "upToDate" && (
                        <span
                          data-testid="updater-up-to-date-status"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          {t("settings.about.upToDate")}
                        </span>
                      )}
                      {updateState.phase === "checking" && (
                        <span
                          data-testid="updater-checking-status"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E563D] dark:text-[#A89C8E] whitespace-nowrap"
                        >
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-[#8C5A1E] dark:text-amber-400" />
                          {t("settings.about.checkingForUpdatesStatus")}
                        </span>
                      )}
                      {updateState.phase === "downloading" && (
                        <span
                          data-testid="updater-downloading-status"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C5A1E] dark:text-amber-400 whitespace-nowrap"
                        >
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          {t("settings.about.updateAvailable")}
                          {updateState.totalBytes &&
                            updateState.totalBytes > 0 && (
                              <span className="font-mono text-[0.6875rem] opacity-80">
                                {Math.min(
                                  100,
                                  Math.round(
                                    (updateState.downloadedBytes /
                                      updateState.totalBytes) *
                                      100
                                  )
                                )}
                                %
                              </span>
                            )}
                        </span>
                      )}
                      {updateState.phase === "ready" && (
                        <span
                          data-testid="updater-available-status"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap"
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" />
                          {t("settings.about.updateAvailable")}
                        </span>
                      )}
                      {updateState.phase === "error" && (
                        <span className="text-xs font-medium text-[#6E563D] dark:text-[#A89C8E] whitespace-nowrap">
                          {t("settings.about.updateCheckFailed")}
                        </span>
                      )}
                      {updateState.phase === "idle" && (
                        <span
                          data-testid="updater-idle-status"
                          className="text-xs font-medium text-[#6E563D] dark:text-[#A89C8E] whitespace-nowrap"
                        >
                          {t("settings.about.updateSourceLabel")}
                        </span>
                      )}
                    </div>

                    {updateState.phase === "ready" &&
                    updateState.availableVersion ? (
                      <button
                        type="button"
                        data-testid="about-restart-update-btn"
                        onClick={onRestartToUpdate}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-sm transition-colors shrink-0 whitespace-nowrap"
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" />
                        {t("settings.about.readyToRestart", {
                          version: updateState.availableVersion,
                        })}
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid="check-for-updates-btn"
                        disabled={
                          updateState.phase === "checking" ||
                          updateState.phase === "downloading"
                        }
                        onClick={onCheckForUpdates}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors shrink-0 whitespace-nowrap disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500 shrink-0 ${
                            updateState.phase === "checking"
                              ? "animate-spin"
                              : ""
                          }`}
                        />
                        {updateState.phase === "checking"
                          ? t("settings.about.checkingUpdates")
                          : t("settings.about.checkForUpdates")}
                      </button>
                    )}
                  </div>

                  <div className="p-3 flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                      {t("settings.about.autoUpdateLabel")}
                    </span>
                    <SwitchToggle
                      checked={preferences.autoCheckUpdates}
                      ariaLabel={t("settings.about.autoUpdateLabel")}
                      testId="toggle-auto-check-updates"
                      onChange={(next) =>
                        onUpdatePreferences({ autoCheckUpdates: next })
                      }
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    data-testid="about-github-link"
                    onClick={() => onOpenExternalUrl(GITHUB_REPO_URL)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] hover:text-[#8C5A1E] dark:hover:text-amber-400 transition-colors"
                  >
                    <span>{t("settings.about.githubLabel")}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    data-testid="about-report-issue-btn"
                    onClick={onOpenReportIssue}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] hover:text-[#8C5A1E] dark:hover:text-amber-400 transition-colors"
                  >
                    <Bug className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500" />
                    <span>{t("settings.about.reportIssueLabel")}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
