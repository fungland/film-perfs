import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BatchInspector } from "./components/BatchInspector";
import { BottomActionBar } from "./components/BottomActionBar";
import { CompletionModal } from "./components/CompletionModal";
import { EmptyDropzone } from "./components/EmptyDropzone";
import { ExifPreviewPanel } from "./components/ExifPreviewPanel";
import { FileTable } from "./components/FileTable";
import { PresetModal } from "./components/PresetModal";
import { RollTabBar } from "./components/RollTabBar";
import { TopToolbar } from "./components/TopToolbar";
import {
  addCustomGearItemCommand,
  deletePresetCommand,
  exportRollsCommand,
  getAppMetadataCommand,
  importPathsIntoRollsCommand,
  listPresetsCommand,
  loadGearCatalogCommand,
  loadInitialOutputDir,
  pickBaseOutputFolder,
  pickLoosePhotos,
  pickRollFolders,
  revealInFinderCommand,
  runningInTauri,
  savePresetCommand,
  subscribeBatchProgress,
  subscribeNativeFileDrop,
  syncGearCatalogCommand,
} from "./services/tauriBridge";
import {
  type AddCustomGearInput,
  type AppMetadata,
  type AppWorkflowState,
  type BatchProgressEvent,
  countRollActiveFields,
  createDefaultRollExifConfig,
  type ExifPreset,
  type FilmRoll,
  type GearCatalog,
  getBundledDefaultCatalog,
  type ImageItem,
  type ImportedRollGroup,
  type RollExifConfig,
  type RollExportInput,
  type RollExportSummary,
  type ThemeMode,
} from "./types/exif";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";

