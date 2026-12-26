"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useTranslation } from "react-i18next"
import { changeTheme } from "@/lib/theme-transition"
import { Button } from "./ui/button"

/** One icon that swaps between light and dark. */
export function ThemeToggle() {
  const { t } = useTranslation()
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <Button
      size="icon-sm"
      variant="outline"
      aria-label={t("Color theme")}
      onClick={(event) =>
        changeTheme(
          setTheme,
          resolvedTheme === "dark" ? "light" : "dark",
          event.currentTarget
        )
      }
    >
      <Moon className="dark:hidden" aria-hidden />
      <Sun className="hidden dark:block" aria-hidden />
    </Button>
  )
}
