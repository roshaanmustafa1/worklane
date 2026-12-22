"use client"

import type { ReactNode, Ref } from "react"
import ClickSpark, {
  type ClickSparkHandle,
} from "@/components/react-bits/click-spark"

export type { ClickSparkHandle }

/** The burst shown when work is finished. */
export function DoneSpark({
  children,
  disabled = false,
  ref,
}: {
  children?: ReactNode
  disabled?: boolean
  ref?: Ref<ClickSparkHandle>
}) {
  return (
    <ClickSpark
      ref={ref ?? null}
      disabled={disabled}
      sparkColor={["#10b981", "#34d399", "#f59e0b"]}
      sparkCount={12}
      sparkRadius={46}
      sparkSize={14}
      duration={650}
    >
      {children}
    </ClickSpark>
  )
}
