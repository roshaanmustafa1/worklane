import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"

/** The colour mode in use; "light" until the browser is known. */
export function useMode(): "light" | "dark" {
  const { resolvedTheme } = useTheme()
  const inBrowser = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
  return inBrowser && resolvedTheme === "dark" ? "dark" : "light"
}
