import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { BatchInspector } from "./components/BatchInspector";
import { BottomActionBar } from "./components/BottomActionBar";
import { CompletionModal } from "./components/CompletionModal";
import { EmptyDropzone } from "./components/EmptyDropzone";
import { FileTable } from "./components/FileTable";
import { PresetModal } from "./components/PresetModal";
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
  type CatalogCamera,
  type CatalogFilm,
  type CatalogLens,
  type CatalogSyncResult,
  countRollActiveFields,
  createDefaultRollExifConfig,
  type ExifPreset,
  type FilmRoll,
  type GearCatalog,
  getBundledDefaultCatalog,
  type ImageItem,
  type ImportedRollGroup,
  normalizeCheckboxFreeConfig,
  type RollExifConfig,
  type RollExportInput,
  type RollExportSummary,
  type ThemeMode,
} from "./types/exif";

export const App: React.FC = () => {
  const { t } = useTranslation();
  const isNative = runningInTauri();

  const [themeMode, setThemeMode] = useState<ThemeMode>("dark");
  const [appMeta, setAppMeta] = useState<AppMetadata | null>(null);

  // Core Film Roll Workspace State
  const [rolls, setRolls] = useState<FilmRoll[]>([]);
  const [activeRollId, setActiveRollId] = useState<string | null>(null);
  const [isDragHovering, setIsDragHovering] = useState<boolean>(false);

  // Presets, Offline-First Gear Catalog & Persisted Output Directory
  const [presets, setPresets] = useState<ExifPreset[]>([]);
  const [isPresetModalOpen, setIsPresetModalOpen] = useState<boolean>(false);
  const [baseOutputDir, setBaseOutputDir] = useState<string>("");
  const [gearCatalog, setGearCatalog] = useState<GearCatalog>(() =>
    getBundledDefaultCatalog()
  );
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

  const showTimedToast = useCallback((message: string) => {
    setToastNotice(message);
    if (toastTimerRef.current != null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastNotice(null);
    }, 3400);
  }, []);

  const runBackgroundCatalogSync = useCallback(async () => {
    setIsCatalogSyncing(true);
    try {
      const result = await syncGearCatalogCommand();
      setGearCatalog(result.catalog);
      setLastSyncResult(result);
    } catch {
      // Fail silently offline
    } finally {
      setIsCatalogSyncing(false);
    }
  }, []);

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
            frameMap.set(frame.path, frame);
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
            config: createDefaultRollExifConfig(),
            selectedPresetId: "",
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
              config: createDefaultRollExifConfig(),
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
        showTimedToast(
          t("notifications.savedCustomGear", { model: input.model.trim() })
        );
      } catch (err) {
        setErrorMessage(String(err));
      }
    },
    [showTimedToast, t]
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
        showTimedToast(
          t("inspector.importedCustomCount", { count: importedCount })
        );
      } catch {
        setErrorMessage(t("notifications.invalidJsonImport"));
      }
    },
    [showTimedToast, t]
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
      config: normalizeCheckboxFreeConfig(r.config),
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
        progress={progress}
        themeMode={themeMode}
        onChangeTheme={setThemeMode}
        onSelectRoll={setActiveRollId}
        onRemoveRoll={handleRemoveRollTab}
        onAddRollFolders={handleImportFolders}
      />

      {rolls.length === 0 ? (
        <EmptyDropzone
          isDragHovering={isDragHovering}
          isBusy={isBusy}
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
                isDragHovering={isDragHovering}
                onHtmlDragState={setIsDragHovering}
                onBrowserFilesDropped={handleBrowserFilesDropped}
                onAddLoosePhotos={handleImportLoosePhotos}
                onResetSession={handleDoneAndResetToEmpty}
              />

              <BatchInspector
                roll={activeRoll}
                totalRolls={rolls.length}
                appMeta={appMeta}
                gearCatalog={gearCatalog}
                isCatalogSyncing={isCatalogSyncing}
                lastSyncResult={lastSyncResult}
                onSyncCatalog={() => void runBackgroundCatalogSync()}
                onSaveCustomGear={(input) => void handleSaveCustomGear(input)}
                onImportCustomJsonFile={(f) =>
                  void handleImportCustomJsonFile(f)
                }
                onChangeConfig={updateActiveRollConfig}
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

      <CompletionModal
        summary={exportSummary}
        onShowInFinder={revealInFinderCommand}
        onDoneAndReset={handleDoneAndResetToEmpty}
        onDismissKeepEditing={() => setExportSummary(null)}
      />

      {toastNotice && (
        <div
          data-testid="catalog-saved-toast"
          className="fixed bottom-14 right-5 z-40 max-w-sm rounded-full border border-emerald-500/40 bg-zinc-900/95 text-zinc-100 backdrop-blur-md shadow-xl px-3.5 py-2 text-xs flex items-center gap-2"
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
        <div className="fixed bottom-14 right-5 z-40 max-w-md rounded-xl border border-amber-400/50 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md shadow-xl px-3.5 py-2.5 text-xs flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-zinc-700 dark:text-zinc-200 break-words">
              {errorMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label={t("notifications.dismiss")}
            className="p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
