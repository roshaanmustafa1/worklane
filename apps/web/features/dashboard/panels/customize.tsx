import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../context"
import { widgets } from "../model"
import { useTranslation } from "react-i18next"
export function Customize() {
  const { t } = useTranslation()
  const { data, save, open } = useWorkspace()
  const [hidden, setHidden] = useState(data.hidden)
  const [error, setError] = useState("")
  return (
    <div className="space-y-3">
      {widgets.map((w) => (
        <label key={w} className="flex cursor-pointer gap-3 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={!hidden.includes(w)}
            onChange={(event) =>
              setHidden(
                event.target.checked
                  ? hidden.filter((name) => name !== w)
                  : [...hidden, w]
              )
            }
          />
          {t(w)}
        </label>
      ))}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-3">
        <Button variant="ghost" onClick={() => setHidden([])}>
          {t("Show all")}
        </Button>
        <Button
          disabled={hidden.length === widgets.length}
          onClick={async () => {
            const message = await save({ type: "layout", hidden }, true)
            if (message) setError(message)
            else open(null)
          }}
        >
          {t("Save layout")}
        </Button>
      </div>
    </div>
  )
}
