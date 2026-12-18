"use client"

import { Bell, CircleHelp, MessageSquare, PanelsTopLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogClose,
} from "@/components/ui/dialog"
import { Tooltip } from "@/components/ui/tooltip"
import { useToast } from "@/components/ui/toast"
import { PreviewSection } from "./preview-section"

export function FeedbackExamples() {
  const toast = useToast()
  return (
    <PreviewSection icon={MessageSquare} title="Overlays & feedback">
      <div className="flex flex-wrap items-center gap-3">
        <Dialog>
          <DialogTrigger render={<Button variant="outline" />}>
            <PanelsTopLeft aria-hidden />
            Open dialog
          </DialogTrigger>
          <DialogContent
            title="Example dialog"
            description="Try moving between the controls with Tab. Press Escape to return to the preview."
          >
            <div className="flex justify-end gap-2">
              <DialogClose render={<Button variant="outline" />}>
                Cancel
              </DialogClose>
              <DialogClose
                render={<Button />}
                onClick={() => toast.add({ title: "Confirmed" })}
              >
                Confirm
              </DialogClose>
            </div>
          </DialogContent>
        </Dialog>
        <Button
          variant="outline"
          onClick={() =>
            toast.add({
              title: "Preview notification",
              description: "This message closes automatically.",
            })
          }
        >
          <Bell aria-hidden />
          Show toast
        </Button>
        <Tooltip content="Tooltips explain a control on hover or focus.">
          <Button variant="ghost" aria-label="Tooltip example">
            <CircleHelp aria-hidden />
            Tooltip
          </Button>
        </Tooltip>
      </div>
    </PreviewSection>
  )
}
