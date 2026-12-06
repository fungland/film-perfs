import { isTauri } from "@tauri-apps/api/core";
import { locale as getTauriOsLocale } from "@tauri-apps/plugin-os";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import zhHK from "./locales/zh-HK.json";
import zhTW from "./locales/zh-TW.json";
import ja from "./locales/ja.json";

export const USER_LOCALE_STORAGE_KEY = "perfs_user_locale";

export type SupportedLanguage = "en" | "zh-HK" | "zh-TW" | "ja";
export type LocalePreference = "auto" | SupportedLanguage;

export const SUPPORTED_LANGUAGES: ReadonlyArray<{
  code: SupportedLanguage;
  label: string;
}> = [
  { code: "en", label: "English" },
  { code: "zh-HK", label: "繁體中文（香港）" },
  { code: "zh-TW", label: "繁體中文（台灣）" },
  { code: "ja", label: "日本語" },
];

export function isSupportedLanguage(val: string | null | undefined): val is SupportedLanguage {
  return val === "en" || val === "zh-HK" || val === "zh-TW" || val === "ja";
}

/**
 * Maps raw OS / browser locale identifiers strictly according to regional rules:
 * - zh-HK, zh-MO, zh-Hant-HK, zh-Hant-MO -> "zh-HK"
 * - zh-TW, zh-Hant, zh-Hant-TW (and other zh-Hant-*) -> "zh-TW"
 * - ja, ja-JP, ja-* -> "ja"
 * - en, en-* -> "en"
 * - Any other unsupported language (fr, de, ko, es, zh-CN, zh-Hans, etc.) -> "en"
 */
export function mapRawLocaleToSupported(
  raw: string | undefined | null
): SupportedLanguage {
  if (!raw) return "en";
  const normalized = raw.trim().replace(/_/g, "-").toLowerCase();
  if (!normalized) return "en";

  if (
    normalized === "zh-hk" ||
    normalized === "zh-mo" ||
    normalized.startsWith("zh-hant-hk") ||
    normalized.startsWith("zh-hant-mo")
  ) {
    return "zh-HK";
  }

  if (
    normalized === "zh-tw" ||
    normalized === "zh-hant" ||
    normalized.startsWith("zh-hant-tw") ||
    normalized.startsWith("zh-hant") ||
    normalized.startsWith("zh-tw")
  ) {
    return "zh-TW";
  }

  if (normalized === "ja" || normalized.startsWith("ja-")) {
    return "ja";
  }

  if (normalized === "en" || normalized.startsWith("en-")) {
    return "en";
  }

  // Strictly fallback any unsupported locale (e.g. fr, de, ko, es, zh-CN, zh-Hans) to English
  return "en";
}

function detectNavigatorLocaleSync(): SupportedLanguage {
  if (typeof navigator === "undefined") return "en";
  const primary =
    navigator.languages && navigator.languages.length > 0
      ? navigator.languages[0]
      : navigator.language;
  return mapRawLocaleToSupported(primary);
}

export async function detectSystemLocale(): Promise<SupportedLanguage> {
  if (isTauri()) {
    try {
      const osLoc = await getTauriOsLocale();
      if (osLoc && osLoc.trim()) {
        return mapRawLocaleToSupported(osLoc);
      }
    } catch {
      // Fallback to navigator.languages / navigator.language
    }
  }
  return detectNavigatorLocaleSync();
}

export function getStoredLocalePreference(): LocalePreference {
  try {
    const stored = localStorage.getItem(USER_LOCALE_STORAGE_KEY);
    if (isSupportedLanguage(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage read errors
  }
  return "auto";
}

function syncDocumentLangAttribute(lang: SupportedLanguage): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = lang;
  }
}

let currentPreference: LocalePreference = getStoredLocalePreference();
const preferenceListeners = new Set<(pref: LocalePreference) => void>();

export function getCurrentLocalePreference(): LocalePreference {
  return currentPreference;
}

export function subscribeLocalePreference(
  listener: (pref: LocalePreference) => void
): () => void {
  preferenceListeners.add(listener);
  return () => {
    preferenceListeners.delete(listener);
  };
}

function notifyPreferenceListeners(): void {
  for (const fn of preferenceListeners) {
    fn(currentPreference);
  }
}

export async function setLocalePreference(
  pref: LocalePreference
): Promise<SupportedLanguage> {
  currentPreference = pref;
  try {
    if (pref === "auto") {
      localStorage.removeItem(USER_LOCALE_STORAGE_KEY);
    } else {
      localStorage.setItem(USER_LOCALE_STORAGE_KEY, pref);
    }
  } catch {
    // Ignore storage write errors
  }

  const resolved: SupportedLanguage =
    pref === "auto" ? await detectSystemLocale() : pref;

  await i18n.changeLanguage(resolved);
  syncDocumentLangAttribute(resolved);
  notifyPreferenceListeners();
  return resolved;
}

const initialLanguage: SupportedLanguage =
  currentPreference === "auto"
    ? detectNavigatorLocaleSync()
    : currentPreference;

syncDocumentLangAttribute(initialLanguage);

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    "zh-HK": { translation: zhHK },
    "zh-TW": { translation: zhTW },
    ja: { translation: ja },
  },
  lng: initialLanguage,
  fallbackLng: "en",
  supportedLngs: ["en", "zh-HK", "zh-TW", "ja"],
  load: "currentOnly",
  interpolation: {
    escapeValue: false,
  },
});

i18n.on("languageChanged", (lng) => {
  const safe: SupportedLanguage = isSupportedLanguage(lng) ? lng : "en";
  syncDocumentLangAttribute(safe);
});

// When no manual override is saved in localStorage ("auto"), query Tauri's native OS locale on startup
if (currentPreference === "auto" && isTauri()) {
  void detectSystemLocale().then((osResolved) => {
    if (currentPreference === "auto" && i18n.language !== osResolved) {
      void i18n.changeLanguage(osResolved);
      syncDocumentLangAttribute(osResolved);
    }
  });
}

export default i18n;
