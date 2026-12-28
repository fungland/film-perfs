import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  Compass,
  EyeOff,
  Layers,
  Loader2,
  MapPin,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  lookupLocationByAiCommand,
  prepareLocationLookupImageCommand,
} from "../services/tauriBridge";
import {
  type AiLocationResult,
  type EffectiveAiProviderId,
  formatHeadingCardinal,
  type FrameGpsOverride,
  type ImageItem,
  type MapStyleId,
  type RedactedPreview,
} from "../types/exif";
import { FrameRangeSelector } from "./FrameRangeSelector";
import { LocationMapPicker } from "./LocationMapPicker";

interface AiLocationModalProps {
  isOpen: boolean;
  targetFrame: ImageItem | null;
  targetRollFrames: ImageItem[];
  selectedFrameIds: string[];
  provider: EffectiveAiProviderId;
  model: string;
  baseUrl: string;
  vertexProjectId: string;
  vertexLocation: string;
  cloudflareAccountId: string;
  cloudflareGatewayId: string;
  redactFaces: boolean;
  mapStyle: MapStyleId;
  hasCartoApiKey: boolean;
  cartoKeyVersion?: number;
  onClose: () => void;
  onOpenAiSettings: () => void;
  onApplyToFrame: (framePath: string, gps: FrameGpsOverride) => void;
  onApplyToSelectedFrames: (gps: FrameGpsOverride) => void;
  onApplyToRange: (
    startIdx: number,
    endIdx: number,
    gps: FrameGpsOverride
  ) => void;
}

function roundCoord(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function formatCoordInput(value: number): string {
  return roundCoord(value).toFixed(6);
}

function extractProviderDetailSuffix(msg: string): string {
  const m = /\((HTTP\s+\d+[^)]*)\)\s*$/i.exec(msg.trim());
  return m ? ` (${m[1]})` : "";
}

function formatAiErrorCode(
  rawError: string,
  t: (k: string, opts?: Record<string, unknown>) => string
): string {
  const msg = String(rawError || "");
  const suffix = extractProviderDetailSuffix(msg);
  if (msg.includes("AI_KEY_MISSING")) return t("aiLocationModal.errors.keyMissing");
  if (msg.includes("AI_KEY_INVALID"))
    return `${t("aiLocationModal.errors.keyInvalid")}${suffix}`;
  if (msg.includes("AI_MODEL_UNAVAILABLE"))
    return `${t("aiLocationModal.errors.modelUnavailable")}${suffix}`;
  if (msg.includes("AI_INVALID_CONFIG"))
    return t("aiLocationModal.errors.invalidConfig");
  if (msg.includes("AI_RATE_LIMITED"))
    return `${t("aiLocationModal.errors.rateLimited")}${suffix}`;
  if (msg.includes("AI_TIMEOUT")) return t("aiLocationModal.errors.timeout");
  if (msg.includes("AI_PARSE_ERROR"))
    return t("aiLocationModal.errors.parseFailed");
  return msg.replace(/^AI_[A-Z_]+:\s*/, "");
}

