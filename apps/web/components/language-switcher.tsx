"use client"

import { ChevronDown, Globe } from "lucide-react"
import { useTranslation } from "react-i18next"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { languages, languageInfo, languageStorageKey } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const current = languageInfo(i18n.language)

  function choose(code: string) {
    try {
      window.localStorage.setItem(languageStorageKey, code)
    } catch {
      // Storage can be blocked; the choice then lasts until reload.
    }
    void i18n.changeLanguage(code)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("Language") + ": " + current.label}
        className={cn(
          "flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border bg-card px-2.5 text-sm font-medium text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-muted",
          className
        )}
      >
        <Globe aria-hidden="true" className="size-4 text-muted-foreground" />
        <span className="uppercase">{current.code}</span>
        <ChevronDown
          aria-hidden="true"
          className="hidden size-4 opacity-60 sm:block"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuRadioGroup value={current.code} onValueChange={choose}>
          {languages.map((language) => (
            <DropdownMenuRadioItem key={language.code} value={language.code}>
              <span className="flex flex-1 items-center gap-3">
                <span className="grid h-6 w-8 place-items-center rounded-md bg-muted text-[0.6875rem] font-semibold text-muted-foreground uppercase">
                  {language.code}
                </span>
                <span lang={language.code}>{language.label}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
