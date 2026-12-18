"use client"

import { TextCursorInput } from "lucide-react"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { PreviewSection } from "./preview-section"

export function FormExamples() {
  const [state, setState] = useState("Default")
  const invalid = state === "Error"
  return (
    <PreviewSection title="Form controls" icon={TextCursorInput}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2">
          <span className="block text-sm font-medium">Text input</span>
          <Input
            placeholder="Enter text"
            disabled={state === "Disabled"}
            aria-invalid={invalid}
            aria-describedby={invalid ? "example-error" : undefined}
          />
        </label>
        <label className="space-y-2">
          <span className="block text-sm font-medium">Input state</span>
          <Select
            value={state}
            onChange={(event) => setState(event.target.value)}
          >
            {["Default", "Error", "Disabled"].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </Select>
        </label>
      </div>
      {invalid ? (
        <p id="example-error" role="alert" className="text-sm text-destructive">
          Example error — check the value and try again.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Change the input state to preview validation and disabled styles.
        </p>
      )}
    </PreviewSection>
  )
}
