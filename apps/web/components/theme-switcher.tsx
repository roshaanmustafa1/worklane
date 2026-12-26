"use client"

import { Monitor, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"
import { Button } from "./ui/button"
import { Tooltip } from "./ui/tooltip"
import { useTranslation } from "react-i18next"
import { changeTheme } from "@/lib/theme-transition"

const modes = [
  { label: "Light", value: "light", icon: Sun },
  { label: "Dark", value: "dark", icon: Moon },
  { label: "System", value: "system", icon: Monitor },
]
const subscribe = () => () => {}

export function ThemeSwitcher() {
  const { t } = useTranslation()
  const { theme, setTheme } = useTheme()
  const current = useSyncExternalStore(
    subscribe,
    () => theme,
    () => undefined
  )
  return (
    <div
      role="group"
      aria-label={t("Color theme")}
      className="flex gap-1 rounded-lg border bg-muted p-1"
    >
      {modes.map(({ label, value, icon: Icon }) => (
        <Tooltip key={value} content={label}>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={t("{{name}} theme", { name: t(label) })}
            aria-pressed={current === value}
            onClick={(event) =>
              changeTheme(setTheme, value, event.currentTarget)
            }
            className="text-muted-foreground aria-pressed:border-border aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-xs"
          >
            <Icon aria-hidden />
          </Button>
        </Tooltip>
      ))}
    </div>
  )
}
