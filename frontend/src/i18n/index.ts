import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import es from "./locales/es.json";
import fr from "./locales/fr.json";
import pt from "./locales/pt.json";

export const languages = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "pt", label: "Português" },
] as const;

const storageKey = "cashPilotLanguage";

function initialLanguage() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (languages.some(({ code }) => code === saved)) return saved!;
  } catch {
    // Language switching also works when browser storage is unavailable.
  }
  return "en";
}

i18n.on("languageChanged", (language) => {
  document.documentElement.lang = language;
  try {
    localStorage.setItem(storageKey, language);
  } catch {
    // Keep the selection for this session if it cannot be persisted.
  }
});

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    es: { translation: es },
    fr: { translation: fr },
    pt: { translation: pt },
  },
  lng: initialLanguage(),
  fallbackLng: "en",
  supportedLngs: languages.map(({ code }) => code),
  interpolation: { escapeValue: false },
});

export default i18n;
