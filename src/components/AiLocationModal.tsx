import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  Compass,
  EyeOff,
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
  formatGpsCoordinates,
  formatHeadingCardinal,
  type ImageItem,
  type RedactedPreview,
} from "../types/exif";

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
  redactFaces: boolean;
  onClose: () => void;
  onOpenAiSettings: () => void;
  onApplyToFrame: (framePath: string, result: AiLocationResult) => void;
  onApplyToSelectedFrames: (result: AiLocationResult) => void;
  onApplyToAdjacentFrames: (anchorPath: string, result: AiLocationResult) => void;
}

function extractProviderDetailSuffix(msg: string): string {
  const m = /\((HTTP\s+\d+[^)]*)\)\s*$/i.exec(msg.trim());
  return m ? ` (${m[1]})` : "";
}

function formatAiErrorCode(rawError: string, t: (k: string, opts?: Record<string, unknown>) => string): string {
  const msg = String(rawError || "");
  const suffix = extractProviderDetailSuffix(msg);
  if (msg.includes("AI_KEY_MISSING")) return t("aiLocationModal.errors.keyMissing");
  if (msg.includes("AI_KEY_INVALID")) return `${t("aiLocationModal.errors.keyInvalid")}${suffix}`;
  if (msg.includes("AI_MODEL_UNAVAILABLE")) return `${t("aiLocationModal.errors.modelUnavailable")}${suffix}`;
  if (msg.includes("AI_INVALID_CONFIG")) return t("aiLocationModal.errors.invalidConfig");
  if (msg.includes("AI_RATE_LIMITED")) return `${t("aiLocationModal.errors.rateLimited")}${suffix}`;
  if (msg.includes("AI_TIMEOUT")) return t("aiLocationModal.errors.timeout");
  if (msg.includes("AI_PARSE_ERROR")) return t("aiLocationModal.errors.parseFailed");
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
  redactFaces,
  onClose,
  onOpenAiSettings,
  onApplyToFrame,
  onApplyToSelectedFrames,
  onApplyToAdjacentFrames,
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

  useEffect(() => {
    if (!isOpen || !targetFrame) return;

    let cancelled = false;
    setStep("confirm");
    setResult(null);
    setErrorText(null);
    setIsKeyMissingError(false);
    setPreview(null);
    setIsPreparing(true);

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
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isLookingUp, onClose]);

  if (!isOpen || !targetFrame) return null;

  const targetIdx = targetRollFrames.findIndex((f) => f.path === targetFrame.path);
  const adjacentCount =
    targetIdx >= 0
      ? targetRollFrames.filter((_, idx) => Math.abs(idx - targetIdx) <= 2).length
      : 1;
  const hasMultiSelection = selectedFrameIds.length > 1;

  const providerName =
    provider === "openai"
      ? "OpenAI"
      : provider === "openrouter"
        ? "OpenRouter"
        : provider === "vertex_api_key"
          ? t("settings.ai.modeVertexApiKey")
          : provider === "vertex_project"
            ? `${t("settings.ai.modeVertexProject")} (${vertexLocation.trim() || "global"})`
            : provider === "custom"
              ? t("settings.ai.providerCustom")
              : "Google Gemini";
  const resolvedModel =
    model.trim() ||
    (provider === "openai"
      ? "gpt-4o-mini"
      : provider === "openrouter"
        ? "google/gemini-2.5-flash"
        : provider === "gemini" ||
            provider === "vertex_api_key" ||
            provider === "vertex_project"
          ? "gemini-2.5-flash"
          : "");
  const providerDisplayName = resolvedModel
    ? `${providerName} · ${resolvedModel}`
    : providerName;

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
        includeOcrHints && preview.ocrHints.length > 0 ? preview.ocrHints : undefined,
        baseUrl,
        vertexProjectId,
        vertexLocation
      );
      setResult(res);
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

  const confidenceBadgeClass =
    result?.confidence === "high"
      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
      : result?.confidence === "medium"
        ? "bg-amber-500/15 text-[#8C5A1E] dark:text-amber-300"
        : "bg-zinc-500/15 text-[#6E563D] dark:text-[#A89C8E]";

  return (
    <div
      data-testid="ai-location-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isLookingUp) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-xl rounded-2xl border border-[#8B7355]/25 dark:border-white/[0.09] bg-white dark:bg-[#161310] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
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
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 text-xs">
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
                  {/* Metadata stripped & dimensions summary */}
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

                  {/* Face redaction status banner */}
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

                  {/* Optional Local OCR Text Hints */}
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

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-lg bg-white dark:bg-[#161310] px-2.5 py-2 border border-[#8B7355]/15 dark:border-[#2C2621]">
                    <div className="text-[0.625rem] uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                      {t("aiLocationModal.coordinatesLabel")}
                    </div>
                    <div className="font-mono text-[0.6875rem] font-semibold text-[#2C2218] dark:text-[#F4EFE6] mt-0.5 tabular-nums">
                      {formatGpsCoordinates(result.latitude, result.longitude)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white dark:bg-[#161310] px-2.5 py-2 border border-[#8B7355]/15 dark:border-[#2C2621]">
                    <div className="text-[0.625rem] uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                      {t("aiLocationModal.headingLabel")}
                    </div>
                    <div className="inline-flex items-center gap-1 font-mono text-[0.6875rem] font-semibold text-[#2C2218] dark:text-[#F4EFE6] mt-0.5 tabular-nums">
                      <Compass className="w-3 h-3 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
                      <span>
                        {result.headingDeg != null
                          ? formatHeadingCardinal(result.headingDeg)
                          : t("aiLocationModal.headingNotInferred")}
                      </span>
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

              <p className="text-[0.6875rem] text-[#8B7355] dark:text-[#8E8173]">
                {t("aiLocationModal.applyNotice")}
              </p>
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
                      onClick={() => onApplyToSelectedFrames(result)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#EFE8DC] dark:bg-[#25201B] hover:bg-[#E5D9C6] dark:hover:bg-[#302922] text-[#2C2218] dark:text-[#F4EFE6] transition-colors"
                    >
                      <Check className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
                      <span>
                        {t("aiLocationModal.applyToSelected", {
                          count: selectedFrameIds.length,
                        })}
                      </span>
                    </button>
                  ) : (
                    adjacentCount > 1 && (
                      <button
                        type="button"
                        data-testid="ai-apply-adjacent-btn"
                        onClick={() =>
                          onApplyToAdjacentFrames(targetFrame.path, result)
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#EFE8DC] dark:bg-[#25201B] hover:bg-[#E5D9C6] dark:hover:bg-[#302922] text-[#2C2218] dark:text-[#F4EFE6] transition-colors"
                      >
                        <Check className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
                        <span>
                          {t("aiLocationModal.applyToAdjacent", {
                            count: adjacentCount,
                          })}
                        </span>
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    data-testid="ai-apply-frame-btn"
                    onClick={() => onApplyToFrame(targetFrame.path, result)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-sm transition-colors"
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
