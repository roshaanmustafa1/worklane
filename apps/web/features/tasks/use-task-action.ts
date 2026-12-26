import { useTranslation } from "react-i18next"
import { useRef, useState } from "react"
import { useWorkspace } from "../dashboard/context"
import type { Change } from "../dashboard/model"

export function useTaskAction() {
  const { t } = useTranslation()
  const { save } = useWorkspace()
  const busy = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  function commit(change: Change, complete?: () => void): void {
    if (busy.current) return
    busy.current = true
    setPending(true)
    setError("")
    save(change, true)
      .then((message) => {
        if (message) setError(t(message) + t(" Your changes are still here."))
        else complete?.()
      })
      .catch(() => setError(t("Could not save. Please try again.")))
      .finally(() => {
        busy.current = false
        setPending(false)
      })
  }
  return { commit, pending, error }
}
