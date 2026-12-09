import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { BatchInspector } from "./components/BatchInspector";
import { BottomActionBar } from "./components/BottomActionBar";
import { CompletionModal } from "./components/CompletionModal";
import { EmptyDropzone } from "./components/EmptyDropzone";
import { FileTable } from "./components/FileTable";
import { PresetModal } from "./components/PresetModal";
import { ReportIssueModal } from "./components/ReportIssueModal";
import { SettingsModal } from "./components/SettingsModal";
import { TopToolbar } from "./components/TopToolbar";
import {
  addCustomGearItemCommand,
  deleteCustomGearItemCommand,
  deletePresetCommand,
  exportRollsCommand,
  getAppMetadataCommand,
  getCustomGearCommand,
  importPathsIntoRollsCommand,
  listPresetsCommand,
  loadGearCatalogCommand,
  loadInitialOutputDir,
  openDatabaseFolderCommand,
  openExternalUrlCommand,
  persistOutputDir,
  pickBaseOutputFolder,
  pickLoosePhotos,
  pickRollFolders,
  revealInFinderCommand,
  runningInTauri,
  savePresetCommand,
  saveSampleCustomGearJsonCommand,
  subscribeBatchProgress,
  subscribeFilesOpened,
  subscribeNativeFileDrop,
  syncGearCatalogCommand,
  takeOpenedPathsCommand,
} from "./services/tauriBridge";
import {
  checkAndDownloadAppUpdate,
  INITIAL_APP_UPDATE_STATE,
  relaunchInstalledUpdate,
} from "./services/updaterService";
import {
  type AddCustomGearInput,
  type AppMetadata,
  type AppPreferences,
  type AppUpdateState,
  type AppWorkflowState,
  type BatchProgressEvent,
  type CatalogCamera,
  type CatalogFilm,
  type CatalogLens,
  type CatalogSyncResult,
  countRollActiveFields,
  createDefaultRollExifConfig,
  type CustomGearCategory,
  type CustomGearStore,
  type ExifPreset,
  type FilmRoll,
  type FrameLensOverride,
  type GearCatalog,
  getBundledDefaultCatalog,
  type ImageItem,
  type ImportedRollGroup,
  loadAppPreferences,
  normalizeCheckboxFreeConfig,
  resolveEffectiveFrameLens,
  type RollExifConfig,
  type RollExportInput,
  type RollExportSummary,
  saveAppPreferences,
} from "./types/exif";

const RELAUNCH_SESSION_STORAGE_KEY = "perfs_pending_relaunch_session_v1";

interface PersistedRelaunchSession {
  rolls: FilmRoll[];
  activeRollId: string | null;
}

