import { Type } from "lucide-react"
import { PreviewSection } from "./preview-section"

export function Typography() {
  return (
    <PreviewSection title="Typography" icon={Type}>
      <div className="flex flex-1 flex-wrap items-center gap-5 sm:gap-8">
        <span
          className="text-7xl font-medium tracking-tighter text-primary sm:text-8xl"
          aria-hidden
        >
          Aa
        </span>
        <div className="space-y-2">
          <h3 className="text-2xl font-semibold tracking-tight">Geist Sans</h3>
          <p className="text-sm text-muted-foreground">
            Regular · Medium · Semibold
          </p>
          <p className="font-mono text-sm tracking-widest">0123456789</p>
        </div>
      </div>
    </PreviewSection>
  )
}
