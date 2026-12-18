"use client"

import {
  ArrowRight,
  ChevronDown,
  LoaderCircle,
  MousePointer2,
  Plus,
} from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useToast } from "@/components/ui/toast"
import { PreviewSection } from "./preview-section"

const sizes = { sm: "Small", default: "Default", lg: "Large" }

export function ButtonExamples() {
  const toast = useToast()
  const [size, setSize] = useState<keyof typeof sizes>("default")
  function preview(label: string) {
    toast.add({ title: label + " button pressed" })
  }
  return (
    <PreviewSection
      title="Buttons"
      icon={MousePointer2}
      action={
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                aria-label={"Button size, " + sizes[size]}
              />
            }
          >
            {sizes[size]}
            <ChevronDown aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuRadioGroup
              value={size}
              onValueChange={setSize}
              aria-label="Button size"
            >
              {Object.entries(sizes).map(([value, label]) => (
                <DropdownMenuRadioItem value={value} key={value}>
                  {label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      }
    >
      <div className="flex flex-wrap items-center gap-3">
        <Button size={size} onClick={() => preview("Primary")}>
          <Plus aria-hidden />
          Primary
        </Button>
        <Button
          size={size}
          variant="secondary"
          onClick={() => preview("Secondary")}
        >
          Secondary
        </Button>
        <Button
          size={size}
          variant="outline"
          onClick={() => preview("Outline")}
        >
          Outline
        </Button>
        <Button size={size} variant="ghost" onClick={() => preview("Ghost")}>
          Ghost
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t pt-5">
        <Button size={size} disabled>
          <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
          Loading
        </Button>
        <Button size={size} variant="outline" disabled>
          Disabled
        </Button>
        <Button size={size} variant="link" onClick={() => preview("Link")}>
          Continue <ArrowRight aria-hidden />
        </Button>
      </div>
    </PreviewSection>
  )
}
