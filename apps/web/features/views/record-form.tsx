import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import type { Change } from "../dashboard/model"
import { useTranslation } from "react-i18next"

export type Field = {
  name: string
  label: string
  type?: "text" | "email" | "date" | "number" | "textarea" | "select"
  options?: readonly (string | { value: string; label: string })[]
  value?: string | undefined
  required?: boolean
  maxLength?: number
}

/** A labelled form that saves one change and keeps the draft if that fails. */
export function RecordForm({
  label,
  fields,
  submitLabel,
  toChange,
  done,
  cancel,
  className,
}: {
  label: string
  fields: Field[]
  submitLabel: string
  toChange: (value: (name: string) => string) => Change
  done?: () => void
  cancel?: () => void
  className?: string
}) {
  const { t } = useTranslation()
  const { save } = useWorkspace()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const element = event.currentTarget
    const form = new FormData(element)
    setPending(true)
    setError("")
    const message = await save(
      toChange((name) => String(form.get(name) ?? "")),
      true
    )
    setPending(false)
    if (message) setError(message)
    else {
      element.reset()
      done?.()
    }
  }
  return (
    <form
      aria-label={t(label)}
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !pending) cancel?.()
      }}
      className={cn(
        "grid gap-3 rounded-2xl border bg-card p-4 text-sm font-medium shadow-panel motion-safe:animate-in motion-safe:duration-400 motion-safe:fade-in sm:grid-cols-2",
        className
      )}
    >
      {fields.map((field, index) => (
        <label
          key={field.name}
          className={
            field.type === "textarea"
              ? "grid gap-1.5 sm:col-span-2"
              : "grid min-w-0 content-start gap-1.5"
          }
        >
          {t(field.label)}
          {field.type === "textarea" ? (
            <Textarea
              name={field.name}
              maxLength={field.maxLength}
              defaultValue={field.value}
              required={field.required}
            />
          ) : field.type === "select" ? (
            <Select name={field.name} defaultValue={field.value}>
              {field.options?.map((option) => {
                const item =
                  typeof option === "string"
                    ? { value: option, label: option }
                    : option
                return (
                  <option key={item.value} value={item.value}>
                    {t(item.label)}
                  </option>
                )
              })}
            </Select>
          ) : (
            <Input
              name={field.name}
              type={field.type ?? "text"}
              maxLength={field.maxLength}
              defaultValue={field.value}
              required={field.required}
              autoFocus={index === 0 && Boolean(cancel)}
              {...(field.type === "number" ? { min: 1, max: 1440 } : {})}
            />
          )}
        </label>
      ))}
      {error && (
        <p role="alert" className="text-destructive sm:col-span-2">
          {t(error)}
        </p>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="sm" disabled={pending}>
          {submitLabel}
        </Button>
        {cancel && (
          <Button type="button" size="sm" variant="ghost" onClick={cancel}>
            {t("Cancel")}
          </Button>
        )}
      </div>
    </form>
  )
}
