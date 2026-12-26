import i18n from "i18next"
import { initReactI18next } from "react-i18next"

import { messages } from "./messages"
import { plurals } from "./plurals"

export const languages = [
  { code: "en", label: "English", locale: "en-US", dir: "ltr" },
  { code: "ar", label: "العربية", locale: "ar", dir: "rtl" },
  { code: "de", label: "Deutsch", locale: "de-DE", dir: "ltr" },
  { code: "es", label: "Español", locale: "es-ES", dir: "ltr" },
  { code: "fr", label: "Français", locale: "fr-FR", dir: "ltr" },
] as const

export type Language = (typeof languages)[number]["code"]

export const languageStorageKey = "worklane-language"

export function languageInfo(code: string) {
  return languages.find((item) => item.code === code) ?? languages[0]
}

/** English text is the key, so English needs no entries beyond its plurals. */
const translated = (column: number) =>
  Object.fromEntries(
    Object.entries(messages).map(([key, values]) => [key, values[column]])
  )

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: plurals.en },
    ar: { translation: { ...translated(0), ...plurals.ar } },
    de: { translation: { ...translated(1), ...plurals.de } },
    es: { translation: { ...translated(2), ...plurals.es } },
    fr: { translation: { ...translated(3), ...plurals.fr } },
  },
  // Always start in English so the server and first client render match.
  lng: "en",
  fallbackLng: "en",
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
  initAsync: false,
  react: { useSuspense: false },
})

/** For code outside React. Components use useTranslation so they re-render. */
export function translate(
  key: string,
  values?: Record<string, string | number>
): string {
  return i18n.t(key, { ...values })
}

/** Locale for dates and numbers in the current language. */
export function currentLocale(): string {
  return languageInfo(i18n.language).locale
}

export { i18n }
