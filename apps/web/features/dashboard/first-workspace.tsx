import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { signOut } from "../api/client"
import { saveErrorMessage } from "./data/errors"
import { useTranslation } from "react-i18next"

/** Shown to a signed-in person who belongs to no workspace yet. */
export function FirstWorkspace({
  create,
}: {
  create: (name: string) => Promise<void>
}) {
  const { t } = useTranslation()
  const [name, setName] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError("")
    try {
      await create(name)
    } catch (reason) {
      setError(saveErrorMessage(reason))
      setBusy(false)
    }
  }
  return (
    <main className="mx-auto max-w-sm space-y-4 p-8">
      <h1 className="text-2xl font-semibold tracking-tight">
        {t("Create your workspace")}
      </h1>
      <p className="text-sm text-muted-foreground">
        {t(
          "Your projects and tasks live in a workspace. If you were invited, open the invitation link instead."
        )}
      </p>
      <form onSubmit={submit} className="space-y-3">
        <label className="grid gap-1.5 text-sm font-medium">
          {t("Workspace name")}
          <Input
            required
            maxLength={60}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy || !name.trim()}>
          {t("Create workspace")}
        </Button>
      </form>
      <Button variant="ghost" onClick={() => signOut()}>
        {t("Sign out")}
      </Button>
    </main>
  )
}
