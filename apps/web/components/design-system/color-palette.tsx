"use client"

import { Copy, Palette } from "lucide-react"
import { useToast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import { PreviewSection } from "./preview-section"

const swatches = [
  ["Navy", "--navy", "bg-navy text-ice"],
  ["Royal blue", "--royal", "bg-royal text-ice"],
  ["Soft blue", "--soft-blue", "bg-soft-blue text-white"],
  ["Ice", "--ice", "bg-ice text-navy"],
  ["Background", "--canvas", "bg-canvas text-foreground"],
  ["Columns", "--column", "bg-column text-foreground"],
] as const

export function ColorPalette() {
  const toast = useToast()
  async function copyColor(name: string, token: string) {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue(token)
      .trim()
    try {
      await navigator.clipboard.writeText(value)
      toast.add({ title: name + " copied", description: value })
    } catch {
      toast.add({
        title: "Copy unavailable",
        description: name + " · " + value,
        timeout: 0,
      })
    }
  }
  return (
    <PreviewSection title="Color palette" icon={Palette}>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {swatches.map(([name, token, classes]) => (
          <button
            key={token}
            type="button"
            aria-label={"Copy " + name + " color"}
            onClick={() => copyColor(name, token)}
            className="group flex cursor-pointer flex-col items-center gap-2.5 rounded-lg text-xs font-medium text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <span
              className={cn(
                "grid h-20 w-full place-items-center rounded-lg border border-foreground/5 sm:h-24",
                classes
              )}
            >
              <Copy
                aria-hidden
                className="size-4 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 motion-safe:transition-opacity"
              />
            </span>
            {name}
          </button>
        ))}
      </div>
    </PreviewSection>
  )
}
