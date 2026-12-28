import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FolderOpen, Loader2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AiLocationModal } from "./components/AiLocationModal";
import { AiLocationTutorialModal } from "./components/AiLocationTutorialModal";
import { BatchInspector } from "./components/BatchInspector";
import { BottomActionBar } from "./components/BottomActionBar";
import { CompletionModal } from "./components/CompletionModal";
import {
  type DuplicateAffectedRoll,
  DuplicateTimestampModal,
} from "./components/DuplicateTimestampModal";
import { EmptyDropzone } from "./components/EmptyDropzone";
import { ExportModal } from "./components/ExportModal";
import { FileTable } from "./components/FileTable";
import { GDriveImportModal } from "./components/GDriveImportModal";
import { ManualLocationModal } from "./components/ManualLocationModal";
import { OnboardingModal } from "./components/OnboardingModal";
import { PresetModal } from "./components/PresetModal";
import { ReportIssueModal } from "./components/ReportIssueModal";
import { SettingsModal, type SettingsTabId } from "./components/SettingsModal";
import { TopToolbar } from "./components/TopToolbar";
import { WhatsNewModal } from "./components/WhatsNewModal";
import {
  evaluateStartupPrompt,
  getCurrentAppVersion,
  markOnboardingCompleted,
  markVersionSeen,
  resetOnboardingAndTips,
  type WhatsNewRelease,
} from "./data/whatsNew";
import {
  addCustomGearItemCommand,
  checkApplePhotosPermissionCommand,
  cleanupTempZipCacheCommand,
  deleteCustomGearItemCommand,
  deletePresetCommand,
  detectDateImprintsCommand,
  detectExportTargetsCommand,
  exportRollsCommand,
  getApiKeyPreviewCommand,
  getAppMetadataCommand,
  getCustomGearCommand,
  getDefaultGDriveImportDirCommand,
  hasApiKeyCommand,
  importPathsIntoRollsCommand,
  importRollToApplePhotosCommand,
  isMacOSPlatform,
  launchExportTargetCommand,
  listPresetsCommand,
  loadGearCatalogCommand,
  loadInitialOutputDir,
  openDatabaseFolderCommand,
  openExternalUrlCommand,
  persistOutputDir,
  pickBaseOutputFolder,
  pickExportTargetApp,
  pickGDriveImportFolder,
  pickLoosePhotos,
  pickRollFolders,
  revealInFileManagerCommand,
  runningInTauri,
  savePresetCommand,
  saveSampleCustomGearJsonCommand,
  subscribeBatchProgress,
  subscribeDateImprintProgress,
  subscribeFilesOpened,
  subscribeNativeFileDrop,
  syncGearCatalogCommand,
  takeOpenedPathsCommand,
} from "./services/tauriBridge";
import {
  getFileManagerKey,
  isPrimaryModifierPressed,
} from "./utils/platform";
import { analyzeNegativeFromImageSrc } from "./utils/negativeDetect";
import {
  checkAndDownloadAppUpdate,
  INITIAL_APP_UPDATE_STATE,
  relaunchInstalledUpdate,
} from "./services/updaterService";
import {
  APPLE_PHOTOS_AUTOMATION_SETTINGS_URL,
  type AddCustomGearInput,
  type AppMetadata,
  type ApplePhotosPermissionStatus,
  type AppPreferences,
  type AppUpdateState,
  type AppWorkflowState,
  type BatchProgressEvent,
  type CatalogCamera,
  type CatalogFilm,
  type CatalogLens,
  type CatalogSyncResult,
  type CopiedMetadataEntry,
  type CustomExportTargetPaths,
  buildMultiFrameTimestampOverrides,
  computeAutoStaggeredRoll,
  countRollActiveFields,
  createDefaultRollExifConfig,
  type CustomGearCategory,
  type CustomGearStore,
  type DateImprintOrder,
  formatGpsCoordinates,
  type DateImprintProgressEvent,
  type ExifPreset,
  type ExportTargetId,
  type ExportTargetStatus,
  type ExternalExportTargetId,
  extractRollAlbumTokenValues,
  type FilmRoll,
  applyDetectedDatePreservingTime,
  formatApplePhotosAlbumName,
  type FrameGpsOverride,
  type FrameLensOverride,
  type GearCatalog,
  getBundledDefaultCatalog,
  getDefaultExportTargets,
  isAiLocationConfigured,
  resolveEffectiveAiProvider,
  type ImageItem,
  type ImportedRollGroup,
  loadAppPreferences,
  type NegativeColorMode,
  type NegativePreviewMode,
  normalizeCheckboxFreeConfig,
  resolveDefaultExportOutputDir,
  resolveEffectiveFrameLens,
  resolveRollTimestamps,
  type RollExifConfig,
  type RollExportInput,
  type RollExportSummary,
  saveAppPreferences,
} from "./types/exif";
import {
  isMirroredOrientation,
  isOrientationModified,
  isRotatableOrientation,
  normalizeExifOrientation,
  rotateOrientation,
  type RotationDirection,
} from "./utils/orientation";

const RELAUNCH_SESSION_STORAGE_KEY = "perfs_pending_relaunch_session_v1";
const DATE_IMPRINT_ORDER_STORAGE_KEY = "perfs_date_imprint_order";

function normalizeFrameOrientation(frame: ImageItem): ImageItem {
  const originalOrientation = normalizeExifOrientation(
    frame.originalOrientation ?? frame.exif?.orientation
  );
  const targetOrientation = normalizeExifOrientation(
    frame.targetOrientation ?? originalOrientation
  );
  return {
    ...frame,
    originalOrientation,
    targetOrientation,
  };
}

interface PersistedRelaunchSession {
  rolls: FilmRoll[];
  activeRollId: string | null;
}

