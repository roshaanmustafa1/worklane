"use client"

import { CircleUserRound, Loader } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { PreviewSection } from "./preview-section"

export function LoadingExample() {
  const [loading, setLoading] = useState(true)
  return (
    <PreviewSection title="Loading states" icon={Loader}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="status" className="flex flex-1 items-center gap-3">
          {loading ? (
            <>
              <span className="sr-only">Loading profile</span>
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex w-full max-w-48 flex-col gap-2">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-3" />
              </div>
            </>
          ) : (
            <>
              <CircleUserRound className="size-10 text-primary" aria-hidden />
              <div>
                <p className="text-sm font-medium">Profile preview</p>
                <p className="text-xs text-muted-foreground">Content loaded</p>
              </div>
            </>
          )}
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setLoading(!loading)}
        >
          {loading ? "Show content" : "Show skeleton"}
        </Button>
      </div>
    </PreviewSection>
  )
}