export const App: React.FC = () => {
  const isNative = runningInTauri();

  const [themeMode, setThemeMode] = useState<ThemeMode>("system");
  const [appMeta, setAppMeta] = useState<AppMetadata | null>(null);

  // Core Film Roll Workspace State
  const [rolls, setRolls] = useState<FilmRoll[]>([]);
  const [activeRollId, setActiveRollId] = useState<string | null>(null);
  const [focusedFramePath, setFocusedFramePath] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isDragHovering, setIsDragHovering] = useState<boolean>(false);

  // Presets, Offline-First Gear Catalog & Persisted Output Directory
  const [presets, setPresets] = useState<ExifPreset[]>([]);
  const [isPresetModalOpen, setIsPresetModalOpen] = useState<boolean>(false);
  const [baseOutputDir, setBaseOutputDir] = useState<string>("");
  const [gearCatalog, setGearCatalog] = useState<GearCatalog>(() =>
    getBundledDefaultCatalog()
  );
  const [isCatalogSyncing, setIsCatalogSyncing] = useState<boolean>(false);
  const [catalogSyncStatus, setCatalogSyncStatus] = useState<string | null>(
    null
  );

  // Async Execution & Completion Modal State
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [progress, setProgress] = useState<BatchProgressEvent | null>(null);
  const [exportSummary, setExportSummary] = useState<RollExportSummary | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [catalogToast, setCatalogToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const objectUrlsRef = useRef<string[]>([]);

  // Explicit Workflow State Machine: EmptyDropzone -> RollWorkspace -> CompletionModal -> EmptyDropzone
  const workflowState: AppWorkflowState = exportSummary
    ? "CompletionModal"
    : rolls.length > 0
    ? "RollWorkspace"
    : "EmptyDropzone";

  // Adaptive dark / light class sync on <html>
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const useDark =
        themeMode === "dark" || (themeMode === "system" && media.matches);
      root.classList.toggle("dark", useDark);
    };
    applyTheme();
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [themeMode]);

  const runBackgroundCatalogSync = useCallback(async () => {
    setIsCatalogSyncing(true);
    try {
      const result = await syncGearCatalogCommand();
      setGearCatalog(result.catalog);
      setCatalogSyncStatus(result.statusMessage);
    } catch {
      // Fail silently when offline — bundled/cached catalog stays active
    } finally {
      setIsCatalogSyncing(false);
    }
  }, []);

  // Load app version/build, presets, cached gear catalog, and run silent background sync
  useEffect(() => {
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
      .catch(() => {});

    // 1. Load local cached gear_catalog.json (merged with bundled seed) immediately
    // 2. Silently sync from Wikidata SPARQL + Lensfun in the background without blocking UI
    loadGearCatalogCommand()
      .then((cached) => {
        setGearCatalog(cached);
        void runBackgroundCatalogSync();
      })
      .catch(() => {
        void runBackgroundCatalogSync();
      });
  }, [runBackgroundCatalogSync]);

  const mergeImportedRollGroups = useCallback((groups: ImportedRollGroup[]) => {
    if (groups.length === 0) return;

    let firstCreatedId: string | null = null;
    let firstFrame: string | null = null;

    setRolls((prev) => {
      const next = [...prev];
      let looseCounter =
        next.filter((r) => r.isLoose).length + 1;

      for (const grp of groups) {
        if (grp.frames.length === 0) continue;

        // If the exact folder path is already imported, merge any new frames into that Roll tab
        const existingIdx = grp.folderPath
          ? next.findIndex((r) => r.folderPath === grp.folderPath)
          : -1;

        if (existingIdx >= 0) {
          const existing = next[existingIdx];
          const frameMap = new Map(existing.frames.map((f) => [f.path, f]));
          for (const frame of grp.frames) {
            frameMap.set(frame.path, frame);
          }
          next[existingIdx] = {
            ...existing,
            frames: Array.from(frameMap.values()),
          };
          if (!firstCreatedId) {
            firstCreatedId = existing.id;
            firstFrame = existing.frames[0]?.path ?? null;
          }
        } else {
          const id = `roll-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2, 7)}`;
          const folderName = grp.isLoose
            ? `Roll ${looseCounter++} (Loose Files)`
            : grp.folderName;

          const newRoll: FilmRoll = {
            id,
            folderPath: grp.folderPath,
            folderName,
            isLoose: grp.isLoose,
            frames: grp.frames,
            config: createDefaultRollExifConfig(),
            selectedPresetId: "",
          };
          next.push(newRoll);
          if (!firstCreatedId) {
            firstCreatedId = id;
            firstFrame = grp.frames[0]?.path ?? null;
          }
        }
      }

      return next;
    });

    setActiveRollId((prev) => prev ?? firstCreatedId);
    setFocusedFramePath((prev) => prev ?? firstFrame);
  }, []);

  const ingestPaths = useCallback(
    async (paths: string[]) => {
      if (paths.length === 0) return;
      setIsBusy(true);
      setErrorMessage(null);
      try {
        const groups = await importPathsIntoRollsCommand(paths);
        if (groups.length === 0) {
          setErrorMessage(
            "No supported film scan images (.jpg, .jpeg, .tif, .tiff, .webp, .png) found."
          );
        } else {
          mergeImportedRollGroups(groups);
        }
      } catch (err) {
        setErrorMessage(String(err));
      } finally {
        setIsBusy(false);
        setProgress(null);
      }
    },
    [mergeImportedRollGroups]
  );

  // Subscribe to Tauri progress events and native OS file/folder drops
  useEffect(() => {
    let unlistenProgress: (() => void) | undefined;
    let unlistenDrop: (() => void) | undefined;

    subscribeBatchProgress((evt) => setProgress(evt)).then((fn) => {
      unlistenProgress = fn;
    });

    subscribeNativeFileDrop({
      onDragHover: setIsDragHovering,
      onDropPaths: (paths) => {
        void ingestPaths(paths);
      },
    }).then((fn) => {
      unlistenDrop = fn;
    });

    return () => {
      unlistenProgress?.();
      unlistenDrop?.();
    };
  }, [ingestPaths]);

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
        folderName: "Roll 1 (Loose Files)",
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

  const focusedItem = useMemo(() => {
    if (!activeRoll) return null;
    return (
      activeRoll.frames.find((f) => f.path === focusedFramePath) ??
      activeRoll.frames[0] ??
      null
    );
  }, [activeRoll, focusedFramePath]);

  const handleSelectRollTab = (rollId: string) => {
    setActiveRollId(rollId);
    setSearchQuery("");
    const target = rolls.find((r) => r.id === rollId);
    setFocusedFramePath(target?.frames[0]?.path ?? null);
  };

  const handleRemoveRollTab = (rollId: string) => {
    setRolls((prev) => {
      const remaining = prev.filter((r) => r.id !== rollId);
      if (activeRollId === rollId) {
        const nextRoll = remaining[0] ?? null;
        setActiveRollId(nextRoll?.id ?? null);
        setFocusedFramePath(nextRoll?.frames[0]?.path ?? null);
      }
      return remaining;
    });
  };

  const updateActiveRollConfig = (nextConfig: RollExifConfig) => {
    if (!activeRoll) return;
    setRolls((prev) =>
      prev.map((r) =>
        r.id === activeRoll.id ? { ...r, config: nextConfig } : r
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
              config: createDefaultRollExifConfig(),
              selectedPresetId: "",
            }
          : r
      )
    );
  };

  const handleCopyCameraLensToAllRolls = () => {
    if (!activeRoll) return;
    const { make, model, lensMake, lensModel, focalLength } = activeRoll.config;
    setRolls((prev) =>
      prev.map((r) =>
        r.id === activeRoll.id
          ? r
          : {
              ...r,
              config: {
                ...r.config,
                make: { ...make },
                model: { ...model },
                lensMake: { ...lensMake },
                lensModel: { ...lensModel },
                focalLength: { ...focalLength },
              },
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
        // Preserve this roll's start date/time if the preset didn't specify one
        if (!cloned.dateTime.baseDateTime) {
          cloned.dateTime = { ...r.config.dateTime };
        }
        return {
          ...r,
          selectedPresetId: presetId,
          config: cloned,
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
      config: JSON.parse(JSON.stringify(activeRoll.config)) as RollExifConfig,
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
        setCatalogToast(`Saved ${input.model.trim()} to custom_gear.json`);
        if (toastTimerRef.current != null) {
          window.clearTimeout(toastTimerRef.current);
        }
        toastTimerRef.current = window.setTimeout(() => {
          setCatalogToast(null);
        }, 3800);
      } catch (err) {
        setErrorMessage(String(err));
      }
    },
    []
  );

  const handleChooseBaseOutputDir = async () => {
    const picked = await pickBaseOutputFolder(baseOutputDir);
    if (picked) {
      setBaseOutputDir(picked);
    }
  };

  const runRollsExport = async (targetRolls: FilmRoll[]) => {
    if (targetRolls.length === 0) return;

    let targetDir = baseOutputDir.trim();
    if (!targetDir) {
      const picked = await pickBaseOutputFolder();
      if (!picked) return;
      targetDir = picked;
      setBaseOutputDir(picked);
    }

    const inputs: RollExportInput[] = targetRolls.map((r) => ({
      rollId: r.id,
      folderName: r.folderName,
      framePaths: r.frames.map((f) => f.path),
      config: r.config,
    }));

    setIsBusy(true);
    setErrorMessage(null);
    try {
      const summary = await exportRollsCommand(targetDir, inputs, (evt) =>
        setProgress(evt)
      );
      setExportSummary(summary);
    } catch (err) {
      setErrorMessage(String(err));
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  };

  // Full Memory Cleanup & State Machine Reset -> EmptyDropzone
  const handleDoneAndResetToEmpty = useCallback(() => {
    for (const url of objectUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    objectUrlsRef.current = [];
    setRolls([]);
    setActiveRollId(null);
    setFocusedFramePath(null);
    setSearchQuery("");
    setExportSummary(null);
    setProgress(null);
    setErrorMessage(null);
  }, []);

  const totalFramesCount = useMemo(
    () => rolls.reduce((sum, r) => sum + r.frames.length, 0),
    [rolls]
  );

  const activePresetName = activeRoll
    ? presets.find((p) => p.id === activeRoll.selectedPresetId)?.name ?? ""
    : "";

  return (
    <div
      data-workflow-state={workflowState}
      className="h-screen w-screen flex flex-col overflow-hidden bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100"
    >
      <TopToolbar
        rollCount={rolls.length}
        totalFrameCount={totalFramesCount}
        appMeta={appMeta}
        isBusy={isBusy}
        progress={progress}
        themeMode={themeMode}
        onChangeTheme={setThemeMode}
        onResetSession={handleDoneAndResetToEmpty}
      />

      {rolls.length === 0 ? (
        <EmptyDropzone
          isDragHovering={isDragHovering}
          isBusy={isBusy}
          isNative={isNative}
          onHtmlDragState={setIsDragHovering}
          onBrowserFilesDropped={handleBrowserFilesDropped}
          onImportFolders={handleImportFolders}
          onImportPhotos={handleImportLoosePhotos}
        />
      ) : (
        activeRoll && (
          <>
            <RollTabBar
              rolls={rolls}
              activeRollId={activeRoll.id}
              isBusy={isBusy}
              onSelectRoll={handleSelectRollTab}
              onRemoveRoll={handleRemoveRollTab}
              onAddRollFolders={handleImportFolders}
              onAddLoosePhotos={handleImportLoosePhotos}
            />

            <main className="flex-1 min-h-0 flex overflow-hidden">
              <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
                <FileTable
                  roll={activeRoll}
                  focusedPath={focusedItem?.path ?? null}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  onSelectRowForPreview={setFocusedFramePath}
                  isDragHovering={isDragHovering}
                  onHtmlDragState={setIsDragHovering}
                  onBrowserFilesDropped={handleBrowserFilesDropped}
                />
                <ExifPreviewPanel item={focusedItem} />
              </div>

              <BatchInspector
                roll={activeRoll}
                totalRolls={rolls.length}
                gearCatalog={gearCatalog}
                isCatalogSyncing={isCatalogSyncing}
                catalogSyncStatus={catalogSyncStatus}
                onSyncCatalog={() => void runBackgroundCatalogSync()}
                onSaveCustomGear={(input) => void handleSaveCustomGear(input)}
                onChangeConfig={updateActiveRollConfig}
                onResetRollConfig={handleResetActiveRollConfig}
                onCopyCameraLensToAllRolls={handleCopyCameraLensToAllRolls}
                presets={presets}
                onSelectPreset={handleSelectPresetForRoll}
                onOpenSavePresetModal={() => setIsPresetModalOpen(true)}
                onDeletePreset={handleDeletePreset}
              />
            </main>

            <BottomActionBar
              baseOutputDir={baseOutputDir}
              activeRollName={activeRoll.folderName}
              activeRollFrameCount={activeRoll.frames.length}
              totalRollsCount={rolls.length}
              totalFramesCount={totalFramesCount}
              isBusy={isBusy}
              onChooseBaseOutputDir={handleChooseBaseOutputDir}
              onExportCurrentRoll={() => void runRollsExport([activeRoll])}
              onExportAllRolls={() => void runRollsExport(rolls)}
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

      <CompletionModal
        summary={exportSummary}
        onShowInFinder={revealInFinderCommand}
        onDoneAndReset={handleDoneAndResetToEmpty}
        onDismissKeepEditing={() => setExportSummary(null)}
      />

      {catalogToast && (
        <div
          data-testid="catalog-saved-toast"
          className="fixed bottom-16 right-5 z-40 max-w-md rounded-xl border border-emerald-300 dark:border-emerald-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md shadow-xl px-3.5 py-2.5 text-xs flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className="font-medium text-zinc-800 dark:text-zinc-100 truncate">
              {catalogToast}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCatalogToast(null)}
            aria-label="Dismiss toast"
            className="p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="fixed bottom-16 right-5 z-40 max-w-md w-full rounded-xl border border-amber-300 dark:border-amber-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md shadow-xl p-3.5 text-xs flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-zinc-700 dark:text-zinc-200 break-words">
              {errorMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Dismiss error"
            className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
