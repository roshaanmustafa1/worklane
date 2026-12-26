"use client"

/* The React Bits pieces, coloured for the mode the visitor is in. */
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import BorderGlow from "@/components/react-bits/border-glow"
import ClickSpark from "@/components/react-bits/click-spark"
import Counter from "@/components/react-bits/counter"
import Grainient from "@/components/react-bits/grainient"
import SpotlightCard from "@/components/react-bits/spotlight-card"
import { useMode } from "./use-mode"

const sky = {
  light: ["#ffffff", "#e8edff", "#b7c6ff", "#d6eaff", "#f5f7ff"],
  dark: ["#030818", "#081640", "#123a8f", "#3d7bff", "#050d24"],
}
const reducedQuery = "(prefers-reduced-motion: reduce)"

export function Backdrop() {
  const mode = useMode()
  const reduced = useSyncExternalStore(
    (changed) => {
      const media = window.matchMedia(reducedQuery)
      media.addEventListener("change", changed)
      return () => media.removeEventListener("change", changed)
    },
    () => window.matchMedia(reducedQuery).matches,
    () => false
  )
  return (
    <div className="backdrop" aria-hidden>
      <Grainient
        colors={sky[mode]}
        angle={180}
        speed={reduced ? 0 : 0.6}
        grainAmount={0.04}
        interactive={!reduced}
        clickSwirl={false}
        intro={false}
      />
    </div>
  )
}

export function Sparks({ children }: { children: React.ReactNode }) {
  const mode = useMode()
  return (
    <ClickSpark sparkColor={mode === "dark" ? "#8cc4ff" : "#3457e8"}>
      {children}
    </ClickSpark>
  )
}

export function Glow({ children }: { children: React.ReactNode }) {
  const mode = useMode()
  return (
    <BorderGlow
      animated
      className="glow"
      backgroundColor={mode === "dark" ? "#0a1430" : "#ffffff"}
      borderRadius={24}
      glowColor={mode === "dark" ? "214 100 74" : "230 80 60"}
      colors={["#3d7bff", "#1f5fe0", "#38bdf8"]}
    >
      {children}
    </BorderGlow>
  )
}

export function Card({
  className = "",
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  const mode = useMode()
  return (
    <SpotlightCard theme={mode} className={"tile " + className}>
      {children}
    </SpotlightCard>
  )
}

/** Rolls up to the number the first time it is seen. */
export function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [value, setValue] = useState(0)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setValue(to)
        observer.disconnect()
      }
    })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [to])
  return (
    <span ref={ref}>
      <span className="sr-only">{to}</span>
      <span aria-hidden>
        <Counter value={value} fontSize="3.5rem" />
      </span>
    </span>
  )
}
