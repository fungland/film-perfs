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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(name.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#B89F82] dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#B89F82]/80 dark:border-zinc-800 bg-[#FAF7F2]/90 dark:bg-zinc-900 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#2C2218] dark:text-zinc-100">
            <BookmarkPlus className="w-4 h-4 text-[#8C5A1E] dark:text-amber-400" />
            {t("presetModal.title")}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("presetModal.closeAria")}
            className="p-1 rounded-md text-[#7A634A] hover:text-[#2C2218] dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#5C4936] dark:text-zinc-300 mb-1">
              {t("presetModal.nameLabel")}
            </label>
            <input
              type="text"
              autoFocus
              placeholder={t("presetModal.namePlaceholder")}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-xs bg-[#FAF7F2] dark:bg-zinc-800 border border-[#B89F82]/80 dark:border-zinc-700 text-[#2C2218] dark:text-zinc-100 outline-none focus:border-amber-500"
            />
          </div>

          <p className="text-[0.6875rem] text-[#6E563D] dark:text-zinc-400">
            {t("presetModal.descPrefix")}{" "}
            <strong className="text-[#2C2218] dark:text-zinc-200">
              {t("presetModal.descCount", { count: activeFieldCount })}
            </strong>{" "}
            {t("presetModal.descSuffix")}
          </p>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#5C4936] dark:text-zinc-300 hover:bg-[#F5F0E8] dark:hover:bg-zinc-800"
            >
              {t("presetModal.cancel")}
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white disabled:opacity-40"
            >
              {t("presetModal.save")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
