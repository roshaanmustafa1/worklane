"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { changeTheme } from "@/lib/theme-transition"

export function ThemeButton() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <button
      type="button"
      aria-label="Switch between light and dark"
      onClick={(event) =>
        changeTheme(
          setTheme,
          resolvedTheme === "dark" ? "light" : "dark",
          event.currentTarget
        )
      }
      className="btn btn-glass !min-h-9 !w-9 !px-0"
    >
      <Moon className="size-4 dark:hidden" aria-hidden />
      <Sun className="hidden size-4 dark:block" aria-hidden />
    </button>
  )
}
