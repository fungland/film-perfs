import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Pin, Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";

export interface ComboboxOption<TMeta = unknown> {
  id: string;
  label: string;
  value: string;
  badge?: string;
  searchKeywords?: string;
  meta?: TMeta;
}

export interface ComboboxGroup<TMeta = unknown> {
  label: string;
  pinned?: boolean;
  options: ComboboxOption<TMeta>[];
}

interface GroupedComboboxProps<TMeta = unknown> {
  ariaLabel: string;
  placeholder: string;
  value: string;
  groups: ComboboxGroup<TMeta>[];
  testId?: string;
  containerClassName?: string;
  dropdownClassName?: string;
  dropdownAlign?: "left" | "right";
  dropdownWidthPx?: number;
  allowClear?: boolean;
  showCatalogStatus?: boolean;
  isInCatalog?: boolean;
  onSaveToCatalog?: () => void;
  onInputChange: (rawValue: string) => void;
  onSelectOption: (option: ComboboxOption<TMeta>) => void;
}

interface FloatingListboxStyle {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

export function GroupedCombobox<TMeta = unknown>({
  ariaLabel,
  placeholder,
  value,
  groups,
  testId,
  containerClassName = "flex-1 min-w-0",
  dropdownClassName = "",
  dropdownAlign = "left",
  dropdownWidthPx,
  allowClear = false,
  showCatalogStatus = true,
  isInCatalog = false,
  onSaveToCatalog,
  onInputChange,
  onSelectOption,
}: GroupedComboboxProps<TMeta>): React.ReactElement {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [filterText, setFilterText] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [floatingStyle, setFloatingStyle] =
    useState<FloatingListboxStyle | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const listboxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const hasValue = value.trim().length > 0;
  const showSaveButton = Boolean(
    showCatalogStatus && hasValue && !isInCatalog && onSaveToCatalog
  );
  const showInCatalogCheck = Boolean(
    showCatalogStatus && hasValue && isInCatalog
  );
  const showClearButton = Boolean(allowClear && hasValue);

  const updateFloatingPosition = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rootFontSize =
      parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const scale = rootFontSize / 16;
    const margin = Math.round(12 * scale);

    const scaledDropdownWidth = dropdownWidthPx
      ? dropdownWidthPx * scale
      : rect.width;
    const targetWidth = Math.min(
      Math.max(scaledDropdownWidth, rect.width),
      Math.min(360 * scale, vw - margin * 2)
    );

    let left =
      dropdownAlign === "right" ? rect.right - targetWidth : rect.left;
    if (left + targetWidth > vw - margin) {
      left = vw - targetWidth - margin;
    }
    if (left < margin) {
      left = margin;
    }

    const spaceBelow = vh - rect.bottom - margin - 4;
    const spaceAbove = rect.top - margin - 4;
    const preferredMaxH = Math.round(256 * scale);
    const minListH = Math.round(140 * scale);

    if (spaceBelow < Math.round(180 * scale) && spaceAbove > spaceBelow) {
      setFloatingStyle({
        bottom: vh - rect.top + 4,
        left,
        width: targetWidth,
        maxHeight: Math.max(minListH, Math.min(preferredMaxH, spaceAbove)),
      });
    } else {
      setFloatingStyle({
        top: rect.bottom + 4,
        left,
        width: targetWidth,
        maxHeight: Math.max(minListH, Math.min(preferredMaxH, spaceBelow)),
      });
    }
  }, [dropdownAlign, dropdownWidthPx]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updateFloatingPosition();

