"use client"

import { Button } from "@/components/ui/button"
import { connected } from "@/features/api/client"
import { demoProvider } from "@/features/dashboard/data/demo-provider"
import { useTranslation } from "react-i18next"

export default function ErrorPage({ retry }: { retry: () => void }) {
  const { t } = useTranslation()
  async function reset() {
    // Only the workspace on screen is reset; the others keep their data.
    const requested = new URLSearchParams(location.search).get("workspace")
    const workspaces = demoProvider.listWorkspaces()
    const current = workspaces.find((w) => w.id === requested) ?? workspaces[0]
    if (current) await demoProvider.reset(current.id)
    location.reload()
  }
  return (
    <main className="space-y-4 p-10">
      <h1 className="text-xl font-semibold">{t("Something went wrong")}</h1>
      <p role="alert" className="text-sm text-muted-foreground">
        {t("This page could not be displayed. Try again.")}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => retry()}>{t("Try again")}</Button>
        {!connected && (
          <Button variant="outline" onClick={reset}>
            {t("Reset demo data")}
          </Button>
        )}
      </div>
    </main>
  )
}
