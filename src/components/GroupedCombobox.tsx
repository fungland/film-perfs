import React, { useEffect, useMemo, useRef, useState } from "react";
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
  allowClear?: boolean;
  showCatalogStatus?: boolean;
  isInCatalog?: boolean;
  onSaveToCatalog?: () => void;
  onInputChange: (rawValue: string) => void;
  onSelectOption: (option: ComboboxOption<TMeta>) => void;
}

export function GroupedCombobox<TMeta = unknown>({
  ariaLabel,
  placeholder,
  value,
  groups,
  testId,
  containerClassName = "flex-1 min-w-0",
  dropdownClassName = "left-0 right-0",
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

  const containerRef = useRef<HTMLDivElement | null>(null);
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

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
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
    <div ref={containerRef} className={`relative ${containerClassName}`}>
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
              ? "bg-white dark:bg-zinc-900 border-amber-500/60 dark:border-amber-500/50 text-zinc-900 dark:text-zinc-100"
              : "bg-zinc-50/90 dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 dark:placeholder-zinc-500 focus:border-amber-500/60"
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
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 transition"
            >
              <Plus className="w-2.5 h-2.5" />
              {t("combobox.saveToCatalog")}
            </button>
          )}

          {showInCatalogCheck && (
            <span
              data-testid={testId ? `${testId}-in-catalog-badge` : undefined}
              title={t("combobox.inCatalogTooltip")}
              className="p-0.5 text-emerald-500"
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
              className="p-0.5 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition"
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
            className="p-0.5 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                isOpen ? "rotate-180 text-amber-500" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div
          role="listbox"
          className={`absolute ${dropdownClassName} z-40 mt-1 max-h-60 overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl py-1`}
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
              className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50/90 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 border-b border-amber-200/70 dark:border-amber-800/60 transition"
            >
              <span className="inline-flex items-center gap-1 truncate">
                <Plus className="w-3.5 h-3.5 shrink-0" />
                {t("combobox.saveRowLabel", { value: value.trim() })}
              </span>
              <span className="text-[10px] font-mono opacity-75 shrink-0">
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
              className="w-full text-left px-3 py-2 text-xs text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              {t("combobox.keepCustomText")}{" "}
              <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                &ldquo;{value.trim() || t("combobox.customFallback")}&rdquo;
              </strong>{" "}
              <span className="text-[10px] text-zinc-400">
                {t("combobox.pressEnter")}
              </span>
            </button>
          ) : (
            filteredGroups.map((grp, grpIdx) => (
              <div key={`${grp.label || "flat"}-${grpIdx}`}>
                {grp.label && (
                  <div
                    data-pinned={grp.pinned ? "true" : undefined}
                    className={`sticky top-0 z-10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider backdrop-blur border-y first:border-t-0 flex items-center justify-between gap-1.5 ${
                      grp.pinned
                        ? "bg-amber-50/95 dark:bg-amber-950/85 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/70"
                        : "bg-zinc-100/95 dark:bg-zinc-800/95 text-zinc-500 dark:text-zinc-400 border-zinc-200/60 dark:border-zinc-700/60"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 truncate">
                      {grp.pinned && (
                        <Pin className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                      )}
                      <span className="truncate">{grp.label}</span>
                    </span>
                    {grp.pinned && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase tracking-normal bg-amber-500/15 text-amber-700 dark:text-amber-300 shrink-0">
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
                          ? "bg-amber-100/90 dark:bg-amber-950/70 text-zinc-900 dark:text-zinc-100"
                          : isSelected
                          ? "bg-amber-50/70 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200 font-medium"
                          : "text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {opt.badge && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 shrink-0">
                          {opt.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
