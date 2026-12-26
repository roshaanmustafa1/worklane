"use client"

import dynamic from "next/dynamic"

// Browser only: the server does not know this document runs on sample data.
export const PreviewApp = dynamic(
  () => import("@/features/dashboard/workspace").then((m) => m.WorkspaceApp),
  { ssr: false }
)