export const App: React.FC = () => {
  const { t } = useTranslation();
  const isNative = runningInTauri();
  const isMacOS = useMemo(() => isMacOSPlatform(), []);

  const [preferences, setPreferences] = useState<AppPreferences>(() =>
    loadAppPreferences()
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [settingsInitialTab, setSettingsInitialTab] =
    useState<SettingsTabId>("general");
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(false);
  const [whatsNewRelease, setWhatsNewRelease] =
    useState<WhatsNewRelease | null>(null);
  const [applePhotosPermissionStatus, setApplePhotosPermissionStatus] =
    useState<ApplePhotosPermissionStatus | "idle">("idle");
  const [isCheckingPhotosPermission, setIsCheckingPhotosPermission] =
    useState<boolean>(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [reportInitialError, setReportInitialError] = useState<string | null>(
    null
  );
  const [appMeta, setAppMeta] = useState<AppMetadata | null>(null);
  const [updateState, setUpdateState] = useState<AppUpdateState>(
    INITIAL_APP_UPDATE_STATE
  );
  const updateStateRef = useRef<AppUpdateState>(INITIAL_APP_UPDATE_STATE);
  updateStateRef.current = updateState;

  // Core Film Roll Workspace State
  const [rolls, setRolls] = useState<FilmRoll[]>([]);
  const [activeRollId, setActiveRollId] = useState<string | null>(null);
  const [isDragHovering, setIsDragHovering] = useState<boolean>(false);

  // Presets, Offline-First Gear Catalog, Custom Gear & Persisted Output Directory
  const [presets, setPresets] = useState<ExifPreset[]>([]);
  const [isPresetModalOpen, setIsPresetModalOpen] = useState<boolean>(false);
  const [isGDriveModalOpen, setIsGDriveModalOpen] = useState<boolean>(false);
  const [hasAiApiKey, setHasAiApiKey] = useState<boolean>(false);
  const [aiApiKeyPreview, setAiApiKeyPreview] = useState<string | null>(null);
  const [hasCartoApiKey, setHasCartoApiKey] = useState<boolean>(false);
  const [cartoApiKeyPreview, setCartoApiKeyPreview] = useState<string | null>(
    null
  );
  const [cartoKeyVersion, setCartoKeyVersion] = useState<number>(0);
  const [aiLookupFramePath, setAiLookupFramePath] = useState<string | null>(null);
  const [pendingAiTutorialFramePath, setPendingAiTutorialFramePath] = useState<
    string | null
  >(null);
  const [manualLocationFramePath, setManualLocationFramePath] = useState<string | null>(null);
  const [copiedMetadata, setCopiedMetadata] =
    useState<CopiedMetadataEntry | null>(null);
  const [baseOutputDir, setBaseOutputDir] = useState<string>("");
  const [defaultGDriveImportDir, setDefaultGDriveImportDir] =
    useState<string>("~/Pictures/Perfs Imports");
  const [gearCatalog, setGearCatalog] = useState<GearCatalog>(() =>
    getBundledDefaultCatalog()
  );
  const [customGear, setCustomGear] = useState<CustomGearStore>({
    cameras: [],
    lenses: [],
    films: [],
  });
  const [isCatalogSyncing, setIsCatalogSyncing] = useState<boolean>(false);
  const [lastSyncResult, setLastSyncResult] =
    useState<CatalogSyncResult | null>(null);

  // Async Execution, Completion Modal & Toast State
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [progress, setProgress] = useState<BatchProgressEvent | null>(null);
  const [dateImprintOrder, setDateImprintOrder] = useState<DateImprintOrder>(
    () => {
      try {
        return localStorage.getItem(DATE_IMPRINT_ORDER_STORAGE_KEY) === "dmy"
          ? "dmy"
          : "ymd";
      } catch {
        return "ymd";
      }
    }
  );
  const [isDetectingDateImprints, setIsDetectingDateImprints] =
    useState<boolean>(false);
  const [dateImprintProgress, setDateImprintProgress] =
    useState<DateImprintProgressEvent | null>(null);
  const [applePhotosStatus, setApplePhotosStatus] = useState<string | null>(
    null
  );
  const [exportSummary, setExportSummary] = useState<RollExportSummary | null>(
    null
  );
  const [exportTargets, setExportTargets] = useState<ExportTargetStatus[]>(() =>
    getDefaultExportTargets(preferences.customExportTargetPaths)
  );
  const [isScanningExportTargets, setIsScanningExportTargets] =
    useState<boolean>(false);
  const [pendingExportModal, setPendingExportModal] = useState<{
    targetRolls: FilmRoll[];
    targetId: ExportTargetId;
    initialOutputDir: string;
  } | null>(null);
  const [pendingDuplicateExport, setPendingDuplicateExport] = useState<{
    targetRolls: FilmRoll[];
    outputDir: string;
    targetId: ExportTargetId;
    generateXmpSidecar: boolean;
    importToApplePhotos: boolean;
  } | null>(null);
  const [exportToast, setExportToast] = useState<{
    kind: "success" | "launchFailed";
    message: string;
    outputDir: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const exportToastTimerRef = useRef<number | null>(null);
  const objectUrlsRef = useRef<string[]>([]);
  const defaultNoteRef = useRef<string>(preferences.defaultNote);
  defaultNoteRef.current = preferences.defaultNote;

  const workflowState: AppWorkflowState = exportSummary
    ? "CompletionModal"
    : rolls.length > 0
      ? "RollWorkspace"
      : "EmptyDropzone";

  const handleUpdatePreferences = useCallback(
    (patch: Partial<AppPreferences>) => {
      setPreferences((prev) => {
        const next = { ...prev, ...patch };
        saveAppPreferences(next);
        return next;
      });
    },
    []
  );

  // Global Settings shortcut: Cmd + , on macOS or Ctrl + , on Windows/Linux
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPrimaryModifierPressed(e) && e.key === ",") {
        e.preventDefault();
        setSettingsInitialTab("general");
        setIsSettingsOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const recheckApplePhotosPermission = useCallback(async () => {
    if (!isMacOS) {
      setApplePhotosPermissionStatus("unsupported");
      return;
    }
    setIsCheckingPhotosPermission(true);
    try {
      const status = await checkApplePhotosPermissionCommand();
      setApplePhotosPermissionStatus(status);
    } catch {
      setApplePhotosPermissionStatus("unknown");
    } finally {
      setIsCheckingPhotosPermission(false);
    }
  }, [isMacOS]);

  // Check macOS Apple Photos permission on mount / toggle ON, and refresh on window focus
  useEffect(() => {
    if (!isMacOS) return;
    if (preferences.importToApplePhotosAfterExport) {
      void recheckApplePhotosPermission();
    } else {
      setApplePhotosPermissionStatus("idle");
    }
  }, [
    isMacOS,
    preferences.importToApplePhotosAfterExport,
    recheckApplePhotosPermission,
  ]);

  useEffect(() => {
    if (!isMacOS || !preferences.importToApplePhotosAfterExport) {
      return;
    }
    const onWindowFocus = () => {
      void recheckApplePhotosPermission();
    };
    window.addEventListener("focus", onWindowFocus);
    return () => window.removeEventListener("focus", onWindowFocus);
  }, [
    isMacOS,
    preferences.importToApplePhotosAfterExport,
    recheckApplePhotosPermission,
  ]);

  const openApplePhotosExportSettings = useCallback(() => {
    setSettingsInitialTab("export");
    setIsSettingsOpen(true);
    void recheckApplePhotosPermission();
  }, [recheckApplePhotosPermission]);

  const openExportSettingsTab = useCallback(() => {
    setSettingsInitialTab("export");
    setIsSettingsOpen(true);
  }, []);

  const rescanExportTargets = useCallback(
    async (customPaths: CustomExportTargetPaths) => {
      setIsScanningExportTargets(true);
      try {
        const detected = await detectExportTargetsCommand(customPaths);
        setExportTargets(detected);
      } catch {
        setExportTargets(getDefaultExportTargets(customPaths));
      } finally {
        setIsScanningExportTargets(false);
      }
    },
    []
  );

  const handleLocateExportTarget = useCallback(
    async (targetId: ExternalExportTargetId) => {
      const picked = await pickExportTargetApp(targetId);
      if (!picked) return;
      const nextPaths: CustomExportTargetPaths = {
        ...preferences.customExportTargetPaths,
        [targetId]: picked,
      };
      handleUpdatePreferences({ customExportTargetPaths: nextPaths });
      await rescanExportTargets(nextPaths);
    },
    [handleUpdatePreferences, preferences.customExportTargetPaths, rescanExportTargets]
  );

  const handleClearCustomExportTarget = useCallback(
    (targetId: ExternalExportTargetId) => {
      const nextPaths: CustomExportTargetPaths = {
        ...preferences.customExportTargetPaths,
      };
      delete nextPaths[targetId];
      handleUpdatePreferences({ customExportTargetPaths: nextPaths });
      void rescanExportTargets(nextPaths);
    },
    [handleUpdatePreferences, preferences.customExportTargetPaths, rescanExportTargets]
  );

  useEffect(() => {
    const initial = loadAppPreferences();
    void rescanExportTargets(initial.customExportTargetPaths);
    return () => {
      if (toastTimerRef.current != null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (exportToastTimerRef.current != null) {
        window.clearTimeout(exportToastTimerRef.current);
      }
    };
  }, [rescanExportTargets]);

  const effectiveAiProvider = useMemo(
    () => resolveEffectiveAiProvider(preferences),
    [
      preferences.aiProvider,
      preferences.aiGeminiMode,
      preferences.aiCloudflareMode,
    ]
  );

  const refreshAiKeyStatus = useCallback(async () => {
    try {
      const [hasKey, preview] = await Promise.all([
        hasApiKeyCommand(effectiveAiProvider),
        getApiKeyPreviewCommand(effectiveAiProvider),
      ]);
      setHasAiApiKey(hasKey);
      setAiApiKeyPreview(preview);
    } catch {
      setHasAiApiKey(false);
      setAiApiKeyPreview(null);
    }
  }, [effectiveAiProvider]);

  useEffect(() => {
    void refreshAiKeyStatus();
  }, [refreshAiKeyStatus]);

  const refreshCartoKeyStatus = useCallback(async () => {
    try {
      const [hasKey, preview] = await Promise.all([
        hasApiKeyCommand("carto"),
        getApiKeyPreviewCommand("carto"),
      ]);
      setHasCartoApiKey(hasKey);
      setCartoApiKeyPreview(preview);
    } catch {
      setHasCartoApiKey(false);
      setCartoApiKeyPreview(null);
    }
  }, []);

  useEffect(() => {
    void refreshCartoKeyStatus();
  }, [refreshCartoKeyStatus]);

  const openAiLocationSettings = useCallback(() => {
    setSettingsInitialTab("ai");
    setIsSettingsOpen(true);
    void refreshAiKeyStatus();
  }, [refreshAiKeyStatus]);

  // Adaptive dark / light class sync on <html>
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const useDark =
        preferences.themeMode === "dark" ||
        (preferences.themeMode === "system" && media.matches);
      root.classList.toggle("dark", useDark);
    };
    applyTheme();
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [preferences.themeMode]);

  const showTimedToast = useCallback((message: string) => {
    setToastNotice(message);
    if (toastTimerRef.current != null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastNotice(null);
    }, 3400);
  }, []);

  const showExportResultToast = useCallback(
    (kind: "success" | "launchFailed", message: string, outputDir: string) => {
      if (exportToastTimerRef.current != null) {
        window.clearTimeout(exportToastTimerRef.current);
        exportToastTimerRef.current = null;
      }
      setExportToast({ kind, message, outputDir });
      if (kind === "success") {
        exportToastTimerRef.current = window.setTimeout(() => {
          setExportToast(null);
        }, 6000);
      }
    },
    []
  );

  // Evaluate first-launch onboarding or post-update What's New on startup
  useEffect(() => {
    const decision = evaluateStartupPrompt(getCurrentAppVersion());
    if (decision.openOnboarding) {
      setIsOnboardingOpen(true);
    } else if (decision.whatsNewRelease) {
      setWhatsNewRelease(decision.whatsNewRelease);
    }
  }, []);

  const handleCompleteOrSkipOnboarding = useCallback(() => {
    markOnboardingCompleted(getCurrentAppVersion());
    setIsOnboardingOpen(false);
  }, []);

  const handleDismissWhatsNew = useCallback(() => {
    markVersionSeen(getCurrentAppVersion());
    setWhatsNewRelease(null);
  }, []);

  const handleOpenOnboardingGuideFromSettings = useCallback(() => {
    setIsSettingsOpen(false);
    setIsOnboardingOpen(true);
  }, []);

  const handleResetOnboardingAndTips = useCallback(() => {
    resetOnboardingAndTips();
    handleUpdatePreferences({ hasSeenAiLocationTutorial: false });
    showTimedToast(t("settings.general.resetTipsToast"));
  }, [handleUpdatePreferences, showTimedToast, t]);

  const handleResetAiLocationTutorial = useCallback(() => {
    handleUpdatePreferences({ hasSeenAiLocationTutorial: false });
    showTimedToast(t("settings.ai.resetTutorialToast"));
  }, [handleUpdatePreferences, showTimedToast, t]);

  const handleRequestAiLocationLookup = useCallback(
    (framePath: string) => {
      if (!isAiLocationConfigured(preferences, hasAiApiKey)) {
        openAiLocationSettings();
        return;
      }
      if (!preferences.hasSeenAiLocationTutorial) {
        setPendingAiTutorialFramePath(framePath);
        return;
      }
      setAiLookupFramePath(framePath);
    },
    [hasAiApiKey, openAiLocationSettings, preferences]
  );

  const refreshCustomGear = useCallback(async () => {
    try {
      const store = await getCustomGearCommand();
      setCustomGear(store);
    } catch {
      // Ignore if custom_gear.json doesn't exist yet
    }
  }, []);

  const runBackgroundCatalogSync = useCallback(
    async (manual = false) => {
      setIsCatalogSyncing(true);
      try {
        const result = await syncGearCatalogCommand();
        setGearCatalog(result.catalog);
        setLastSyncResult(result);
        if (manual && !result.synced) {
          setErrorMessage(result.statusMessage);
        }
      } catch (err) {
        if (manual) {
          setErrorMessage(String(err));
        }
      } finally {
        setIsCatalogSyncing(false);
      }
    },
    []
  );

  const runUpdateCheck = useCallback(async (silent: boolean) => {
    await checkAndDownloadAppUpdate({
      silent,
      currentState: updateStateRef.current,
      onStateChange: setUpdateState,
    });
  }, []);

  // Chrome-style silent background update check 3 seconds after launch
  useEffect(() => {
    if (!preferences.autoCheckUpdates) return;
    const timer = window.setTimeout(() => {
      void runUpdateCheck(true);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [preferences.autoCheckUpdates, runUpdateCheck]);

  const handleRestartToUpdate = useCallback(async () => {
    try {
      saveAppPreferences(preferences);
      if (baseOutputDir.trim()) {
        await persistOutputDir(baseOutputDir.trim()).catch(() => { });
      }
      if (rolls.length > 0) {
        const snapshot: PersistedRelaunchSession = {
          activeRollId,
          rolls: rolls.map((r) => ({
            ...r,
            frames: r.frames.map((f) => ({
              ...f,
              thumbnail: isNative ? null : f.thumbnail,
            })),
          })),
        };
        try {
          localStorage.setItem(
            RELAUNCH_SESSION_STORAGE_KEY,
            JSON.stringify(snapshot)
          );
        } catch {
          // Ignore storage quota limits
        }
      }
    } finally {
      await relaunchInstalledUpdate();
    }
  }, [activeRollId, baseOutputDir, isNative, preferences, rolls]);

  useEffect(() => {
    const initialPrefs = loadAppPreferences();

    // Restore unsaved film roll workspace if relaunched from an in-app update
    try {
      const savedSessionRaw = localStorage.getItem(
        RELAUNCH_SESSION_STORAGE_KEY
      );
      if (savedSessionRaw) {
        localStorage.removeItem(RELAUNCH_SESSION_STORAGE_KEY);
        const restored = JSON.parse(
          savedSessionRaw
        ) as PersistedRelaunchSession;
        if (Array.isArray(restored.rolls) && restored.rolls.length > 0) {
          const normalizedRestoredRolls = restored.rolls.map((r) => ({
            ...r,
            frames: r.frames.map(normalizeFrameOrientation),
          }));
          setRolls(normalizedRestoredRolls);
          setActiveRollId(
            restored.activeRollId ?? normalizedRestoredRolls[0].id
          );

          // Re-hydrate thumbnails asynchronously in native Tauri mode
          if (runningInTauri()) {
            const allFramePaths = normalizedRestoredRolls.flatMap((r) =>
              r.frames.map((f) => f.path)
            );
            if (allFramePaths.length > 0) {
              importPathsIntoRollsCommand(allFramePaths)
                .then((hydratedGroups) => {
                  const hydratedByPath = new Map<string, ImageItem>();
                  for (const g of hydratedGroups) {
                    for (const f of g.frames) {
                      hydratedByPath.set(f.path, f);
                    }
                  }
                  setRolls((curr) =>
                    curr.map((r) => ({
                      ...r,
                      frames: r.frames.map((f) => {
                        const hydrated = hydratedByPath.get(f.path);
                        return {
                          ...f,
                          thumbnail: hydrated?.thumbnail ?? f.thumbnail,
                        };
                      }),
                    }))
                  );
                })
                .catch(() => { });
            }
          }
        }
      }
    } catch {
      localStorage.removeItem(RELAUNCH_SESSION_STORAGE_KEY);
    }

    getAppMetadataCommand()
      .then(setAppMeta)
      .catch((err) => setErrorMessage(String(err)));
    listPresetsCommand()
      .then(setPresets)
      .catch((err) => setErrorMessage(String(err)));
    loadInitialOutputDir()
      .then((dir) => {
        if (dir) setBaseOutputDir(dir);
      })
      .catch(() => { });
    getDefaultGDriveImportDirCommand()
      .then((dir) => {
        if (dir) setDefaultGDriveImportDir(dir);
      })
      .catch(() => { });
    void refreshCustomGear();

    loadGearCatalogCommand()
      .then((cached) => {
        setGearCatalog(cached);
        if (initialPrefs.autoSyncCatalogOnLaunch) {
          void runBackgroundCatalogSync();
        }
      })
      .catch(() => {
        if (initialPrefs.autoSyncCatalogOnLaunch) {
          void runBackgroundCatalogSync();
        }
      });
  }, [refreshCustomGear, runBackgroundCatalogSync]);

  const mergeImportedRollGroups = useCallback((groups: ImportedRollGroup[]) => {
    if (groups.length === 0) return;

    let firstCreatedId: string | null = null;
    const defaultNote = defaultNoteRef.current;

    setRolls((prev) => {
      const next = [...prev];
      let looseCounter = next.filter((r) => r.isLoose).length + 1;

      for (const grp of groups) {
        if (grp.frames.length === 0) continue;

        const existingIdx = grp.folderPath
          ? next.findIndex((r) => r.folderPath === grp.folderPath)
          : -1;

        if (existingIdx >= 0) {
          const existing = next[existingIdx];
          const frameMap = new Map(existing.frames.map((f) => [f.path, f]));
          for (const rawFrame of grp.frames) {
            const frame = normalizeFrameOrientation(rawFrame);
            const prior = frameMap.get(frame.path);
            frameMap.set(frame.path, {
              ...frame,
              originalOrientation: frame.originalOrientation,
              targetOrientation: prior
                ? normalizeExifOrientation(prior.targetOrientation)
                : frame.targetOrientation,
              lensOverride: prior?.lensOverride ?? frame.lensOverride ?? null,
              timestampOverride:
                prior?.timestampOverride ?? frame.timestampOverride ?? null,
              gpsOverride: prior?.gpsOverride ?? frame.gpsOverride ?? null,
              negativeHint: prior?.negativeHint ?? frame.negativeHint ?? null,
              negativePreviewOverride:
                prior?.negativePreviewOverride ??
                frame.negativePreviewOverride ??
                null,
              negativeColorOverride:
                prior?.negativeColorOverride ??
                frame.negativeColorOverride ??
                null,
            });
          }
          next[existingIdx] = {
            ...existing,
            frames: Array.from(frameMap.values()),
          };
          if (!firstCreatedId) firstCreatedId = existing.id;
        } else {
          const id = `roll-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2, 7)}`;
          const currentLooseIdx = grp.isLoose ? looseCounter++ : undefined;
          const folderName = grp.isLoose
            ? `Roll_${String(currentLooseIdx).padStart(2, "0")}_Loose_Photos`
            : grp.folderName;

          const newRoll: FilmRoll = {
            id,
            folderPath: grp.folderPath,
            folderName,
            isLoose: grp.isLoose,
            looseIndex: currentLooseIdx,
            frames: grp.frames.map(normalizeFrameOrientation),
            config: createDefaultRollExifConfig(defaultNote),
            selectedPresetId: "",
            selectedFrameIds: [],
            lastSelectedFrameId: null,
            negativePreviewMode: "auto",
            negativeColorMode: "auto",
            negativePromptAccepted: false,
            negativePromptDismissed: false,
          };
          next.push(newRoll);
          if (!firstCreatedId) firstCreatedId = id;
        }
      }

      return next;
    });

    setActiveRollId((prev) => prev ?? firstCreatedId);
  }, []);

  const ingestPaths = useCallback(
    async (paths: string[]) => {
      if (paths.length === 0) return;
      setIsBusy(true);
      setErrorMessage(null);
      try {
        const groups = await importPathsIntoRollsCommand(paths);
        if (groups.length === 0) {
          setErrorMessage(t("notifications.noSupportedImages"));
        } else {
          setExportSummary(null);
          mergeImportedRollGroups(groups);
        }
      } catch (err) {
        const msg = String(err);
        if (msg.includes("CLOUD_ZIP_ENCRYPTED")) {
          setErrorMessage(t("gdriveModal.errorZipEncrypted"));
        } else if (msg.includes("CLOUD_INVALID_ARCHIVE")) {
          setErrorMessage(t("gdriveModal.errorInvalidArchive"));
        } else if (msg.includes("CLOUD_NO_IMAGES")) {
          setErrorMessage(t("gdriveModal.errorNoImages"));
        } else {
          setErrorMessage(msg);
        }
      } finally {
        setIsBusy(false);
        setProgress(null);
      }
    },
    [mergeImportedRollGroups, t]
  );

  const ingestPathsRef = useRef(ingestPaths);
  ingestPathsRef.current = ingestPaths;

  useEffect(() => {
    let disposed = false;
    let unlistenProgress: (() => void) | undefined;
    let unlistenDrop: (() => void) | undefined;
    let unlistenFilesOpened: (() => void) | undefined;

    const drainOpenedPaths = async () => {
      if (disposed) return;
      try {
        const queued = await takeOpenedPathsCommand();
        if (queued.length > 0) {
          await ingestPathsRef.current(queued);
        }
      } catch (err) {
        if (!disposed) {
          setErrorMessage(String(err));
        }
      }
    };

    subscribeBatchProgress((evt) => setProgress(evt)).then((fn) => {
      if (disposed) {
        fn();
      } else {
        unlistenProgress = fn;
      }
    });

    subscribeNativeFileDrop({
      onDragHover: setIsDragHovering,
      onDropPaths: (paths) => {
        void ingestPathsRef.current(paths);
      },
    }).then((fn) => {
      if (disposed) {
        fn();
      } else {
        unlistenDrop = fn;
      }
    });

    subscribeFilesOpened(() => {
      void drainOpenedPaths();
    }).then((fn) => {
      if (disposed) {
        fn();
      } else {
        unlistenFilesOpened = fn;
        void drainOpenedPaths();
      }
    });

    return () => {
      disposed = true;
      unlistenProgress?.();
      unlistenDrop?.();
      unlistenFilesOpened?.();
    };
  }, []);

  const handleImportFolders = async () => {
    const folders = await pickRollFolders();
    if (folders.length > 0) {
      await ingestPaths(folders);
    }
  };

  const handleImportLoosePhotos = async () => {
    const files = await pickLoosePhotos();
    if (files.length > 0) {
      await ingestPaths(files);
    }
  };

  const handleBrowserFilesDropped = (fileList: FileList) => {
    if (isNative) return;
    const buckets = new Map<string, ImageItem[]>();
    const loose: ImageItem[] = [];

    for (const file of Array.from(fileList)) {
      const url = URL.createObjectURL(file);
      objectUrlsRef.current.push(url);
      const rel = (file as File & { webkitRelativePath?: string })
        .webkitRelativePath;
      const parts = rel ? rel.split(/[\\/]/).filter(Boolean) : [];
      const parentFolder =
        parts.length >= 2 ? parts[parts.length - 2] : null;

      const item: ImageItem = {
        path: rel ? `/Dropped/${rel}` : `/Dropped/${file.name}`,
        fileName: file.name,
        fileSize: file.size,
        dimensions: null,
        thumbnail: url,
        originalOrientation: 1,
        targetOrientation: 1,
        error: null,
        exif: {
          make: null,
          model: null,
          lensMake: null,
          lensModel: null,
          focalLength: null,
          fNumber: null,
          exposureTime: null,
          iso: null,
          dateTimeOriginal: null,
          createDate: null,
          userComment: null,
          imageDescription: null,
          orientation: 1,
          hasGps: false,
          gpsSummary: null,
          rawTags: [],
        },
      };

      if (parentFolder) {
        const list = buckets.get(parentFolder) ?? [];
        list.push(item);
        buckets.set(parentFolder, list);
      } else {
        loose.push(item);
      }
    }

    const groups: ImportedRollGroup[] = [];
    for (const [folderName, frames] of buckets.entries()) {
      groups.push({
        folderPath: `/Dropped/${folderName}`,
        folderName,
        isLoose: false,
        frames,
      });
    }
    if (loose.length > 0) {
      groups.push({
        folderPath: null,
        folderName: "Roll_01_Loose_Photos",
        isLoose: true,
        frames: loose,
      });
    }
    mergeImportedRollGroups(groups);
  };

  const activeRoll = useMemo(
    () => rolls.find((r) => r.id === activeRollId) ?? rolls[0] ?? null,
    [rolls, activeRollId]
  );

  const activeRollTimestampResolution = useMemo(
    () =>
      activeRoll
        ? resolveRollTimestamps(activeRoll, preferences.incrementStepSeconds)
        : null,
    [activeRoll, preferences.incrementStepSeconds]
  );

  const handleRemoveRollTab = (rollId: string) => {
    setRolls((prev) => {
      const remaining = prev.filter((r) => r.id !== rollId);
      if (activeRollId === rollId) {
        setActiveRollId(remaining[0]?.id ?? null);
      }
      return remaining;
    });
  };

  const updateActiveRollConfig = (nextConfig: RollExifConfig) => {
    if (!activeRoll) return;
    const normalized = normalizeCheckboxFreeConfig(nextConfig);
    setRolls((prev) =>
      prev.map((r) =>
        r.id === activeRoll.id ? { ...r, config: normalized } : r
      )
    );
  };

  const handleResetActiveRollConfig = () => {
    if (!activeRoll) return;
    setRolls((prev) =>
      prev.map((r) =>
        r.id === activeRoll.id
          ? {
            ...r,
            config: createDefaultRollExifConfig(preferences.defaultNote),
            selectedPresetId: "",
          }
          : r
      )
    );
  };

  const handleCopyCameraLensToAllRolls = () => {
    if (!activeRoll) return;
    const { make, model, lensMake, lensModel, focalLength, fNumber } =
      activeRoll.config;
    setRolls((prev) =>
      prev.map((r) =>
        r.id === activeRoll.id
          ? r
          : {
            ...r,
            config: normalizeCheckboxFreeConfig({
              ...r.config,
              make: { ...make },
              model: { ...model },
              lensMake: { ...lensMake },
              lensModel: { ...lensModel },
              focalLength: { ...focalLength },
              fNumber: { ...fNumber },
            }),
          }
      )
    );
  };

  const handleSelectPresetForRoll = (presetId: string) => {
    if (!activeRoll) return;
    const found = presets.find((p) => p.id === presetId);
    setRolls((prev) =>
      prev.map((r) => {
        if (r.id !== activeRoll.id) return r;
        if (!found) return { ...r, selectedPresetId: "" };
        const cloned = JSON.parse(
          JSON.stringify(found.config)
        ) as RollExifConfig;
        if (!cloned.dateTime.baseDateTime) {
          cloned.dateTime = { ...r.config.dateTime };
        }
        return {
          ...r,
          selectedPresetId: presetId,
          config: normalizeCheckboxFreeConfig(cloned),
        };
      })
    );
  };

  const handleSavePreset = async (name: string) => {
    if (!activeRoll) return;
    const existing = presets.find(
      (p) => p.name.toLowerCase() === name.toLowerCase()
    );
    const preset: ExifPreset = {
      id: existing?.id ?? `preset-${Date.now()}`,
      name,
      createdAt: new Date().toISOString(),
      config: normalizeCheckboxFreeConfig(activeRoll.config),
    };
    try {
      const nextPresets = await savePresetCommand(preset);
      setPresets(nextPresets);
      setRolls((prev) =>
        prev.map((r) =>
          r.id === activeRoll.id ? { ...r, selectedPresetId: preset.id } : r
        )
      );
      setIsPresetModalOpen(false);
    } catch (err) {
      setErrorMessage(String(err));
    }
  };

  const handleDeletePreset = async (presetId: string) => {
    try {
      const nextPresets = await deletePresetCommand(presetId);
      setPresets(nextPresets);
      setRolls((prev) =>
        prev.map((r) =>
          r.selectedPresetId === presetId ? { ...r, selectedPresetId: "" } : r
        )
      );
    } catch (err) {
      setErrorMessage(String(err));
    }
  };

  const handleSaveCustomGear = useCallback(
    async (input: AddCustomGearInput) => {
      try {
        const updatedCatalog = await addCustomGearItemCommand(input);
        setGearCatalog(updatedCatalog);
        await refreshCustomGear();
        showTimedToast(
          t("notifications.savedCustomGear", { model: input.model.trim() })
        );
      } catch (err) {
        setErrorMessage(String(err));
      }
    },
    [refreshCustomGear, showTimedToast, t]
  );

  const handleDeleteCustomGearItem = useCallback(
    async (category: CustomGearCategory, make: string, model: string) => {
      try {
        const result = await deleteCustomGearItemCommand(category, make, model);
        setCustomGear(result.customGear);
        setGearCatalog(result.catalog);
      } catch (err) {
        setErrorMessage(String(err));
      }
    },
    []
  );

  const handleImportCustomJsonFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as {
          cameras?: CatalogCamera[];
          lenses?: CatalogLens[];
          films?: CatalogFilm[];
        };
        let importedCount = 0;
        let latestCatalog: GearCatalog | null = null;

        for (const cam of parsed.cameras ?? []) {
          if (cam?.model?.trim()) {
            latestCatalog = await addCustomGearItemCommand({
              category: "camera",
              make: cam.make ?? "",
              model: cam.model,
            });
            importedCount++;
          }
        }
        for (const lens of parsed.lenses ?? []) {
          if (lens?.model?.trim()) {
            latestCatalog = await addCustomGearItemCommand({
              category: "lens",
              make: lens.make ?? "",
              model: lens.model,
              focalLength: lens.focalLength,
              aperture: lens.maxAperture,
            });
            importedCount++;
          }
        }
        for (const film of parsed.films ?? []) {
          if (film?.name?.trim()) {
            latestCatalog = await addCustomGearItemCommand({
              category: "film",
              make: film.brand ?? "",
              model: film.name,
              iso: film.iso,
            });
            importedCount++;
          }
        }

        if (latestCatalog) {
          setGearCatalog(latestCatalog);
        }
        await refreshCustomGear();
        showTimedToast(
          t("inspector.importedCustomCount", { count: importedCount })
        );
      } catch {
        setErrorMessage(t("notifications.invalidJsonImport"));
      }
    },
    [refreshCustomGear, showTimedToast, t]
  );

  const handleSaveSampleJson = useCallback(async () => {
    try {
      const savedPath = await saveSampleCustomGearJsonCommand();
      if (savedPath) {
        const shortName = savedPath.split(/[\\/]/).pop() ?? savedPath;
        showTimedToast(
          t("notifications.sampleJsonSaved", { path: shortName })
        );
      }
    } catch (err) {
      setErrorMessage(String(err));
    }
  }, [showTimedToast, t]);

  const handleOpenDatabaseFolder = useCallback(async () => {
    try {
      await openDatabaseFolderCommand();
      const fileManager = t(`platform.fileManager.${getFileManagerKey()}`);
      showTimedToast(
        t("notifications.databaseFolderOpened", { fileManager })
      );
    } catch (err) {
      setErrorMessage(String(err));
    }
  }, [showTimedToast, t]);

  const handleChooseBaseOutputDir = async () => {
    const picked = await pickBaseOutputFolder(baseOutputDir);
    if (picked) {
      setBaseOutputDir(picked);
    }
  };

  const handleChooseGDriveImportDir = async () => {
    const picked = await pickGDriveImportFolder(
      preferences.gdriveImportDir || defaultGDriveImportDir
    );
    if (picked) {
      handleUpdatePreferences({ gdriveImportDir: picked });
    }
  };

  const handleFrameClick = useCallback(
    (
      framePath: string,
      modifiers: { metaOrCtrl: boolean; shiftKey: boolean }
    ) => {
      if (!activeRoll) return;
      const targetRollId = activeRoll.id;

      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== targetRollId) return r;

          const clickedIdx = r.frames.findIndex((f) => f.path === framePath);
          if (clickedIdx < 0) return r;

          if (modifiers.shiftKey) {
            const fallbackAnchor =
              r.lastSelectedFrameId ??
              r.selectedFrameIds[r.selectedFrameIds.length - 1] ??
              null;
            const anchorIdx = fallbackAnchor
              ? r.frames.findIndex((f) => f.path === fallbackAnchor)
              : -1;
            const start =
              anchorIdx >= 0 ? Math.min(anchorIdx, clickedIdx) : clickedIdx;
            const end =
              anchorIdx >= 0 ? Math.max(anchorIdx, clickedIdx) : clickedIdx;
            const rangeIds = r.frames
              .slice(start, end + 1)
              .map((f) => f.path);

            const nextSelected = modifiers.metaOrCtrl
              ? Array.from(new Set([...r.selectedFrameIds, ...rangeIds]))
              : rangeIds;

            return {
              ...r,
              selectedFrameIds: nextSelected,
              lastSelectedFrameId:
                anchorIdx >= 0 ? fallbackAnchor : framePath,
            };
          }

          if (modifiers.metaOrCtrl) {
            const exists = r.selectedFrameIds.includes(framePath);
            if (exists) {
              const remaining = r.selectedFrameIds.filter(
                (id) => id !== framePath
              );
              return {
                ...r,
                selectedFrameIds: remaining,
                lastSelectedFrameId:
                  r.lastSelectedFrameId === framePath
                    ? remaining[remaining.length - 1] ?? null
                    : r.lastSelectedFrameId,
              };
            }
            return {
              ...r,
              selectedFrameIds: [...r.selectedFrameIds, framePath],
              lastSelectedFrameId: framePath,
            };
          }

          return {
            ...r,
            selectedFrameIds: [framePath],
            lastSelectedFrameId: framePath,
          };
        })
      );
    },
    [activeRoll]
  );

  const handleClearFrameSelection = useCallback(() => {
    if (!activeRoll) return;
    const targetRollId = activeRoll.id;
    setRolls((prev) =>
      prev.map((r) =>
        r.id === targetRollId && r.selectedFrameIds.length > 0
          ? { ...r, selectedFrameIds: [], lastSelectedFrameId: null }
          : r
      )
    );
  }, [activeRoll]);

  const handlePatchSelectedFramesLens = useCallback(
    (patch: Partial<FrameLensOverride>) => {
      if (!activeRoll || activeRoll.selectedFrameIds.length === 0) return;
      const targetRollId = activeRoll.id;
      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== targetRollId) return r;
          const selectedSet = new Set(r.selectedFrameIds);
          return {
            ...r,
            frames: r.frames.map((frame) => {
              if (!selectedSet.has(frame.path)) return frame;
              const base = resolveEffectiveFrameLens(
                r.config,
                frame.lensOverride
              );
              return {
                ...frame,
                lensOverride: {
                  ...base,
                  ...patch,
                },
              };
            }),
          };
        })
      );
    },
    [activeRoll]
  );

  const handleResetSelectedFramesLens = useCallback(() => {
    if (!activeRoll || activeRoll.selectedFrameIds.length === 0) return;
    const targetRollId = activeRoll.id;
    setRolls((prev) =>
      prev.map((r) => {
        if (r.id !== targetRollId) return r;
        const selectedSet = new Set(r.selectedFrameIds);
        return {
          ...r,
          frames: r.frames.map((frame) =>
            selectedSet.has(frame.path)
              ? { ...frame, lensOverride: null }
              : frame
          ),
        };
      })
    );
  }, [activeRoll]);

  const handleSetSingleFrameTimestamp = useCallback(
    (nextDateTime: string) => {
      if (!activeRoll || activeRoll.selectedFrameIds.length !== 1) return;
      const targetRollId = activeRoll.id;
      const targetPath = activeRoll.selectedFrameIds[0];
      const cleaned = nextDateTime.trim();
      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== targetRollId) return r;
          return {
            ...r,
            frames: r.frames.map((frame) =>
              frame.path === targetPath
                ? { ...frame, timestampOverride: cleaned || null }
                : frame
            ),
          };
        })
      );
    },
    [activeRoll]
  );

  const handleApplyMultiFrameTimestamps = useCallback(
    (startDateTime: string, autoIncrement: boolean) => {
      if (!activeRoll || activeRoll.selectedFrameIds.length <= 1) return;
      const targetRollId = activeRoll.id;
      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== targetRollId) return r;
          const selectedSet = new Set(r.selectedFrameIds);
          const orderedSelectedPaths = r.frames
            .filter((f) => selectedSet.has(f.path))
            .map((f) => f.path);
          const nextMap = buildMultiFrameTimestampOverrides(
            startDateTime,
            orderedSelectedPaths,
            autoIncrement,
            preferences.incrementStepSeconds
          );
          if (Object.keys(nextMap).length === 0) return r;
          return {
            ...r,
            frames: r.frames.map((frame) =>
              Object.prototype.hasOwnProperty.call(nextMap, frame.path)
                ? { ...frame, timestampOverride: nextMap[frame.path] }
                : frame
            ),
          };
        })
      );
    },
    [activeRoll, preferences.incrementStepSeconds]
  );

  const handleResetSelectedFramesTimestamp = useCallback(() => {
    if (!activeRoll || activeRoll.selectedFrameIds.length === 0) return;
    const targetRollId = activeRoll.id;
    setRolls((prev) =>
      prev.map((r) => {
        if (r.id !== targetRollId) return r;
        const selectedSet = new Set(r.selectedFrameIds);
        return {
          ...r,
          frames: r.frames.map((frame) =>
            selectedSet.has(frame.path)
              ? { ...frame, timestampOverride: null }
              : frame
          ),
        };
      })
    );
  }, [activeRoll]);

  const handleChangeDateImprintOrder = useCallback(
    (nextOrder: DateImprintOrder) => {
      setDateImprintOrder(nextOrder);
      try {
        localStorage.setItem(DATE_IMPRINT_ORDER_STORAGE_KEY, nextOrder);
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  const handleAutoStaggerActiveRollTimestamps = useCallback(() => {
    if (!activeRoll) return;
    const targetRollId = activeRoll.id;
    setRolls((prev) =>
      prev.map((r) =>
        r.id === targetRollId
          ? computeAutoStaggeredRoll(r, preferences.incrementStepSeconds)
          : r
      )
    );
  }, [activeRoll, preferences.incrementStepSeconds]);

  const handleDetectDateImprints = useCallback(async () => {
    if (!activeRoll || activeRoll.frames.length === 0 || isDetectingDateImprints) {
      return;
    }

    const targetRollId = activeRoll.id;
    const selectedSet = new Set(activeRoll.selectedFrameIds);
    const targetFrames =
      selectedSet.size > 0
        ? activeRoll.frames.filter((f) => selectedSet.has(f.path))
        : activeRoll.frames;

    if (targetFrames.length === 0) return;

    const targetPaths = targetFrames.map((f) => f.path);
    setIsDetectingDateImprints(true);
    setDateImprintProgress({
      completed: 0,
      total: targetPaths.length,
      matched: 0,
      currentFile: targetFrames[0].fileName,
    });

    let unlisten: (() => void) | null = null;
    try {
      unlisten = await subscribeDateImprintProgress((evt) => {
        setDateImprintProgress(evt);
      });

      const matches = await detectDateImprintsCommand(
        targetPaths,
        dateImprintOrder
      );

      const detectedByPath = new Map<string, string>();
      for (const match of matches) {
        if (match.detectedDate) {
          detectedByPath.set(match.path, match.detectedDate);
        }
      }

      if (detectedByPath.size > 0) {
        setRolls((prev) =>
          prev.map((r) => {
            if (r.id !== targetRollId) return r;
            const resolved = resolveRollTimestamps(
              r,
              preferences.incrementStepSeconds
            );
            return {
              ...r,
              frames: r.frames.map((frame, frameIndex) => {
                const detectedYmd = detectedByPath.get(frame.path);
                if (!detectedYmd) return frame;
                const existingInput =
                  frame.timestampOverride?.trim() ||
                  resolved.byPath[frame.path]?.inputValue ||
                  "";
                const nextTimestamp = applyDetectedDatePreservingTime(
                  detectedYmd,
                  existingInput,
                  r.config.dateTime.baseDateTime,
                  frameIndex,
                  r.config.dateTime.autoIncrementPerFrame,
                  preferences.incrementStepSeconds
                );
                return nextTimestamp
                  ? { ...frame, timestampOverride: nextTimestamp }
                  : frame;
              }),
            };
          })
        );
        showTimedToast(
          t("notifications.dateImprintDetected", {
            matched: detectedByPath.size,
            total: targetPaths.length,
          })
        );
      } else {
        const firstError = matches.find((m) => m.error)?.error;
        if (firstError) {
          showTimedToast(
            t("notifications.dateImprintFailed", { error: firstError })
          );
        } else {
          showTimedToast(
            t("notifications.dateImprintNone", {
              total: targetPaths.length,
            })
          );
        }
      }
    } catch (err) {
      showTimedToast(
        t("notifications.dateImprintFailed", { error: String(err) })
      );
    } finally {
      if (unlisten) {
        unlisten();
      }
      setIsDetectingDateImprints(false);
      setDateImprintProgress(null);
    }
  }, [
    activeRoll,
    dateImprintOrder,
    isDetectingDateImprints,
    preferences.incrementStepSeconds,
    showTimedToast,
    t,
  ]);

  const handleApplyLocationToFrame = useCallback(
    (framePath: string, gps: FrameGpsOverride) => {
      if (!activeRoll) return;
      const targetRollId = activeRoll.id;
      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== targetRollId) return r;
          return {
            ...r,
            frames: r.frames.map((frame) =>
              frame.path === framePath ? { ...frame, gpsOverride: gps } : frame
            ),
          };
        })
      );
      setAiLookupFramePath(null);
      setManualLocationFramePath(null);
      showTimedToast(
        t("notifications.aiLocationApplied", {
          count: 1,
          location:
            gps.locationName?.trim() ||
            formatGpsCoordinates(gps.latitude, gps.longitude),
        })
      );
    },
    [activeRoll, showTimedToast, t]
  );

  const handleApplyLocationToSelectedFrames = useCallback(
    (gps: FrameGpsOverride) => {
      if (!activeRoll || activeRoll.selectedFrameIds.length === 0) return;
      const targetRollId = activeRoll.id;
      const selectedSet = new Set(activeRoll.selectedFrameIds);
      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== targetRollId) return r;
          return {
            ...r,
            frames: r.frames.map((frame) =>
              selectedSet.has(frame.path) ? { ...frame, gpsOverride: gps } : frame
            ),
          };
        })
      );
      setAiLookupFramePath(null);
      setManualLocationFramePath(null);
      showTimedToast(
        t("notifications.aiLocationApplied", {
          count: selectedSet.size,
          location:
            gps.locationName?.trim() ||
            formatGpsCoordinates(gps.latitude, gps.longitude),
        })
      );
    },
    [activeRoll, showTimedToast, t]
  );

  const handleApplyLocationToRange = useCallback(
    (startIdx: number, endIdx: number, gps: FrameGpsOverride) => {
      if (!activeRoll) return;
      const targetRollId = activeRoll.id;
      const lo = Math.max(0, Math.min(startIdx, endIdx));
      const hi = Math.min(
        activeRoll.frames.length - 1,
        Math.max(startIdx, endIdx)
      );
      const appliedCount = Math.max(0, hi - lo + 1);
      if (appliedCount === 0) return;

      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== targetRollId) return r;
          return {
            ...r,
            frames: r.frames.map((frame, idx) =>
              idx >= lo && idx <= hi ? { ...frame, gpsOverride: gps } : frame
            ),
          };
        })
      );
      setAiLookupFramePath(null);
      setManualLocationFramePath(null);
      showTimedToast(
        t("notifications.aiLocationApplied", {
          count: appliedCount,
          location:
            gps.locationName?.trim() ||
            formatGpsCoordinates(gps.latitude, gps.longitude),
        })
      );
    },
    [activeRoll, showTimedToast, t]
  );

  const handleClearFramesGps = useCallback(
    (framePaths: string[]) => {
      if (!activeRoll || framePaths.length === 0) return;
      const targetRollId = activeRoll.id;
      const pathSet = new Set(framePaths);
      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== targetRollId) return r;
          return {
            ...r,
            frames: r.frames.map((frame) =>
              pathSet.has(frame.path) ? { ...frame, gpsOverride: null } : frame
            ),
          };
        })
      );
    },
    [activeRoll]
  );

  // Non-blocking browser canvas fallback heuristic for thumbnails without a Rust negativeHint.
  // Never blocks loading and never auto-inverts previews.
  const activeRollIdForDetect = activeRoll?.id ?? null;
  const activeRollFramesMissingHintCount = activeRoll
    ? activeRoll.frames.filter((f) => f.thumbnail && f.negativeHint == null)
        .length
    : 0;
  useEffect(() => {
    if (!activeRoll || activeRollFramesMissingHintCount === 0) return;
    let cancelled = false;
    const rollId = activeRoll.id;
    const targets = activeRoll.frames
      .filter((f) => f.thumbnail && f.negativeHint == null)
      .slice(0, 12);
    if (targets.length === 0) return;

    void (async () => {
      const updates = new Map<string, Awaited<ReturnType<typeof analyzeNegativeFromImageSrc>>>();
      for (const frame of targets) {
        if (cancelled || !frame.thumbnail) return;
        const hint = await analyzeNegativeFromImageSrc(frame.thumbnail);
        if (hint) {
          updates.set(frame.path, hint);
        }
      }
      if (cancelled || updates.size === 0) return;
      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== rollId) return r;
          return {
            ...r,
            frames: r.frames.map((f) => {
              const hint = updates.get(f.path);
              return hint && f.negativeHint == null
                ? { ...f, negativeHint: hint }
                : f;
            }),
          };
        })
      );
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRollIdForDetect, activeRollFramesMissingHintCount]);

  const handleAcceptNegativePreviewPrompt = useCallback(() => {
    if (!activeRoll) return;
    const targetRollId = activeRoll.id;
    setRolls((prev) =>
      prev.map((r) =>
        r.id === targetRollId
          ? {
              ...r,
              negativePromptAccepted: true,
              negativePromptDismissed: false,
              negativePreviewMode: "inverted",
            }
          : r
      )
    );
    showTimedToast(t("negativePreview.enabledToast"));
  }, [activeRoll, showTimedToast, t]);

  const handleDismissNegativePreviewPrompt = useCallback(() => {
    if (!activeRoll) return;
    const targetRollId = activeRoll.id;
    setRolls((prev) =>
      prev.map((r) =>
        r.id === targetRollId
          ? {
              ...r,
              negativePromptDismissed: true,
            }
          : r
      )
    );
  }, [activeRoll]);

  const handleRestoreOriginalNegativePreview = useCallback(() => {
    if (!activeRoll) return;
    const targetRollId = activeRoll.id;
    setRolls((prev) =>
      prev.map((r) => {
        if (r.id !== targetRollId) return r;
        return {
          ...r,
          negativePreviewMode: "original",
          negativeColorMode: "auto",
          negativePromptAccepted: false,
          negativePromptDismissed: true,
          frames: r.frames.map((frame) =>
            frame.negativePreviewOverride != null ||
            frame.negativeColorOverride != null
              ? {
                  ...frame,
                  negativePreviewOverride: null,
                  negativeColorOverride: null,
                }
              : frame
          ),
        };
      })
    );
    showTimedToast(t("negativePreview.restoredToast"));
  }, [activeRoll, showTimedToast, t]);

  const handleSetRollNegativePreviewMode = useCallback(
    (mode: NegativePreviewMode) => {
      if (!activeRoll) return;
      const targetRollId = activeRoll.id;
      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== targetRollId) return r;
          if (mode === "inverted") {
            return {
              ...r,
              negativePreviewMode: "inverted",
              negativePromptAccepted: true,
              negativePromptDismissed: false,
            };
          }
          if (mode === "original") {
            return {
              ...r,
              negativePreviewMode: "original",
              negativePromptDismissed: true,
            };
          }
          return {
            ...r,
            negativePreviewMode: "auto",
            negativePromptDismissed: false,
          };
        })
      );
      if (mode === "inverted") {
        showTimedToast(t("negativePreview.enabledToast"));
      } else if (mode === "original") {
        showTimedToast(t("negativePreview.restoredToast"));
      }
    },
    [activeRoll, showTimedToast, t]
  );

  const handleSetRollNegativeColorMode = useCallback(
    (mode: NegativeColorMode) => {
      if (!activeRoll) return;
      const targetRollId = activeRoll.id;
      setRolls((prev) =>
        prev.map((r) =>
          r.id === targetRollId ? { ...r, negativeColorMode: mode } : r
        )
      );
    },
    [activeRoll]
  );

  const handleSetFramesNegativeColorOverride = useCallback(
    (targetFramePaths: string[], mode: NegativeColorMode) => {
      if (!activeRoll || targetFramePaths.length === 0) return;
      const targetRollId = activeRoll.id;
      const pathSet = new Set(targetFramePaths);
      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== targetRollId) return r;
          return {
            ...r,
            frames: r.frames.map((frame) =>
              pathSet.has(frame.path)
                ? {
                    ...frame,
                    negativeColorOverride: mode === "auto" ? null : mode,
                  }
                : frame
            ),
          };
        })
      );
    },
    [activeRoll]
  );

  const handleSetFramesNegativePreviewOverride = useCallback(
    (targetFramePaths: string[], mode: NegativePreviewMode) => {
      if (!activeRoll || targetFramePaths.length === 0) return;
      const targetRollId = activeRoll.id;
      const pathSet = new Set(targetFramePaths);
      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== targetRollId) return r;
          return {
            ...r,
            frames: r.frames.map((frame) =>
              pathSet.has(frame.path)
                ? {
                    ...frame,
                    negativePreviewOverride: mode === "auto" ? null : mode,
                  }
                : frame
            ),
          };
        })
      );
      if (mode === "inverted") {
        showTimedToast(t("negativePreview.enabledToast"));
      } else if (mode === "original") {
        showTimedToast(t("negativePreview.restoredToast"));
      }
    },
    [activeRoll, showTimedToast, t]
  );

  const handlePasteMetadata = useCallback(
    (targetFramePaths: string[], entry: CopiedMetadataEntry) => {
      if (!activeRoll || targetFramePaths.length === 0) return;
      const targetRollId = activeRoll.id;
      const targetSet = new Set(targetFramePaths);
      const { payload } = entry;

      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== targetRollId) return r;

          let nextConfig = r.config;
          if (payload.camera || payload.film) {
            nextConfig = { ...r.config };
            if (payload.camera) {
              const make = payload.camera.make.trim();
              const model = payload.camera.model.trim();
              nextConfig.make = { enabled: Boolean(make), value: make };
              nextConfig.model = { enabled: Boolean(model), value: model };
            }
            if (payload.film) {
              const filmStock = payload.film.filmStock.trim();
              const iso = payload.film.iso;
              nextConfig.filmStock = {
                enabled: Boolean(filmStock),
                value: filmStock,
              };
              nextConfig.iso = { enabled: iso != null, value: iso };
            }
          }

          const hasPerFramePatch = Boolean(
            payload.lens || payload.date || payload.location
          );
          const nextFrames = hasPerFramePatch
            ? r.frames.map((frame) => {
                if (!targetSet.has(frame.path)) return frame;
                let updated = frame;
                if (payload.lens) {
                  updated = {
                    ...updated,
                    lensOverride: { ...payload.lens },
                  };
                }
                if (payload.date) {
                  updated = {
                    ...updated,
                    timestampOverride: payload.date.timestampOverride,
                  };
                }
                if (payload.location) {
                  updated = {
                    ...updated,
                    gpsOverride: { ...payload.location },
                  };
                }
                return updated;
              })
            : r.frames;

          return {
            ...r,
            config: nextConfig,
            frames: nextFrames,
          };
        })
      );

      const fieldKey =
        entry.type === "camera"
          ? "thumbnailContextMenu.fieldCamera"
          : entry.type === "lens"
            ? "thumbnailContextMenu.fieldLens"
            : entry.type === "film"
              ? "thumbnailContextMenu.fieldFilm"
              : entry.type === "date"
                ? "thumbnailContextMenu.fieldDateTime"
                : entry.type === "location"
                  ? "thumbnailContextMenu.fieldLocation"
                  : "thumbnailContextMenu.fieldAll";
      const field = t(fieldKey);

      if (entry.type === "camera" || entry.type === "film") {
        showTimedToast(t("thumbnailContextMenu.pastedToRoll", { field }));
      } else {
        showTimedToast(
          t("thumbnailContextMenu.pastedToFrames", {
            field,
            count: targetSet.size,
          })
        );
      }
    },
    [activeRoll, showTimedToast, t]
  );

  const handleRotateFrames = useCallback(
    (targetFramePaths: string[], direction: RotationDirection) => {
      if (!activeRoll || targetFramePaths.length === 0) return;
      const targetSet = new Set(targetFramePaths);
      let rotatedCount = 0;
      let skippedMirroredCount = 0;

      for (const frame of activeRoll.frames) {
        if (!targetSet.has(frame.path)) continue;
        if (
          isRotatableOrientation(frame.originalOrientation) &&
          isRotatableOrientation(frame.targetOrientation)
        ) {
          rotatedCount += 1;
        } else if (isMirroredOrientation(frame.originalOrientation)) {
          skippedMirroredCount += 1;
        }
      }

      if (rotatedCount > 0) {
        const targetRollId = activeRoll.id;
        setRolls((prev) =>
          prev.map((r) => {
            if (r.id !== targetRollId) return r;
            return {
              ...r,
              frames: r.frames.map((frame) => {
                if (!targetSet.has(frame.path)) return frame;
                if (
                  !isRotatableOrientation(frame.originalOrientation) ||
                  !isRotatableOrientation(frame.targetOrientation)
                ) {
                  return frame;
                }
                return {
                  ...frame,
                  targetOrientation: rotateOrientation(
                    frame.targetOrientation,
                    direction
                  ),
                };
              }),
            };
          })
        );
      }

      if (skippedMirroredCount > 0) {
        showTimedToast(
          t("orientation.skippedMirroredToast", {
            count: skippedMirroredCount,
          })
        );
      }
    },
    [activeRoll, showTimedToast, t]
  );

  const handleResetFramesOrientation = useCallback(
    (targetFramePaths: string[]) => {
      if (!activeRoll || targetFramePaths.length === 0) return;
      const targetSet = new Set(targetFramePaths);
      const targetRollId = activeRoll.id;
      setRolls((prev) =>
        prev.map((r) => {
          if (r.id !== targetRollId) return r;
          return {
            ...r,
            frames: r.frames.map((frame) => {
              if (!targetSet.has(frame.path)) return frame;
              const normalizedOriginal = normalizeExifOrientation(
                frame.originalOrientation
              );
              if (frame.targetOrientation === normalizedOriginal) return frame;
              return {
                ...frame,
                originalOrientation: normalizedOriginal,
                targetOrientation: normalizedOriginal,
              };
            }),
          };
        })
      );
    },
    [activeRoll]
  );

  // Contact sheet keyboard shortcuts: Cmd/Ctrl + A (select all), Cmd/Ctrl + [ / ] (rotate selected), Escape (clear selection)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        isSettingsOpen ||
        isOnboardingOpen ||
        Boolean(whatsNewRelease) ||
        isPresetModalOpen ||
        isGDriveModalOpen ||
        Boolean(pendingAiTutorialFramePath) ||
        Boolean(aiLookupFramePath) ||
        Boolean(manualLocationFramePath) ||
        isReportModalOpen ||
        Boolean(pendingExportModal) ||
        Boolean(pendingDuplicateExport) ||
        Boolean(exportSummary)
      ) {
        return;
      }
      if (!activeRoll) return;

      const activeEl = document.activeElement as HTMLElement | null;
      const isTextInput =
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          activeEl.tagName === "SELECT" ||
          activeEl.isContentEditable);

      if (isPrimaryModifierPressed(e) && e.key.toLowerCase() === "a") {
        if (isTextInput) return;
        e.preventDefault();
        const targetRollId = activeRoll.id;
        setRolls((prev) =>
          prev.map((r) => {
            if (r.id !== targetRollId) return r;
            const allIds = r.frames.map((f) => f.path);
            return {
              ...r,
              selectedFrameIds: allIds,
              lastSelectedFrameId: allIds[allIds.length - 1] ?? null,
            };
          })
        );
      } else if (
        isPrimaryModifierPressed(e) &&
        !e.altKey &&
        (e.key === "]" ||
          e.key === "[" ||
          e.code === "BracketRight" ||
          e.code === "BracketLeft")
      ) {
        if (isTextInput || activeRoll.selectedFrameIds.length === 0) return;
        e.preventDefault();
        const direction: RotationDirection =
          e.key === "]" || e.code === "BracketRight" ? "cw" : "ccw";
        handleRotateFrames(activeRoll.selectedFrameIds, direction);
      } else if (e.key === "Escape") {
        if (activeRoll.selectedFrameIds.length > 0) {
          e.preventDefault();
          handleClearFrameSelection();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeRoll,
    aiLookupFramePath,
    exportSummary,
    handleClearFrameSelection,
    handleRotateFrames,
    isGDriveModalOpen,
    isOnboardingOpen,
    isPresetModalOpen,
    isReportModalOpen,
    isSettingsOpen,
    manualLocationFramePath,
    pendingAiTutorialFramePath,
    pendingDuplicateExport,
    pendingExportModal,
    whatsNewRelease,
  ]);

  const pendingDuplicateInfo = useMemo(() => {
    if (!pendingDuplicateExport) {
      return { affectedRolls: [] as DuplicateAffectedRoll[], totalDuplicateFrames: 0 };
    }
    const affectedRolls: DuplicateAffectedRoll[] = [];
    let totalDuplicateFrames = 0;
    for (const r of pendingDuplicateExport.targetRolls) {
      const res = resolveRollTimestamps(r, preferences.incrementStepSeconds);
      if (res.duplicateFrameCount > 0) {
        affectedRolls.push({
          rollId: r.id,
          rollName: r.folderName,
          duplicateCount: res.duplicateFrameCount,
        });
        totalDuplicateFrames += res.duplicateFrameCount;
      }
    }
    return { affectedRolls, totalDuplicateFrames };
  }, [pendingDuplicateExport, preferences.incrementStepSeconds]);

  const executeRollsExport = async (options: {
    targetRolls: FilmRoll[];
    outputDir: string;
    targetId: ExportTargetId;
    generateXmpSidecar: boolean;
    importToApplePhotos: boolean;
  }) => {
    const {
      targetRolls,
      outputDir,
      targetId,
      generateXmpSidecar,
      importToApplePhotos,
    } = options;
    if (targetRolls.length === 0) return;

    let targetDir =
      outputDir.trim() ||
      resolveDefaultExportOutputDir(baseOutputDir, targetRolls);
    if (!targetDir) {
      const picked = await pickBaseOutputFolder();
      if (!picked) return;
      targetDir = picked;
    }
    setBaseOutputDir(targetDir);

    const targetMeta = exportTargets.find((item) => item.id === targetId);
    const shouldWriteXmp = Boolean(
      generateXmpSidecar && targetMeta?.supportsXmp
    );

    const inputs: RollExportInput[] = targetRolls.map((r) => {
      const frameOverrides: Record<string, FrameLensOverride> = {};
      for (const f of r.frames) {
        if (f.lensOverride) {
          frameOverrides[f.path] = f.lensOverride;
        }
      }
      const tsResolution = resolveRollTimestamps(
        r,
        preferences.incrementStepSeconds
      );
      const frameTimestamps: Record<string, string> = {};
      const frameGps: Record<string, FrameGpsOverride> = {};
      const frameOrientations: Record<string, number> = {};
      for (const f of r.frames) {
        const writeTs = tsResolution.byPath[f.path]?.writeTimestamp;
        if (writeTs) {
          frameTimestamps[f.path] = writeTs;
        }
        if (f.gpsOverride) {
          frameGps[f.path] = f.gpsOverride;
        }
        if (
          isOrientationModified(f.originalOrientation, f.targetOrientation) &&
          isRotatableOrientation(f.targetOrientation)
        ) {
          frameOrientations[f.path] = f.targetOrientation;
        }
      }
      return {
        rollId: r.id,
        folderName: r.folderName,
        framePaths: r.frames.map((f) => f.path),
        config: normalizeCheckboxFreeConfig(r.config),
        frameOverrides,
        frameTimestamps,
        frameGps,
        frameOrientations,
      };
    });

    const totalFrameCount = targetRolls.reduce(
      (acc, r) => acc + r.frames.length,
      0
    );

    setIsBusy(true);
    setErrorMessage(null);
    setExportToast(null);
    setApplePhotosStatus(null);
    setProgress({
      phase: "exporting",
      completed: 0,
      total: totalFrameCount,
      currentFile: "",
    });

    try {
      const summary = await exportRollsCommand(
        targetDir,
        inputs,
        {
          createRollSubfolders: preferences.createRollSubfolders,
          incrementStepSeconds: preferences.incrementStepSeconds,
          scannerExifMode: preferences.scannerExifMode,
          generateXmpSidecar: shouldWriteXmp,
          exportTargetId: targetId,
        },
        (evt) => setProgress(evt)
      );

      if (summary.succeededFrames > 0) {
        const prefPatch: Partial<AppPreferences> = {
          lastExportTargetId: targetId,
        };
        if (targetMeta?.supportsXmp) {
          prefPatch.generateXmpSidecar = generateXmpSidecar;
        }
        handleUpdatePreferences(prefPatch);
      }

      if (
        isMacOS &&
        importToApplePhotos &&
        summary.succeededFrames > 0
      ) {
        const albumTitleByRollId = new Map<string, string>();
        for (const r of targetRolls) {
          const rollDisplayTitle = r.isLoose
            ? t("tabs.looseRollDisplayName", { index: r.looseIndex ?? 1 })
            : r.folderName;
          const tokenValues = extractRollAlbumTokenValues(
            r,
            rollDisplayTitle,
            preferences.incrementStepSeconds
          );
          const resolvedAlbumName = formatApplePhotosAlbumName(
            preferences.applePhotosAlbumTemplate,
            tokenValues
          );
          albumTitleByRollId.set(r.id, resolvedAlbumName);
        }

        const importedAlbums: string[] = [];
        let importedCount = 0;
        let permissionDenied = false;
        let photosError: string | null = null;

        for (const rollFiles of summary.exportedRolls ?? []) {
          if (rollFiles.exportedPaths.length === 0) continue;
          const albumName =
            albumTitleByRollId.get(rollFiles.rollId) ?? rollFiles.rollName;
          setApplePhotosStatus(t("exportBar.importingToApplePhotos"));
          try {
            const res = await importRollToApplePhotosCommand(
              albumName,
              rollFiles.exportedPaths
            );
            if (res.importedCount > 0) {
              importedAlbums.push(res.albumName);
              importedCount += res.importedCount;
            }
          } catch (photosErr) {
            const msg = String(photosErr);
            if (msg.includes("PHOTOS_PERMISSION_DENIED")) {
              permissionDenied = true;
              setApplePhotosPermissionStatus("denied");
            } else {
              photosError = msg.replace(/^APPLE_PHOTOS_IMPORT_FAILED:\s*/, "");
            }
            break;
          }
        }

        summary.applePhotos = {
          attempted: true,
          importedAlbums,
          importedCount,
          permissionDenied,
          errorMessage: photosError,
        };
      }

      const exportedPaths = (summary.exportedRolls ?? []).flatMap(
        (r) => r.exportedPaths
      );

      if (summary.succeededFrames > 0 && targetId !== "folder") {
        const targetLabel = targetMeta?.label ?? targetId;
        const customPath = preferences.customExportTargetPaths[targetId] ?? null;
        try {
          await launchExportTargetCommand(
            targetId,
            summary.outputDir,
            exportedPaths,
            customPath
          );
          showExportResultToast(
            "success",
            t("export.toast.success", { count: summary.succeededFrames }),
            summary.outputDir
          );
        } catch {
          // Degraded protection: keep export successful and offer Show in Folder
          showExportResultToast(
            "launchFailed",
            t("export.toast.launchFailed", { target: targetLabel }),
            summary.outputDir
          );
        }
        if (summary.failedFrames > 0 || summary.applePhotos?.attempted) {
          setExportSummary(summary);
        } else {
          const exportedRollIds = new Set(targetRolls.map((r) => r.id));
          const remainingRolls = rolls.filter((r) => !exportedRollIds.has(r.id));
          if (remainingRolls.length === 0) {
            handleDoneAndResetToEmpty();
          } else {
            setRolls(remainingRolls);
            if (activeRollId && exportedRollIds.has(activeRollId)) {
              setActiveRollId(remainingRolls[0]?.id ?? null);
            }
          }
        }
      } else {
        setExportSummary(summary);
        if (targetId === "folder" && preferences.revealInFinderAfterExport) {
          await revealInFileManagerCommand(summary.outputDir).catch(() => {
            showExportResultToast(
              "launchFailed",
              t("export.toast.launchFailed", {
                target: t(`platform.fileManager.${getFileManagerKey()}`),
              }),
              summary.outputDir
            );
          });
        }
      }
    } catch (err) {
      setErrorMessage(String(err));
    } finally {
      setIsBusy(false);
      setProgress(null);
      setApplePhotosStatus(null);
    }
  };

  const checkDuplicatesAndExport = async (options: {
    targetRolls: FilmRoll[];
    outputDir: string;
    targetId: ExportTargetId;
    generateXmpSidecar: boolean;
    importToApplePhotos: boolean;
  }) => {
    if (options.targetRolls.length === 0) return;
    const hasDuplicates = options.targetRolls.some(
      (r) =>
        resolveRollTimestamps(r, preferences.incrementStepSeconds)
          .duplicateFrameCount > 0
    );
    if (hasDuplicates) {
      setPendingDuplicateExport(options);
      return;
    }
    await executeRollsExport(options);
  };

  const requestRollsExport = (
    targetRolls: FilmRoll[],
    requestedTargetId: ExportTargetId
  ) => {
    if (targetRolls.length === 0) return;
    const initialOutputDir = resolveDefaultExportOutputDir(
      baseOutputDir,
      targetRolls
    );
    const validTargetId: ExportTargetId =
      requestedTargetId !== "folder" &&
      exportTargets.some(
        (target) => target.id === requestedTargetId && target.detected
      )
        ? requestedTargetId
        : "folder";

    if (!preferences.skipExportModal) {
      setPendingExportModal({
        targetRolls,
        targetId: validTargetId,
        initialOutputDir,
      });
      return;
    }

    void checkDuplicatesAndExport({
      targetRolls,
      outputDir: initialOutputDir,
      targetId: validTargetId,
      generateXmpSidecar: preferences.generateXmpSidecar,
      importToApplePhotos: isMacOS && preferences.importToApplePhotosAfterExport,
    });
  };

  const handleDoneAndResetToEmpty = useCallback(() => {
    for (const url of objectUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    objectUrlsRef.current = [];
    setRolls([]);
    setActiveRollId(null);
    setExportSummary(null);
    setProgress(null);
    setErrorMessage(null);
    void cleanupTempZipCacheCommand().catch(() => {});
  }, []);

  const activePresetName = activeRoll
    ? presets.find((p) => p.id === activeRoll.selectedPresetId)?.name ?? ""
    : "";

  return (
    <div
      data-workflow-state={workflowState}
      className="h-screen w-screen flex flex-col overflow-hidden bg-[#F7F2E9] text-[#2C2218] dark:bg-[#0F0D0B] dark:text-[#F4EFE6]"
    >
      <TopToolbar
        rolls={rolls}
        activeRollId={activeRoll?.id ?? null}
        isBusy={isBusy}
        isMacOS={isMacOS}
        updateState={updateState}
        onRestartToUpdate={() => void handleRestartToUpdate()}
        onOpenSettings={() => {
          setSettingsInitialTab("general");
          setIsSettingsOpen(true);
        }}
        onSelectRoll={setActiveRollId}
        onRemoveRoll={handleRemoveRollTab}
        onAddRollFolders={handleImportFolders}
        onOpenGDriveImport={() => setIsGDriveModalOpen(true)}
      />

      {rolls.length === 0 ? (
        <EmptyDropzone
          isDragHovering={isDragHovering}
          isBusy={isBusy}
          progress={progress}
          onHtmlDragState={setIsDragHovering}
          onBrowserFilesDropped={handleBrowserFilesDropped}
          onImportFolders={handleImportFolders}
          onImportPhotos={handleImportLoosePhotos}
          onImportGDrive={() => setIsGDriveModalOpen(true)}
        />
      ) : (
        activeRoll && activeRollTimestampResolution && (
          <>
            <main className="flex-1 min-h-0 flex overflow-hidden">
              <FileTable
                roll={activeRoll}
                incrementStepSeconds={preferences.incrementStepSeconds}
                timestampResolution={activeRollTimestampResolution}
                isDragHovering={isDragHovering}
                hasAiApiKey={isAiLocationConfigured(preferences, hasAiApiKey)}
                onHtmlDragState={setIsDragHovering}
                onBrowserFilesDropped={handleBrowserFilesDropped}
                onAddLoosePhotos={handleImportLoosePhotos}
                onResetSession={handleDoneAndResetToEmpty}
                onFrameClick={handleFrameClick}
                onClearSelection={handleClearFrameSelection}
                onOpenAiLocationLookup={handleRequestAiLocationLookup}
                onOpenManualLocation={(framePath) =>
                  setManualLocationFramePath(framePath)
                }
                onShowToast={showTimedToast}
                copiedMetadata={copiedMetadata}
                onStoreCopiedMetadata={setCopiedMetadata}
                onPasteMetadata={handlePasteMetadata}
                catalogFilms={gearCatalog.films}
                onAcceptNegativePrompt={handleAcceptNegativePreviewPrompt}
                onDismissNegativePrompt={handleDismissNegativePreviewPrompt}
                onSetFramesNegativePreviewOverride={
                  handleSetFramesNegativePreviewOverride
                }
                onRestoreOriginalNegativePreview={
                  handleRestoreOriginalNegativePreview
                }
                onRotateFrames={handleRotateFrames}
                onResetFramesOrientation={handleResetFramesOrientation}
              />

              <BatchInspector
                roll={activeRoll}
                totalRolls={rolls.length}
                incrementStepSeconds={preferences.incrementStepSeconds}
                timestampResolution={activeRollTimestampResolution}
                gearCatalog={gearCatalog}
                onSaveCustomGear={(input) => void handleSaveCustomGear(input)}
                onChangeConfig={updateActiveRollConfig}
                onPatchSelectedFramesLens={handlePatchSelectedFramesLens}
                onResetSelectedFramesLens={handleResetSelectedFramesLens}
                onSetSingleFrameTimestamp={handleSetSingleFrameTimestamp}
                onApplyMultiFrameTimestamps={handleApplyMultiFrameTimestamps}
                onResetSelectedFramesTimestamp={
                  handleResetSelectedFramesTimestamp
                }
                onAutoStaggerRollTimestamps={
                  handleAutoStaggerActiveRollTimestamps
                }
                dateImprintOrder={dateImprintOrder}
                onChangeDateImprintOrder={handleChangeDateImprintOrder}
                isDetectingDateImprints={isDetectingDateImprints}
                dateImprintProgress={dateImprintProgress}
                onDetectDateImprints={() => void handleDetectDateImprints()}
                hasAiApiKey={isAiLocationConfigured(preferences, hasAiApiKey)}
                onOpenAiLocationLookup={handleRequestAiLocationLookup}
                onOpenManualLocation={(framePath) =>
                  setManualLocationFramePath(framePath)
                }
                onOpenAiSettings={openAiLocationSettings}
                onClearFramesGps={handleClearFramesGps}
                onClearFrameSelection={handleClearFrameSelection}
                onResetRollConfig={handleResetActiveRollConfig}
                onCopyCameraLensToAllRolls={handleCopyCameraLensToAllRolls}
                onExportCurrentRollOnly={() =>
                  requestRollsExport([activeRoll], preferences.lastExportTargetId)
                }
                presets={presets}
                onSelectPreset={handleSelectPresetForRoll}
                onOpenSavePresetModal={() => setIsPresetModalOpen(true)}
                onDeletePreset={handleDeletePreset}
                onSetRollNegativePreviewMode={handleSetRollNegativePreviewMode}
                onSetFramesNegativePreviewOverride={
                  handleSetFramesNegativePreviewOverride
                }
                onSetRollNegativeColorMode={handleSetRollNegativeColorMode}
                onSetFramesNegativeColorOverride={
                  handleSetFramesNegativeColorOverride
                }
                onRestoreOriginalNegativePreview={
                  handleRestoreOriginalNegativePreview
                }
                onRotateFrames={handleRotateFrames}
                onResetFramesOrientation={handleResetFramesOrientation}
              />
            </main>

            <BottomActionBar
              baseOutputDir={baseOutputDir}
              totalRollsCount={rolls.length}
              isBusy={isBusy}
              isMacOS={isMacOS}
              importToApplePhotos={preferences.importToApplePhotosAfterExport}
              applePhotosPermissionStatus={applePhotosPermissionStatus}
              busyStatusLabel={
                applePhotosStatus ??
                (progress?.phase === "exporting" && progress.total > 0
                  ? t("export.toast.writing", {
                      completed: progress.completed,
                      total: progress.total,
                    })
                  : null)
              }
              exportTargets={exportTargets}
              lastExportTargetId={preferences.lastExportTargetId}
              onToggleImportToApplePhotos={() =>
                handleUpdatePreferences({
                  importToApplePhotosAfterExport:
                    !preferences.importToApplePhotosAfterExport,
                })
              }
              onOpenApplePhotosSettings={openApplePhotosExportSettings}
              onOpenExportSettings={openExportSettingsTab}
              onChooseBaseOutputDir={handleChooseBaseOutputDir}
              onExportWithTarget={(targetId) =>
                requestRollsExport(rolls, targetId)
              }
            />
          </>
        )
      )}

      <PresetModal
        isOpen={isPresetModalOpen}
        initialName={activePresetName}
        activeFieldCount={
          activeRoll ? countRollActiveFields(activeRoll.config) : 0
        }
        onClose={() => setIsPresetModalOpen(false)}
        onSave={(name) => void handleSavePreset(name)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        initialTab={settingsInitialTab}
        onClose={() => setIsSettingsOpen(false)}
        isMacOS={isMacOS}
        applePhotosPermissionStatus={applePhotosPermissionStatus}
        isCheckingPhotosPermission={isCheckingPhotosPermission}
        onRecheckApplePhotosPermission={() =>
          void recheckApplePhotosPermission()
        }
        preferences={preferences}
        onUpdatePreferences={handleUpdatePreferences}
        baseOutputDir={baseOutputDir}
        onChooseBaseOutputDir={handleChooseBaseOutputDir}
        defaultGDriveImportDir={defaultGDriveImportDir}
        onChooseGDriveImportDir={() => void handleChooseGDriveImportDir()}
        gearCatalog={gearCatalog}
        customGear={customGear}
        isCatalogSyncing={isCatalogSyncing}
        lastSyncResult={lastSyncResult}
        onSyncCatalog={() => void runBackgroundCatalogSync(true)}
        onImportCustomJsonFile={(f) => void handleImportCustomJsonFile(f)}
        onSaveSampleJson={() => void handleSaveSampleJson()}
        onOpenDatabaseFolder={() => void handleOpenDatabaseFolder()}
        onDeleteCustomGearItem={(cat, mk, md) =>
          void handleDeleteCustomGearItem(cat, mk, md)
        }
        presets={presets}
        onDeletePreset={(id) => void handleDeletePreset(id)}
        appMeta={appMeta}
        updateState={updateState}
        onCheckForUpdates={() => void runUpdateCheck(false)}
        onRestartToUpdate={() => void handleRestartToUpdate()}
        onOpenReportIssue={() => {
          setReportInitialError(errorMessage);
          setIsReportModalOpen(true);
        }}
        onOpenExternalUrl={(url) => {
          openExternalUrlCommand(url).catch((err) =>
            setErrorMessage(String(err))
          );
        }}
        onOpenOnboardingGuide={handleOpenOnboardingGuideFromSettings}
        onResetOnboardingAndTips={handleResetOnboardingAndTips}
        hasAiApiKey={hasAiApiKey}
        aiApiKeyPreview={aiApiKeyPreview}
        onAiKeyStateChanged={() => void refreshAiKeyStatus()}
        hasCartoApiKey={hasCartoApiKey}
        cartoApiKeyPreview={cartoApiKeyPreview}
        onCartoKeyStateChanged={() => {
          setCartoKeyVersion((v) => v + 1);
          void refreshCartoKeyStatus();
        }}
        onResetAiLocationTutorial={handleResetAiLocationTutorial}
        exportTargets={exportTargets}
        isScanningExportTargets={isScanningExportTargets}
        onRescanExportTargets={() => {
          void rescanExportTargets(preferences.customExportTargetPaths);
          if (isMacOS && preferences.importToApplePhotosAfterExport) {
            void recheckApplePhotosPermission();
          }
        }}
        onLocateExportTarget={(id) => void handleLocateExportTarget(id)}
        onClearCustomExportTarget={handleClearCustomExportTarget}
      />

      <AiLocationTutorialModal
        isOpen={Boolean(pendingAiTutorialFramePath && activeRoll)}
        onCancel={() => setPendingAiTutorialFramePath(null)}
        onOpenAiSettings={() => {
          setPendingAiTutorialFramePath(null);
          openAiLocationSettings();
        }}
        onContinue={() => {
          const nextPath = pendingAiTutorialFramePath;
          handleUpdatePreferences({ hasSeenAiLocationTutorial: true });
          setPendingAiTutorialFramePath(null);
          if (nextPath) {
            setAiLookupFramePath(nextPath);
          }
        }}
      />

      <AiLocationModal
        isOpen={Boolean(aiLookupFramePath && activeRoll)}
        targetFrame={
          activeRoll?.frames.find((f) => f.path === aiLookupFramePath) ?? null
        }
        targetRollFrames={activeRoll?.frames ?? []}
        selectedFrameIds={activeRoll?.selectedFrameIds ?? []}
        provider={effectiveAiProvider}
        model={preferences.aiModel}
        baseUrl={preferences.aiCustomBaseUrl}
        vertexProjectId={preferences.aiVertexProjectId}
        vertexLocation={preferences.aiVertexLocation}
        cloudflareAccountId={preferences.aiCloudflareAccountId}
        cloudflareGatewayId={preferences.aiCloudflareGatewayId}
        redactFaces={preferences.aiRedactFaces}
        mapStyle={preferences.mapStyle}
        hasCartoApiKey={hasCartoApiKey}
        cartoKeyVersion={cartoKeyVersion}
        onClose={() => setAiLookupFramePath(null)}
        onOpenAiSettings={openAiLocationSettings}
        onApplyToFrame={handleApplyLocationToFrame}
        onApplyToSelectedFrames={handleApplyLocationToSelectedFrames}
        onApplyToRange={handleApplyLocationToRange}
      />

      <ManualLocationModal
        isOpen={Boolean(manualLocationFramePath && activeRoll)}
        targetFrame={
          activeRoll?.frames.find((f) => f.path === manualLocationFramePath) ??
          null
        }
        targetRollFrames={activeRoll?.frames ?? []}
        selectedFrameIds={activeRoll?.selectedFrameIds ?? []}
        mapStyle={preferences.mapStyle}
        hasCartoApiKey={hasCartoApiKey}
        cartoKeyVersion={cartoKeyVersion}
        onClose={() => setManualLocationFramePath(null)}
        onApplyToFrame={handleApplyLocationToFrame}
        onApplyToSelectedFrames={handleApplyLocationToSelectedFrames}
        onApplyToRange={handleApplyLocationToRange}
      />

      <OnboardingModal
        isOpen={isOnboardingOpen}
        onComplete={handleCompleteOrSkipOnboarding}
        onSkip={handleCompleteOrSkipOnboarding}
      />

      <WhatsNewModal
        release={whatsNewRelease}
        onDismiss={handleDismissWhatsNew}
      />

      <ReportIssueModal
        isOpen={isReportModalOpen}
        initialError={reportInitialError}
        themeMode={preferences.themeMode}
        onClose={() => setIsReportModalOpen(false)}
        onOpenExternalUrl={(url) => {
          openExternalUrlCommand(url).catch((err) =>
            setErrorMessage(String(err))
          );
        }}
      />

      <ExportModal
        isOpen={Boolean(pendingExportModal)}
        isMacOS={isMacOS}
        photoCount={
          pendingExportModal
            ? pendingExportModal.targetRolls.reduce(
                (acc, r) => acc + r.frames.length,
                0
              )
            : 0
        }
        initialOutputDir={pendingExportModal?.initialOutputDir ?? baseOutputDir}
        initialTargetId={pendingExportModal?.targetId ?? "folder"}
        initialGenerateXmp={preferences.generateXmpSidecar}
        initialImportToApplePhotos={preferences.importToApplePhotosAfterExport}
        applePhotosPermissionStatus={applePhotosPermissionStatus}
        exportTargets={exportTargets}
        onChooseOutputDir={pickBaseOutputFolder}
        onOpenExportSettings={openExportSettingsTab}
        onClose={() => setPendingExportModal(null)}
        onConfirm={({
          outputDir,
          targetId,
          generateXmpSidecar,
          importToApplePhotos,
          dontAskAgain,
        }) => {
          const modalRolls = pendingExportModal?.targetRolls;
          setPendingExportModal(null);
          const prefPatch: Partial<AppPreferences> = {};
          if (dontAskAgain) {
            prefPatch.skipExportModal = true;
          }
          if (
            isMacOS &&
            importToApplePhotos !== preferences.importToApplePhotosAfterExport
          ) {
            prefPatch.importToApplePhotosAfterExport = importToApplePhotos;
          }
          if (Object.keys(prefPatch).length > 0) {
            handleUpdatePreferences(prefPatch);
          }
          if (modalRolls && modalRolls.length > 0) {
            void checkDuplicatesAndExport({
              targetRolls: modalRolls,
              outputDir,
              targetId,
              generateXmpSidecar,
              importToApplePhotos,
            });
          }
        }}
      />

      <DuplicateTimestampModal
        isOpen={Boolean(pendingDuplicateExport)}
        affectedRolls={pendingDuplicateInfo.affectedRolls}
        totalDuplicateFrames={pendingDuplicateInfo.totalDuplicateFrames}
        onClose={() => setPendingDuplicateExport(null)}
        onAutoStaggerAndExport={() => {
          const pending = pendingDuplicateExport;
          setPendingDuplicateExport(null);
          if (!pending) return;
          const staggeredMap = new Map(
            pending.targetRolls.map((r) => [
              r.id,
              computeAutoStaggeredRoll(r, preferences.incrementStepSeconds),
            ])
          );
          setRolls((prev) =>
            prev.map((r) => staggeredMap.get(r.id) ?? r)
          );
          void executeRollsExport({
            ...pending,
            targetRolls: pending.targetRolls.map(
              (r) => staggeredMap.get(r.id) ?? r
            ),
          });
        }}
        onExportAnyway={() => {
          const pending = pendingDuplicateExport;
          setPendingDuplicateExport(null);
          if (pending) {
            void executeRollsExport(pending);
          }
        }}
      />

      <GDriveImportModal
        isOpen={isGDriveModalOpen}
        importDir={preferences.gdriveImportDir || defaultGDriveImportDir}
        onClose={() => setIsGDriveModalOpen(false)}
        onOpenExternalUrl={(url) => {
          openExternalUrlCommand(url).catch((err) =>
            setErrorMessage(String(err))
          );
        }}
        onImportComplete={(downloadedDirs) => {
          setIsGDriveModalOpen(false);
          if (downloadedDirs.length > 0) {
            void ingestPaths(downloadedDirs);
          }
        }}
      />

      <CompletionModal
        summary={exportSummary}
        onShowInFinder={revealInFileManagerCommand}
        onOpenAutomationSettings={() => {
          openExternalUrlCommand(APPLE_PHOTOS_AUTOMATION_SETTINGS_URL).catch(
            (err) => setErrorMessage(String(err))
          );
        }}
        onDoneAndReset={handleDoneAndResetToEmpty}
        onDismissKeepEditing={() => setExportSummary(null)}
      />

      {isBusy && progress?.phase === "exporting" && progress.total > 0 && (
        <div
          data-testid="export-writing-toast"
          className="fixed bottom-16 right-5 z-[60] max-w-sm rounded-full border border-[#8B7355]/30 dark:border-white/[0.1] bg-[#2C2218]/95 dark:bg-[#1D1915]/95 text-[#F4EFE6] backdrop-blur-md shadow-xl px-3.5 py-2 text-xs flex items-center gap-2 tabular-nums"
        >
          <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
          <span className="truncate">
            {t("export.toast.writing", {
              completed: progress.completed,
              total: progress.total,
            })}
          </span>
        </div>
      )}

      {exportToast &&
        !(isBusy && progress?.phase === "exporting" && progress.total > 0) &&
        (exportToast.kind === "launchFailed" ? (
          <div
            data-testid="export-launch-failed-toast"
            className="fixed bottom-16 right-5 z-[60] max-w-md rounded-xl border border-amber-500/45 bg-[#FAF7F2]/95 dark:bg-[#1D1915]/95 backdrop-blur-md shadow-xl px-3.5 py-2.5 text-xs flex items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-[#8C5A1E] dark:text-amber-400 shrink-0 mt-0.5" />
              <span className="text-[#2C2218] dark:text-[#F4EFE6] break-words">
                {exportToast.message}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="export-toast-show-in-folder-btn"
                onClick={() => {
                  void revealInFileManagerCommand(exportToast.outputDir).catch(
                    () => {}
                  );
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[0.6875rem] font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 transition-colors whitespace-nowrap"
              >
                <FolderOpen className="w-3 h-3 shrink-0" />
                <span>{t("export.toast.showInFolder")}</span>
              </button>
              <button
                type="button"
                onClick={() => setExportToast(null)}
                aria-label={t("notifications.dismiss")}
                className="p-0.5 text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div
            data-testid="export-result-toast"
            className="fixed bottom-16 right-5 z-[60] max-w-md rounded-xl border border-[#8B7355]/25 dark:border-white/[0.1] bg-[#2C2218]/95 dark:bg-[#1D1915]/95 text-[#F4EFE6] backdrop-blur-md shadow-xl px-3.5 py-2 text-xs flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">{exportToast.message}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="export-toast-show-in-folder-btn"
                onClick={() => {
                  void revealInFileManagerCommand(exportToast.outputDir).catch(
                    () => {}
                  );
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[0.6875rem] font-medium bg-white/10 hover:bg-white/20 text-[#F4EFE6] transition-colors whitespace-nowrap"
              >
                <FolderOpen className="w-3 h-3 shrink-0" />
                <span>{t("export.toast.showInFolder")}</span>
              </button>
              <button
                type="button"
                onClick={() => setExportToast(null)}
                aria-label={t("notifications.dismiss")}
                className="p-0.5 text-[#A89C8E] hover:text-[#F4EFE6] transition-colors shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}

      {toastNotice && (
        <div
          data-testid="catalog-saved-toast"
          className="fixed bottom-14 right-5 z-50 max-w-sm rounded-full border border-emerald-500/35 bg-[#2C2218]/95 dark:bg-[#1D1915]/95 text-[#F4EFE6] backdrop-blur-md shadow-xl px-3.5 py-2 text-xs flex items-center gap-2"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">{toastNotice}</span>
          <button
            type="button"
            onClick={() => setToastNotice(null)}
            aria-label={t("notifications.dismiss")}
            className="p-0.5 text-[#A89C8E] hover:text-[#F4EFE6] transition-colors shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          data-testid="error-toast"
          className="fixed bottom-14 right-5 z-50 max-w-md rounded-xl border border-amber-500/35 bg-white/95 dark:bg-[#1D1915]/95 backdrop-blur-md shadow-xl px-3.5 py-2.5 text-xs flex items-start justify-between gap-2.5"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-[#2C2218] dark:text-[#F4EFE6] break-words">
              {errorMessage}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="error-toast-report-btn"
              onClick={() => {
                setReportInitialError(errorMessage);
                setIsReportModalOpen(true);
              }}
              className="px-2 py-0.5 rounded-md text-[0.6875rem] font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-[#8C5A1E] dark:text-amber-300 border-0 transition-colors"
            >
              {t("notifications.reportAction")}
            </button>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label={t("notifications.dismiss")}
              className="p-0.5 text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
