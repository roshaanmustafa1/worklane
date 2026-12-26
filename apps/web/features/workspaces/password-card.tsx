import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { request } from "../api/client"
import { SettingsSection } from "./settings-section"
import { useTranslation } from "react-i18next"

const fields = [
  ["currentPassword", "Current password", "current-password"],
  ["newPassword", "New password", "new-password"],
  ["confirm", "Confirm new password", "new-password"],
] as const

export function PasswordCard() {
  const { t } = useTranslation()
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState({ text: "", failed: false })
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const element = event.currentTarget
    const form = new FormData(element)
    const value = (name: string) => String(form.get(name) ?? "")
    if (value("newPassword") !== value("confirm"))
      return setMessage({
        text: t("The new passwords do not match."),
        failed: true,
      })
    setPending(true)
    setMessage({ text: "", failed: false })
    try {
      await request("/api/auth/change-password", {
        body: {
          currentPassword: value("currentPassword"),
          newPassword: value("newPassword"),
          revokeOtherSessions: true,
        },
      })
      element.reset()
      setMessage({
        text: t("Password changed. Other devices were signed out."),
        failed: false,
      })
    } catch (reason) {
      setMessage({
        text:
          reason instanceof Error
            ? reason.message
            : t("Could not change the password."),
        failed: true,
      })
    }
    setPending(false)
  }
  return (
    <SettingsSection
      title={t("Password")}
      description={t("Changing it signs out your other devices.")}
    >
      <form onSubmit={submit} className="space-y-4 p-5 text-sm">
        <div className="grid gap-3 sm:grid-cols-3">
          {fields.map(([name, label, autoComplete]) => (
            <label key={name} className="grid gap-1.5 font-medium">
              {t(label)}
              <Input
                name={name}
                type="password"
                autoComplete={autoComplete}
                required
                minLength={name === "currentPassword" ? undefined : 10}
                maxLength={128}
              />
            </label>
          ))}
        </div>
        {message.text && (
          <p
            role={message.failed ? "alert" : "status"}
            className={message.failed ? "text-destructive" : "text-success"}
          >
            {message.text}
          </p>
        )}
        <Button type="submit" size="sm" disabled={pending}>
          {t("Change password")}
        </Button>
      </form>
    </SettingsSection>
  )
}