export const AiLocationModal: React.FC<AiLocationModalProps> = ({
  isOpen,
  targetFrame,
  targetRollFrames,
  selectedFrameIds,
  provider,
  model,
  baseUrl,
  vertexProjectId,
  vertexLocation,
  cloudflareAccountId,
  cloudflareGatewayId,
  redactFaces,
  mapStyle,
  hasCartoApiKey,
  cartoKeyVersion = 0,
  onClose,
  onOpenAiSettings,
  onApplyToFrame,
  onApplyToSelectedFrames,
  onApplyToRange,
}) => {
  const { t } = useTranslation();
  const [step, setStep] = useState<"confirm" | "result">("confirm");
  const [isPreparing, setIsPreparing] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [preview, setPreview] = useState<RedactedPreview | null>(null);
  const [includeOcrHints, setIncludeOcrHints] = useState(true);
  const [result, setResult] = useState<AiLocationResult | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isKeyMissingError, setIsKeyMissingError] = useState(false);

  // Editable coordinates & heading synchronized with the interactive map
  const [editedLat, setEditedLat] = useState<number | null>(null);
  const [editedLng, setEditedLng] = useState<number | null>(null);
  const [latInput, setLatInput] = useState<string>("");
  const [lngInput, setLngInput] = useState<string>("");
  const [editedHeading, setEditedHeading] = useState<number | null>(null);
  const [headingInput, setHeadingInput] = useState<string>("");
  const [flyToKey, setFlyToKey] = useState<number>(0);
  const [isRangePickerOpen, setIsRangePickerOpen] = useState<boolean>(false);
  const [usingAiRawCoords, setUsingAiRawCoords] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen || !targetFrame) return;

    let cancelled = false;
    setStep("confirm");
    setResult(null);
    setErrorText(null);
    setIsKeyMissingError(false);
    setPreview(null);
    setIsPreparing(true);
    setEditedLat(null);
    setEditedLng(null);
    setLatInput("");
    setLngInput("");
    setEditedHeading(null);
    setHeadingInput("");
    setIsRangePickerOpen(false);
    setUsingAiRawCoords(false);

    void prepareLocationLookupImageCommand(targetFrame.path, redactFaces)
      .then((res) => {
        if (cancelled) return;
        setPreview(res);
        setIncludeOcrHints(res.ocrHints.length > 0);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorText(String(err));
      })
      .finally(() => {
        if (!cancelled) {
          setIsPreparing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, targetFrame, redactFaces]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLookingUp) {
        e.preventDefault();
        if (isRangePickerOpen) {
          setIsRangePickerOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isLookingUp, isRangePickerOpen, onClose]);

  if (!isOpen || !targetFrame) return null;

  const targetIdx = targetRollFrames.findIndex(
    (f) => f.path === targetFrame.path
  );
  const hasMultiSelection = selectedFrameIds.length > 1;
  const hasAdjacentOption = targetRollFrames.length > 1;

  const hasValidCoords =
    typeof editedLat === "number" &&
    typeof editedLng === "number" &&
    Number.isFinite(editedLat) &&
    Number.isFinite(editedLng) &&
    editedLat >= -90 &&
    editedLat <= 90 &&
    editedLng >= -180 &&
    editedLng <= 180;

  const parsedLatField = Number(latInput.trim());
  const parsedLngField = Number(lngInput.trim());
  const isCoordTextInvalid =
    latInput.trim() === "" ||
    lngInput.trim() === "" ||
    !Number.isFinite(parsedLatField) ||
    !Number.isFinite(parsedLngField) ||
    parsedLatField < -90 ||
    parsedLatField > 90 ||
    parsedLngField < -180 ||
    parsedLngField > 180;

  const providerName =
    provider === "openai"
      ? "OpenAI"
      : provider === "openrouter"
        ? "OpenRouter"
        : provider === "vertex_api_key"
          ? t("settings.ai.modeVertexApiKey")
          : provider === "vertex_project"
            ? `${t("settings.ai.modeVertexProject")} (${vertexLocation.trim() || "global"})`
            : provider === "cloudflare_workers_ai"
              ? t("settings.ai.modeCloudflareWorkersAi")
              : provider === "cloudflare_ai_gateway"
                ? `${t("settings.ai.modeCloudflareAiGateway")}${
                    cloudflareGatewayId.trim()
                      ? ` (${cloudflareGatewayId.trim()})`
                      : ""
                  }`
                : provider === "custom"
                  ? t("settings.ai.providerCustom")
                  : "Google Gemini";
  const resolvedModel =
    model.trim() ||
    (provider === "openai"
      ? "gpt-4o-mini"
      : provider === "openrouter"
        ? "google/gemini-2.5-flash"
        : provider === "cloudflare_workers_ai"
          ? "@cf/meta/llama-4-scout-17b-16e-instruct"
          : provider === "cloudflare_ai_gateway"
            ? "workers-ai/@cf/meta/llama-4-scout-17b-16e-instruct"
            : provider === "gemini" ||
                provider === "vertex_api_key" ||
                provider === "vertex_project"
              ? "gemini-2.5-flash"
              : "");
  const providerDisplayName = resolvedModel
    ? `${providerName} · ${resolvedModel}`
    : providerName;

  const applyAiResultToEditState = (res: AiLocationResult) => {
    const lat = roundCoord(res.latitude);
    const lng = roundCoord(res.longitude);
    setEditedLat(lat);
    setEditedLng(lng);
    setLatInput(formatCoordInput(lat));
    setLngInput(formatCoordInput(lng));
    if (res.headingDeg != null && Number.isFinite(res.headingDeg)) {
      const h = ((Math.round(res.headingDeg) % 360) + 360) % 360;
      setEditedHeading(h);
      setHeadingInput(String(h));
    } else {
      setEditedHeading(null);
      setHeadingInput("");
    }
    setFlyToKey((k) => k + 1);
    setIsRangePickerOpen(false);
    setUsingAiRawCoords(false);
  };

  const handleSendToAi = async () => {
    if (!preview || isLookingUp) return;
    setIsLookingUp(true);
    setErrorText(null);
    setIsKeyMissingError(false);

    try {
      const res = await lookupLocationByAiCommand(
        preview.imageBase64,
        provider,
        model,
        includeOcrHints && preview.ocrHints.length > 0
          ? preview.ocrHints
          : undefined,
        baseUrl,
        vertexProjectId,
        vertexLocation,
        cloudflareAccountId,
        cloudflareGatewayId
      );
      setResult(res);
      applyAiResultToEditState(res);
      setStep("result");
    } catch (err) {
      const raw = String(err);
      setIsKeyMissingError(
        raw.includes("AI_KEY_MISSING") ||
          raw.includes("AI_KEY_INVALID") ||
          raw.includes("AI_MODEL_UNAVAILABLE") ||
          raw.includes("AI_INVALID_CONFIG")
      );
      setErrorText(formatAiErrorCode(raw, t));
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleMapCoordinatesChange = (lat: number, lng: number) => {
    setEditedLat(lat);
    setEditedLng(lng);
    setLatInput(formatCoordInput(lat));
    setLngInput(formatCoordInput(lng));
  };

  const handleLatInputChange = (val: string) => {
    setLatInput(val);
    const num = Number(val.trim());
    if (val.trim() !== "" && Number.isFinite(num) && num >= -90 && num <= 90) {
      setEditedLat(roundCoord(num));
      setFlyToKey((k) => k + 1);
    }
  };

  const handleLngInputChange = (val: string) => {
    setLngInput(val);
    const num = Number(val.trim());
    if (val.trim() !== "" && Number.isFinite(num) && num >= -180 && num <= 180) {
      setEditedLng(roundCoord(num));
      setFlyToKey((k) => k + 1);
    }
  };

  const handleHeadingInputChange = (val: string) => {
    setHeadingInput(val);
    const trimmed = val.trim();
    if (!trimmed) {
      setEditedHeading(null);
      return;
    }
    const num = Number(trimmed);
    if (Number.isFinite(num)) {
      const normalized = ((Math.round(num) % 360) + 360) % 360;
      setEditedHeading(normalized);
    }
  };

  const buildFinalGpsOverride = (): FrameGpsOverride | null => {
    if (!result || !hasValidCoords || isCoordTextInvalid) return null;
    return {
      latitude: editedLat,
      longitude: editedLng,
      headingDeg: editedHeading,
      locationName: result.locationName,
      region: result.region,
    };
  };

  const confidenceBadgeClass =
    result?.confidence === "high"
      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
      : result?.confidence === "medium"
        ? "bg-amber-500/15 text-[#8C5A1E] dark:text-amber-300"
        : "bg-zinc-500/15 text-[#6E563D] dark:text-[#A89C8E]";

  const canApply = Boolean(hasValidCoords && !isCoordTextInvalid);

  return (
    <div
      data-testid="ai-location-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isLookingUp) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#8B7355]/25 dark:border-white/[0.09] bg-white dark:bg-[#161310] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="shrink-0 py-2.5 px-4 border-b border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#120F0D] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
            <h2 className="text-xs font-semibold text-[#2C2218] dark:text-[#F4EFE6] truncate">
              {t("aiLocationModal.title")}
            </h2>
            <span className="px-1.5 py-0.5 rounded-full text-[0.625rem] font-mono bg-[#EFE8DC] dark:bg-[#1D1915] text-[#6E563D] dark:text-[#A89C8E] truncate">
              {targetFrame.fileName}
            </span>
          </div>
          <button
            type="button"
            disabled={isLookingUp}
            onClick={onClose}
            aria-label={t("aiLocationModal.cancel")}
            className="p-1 rounded-lg text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] hover:bg-[#EFE8DC] dark:hover:bg-[#1D1915] transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 text-xs">
          {step === "confirm" && (
            <>
              <div className="rounded-xl overflow-hidden bg-[#EFE8DC]/60 dark:bg-[#120F0D] border border-[#8B7355]/15 dark:border-[#2C2621] flex items-center justify-center min-h-[13rem] max-h-[18rem]">
                {isPreparing ? (
                  <div className="flex flex-col items-center gap-2 py-10 text-[#6E563D] dark:text-[#A89C8E]">
                    <Loader2 className="w-5 h-5 text-amber-500 animate-spin" />
                    <span>{t("aiLocationModal.preparingPreview")}</span>
                  </div>
                ) : preview ? (
                  <img
                    src={preview.dataUrl}
                    alt={targetFrame.fileName}
                    className="w-full max-h-[18rem] object-contain"
                  />
                ) : (
                  <div className="py-8 text-center text-[#8B7355] dark:text-[#A89C8E]">
                    {t("aiLocationModal.previewUnavailable")}
                  </div>
                )}
              </div>

              {preview && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 px-3 py-2 text-[0.6875rem]">
                    <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-medium">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>{t("aiLocationModal.metadataStrippedNotice")}</span>
                    </div>
                    <span className="font-mono text-[#8B7355] dark:text-[#A89C8E] tabular-nums">
                      {preview.width}×{preview.height} ·{" "}
                      {Math.max(1, Math.round(preview.byteSize / 1024))} KB
                    </span>
                  </div>

                  {preview.faceDetectionRan ? (
                    <div className="rounded-xl bg-emerald-500/[0.08] dark:bg-emerald-500/[0.1] border border-emerald-500/20 px-3 py-2 flex items-center gap-2 text-[0.6875rem] text-emerald-800 dark:text-emerald-200">
                      <EyeOff className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        {preview.facesRedactedCount > 0
                          ? t("aiLocationModal.facesBlurredCount", {
                              count: preview.facesRedactedCount,
                            })
                          : t("aiLocationModal.noFacesDetected")}
                      </span>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-amber-500/[0.1] dark:bg-amber-500/[0.14] border border-amber-500/25 px-3 py-2 flex items-start gap-2 text-[0.6875rem] text-[#7A4B14] dark:text-amber-200">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#8C5A1E] dark:text-amber-400" />
                      <span>
                        {preview.faceDetectionNote === "DISABLED_BY_USER"
                          ? t("aiLocationModal.faceRedactionDisabledWarning")
                          : t("aiLocationModal.faceDetectionUnavailableWarning")}
                      </span>
                    </div>
                  )}

                  {preview.ocrHints.length > 0 && (
                    <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 px-3 py-2.5 space-y-2">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={includeOcrHints}
                          onChange={(e) => setIncludeOcrHints(e.target.checked)}
                          className="rounded border-[#8B7355]/40 text-amber-500 focus:ring-amber-500"
                        />
                        <span className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                          {t("aiLocationModal.includeOcrHintsLabel", {
                            count: preview.ocrHints.length,
                          })}
                        </span>
                      </label>
                      {includeOcrHints && (
                        <div className="flex flex-wrap gap-1.5 pl-6">
                          {preview.ocrHints.map((hint, idx) => (
                            <span
                              key={`${hint}-${idx}`}
                              className="px-1.5 py-0.5 rounded bg-[#EFE8DC] dark:bg-[#25201B] text-[0.625rem] font-mono text-[#5C4934] dark:text-[#D5C9BA]"
                            >
                              {hint}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] leading-relaxed">
                    {t("aiLocationModal.uploadConfirmHint", {
                      provider: providerDisplayName,
                    })}
                  </p>
                </div>
              )}
            </>
          )}

          {step === "result" && result && (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/90 border border-[#8B7355]/20 dark:border-[#2C2621] p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
                      <h3 className="text-sm font-semibold text-[#2C2218] dark:text-[#F4EFE6] break-words">
                        {result.locationName}
                      </h3>
                    </div>
                    {result.region && (
                      <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] pl-5.5 mt-0.5">
                        {result.region}
                      </p>
                    )}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[0.625rem] font-semibold uppercase tracking-wide shrink-0 ${confidenceBadgeClass}`}
                  >
                    {t(`aiLocationModal.confidence.${result.confidence}`)}
                  </span>
                </div>

                {/* Synchronized Editable Coordinates & Heading Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <div className="rounded-lg bg-white dark:bg-[#161310] px-2.5 py-2 border border-[#8B7355]/15 dark:border-[#2C2621] space-y-1">
                    <div className="text-[0.625rem] uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                      {t("aiLocationModal.coordinatesLabel")}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="block">
                        <span className="sr-only">
                          {t("locationMap.latLabel")}
                        </span>
                        <input
                          type="number"
                          step="0.000001"
                          min={-90}
                          max={90}
                          data-testid="ai-result-lat-input"
                          value={latInput}
                          onChange={(e) => handleLatInputChange(e.target.value)}
                          placeholder={t("locationMap.latLabel")}
                          className="w-full px-1.5 py-1 rounded bg-[#FAF7F2] dark:bg-[#1D1915] border border-[#8B7355]/20 dark:border-[#2C2621] font-mono text-[0.6875rem] font-semibold text-[#2C2218] dark:text-[#F4EFE6] tabular-nums focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </label>
                      <label className="block">
                        <span className="sr-only">
                          {t("locationMap.lngLabel")}
                        </span>
                        <input
                          type="number"
                          step="0.000001"
                          min={-180}
                          max={180}
                          data-testid="ai-result-lng-input"
                          value={lngInput}
                          onChange={(e) => handleLngInputChange(e.target.value)}
                          placeholder={t("locationMap.lngLabel")}
                          className="w-full px-1.5 py-1 rounded bg-[#FAF7F2] dark:bg-[#1D1915] border border-[#8B7355]/20 dark:border-[#2C2621] font-mono text-[0.6875rem] font-semibold text-[#2C2218] dark:text-[#F4EFE6] tabular-nums focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </label>
                    </div>
                    {isCoordTextInvalid && (
                      <p className="text-[0.625rem] text-rose-600 dark:text-rose-400">
                        {t("locationMap.invalidCoords")}
                      </p>
                    )}
                  </div>

                  <div className="rounded-lg bg-white dark:bg-[#161310] px-2.5 py-2 border border-[#8B7355]/15 dark:border-[#2C2621] space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[0.625rem] uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                        {t("aiLocationModal.headingLabel")}
                      </span>
                      {editedHeading != null && (
                        <span className="font-mono text-[0.625rem] text-[#8C5A1E] dark:text-amber-300 tabular-nums">
                          {formatHeadingCardinal(editedHeading)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
                      <input
                        type="number"
                        step="1"
                        min={0}
                        max={359}
                        data-testid="ai-result-heading-input"
                        value={headingInput}
                        onChange={(e) =>
                          handleHeadingInputChange(e.target.value)
                        }
                        placeholder={t("aiLocationModal.headingPlaceholder")}
                        className="flex-1 min-w-0 px-1.5 py-1 rounded bg-[#FAF7F2] dark:bg-[#1D1915] border border-[#8B7355]/20 dark:border-[#2C2621] font-mono text-[0.6875rem] font-semibold text-[#2C2218] dark:text-[#F4EFE6] tabular-nums focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                      {headingInput !== "" && (
                        <button
                          type="button"
                          onClick={() => {
                            setHeadingInput("");
                            setEditedHeading(null);
                          }}
                          title={t("aiLocationModal.headingClearTooltip")}
                          aria-label={t("aiLocationModal.headingClearTooltip")}
                          className="p-1 rounded hover:bg-[#EFE8DC] dark:hover:bg-[#25201B] text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] transition-colors shrink-0"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {result.reason && (
                  <div className="rounded-lg bg-white/70 dark:bg-[#161310]/70 px-2.5 py-2 text-[0.6875rem] text-[#5C4934] dark:text-[#D5C9BA] leading-relaxed">
                    <span className="font-semibold text-[#2C2218] dark:text-[#F4EFE6]">
                      {t("aiLocationModal.reasonLabel")}{" "}
                    </span>
                    {result.reason}
                  </div>
                )}
              </div>

              {/* Interactive Leaflet Map Preview & Fine-Tuning */}
              <div className="space-y-1.5">
                {result.geocodedCalibrated &&
                  typeof result.aiRawLatitude === "number" &&
                  typeof result.aiRawLongitude === "number" && (
                    <div
                      data-testid="ai-calibration-banner"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/25 bg-amber-500/[0.08] dark:bg-amber-500/[0.12] px-2.5 py-1.5 text-[0.6875rem] text-[#6E563D] dark:text-[#D5C9BA]"
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
                        <span>
                          {usingAiRawCoords
                            ? t("aiLocationModal.usingAiRawCoordsNotice")
                            : t("aiLocationModal.calibrationNotice", {
                                distance:
                                  result.calibrationDistanceKm != null
                                    ? result.calibrationDistanceKm.toFixed(1)
                                    : "?",
                              })}
                        </span>
                      </span>
                      <button
                        type="button"
                        data-testid="ai-calibration-toggle-btn"
                        onClick={() => {
                          if (usingAiRawCoords) {
                            const lat = roundCoord(result.latitude);
                            const lng = roundCoord(result.longitude);
                            setEditedLat(lat);
                            setEditedLng(lng);
                            setLatInput(formatCoordInput(lat));
                            setLngInput(formatCoordInput(lng));
                            setUsingAiRawCoords(false);
                          } else if (
                            typeof result.aiRawLatitude === "number" &&
                            typeof result.aiRawLongitude === "number"
                          ) {
                            const lat = roundCoord(result.aiRawLatitude);
                            const lng = roundCoord(result.aiRawLongitude);
                            setEditedLat(lat);
                            setEditedLng(lng);
                            setLatInput(formatCoordInput(lat));
                            setLngInput(formatCoordInput(lng));
                            setUsingAiRawCoords(true);
                          }
                          setFlyToKey((k) => k + 1);
                        }}
                        className="font-semibold text-[#8C5A1E] dark:text-amber-300 hover:underline shrink-0"
                      >
                        {usingAiRawCoords
                          ? t("aiLocationModal.useCalibratedCoordsBtn")
                          : t("aiLocationModal.revertToAiCoordsBtn")}
                      </button>
                    </div>
                  )}
                <LocationMapPicker
                  latitude={editedLat}
                  longitude={editedLng}
                  headingDeg={editedHeading}
                  mapStyle={mapStyle}
                  hasCartoApiKey={hasCartoApiKey}
                  cartoKeyVersion={cartoKeyVersion}
                  flyToKey={flyToKey}
                  heightClass="h-[13.5rem]"
                  onChangeCoordinates={handleMapCoordinatesChange}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[0.625rem] text-[#8B7355] dark:text-[#8E8173]">
                  <span>{t("locationMap.dragHint")}</span>
                  <span>{t("aiLocationModal.applyNotice")}</span>
                </div>
              </div>
            </div>
          )}

          {errorText && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-3 py-2.5 flex items-start justify-between gap-2 text-[0.6875rem] text-rose-700 dark:text-rose-300">
              <div className="flex items-start gap-2 min-w-0">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span className="break-words">{errorText}</span>
              </div>
              {isKeyMissingError && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAiSettings();
                  }}
                  className="px-2 py-1 rounded-md text-[0.625rem] font-semibold bg-amber-500 text-zinc-950 hover:bg-amber-400 shrink-0"
                >
                  {t("aiLocationModal.openSettingsBtn")}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Inline Expandable Range Slider Selector */}
        {step === "result" && result && isRangePickerOpen && (
          <FrameRangeSelector
            frames={targetRollFrames}
            anchorIndex={targetIdx >= 0 ? targetIdx : 0}
            onCancel={() => setIsRangePickerOpen(false)}
            onConfirmRange={(startIdx, endIdx) => {
              const gps = buildFinalGpsOverride();
              if (!gps) return;
              onApplyToRange(startIdx, endIdx, gps);
            }}
          />
        )}

        {/* Footer Actions */}
        <div className="shrink-0 px-4 py-3 border-t border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#120F0D] flex flex-wrap items-center justify-between gap-2">
          {step === "confirm" ? (
            <>
              <button
                type="button"
                disabled={isLookingUp}
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#5C4934] dark:text-[#A89C8E] hover:bg-[#EFE8DC] dark:hover:bg-[#1D1915] transition-colors disabled:opacity-40"
              >
                {t("aiLocationModal.cancel")}
              </button>
              <button
                type="button"
                data-testid="ai-send-to-provider-btn"
                disabled={isPreparing || !preview || isLookingUp}
                onClick={() => void handleSendToAi()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-sm disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                {isLookingUp ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Send className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>
                  {isLookingUp
                    ? t("aiLocationModal.lookingUp")
                    : t("aiLocationModal.sendToAi")}
                </span>
              </button>
            </>
          ) : (
            result && (
              <>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#5C4934] dark:text-[#A89C8E] hover:bg-[#EFE8DC] dark:hover:bg-[#1D1915] transition-colors"
                  >
                    {t("aiLocationModal.cancel")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRangePickerOpen(false);
                      setStep("confirm");
                      void handleSendToAi();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#EFE8DC]/70 dark:bg-[#1D1915] text-[#5C4934] dark:text-[#D5C9BA] hover:bg-[#E8DFCF] dark:hover:bg-[#25201B] transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{t("aiLocationModal.retry")}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {hasMultiSelection ? (
                    <button
                      type="button"
                      data-testid="ai-apply-selected-btn"
                      disabled={!canApply}
                      onClick={() => {
                        const gps = buildFinalGpsOverride();
                        if (gps) onApplyToSelectedFrames(gps);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#EFE8DC] dark:bg-[#25201B] hover:bg-[#E5D9C6] dark:hover:bg-[#302922] text-[#2C2218] dark:text-[#F4EFE6] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                    >
                      <Check className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
                      <span>
                        {t("aiLocationModal.applyToSelected", {
                          count: selectedFrameIds.length,
                        })}
                      </span>
                    </button>
                  ) : (
                    hasAdjacentOption && (
                      <button
                        type="button"
                        data-testid="ai-apply-adjacent-btn"
                        disabled={!canApply}
                        onClick={() => setIsRangePickerOpen((open) => !open)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed transition-colors ${
                          isRangePickerOpen
                            ? "bg-amber-500/20 text-[#7A4B14] dark:text-amber-200 ring-1 ring-amber-500/40"
                            : "bg-[#EFE8DC] dark:bg-[#25201B] hover:bg-[#E5D9C6] dark:hover:bg-[#302922] text-[#2C2218] dark:text-[#F4EFE6]"
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
                        <span>{t("aiLocationModal.applyToAdjacentToggle")}</span>
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    data-testid="ai-apply-frame-btn"
                    disabled={!canApply}
                    onClick={() => {
                      const gps = buildFinalGpsOverride();
                      if (gps) onApplyToFrame(targetFrame.path, gps);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-sm disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{t("aiLocationModal.applyToThisFrame")}</span>
                  </button>
                </div>
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
};
