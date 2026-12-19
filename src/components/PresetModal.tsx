import React, { useEffect, useState } from "react";
import { BookmarkPlus, X } from "lucide-react";
import { useTranslation } from "react-i18next";

interface PresetModalProps {
  isOpen: boolean;
  initialName?: string;
  activeFieldCount: number;
  onClose: () => void;
  onSave: (name: string) => void;
}

export const PresetModal: React.FC<PresetModalProps> = ({
  isOpen,
  initialName = "",
  activeFieldCount,
  onClose,
  onSave,
}) => {
  const { t } = useTranslation();
  const [name, setName] = useState(initialName);

  useEffect(() => {
    if (isOpen) {
      setName(initialName);
    }
  }, [isOpen, initialName]);

  if (!isOpen) return null;

  const placeholderText = t("presetModal.namePlaceholder");
  const effectiveName = name.trim() || placeholderText.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveName) return;
    onSave(effectiveName);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#8B7355]/25 dark:border-white/[0.09] bg-white dark:bg-[#161310] shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#120F0D] flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#2C2218] dark:text-[#F4EFE6]">
            <BookmarkPlus className="w-4 h-4 text-[#8C5A1E] dark:text-amber-400" />
            {t("presetModal.title")}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("presetModal.closeAria")}
            className="p-1 rounded-md text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#6E563D] dark:text-[#A89C8E] mb-1">
              {t("presetModal.nameLabel")}
            </label>
            <input
              type="text"
              autoFocus
              placeholder={placeholderText}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-xs bg-[#FAF7F2] dark:bg-[#1D1915] border border-[#8B7355]/20 dark:border-[#2C2621] text-[#2C2218] dark:text-[#F4EFE6] outline-none focus:border-amber-500/65 transition-colors"
            />
          </div>

          <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E]">
            {t("presetModal.descPrefix")}{" "}
            <strong className="text-[#2C2218] dark:text-[#F4EFE6]">
              {t("presetModal.descCount", { count: activeFieldCount })}
            </strong>{" "}
            {t("presetModal.descSuffix")}
          </p>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#6E563D] dark:text-[#A89C8E] hover:bg-[#EFE8DC] dark:hover:bg-[#1D1915] transition-colors"
            >
              {t("presetModal.cancel")}
            </button>
            <button
              type="submit"
              disabled={effectiveName.length === 0}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 transition-colors disabled:opacity-40"
            >
              {t("presetModal.save")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
