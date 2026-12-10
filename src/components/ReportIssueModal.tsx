import React, { useEffect, useMemo, useState } from "react";
import {
  Bug,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Film,
  Lightbulb,
  ShieldCheck,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { getCurrentLocalePreference } from "../i18n";
import { getDiagnosticInfoCommand } from "../services/tauriBridge";
import {
  type DiagnosticInfo,
  type ReportIssueCategory,
  sanitizeDiagnosticText,
  type ThemeMode,
} from "../types/exif";
import { PerfsLogo } from "./PerfsLogo";

const GITHUB_NEW_ISSUE_URL = "https://github.com/fungland/film-perfs/issues/new";

interface ReportIssueModalProps {
  isOpen: boolean;
  initialError?: string | null;
  themeMode: ThemeMode;
  onClose: () => void;
  onOpenExternalUrl: (url: string) => void;
}

const CATEGORY_META: Record<
  ReportIssueCategory,
  { prefix: string; githubLabel: string }
> = {
  bug: { prefix: "[Bug]", githubLabel: "bug" },
  missing_gear: { prefix: "[Catalog]", githubLabel: "catalog" },
  suggestion: { prefix: "[Suggestion]", githubLabel: "enhancement" },
};

export function buildGitHubIssuePayload(params: {
  category: ReportIssueCategory;
  summary: string;
  description: string;
  diagnosticsMarkdown: string;
}): { title: string; fullMarkdownBody: string; githubUrl: string } {
  const { category, summary, description, diagnosticsMarkdown } = params;
  const meta = CATEGORY_META[category];
  const cleanSummary = sanitizeDiagnosticText(summary) || meta.prefix;
  const title = cleanSummary.startsWith("[")
    ? cleanSummary
    : `${meta.prefix} ${cleanSummary}`;

  const cleanDesc = sanitizeDiagnosticText(description);
  const bodySections: string[] = [];
  if (cleanDesc) {
    bodySections.push(cleanDesc);
  } else {
    bodySections.push("_Please add any extra details here._");
  }
  bodySections.push("---\n\n" + diagnosticsMarkdown);

  const fullMarkdownBody = bodySections.join("\n\n");
  const query = new URLSearchParams({
    title,
    labels: meta.githubLabel,
    body: fullMarkdownBody,
  });

  return {
    title,
    fullMarkdownBody,
    githubUrl: `${GITHUB_NEW_ISSUE_URL}?${query.toString()}`,
  };
}

export const ReportIssueModal: React.FC<ReportIssueModalProps> = ({
  isOpen,
  initialError = null,
  themeMode,
  onClose,
  onOpenExternalUrl,
}) => {
  const { t, i18n } = useTranslation();

  const [category, setCategory] = useState<ReportIssueCategory>("bug");
  const [summary, setSummary] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [diagExpanded, setDiagExpanded] = useState<boolean>(false);
  const [diagnostics, setDiagnostics] = useState<DiagnosticInfo | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    setCopied(false);
    if (initialError && initialError.trim()) {
      setCategory("bug");
      setDiagExpanded(true);
    }
    let cancelled = false;
    getDiagnosticInfoCommand(initialError)
      .then((info) => {
        if (!cancelled) setDiagnostics(info);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, initialError]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const diagnosticsMarkdown = useMemo(() => {
    const fallbackVer =
      typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "1.0.0";
    const fallbackBuild =
      typeof __APP_BUILD_NUMBER__ !== "undefined" ? __APP_BUILD_NUMBER__ : "1";

    const ver = diagnostics?.appVersion ?? fallbackVer;
    const build = diagnostics?.buildNumber ?? fallbackBuild;
    const osPlat = diagnostics?.osPlatform ?? "macos";
    const osVer = diagnostics?.osVersion ?? "unknown";
    const arch = diagnostics?.cpuArch ?? "unknown";
    const localePref = getCurrentLocalePreference();
    const resolvedLang = i18n.resolvedLanguage || i18n.language || "en";

    const lines: string[] = [
      "### System Diagnostics",
      `- **App Version:** Perfs v${ver} (Build ${build})`,
      `- **OS / Arch:** ${osPlat} ${osVer} (${arch})`,
      `- **UI Locale & Theme:** ${resolvedLang} (pref: ${localePref}) · ${themeMode}`,
    ];

    if (diagnostics?.catalogStats) {
      const s = diagnostics.catalogStats;
      lines.push(
        `- **Catalog Counts:** Bundled (${s.bundledCameras} cam / ${s.bundledLenses} lens / ${s.bundledFilms} film) · Synced (+${s.syncedCameras} / +${s.syncedLenses} / +${s.syncedFilms}) · Custom (${s.customCameras} / ${s.customLenses} / ${s.customFilms})`
      );
    }

    const cleanErr =
      diagnostics?.sanitizedError ??
      (initialError ? sanitizeDiagnosticText(initialError) : "");
    if (cleanErr) {
      lines.push(`- **Recent Error (Sanitized):** \`${cleanErr}\``);
    }

    return lines.join("\n");
  }, [diagnostics, i18n.language, i18n.resolvedLanguage, initialError, themeMode]);

  const payload = useMemo(
    () =>
      buildGitHubIssuePayload({
        category,
        summary,
        description,
        diagnosticsMarkdown,
      }),
    [category, summary, description, diagnosticsMarkdown]
  );

  if (!isOpen) return null;

  const summaryPlaceholder =
    category === "missing_gear"
      ? t("reportModal.summaryPlaceholderGear")
      : category === "suggestion"
      ? t("reportModal.summaryPlaceholderSuggestion")
      : t("reportModal.summaryPlaceholderBug");

  const descriptionPlaceholder =
    category === "missing_gear"
      ? t("reportModal.descriptionPlaceholderGear")
      : category === "suggestion"
      ? t("reportModal.descriptionPlaceholderSuggestion")
      : t("reportModal.descriptionPlaceholderBug");

  const handleCopyReport = async () => {
    const fullClip = `# ${payload.title}\n\n${payload.fullMarkdownBody}`;
    try {
      await navigator.clipboard.writeText(fullClip);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = fullClip;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleContinueOnGitHub = () => {
    onOpenExternalUrl(payload.githubUrl);
  };

  const categories: Array<{
    id: ReportIssueCategory;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: "bug", label: t("reportModal.typeBug"), icon: Bug },
    {
      id: "missing_gear",
      label: t("reportModal.typeMissingGear"),
      icon: Film,
    },
    {
      id: "suggestion",
      label: t("reportModal.typeSuggestion"),
      icon: Lightbulb,
    },
  ];

  return (
    <div
      data-testid="report-issue-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#B89F82] dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="shrink-0 min-h-[2.6rem] py-1.5 px-4 border-b border-[#B89F82] dark:border-zinc-800/90 bg-[#FAF7F2]/95 dark:bg-zinc-900/70 flex items-center justify-between">
          <div className="flex items-center gap-2 select-none">
            <PerfsLogo size="sm" className="shadow-sm" />
            <h2 className="text-xs font-semibold tracking-tight text-[#2C2218] dark:text-zinc-100">
              {t("reportModal.title")}
            </h2>
          </div>
          <button
            type="button"
            data-testid="close-report-modal-btn"
            onClick={onClose}
            aria-label={t("reportModal.closeAria")}
            title={t("reportModal.closeAria")}
            className="p-1 rounded-lg text-[#7A634A] hover:text-[#2C2218] dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-[#ECE4D6] dark:hover:bg-zinc-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 text-xs">
          {/* Issue Type Pill Selector */}
          <div className="space-y-1.5">
            <label className="block text-[0.6875rem] font-semibold uppercase tracking-wider text-[#7A634A] dark:text-zinc-500">
              {t("reportModal.typeLabel")}
            </label>
            <div
              role="radiogroup"
              aria-label={t("reportModal.typeLabel")}
              className="flex flex-wrap items-center gap-1.5"
            >
              {categories.map((cat) => {
                const Icon = cat.icon;
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`report-type-${cat.id}`}
                    onClick={() => setCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                      active
                        ? "bg-amber-500/15 border-amber-500/60 text-amber-800 dark:text-amber-300"
                        : "bg-[#FAF7F2] dark:bg-zinc-900 border-[#B89F82]/80 dark:border-zinc-800 text-[#5C4936] dark:text-zinc-400 hover:border-[#B89F82] dark:hover:border-zinc-700"
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? "text-[#8C5A1E] dark:text-amber-500" : "text-[#8B7355] dark:text-zinc-400"
                      }`}
                    />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Summary Input */}
          <div className="space-y-1.5">
            <label className="block text-[0.6875rem] font-semibold uppercase tracking-wider text-[#7A634A] dark:text-zinc-500">
              {t("reportModal.summaryLabel")}
            </label>
            <input
              type="text"
              autoFocus
              data-testid="report-summary-input"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={summaryPlaceholder}
              className="w-full px-3 py-2 rounded-xl text-xs bg-[#FAF7F2] dark:bg-zinc-900 border border-[#B89F82]/80 dark:border-zinc-800 text-[#2C2218] dark:text-zinc-100 placeholder-[#9C856B] dark:placeholder-zinc-500 outline-none focus:border-amber-500/70 transition"
            />
          </div>

          {/* Description Textarea */}
          <div className="space-y-1.5">
            <label className="block text-[0.6875rem] font-semibold uppercase tracking-wider text-[#7A634A] dark:text-zinc-500">
              {t("reportModal.descriptionLabel")}
            </label>
            <textarea
              rows={4}
              data-testid="report-description-textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={descriptionPlaceholder}
              className="w-full px-3 py-2 rounded-xl text-xs bg-[#FAF7F2] dark:bg-zinc-900 border border-[#B89F82]/80 dark:border-zinc-800 text-[#2C2218] dark:text-zinc-100 placeholder-[#9C856B] dark:placeholder-zinc-500 outline-none focus:border-amber-500/70 resize-y transition"
            />
          </div>

          {/* Collapsible System Diagnostics Preview */}
          <div className="rounded-xl border border-[#B89F82]/80 dark:border-zinc-800 bg-[#FAF7F2]/80 dark:bg-zinc-900/50 overflow-hidden">
            <button
              type="button"
              data-testid="toggle-diagnostics-preview-btn"
              onClick={() => setDiagExpanded((v) => !v)}
              className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#F5F0E8] dark:hover:bg-zinc-800/60 transition"
            >
              <span className="inline-flex items-center gap-1.5 text-[0.6875rem] font-semibold text-[#5C4936] dark:text-zinc-300">
                {diagExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-[#8B7355] dark:text-zinc-400" />
                )}
                {t("reportModal.diagnosticsToggle")}
              </span>

              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.625rem] font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                <ShieldCheck className="w-3 h-3 shrink-0" />
                {t("reportModal.privacyBadge")}
              </span>
            </button>

            {diagExpanded && (
              <pre
                data-testid="diagnostics-markdown-preview"
                className="px-3 py-2.5 border-t border-[#B89F82]/60 dark:border-zinc-800 text-[0.6875rem] font-mono text-[#5C4936] dark:text-zinc-400 bg-white/90 dark:bg-zinc-950/70 whitespace-pre-wrap break-words leading-relaxed"
              >
                {diagnosticsMarkdown}
              </pre>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 px-4 py-3 border-t border-[#B89F82] dark:border-zinc-800/90 bg-[#FAF7F2]/95 dark:bg-zinc-900/70 flex items-center justify-between gap-2.5">
          <button
            type="button"
            data-testid="copy-report-btn"
            onClick={() => void handleCopyReport()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border border-[#B89F82] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[#2C2218] dark:text-zinc-100 hover:border-amber-600 dark:hover:border-amber-500/60 transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">
                  {t("reportModal.copied")}
                </span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#7A634A] dark:text-zinc-400" />
                <span>{t("reportModal.copyReport")}</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="continue-on-github-btn"
            onClick={handleContinueOnGitHub}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition ml-auto"
          >
            <span>{t("reportModal.continueOnGithub")}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