export const App: React.FC = () => {
  const { t } = useTranslation();
  const isNative = runningInTauri();

  const [preferences, setPreferences] = useState<AppPreferences>(() =>
    loadAppPreferences()
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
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
  const [baseOutputDir, setBaseOutputDir] = useState<string>("");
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
  const [exportSummary, setExportSummary] = useState<RollExportSummary | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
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

  // Global macOS Settings shortcut: Cmd + , (or Ctrl + ,)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === ",") {
        e.preventDefault();
        setIsSettingsOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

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
          setRolls(restored.rolls);
          setActiveRollId(restored.activeRollId ?? restored.rolls[0].id);

          // Re-hydrate thumbnails asynchronously in native Tauri mode
          if (runningInTauri()) {
            const allFramePaths = restored.rolls.flatMap((r) =>
              r.frames.map((f) => f.path)
            );
            if (allFramePaths.length > 0) {
              importPathsIntoRollsCommand(allFramePaths)
                .then((hydratedGroups) => {
                  const thumbByPath = new Map<string, string | null>();
                  for (const g of hydratedGroups) {
                    for (const f of g.frames) {
                      thumbByPath.set(f.path, f.thumbnail);
                    }
                  }
                  setRolls((curr) =>
                    curr.map((r) => ({
                      ...r,
                      frames: r.frames.map((f) => ({
                        ...f,
                        thumbnail: thumbByPath.get(f.path) ?? f.thumbnail,
                      })),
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
          for (const frame of grp.frames) {
            const prior = frameMap.get(frame.path);
            frameMap.set(frame.path, {
              ...frame,
              lensOverride: prior?.lensOverride ?? frame.lensOverride ?? null,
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
            frames: grp.frames,
            config: createDefaultRollExifConfig(defaultNote),
            selectedPresetId: "",
            selectedFrameIds: [],
            lastSelectedFrameId: null,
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
        setErrorMessage(String(err));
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
      const parts = rel ? rel.split("/").filter(Boolean) : [];
      const parentFolder =
        parts.length >= 2 ? parts[parts.length - 2] : null;

      const item: ImageItem = {
        path: rel ? `/Dropped/${rel}` : `/Dropped/${file.name}`,
        fileName: file.name,
        fileSize: file.size,
        dimensions: null,
        thumbnail: url,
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
      showTimedToast(t("notifications.databaseFolderOpened"));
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

  // Contact sheet keyboard shortcuts: Cmd/Ctrl + A (select all frames) & Escape (clear selection)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        isSettingsOpen ||
        isPresetModalOpen ||
        isReportModalOpen ||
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

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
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
    exportSummary,
    handleClearFrameSelection,
    isPresetModalOpen,
    isReportModalOpen,
    isSettingsOpen,
  ]);

  const runRollsExport = async (targetRolls: FilmRoll[]) => {
    if (targetRolls.length === 0) return;

    let targetDir = baseOutputDir.trim();
    if (!targetDir) {
      const picked = await pickBaseOutputFolder();
      if (!picked) return;
      targetDir = picked;
      setBaseOutputDir(picked);
    }

    const inputs: RollExportInput[] = targetRolls.map((r) => {
      const frameOverrides: Record<string, FrameLensOverride> = {};
      for (const f of r.frames) {
        if (f.lensOverride) {
          frameOverrides[f.path] = f.lensOverride;
        }
      }
      return {
        rollId: r.id,
        folderName: r.folderName,
        framePaths: r.frames.map((f) => f.path),
        config: normalizeCheckboxFreeConfig(r.config),
        frameOverrides,
      };
    });

    setIsBusy(true);
    setErrorMessage(null);
    try {
      const summary = await exportRollsCommand(
        targetDir,
        inputs,
        {
          createRollSubfolders: preferences.createRollSubfolders,
          incrementStepSeconds: preferences.incrementStepSeconds,
          scannerExifMode: preferences.scannerExifMode,
        },
        (evt) => setProgress(evt)
      );
      setExportSummary(summary);
      if (preferences.revealInFinderAfterExport) {
        await revealInFinderCommand(summary.outputDir).catch(() => { });
      }
    } catch (err) {
      setErrorMessage(String(err));
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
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
  }, []);

  const activePresetName = activeRoll
    ? presets.find((p) => p.id === activeRoll.selectedPresetId)?.name ?? ""
    : "";

  return (
    <div
      data-workflow-state={workflowState}
      className="h-screen w-screen flex flex-col overflow-hidden bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100"
    >
      <TopToolbar
        rolls={rolls}
        activeRollId={activeRoll?.id ?? null}
        isBusy={isBusy}
        updateState={updateState}
        onRestartToUpdate={() => void handleRestartToUpdate()}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onSelectRoll={setActiveRollId}
        onRemoveRoll={handleRemoveRollTab}
        onAddRollFolders={handleImportFolders}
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
        />
      ) : (
        activeRoll && (
          <>
            <main className="flex-1 min-h-0 flex overflow-hidden">
              <FileTable
                roll={activeRoll}
                incrementStepSeconds={preferences.incrementStepSeconds}
                isDragHovering={isDragHovering}
                onHtmlDragState={setIsDragHovering}
                onBrowserFilesDropped={handleBrowserFilesDropped}
                onAddLoosePhotos={handleImportLoosePhotos}
                onResetSession={handleDoneAndResetToEmpty}
                onFrameClick={handleFrameClick}
                onClearSelection={handleClearFrameSelection}
              />

              <BatchInspector
                roll={activeRoll}
                totalRolls={rolls.length}
                incrementStepSeconds={preferences.incrementStepSeconds}
                gearCatalog={gearCatalog}
                onSaveCustomGear={(input) => void handleSaveCustomGear(input)}
                onChangeConfig={updateActiveRollConfig}
                onPatchSelectedFramesLens={handlePatchSelectedFramesLens}
                onResetSelectedFramesLens={handleResetSelectedFramesLens}
                onClearFrameSelection={handleClearFrameSelection}
                onResetRollConfig={handleResetActiveRollConfig}
                onCopyCameraLensToAllRolls={handleCopyCameraLensToAllRolls}
                onExportCurrentRollOnly={() =>
                  void runRollsExport([activeRoll])
                }
                presets={presets}
                onSelectPreset={handleSelectPresetForRoll}
                onOpenSavePresetModal={() => setIsPresetModalOpen(true)}
                onDeletePreset={handleDeletePreset}
              />
            </main>

            <BottomActionBar
              baseOutputDir={baseOutputDir}
              totalRollsCount={rolls.length}
              isBusy={isBusy}
              onChooseBaseOutputDir={handleChooseBaseOutputDir}
              onPrimaryExport={() => void runRollsExport(rolls)}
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
        onClose={() => setIsSettingsOpen(false)}
        preferences={preferences}
        onUpdatePreferences={handleUpdatePreferences}
        baseOutputDir={baseOutputDir}
        onChooseBaseOutputDir={handleChooseBaseOutputDir}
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

      <CompletionModal
        summary={exportSummary}
        onShowInFinder={revealInFinderCommand}
        onDoneAndReset={handleDoneAndResetToEmpty}
        onDismissKeepEditing={() => setExportSummary(null)}
      />

      {toastNotice && (
        <div
          data-testid="catalog-saved-toast"
          className="fixed bottom-14 right-5 z-50 max-w-sm rounded-full border border-emerald-500/40 bg-zinc-900/95 text-zinc-100 backdrop-blur-md shadow-xl px-3.5 py-2 text-xs flex items-center gap-2"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">{toastNotice}</span>
          <button
            type="button"
            onClick={() => setToastNotice(null)}
            aria-label={t("notifications.dismiss")}
            className="p-0.5 text-zinc-400 hover:text-zinc-200 shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          data-testid="error-toast"
          className="fixed bottom-14 right-5 z-50 max-w-md rounded-xl border border-amber-400/50 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md shadow-xl px-3.5 py-2.5 text-xs flex items-start justify-between gap-2.5"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-zinc-700 dark:text-zinc-200 break-words">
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
              className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-500/35 transition"
            >
              {t("notifications.reportAction")}
            </button>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label={t("notifications.dismiss")}
              className="p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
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
