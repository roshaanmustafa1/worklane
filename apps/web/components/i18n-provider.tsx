"use client"

import * as React from "react"
import { DirectionProvider } from "@base-ui/react/direction-provider"
import { I18nextProvider, useTranslation } from "react-i18next"

import { i18n, languageInfo, languageStorageKey } from "@/lib/i18n"

function storedLanguage() {
  try {
    return window.localStorage.getItem(languageStorageKey)
  } catch {
    return null
  }
}

/** Applies the saved language after hydration and keeps lang/dir in step. */
export function I18nProvider({ children }: { children: React.ReactNode }) {
  React.useEffect(() => {
    function apply(code: string) {
      const { code: lang, dir } = languageInfo(code)
      document.documentElement.lang = lang
      document.documentElement.dir = dir
    }
    i18n.on("languageChanged", apply)
    const saved = storedLanguage()
    if (saved) void i18n.changeLanguage(languageInfo(saved).code)
    return () => i18n.off("languageChanged", apply)
  }, [])

  return (
    <I18nextProvider i18n={i18n}>
      <Direction>{children}</Direction>
    </I18nextProvider>
  )
}

/** Tells Base UI menus and dialogs which way the page reads. */
function Direction({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation()
  return (
    <DirectionProvider direction={languageInfo(i18n.language).dir}>
      {children}
    </DirectionProvider>
  )
}

/** Translated text for server components. */
export function T({ k }: { k: string }) {
  const { t } = useTranslation()
  return <>{t(k)}</>
}
