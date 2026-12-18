"use client"

import Link from "next/link"
import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type FieldName = "name" | "email" | "password" | "confirm"
export type AuthMode = "sign-in" | "sign-up" | "forgot" | "reset"

const fields: Record<
  FieldName,
  { label: string; type: string; autoComplete: string; hint?: string }
> = {
  name: { label: "Full name", type: "text", autoComplete: "name" },
  email: { label: "Email", type: "email", autoComplete: "email" },
  password: {
    label: "Password",
    type: "password",
    autoComplete: "new-password",
    hint: "At least 10 characters.",
  },
  confirm: {
    label: "Confirm password",
    type: "password",
    autoComplete: "new-password",
  },
}

const modes: Record<
  AuthMode,
  { fields: FieldName[]; submit: string; result: string }
> = {
  "sign-in": {
    fields: ["email", "password"],
    submit: "Sign in",
    result: "Sign-in is not connected yet, so you were not signed in.",
  },
  "sign-up": {
    fields: ["name", "email", "password", "confirm"],
    submit: "Create account",
    result: "Sign-up is not connected yet, so no account was created.",
  },
  forgot: {
    fields: ["email"],
    submit: "Send reset link",
    result: "Email is not connected yet, so no link was sent.",
  },
  reset: {
    fields: ["password", "confirm"],
    submit: "Save new password",
    result: "Password reset is not connected yet, so nothing changed.",
  },
}

/** Design of the account forms. Nothing typed here is stored or sent. */
export function AuthForm({ mode }: { mode: AuthMode }) {
  const config = modes[mode]
  const signIn = mode === "sign-in"
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState("")
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const mismatch =
      config.fields.includes("confirm") &&
      form.get("password") !== form.get("confirm")
    setError(mismatch ? "The passwords do not match." : "")
    setResult(mismatch ? "" : config.result)
    if (!mismatch) event.currentTarget.reset()
  }
  return (
    // post keeps passwords out of the address bar if scripts have not loaded.
    <form method="post" onSubmit={submit} className="space-y-4">
      {config.fields.map((name) => {
        const field = fields[name]
        const password = field.type === "password"
        const hint = signIn ? undefined : field.hint
        return (
          <div key={name} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <label htmlFor={name} className="font-medium">
                {field.label}
              </label>
              {signIn && name === "password" && (
                <Link
                  href="/forgot-password"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  Forgot password?
                </Link>
              )}
            </div>
            <Input
              id={name}
              name={name}
              required
              type={password && visible ? "text" : field.type}
              autoComplete={
                signIn && password ? "current-password" : field.autoComplete
              }
              aria-describedby={hint ? name + "-hint" : undefined}
              aria-invalid={name === "confirm" && error ? true : undefined}
              {...(password && !signIn
                ? { minLength: 10, maxLength: 128 }
                : {})}
            />
            {hint && (
              <p id={name + "-hint"} className="text-xs text-muted-foreground">
                {hint}
              </p>
            )}
          </div>
        )
      })}
      {config.fields.includes("password") && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={visible}
            onChange={(e) => setVisible(e.target.checked)}
          />
          Show password
        </label>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full">
        {config.submit}
      </Button>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {result}
      </p>
    </form>
  )
}
