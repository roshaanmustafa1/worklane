"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"

export function InvitationCard() {
  const [result, setResult] = useState("")
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Invitations are not connected yet, so this preview has no real workspace
        or sender.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="lg"
          onClick={() => setResult("Nothing was joined in this preview.")}
        >
          Accept invitation
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() => setResult("Nothing was declined in this preview.")}
        >
          Decline
        </Button>
      </div>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {result}
      </p>
    </div>
  )
}
