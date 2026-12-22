"use client"

import { useTheme } from "next-themes"
import SpotlightCard from "@/components/react-bits/spotlight-card"

/** A number with its label, lit where the pointer is. */
export function StatCard({
  label,
  value,
}: {
  label: string
  value: string | number
}) {
  const { resolvedTheme } = useTheme()
  const dark = resolvedTheme === "dark"
  return (
    <SpotlightCard
      theme={dark ? "dark" : "light"}
      spotlightColor={dark ? "#3fc68a" : "#047857"}
      intensity={0.22}
      spotlightSize={180}
      // Important, because the component's own radius and padding are larger.
      className="rounded-xl! border p-4!"
      style={
        {
          "--spotlight-card-surface": "var(--card)",
          "--spotlight-card-shadow": "none",
        } as React.CSSProperties
      }
    >
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold tracking-tight">{value}</p>
    </SpotlightCard>
  )
}