    const handleScrollOrResize = (e: Event) => {
      if (listboxRef.current && e.target === listboxRef.current) {
        return;
      }
      updateFloatingPosition();
    };

    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);
    return () => {
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
    };
  }, [isOpen, updateFloatingPosition]);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const insideTrigger = containerRef.current?.contains(target) ?? false;
      const insideListbox = listboxRef.current?.contains(target) ?? false;
      if (!insideTrigger && !insideListbox) {
        setIsOpen(false);
        setFilterText("");
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isOpen]);

  const filteredGroups = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return groups;
    const tokens = q.split(/\s+/).filter(Boolean);

    const out: ComboboxGroup<TMeta>[] = [];
    for (const grp of groups) {
      const grpLower = grp.label.toLowerCase();
      const matched = grp.options.filter((opt) => {
        const haystack = `${grpLower} ${opt.label.toLowerCase()} ${(
          opt.badge ?? ""
        ).toLowerCase()} ${(opt.searchKeywords ?? "").toLowerCase()}`;
        return tokens.every((tok) => haystack.includes(tok));
      });
      if (matched.length > 0) {
        out.push({
          label: grp.label,
          pinned: grp.pinned,
          options: matched,
        });
      }
    }
    return out;
  }, [groups, filterText]);

  const flatOptions = useMemo(() => {
    const list: ComboboxOption<TMeta>[] = [];
    for (const grp of filteredGroups) {
      for (const opt of grp.options) {
        list.push(opt);
      }
    }
    return list;
  }, [filteredGroups]);

  useEffect(() => {
    if (highlightedIndex >= 0 && itemRefs.current[highlightedIndex]) {
      itemRefs.current[highlightedIndex]?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [highlightedIndex]);

  const commitOption = (opt: ComboboxOption<TMeta>) => {
    onSelectOption(opt);
    setIsOpen(false);
    setFilterText("");
    setHighlightedIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setFilterText("");
        setHighlightedIndex(flatOptions.length > 0 ? 0 : -1);
        return;
      }
      if (flatOptions.length > 0) {
        setHighlightedIndex((prev) =>
          prev < flatOptions.length - 1 ? prev + 1 : 0
        );
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setFilterText("");
        setHighlightedIndex(
          flatOptions.length > 0 ? flatOptions.length - 1 : -1
        );
        return;
      }
      if (flatOptions.length > 0) {
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : flatOptions.length - 1
        );
      }
    } else if (e.key === "Enter") {
      if (isOpen) {
        e.preventDefault();
        if (highlightedIndex >= 0 && flatOptions[highlightedIndex]) {
          commitOption(flatOptions[highlightedIndex]);
        } else {
          const exactIdx = flatOptions.findIndex(
            (o) =>
              o.value.trim().toLowerCase() === value.trim().toLowerCase()
          );
          if (exactIdx >= 0) {
            commitOption(flatOptions[exactIdx]);
          } else {
            setIsOpen(false);
            setFilterText("");
            setHighlightedIndex(-1);
          }
        }
      }
    } else if (e.key === "Escape") {
      if (isOpen) {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
        setFilterText("");
        setHighlightedIndex(-1);
      }
    }
  };

  const paddingRightClass = showSaveButton
    ? "pr-16"
    : showClearButton || showInCatalogCheck
    ? "pr-11"
    : "pr-7";

  let runningFlatIdx = -1;

  return (
    <div
      ref={containerRef}
      className={`relative ${isOpen ? "z-50" : ""} ${containerClassName}`}
    >
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={isOpen}
          aria-autocomplete="list"
          data-testid={testId}
          value={value}
          placeholder={placeholder}
          onFocus={() => {
            setIsOpen(true);
            setFilterText("");
            setHighlightedIndex(-1);
          }}
          onChange={(e) => {
            const next = e.target.value;
            onInputChange(next);
            setFilterText(next);
            setIsOpen(true);
            setHighlightedIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          className={`w-full pl-2.5 ${paddingRightClass} py-1.5 rounded-lg text-xs border outline-none transition ${
            hasValue
              ? "bg-white dark:bg-zinc-900 border-amber-500/70 dark:border-amber-500/50 text-[#2C2218] dark:text-zinc-100"
              : "bg-[#FAF7F2] dark:bg-zinc-900/60 border-[#B89F82]/75 dark:border-zinc-800 text-[#2C2218] dark:text-zinc-200 placeholder-[#9C856B] dark:placeholder-zinc-500 focus:border-amber-500/70"
          }`}
        />

        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {showSaveButton && (
            <button
              type="button"
              data-testid={testId ? `${testId}-save-catalog-btn` : undefined}
              title={t("combobox.saveToCatalogTooltip", {
                value: value.trim(),
              })}
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onSaveToCatalog?.();
              }}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[0.625rem] font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 transition"
            >
              <Plus className="w-2.5 h-2.5" />
              {t("combobox.saveToCatalog")}
            </button>
          )}

          {showInCatalogCheck && (
            <span
              data-testid={testId ? `${testId}-in-catalog-badge` : undefined}
              title={t("combobox.inCatalogTooltip")}
              className="p-0.5 text-emerald-600 dark:text-emerald-500"
            >
              <Check className="w-3 h-3" />
            </span>
          )}

          {showClearButton && (
            <button
              type="button"
              tabIndex={-1}
              data-testid={testId ? `${testId}-clear-btn` : undefined}
              aria-label={t("combobox.clearValue", { label: ariaLabel })}
              title={t("combobox.clearValue", { label: ariaLabel })}
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onInputChange("");
                setFilterText("");
                setHighlightedIndex(-1);
              }}
              className="p-0.5 rounded text-[#7A634A] hover:text-[#2C2218] dark:text-zinc-400 dark:hover:text-zinc-200 transition"
            >
              <X className="w-3 h-3" />
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            aria-label={t("combobox.toggleSuggestions", { label: ariaLabel })}
            onClick={() => {
              if (isOpen) {
                setIsOpen(false);
                setHighlightedIndex(-1);
              } else {
                setFilterText("");
                setIsOpen(true);
                inputRef.current?.focus();
              }
            }}
            className="p-0.5 rounded text-[#7A634A] hover:text-[#2C2218] dark:text-zinc-400 dark:hover:text-zinc-200 transition"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                isOpen ? "rotate-180 text-amber-600 dark:text-amber-500" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {isOpen &&
        floatingStyle &&
        createPortal(
          <div
            ref={listboxRef}
            role="listbox"
            data-testid={testId ? `${testId}-listbox` : undefined}
            style={{
              top: floatingStyle.top,
              bottom: floatingStyle.bottom,
              left: floatingStyle.left,
              width: floatingStyle.width,
              maxHeight: floatingStyle.maxHeight,
            }}
            className={`fixed z-50 overflow-y-auto rounded-xl border border-[#B89F82] dark:border-zinc-700/90 ring-1 ring-black/5 dark:ring-white/10 bg-white dark:bg-zinc-900 shadow-2xl py-1 ${dropdownClassName}`}
          >
          {showSaveButton && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onSaveToCatalog?.();
                setIsOpen(false);
                setFilterText("");
              }}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50/90 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 border-b border-[#B89F82]/60 dark:border-amber-800/60 transition"
            >
              <span className="inline-flex items-center gap-1 truncate">
                <Plus className="w-3.5 h-3.5 shrink-0" />
                {t("combobox.saveRowLabel", { value: value.trim() })}
              </span>
              <span className="text-[0.625rem] font-mono opacity-75 shrink-0">
                {t("combobox.customCatalogBadge")}
              </span>
            </button>
          )}

          {filteredGroups.length === 0 ? (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                setIsOpen(false);
                setFilterText("");
              }}
              className="w-full text-left px-3 py-2 text-xs text-[#5C4936] dark:text-zinc-300 hover:bg-[#F5F0E8] dark:hover:bg-zinc-800"
            >
              {t("combobox.keepCustomText")}{" "}
              <strong className="font-semibold text-[#2C2218] dark:text-zinc-100">
                &ldquo;{value.trim() || t("combobox.customFallback")}&rdquo;
              </strong>{" "}
              <span className="text-[0.625rem] text-[#8B7355] dark:text-zinc-400">
                {t("combobox.pressEnter")}
              </span>
            </button>
          ) : (
            filteredGroups.map((grp, grpIdx) => (
              <div key={`${grp.label || "flat"}-${grpIdx}`}>
                {grp.label && (
                  <div
                    data-pinned={grp.pinned ? "true" : undefined}
                    className={`sticky top-0 z-10 px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-wider backdrop-blur border-y first:border-t-0 flex items-center justify-between gap-1.5 ${
                      grp.pinned
                        ? "bg-amber-50/95 dark:bg-amber-950/85 text-amber-800 dark:text-amber-300 border-[#B89F82]/70 dark:border-amber-800/70"
                        : "bg-[#F5F0E8]/95 dark:bg-zinc-800/95 text-[#6E4A22] dark:text-zinc-400 border-[#B89F82]/50 dark:border-zinc-700/60"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 truncate">
                      {grp.pinned && (
                        <Pin className="w-2.5 h-2.5 text-amber-600 dark:text-amber-500 shrink-0" />
                      )}
                      <span className="truncate">{grp.label}</span>
                    </span>
                    {grp.pinned && (
                      <span className="px-1.5 py-0.5 rounded text-[0.5625rem] font-mono uppercase tracking-normal bg-amber-500/15 text-amber-800 dark:text-amber-300 shrink-0">
                        {t("combobox.pinnedBrandBadge")}
                      </span>
                    )}
                  </div>
                )}
                {grp.options.map((opt) => {
                  runningFlatIdx += 1;
                  const idx = runningFlatIdx;
                  const isHighlighted = idx === highlightedIndex;
                  const isSelected =
                    value.trim().toLowerCase() ===
                    opt.value.trim().toLowerCase();

                  return (
                    <button
                      key={opt.id}
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        commitOption(opt);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs transition ${
                        isHighlighted
                          ? "bg-amber-100/90 dark:bg-amber-950/70 text-[#2C2218] dark:text-zinc-100"
                          : isSelected
                          ? "bg-amber-50/70 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200 font-medium"
                          : "text-[#2C2218] dark:text-zinc-200 hover:bg-[#F5F0E8] dark:hover:bg-zinc-800/70"
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {opt.badge && (
                        <span className="shrink-0 px-1.5 py-0.5 rounded text-[0.6875rem] leading-tight font-mono tabular-nums bg-[#F5F0E8] dark:bg-zinc-800 text-[#6E4A22] dark:text-zinc-400">
                          {opt.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              ))
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
