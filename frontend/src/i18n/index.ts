import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import ar from "./locales/ar.json";
import en from "./locales/en.json";
import fr from "./locales/fr.json";
export type Language = "fr" | "en" | "ar";

export const LANGUAGES: {
  code: Language;
  label: string;
  dir: "ltr" | "rtl";
}[] = [
  { code: "fr", label: "Français", dir: "ltr" },
  { code: "en", label: "English", dir: "ltr" },
  { code: "ar", label: "العربية", dir: "rtl" },
];

const STORAGE_KEY = "language";

function isLanguage(value: string | null): value is Language {
  return value === "fr" || value === "en" || value === "ar";
}

export function applyLanguage(language: Language) {
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  localStorage.setItem(STORAGE_KEY, language);
}

const stored = localStorage.getItem(STORAGE_KEY);
const initial: Language = isLanguage(stored) ? stored : "fr";
applyLanguage(initial);

void i18n.use(initReactI18next).init({
  resources: {
    fr: { translation: fr },
    en: { translation: en },
    ar: { translation: ar },
  },
  lng: initial,
  fallbackLng: "fr",
  interpolation: {
    prefix: "{",
    suffix: "}",
    escapeValue: false,
  },
  returnNull: false,
});

i18n.on("languageChanged", (language) => {
  if (isLanguage(language)) {
    applyLanguage(language);
  }
});

export default i18n;
