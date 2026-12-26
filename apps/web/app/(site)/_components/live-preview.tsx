"use client"

import { useEffect, useRef, useState } from "react"
import { Glow } from "./effects"

const screens = [
  ["Board", ""],
  ["Deadlines", "Deadlines"],
  ["Calendar", "Calendar"],
  ["Time", "Time"],
  ["Reports", "Reports"],
  ["QA", "QA"],
  ["Team", "Team"],
  ["Documents", "Documents"],
] as const

/** Below this the frame shows the phone layout at its real size. */
const PHONE = 720

/** How long each screen stays before the next one. */
const EVERY = 2000

/** The real dashboard, on sample data, scaled to the width of the page. */
export function LivePreview() {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [view, setView] = useState("")
  const [loaded, setLoaded] = useState(false)
  const [held, setHeld] = useState(false)
  const [seen, setSeen] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    const element = box.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry!.contentRect.width)
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  // Turns only while it is on screen, and waits while someone is looking
  // closely. Each change restarts the clock, so a chosen screen gets its turn.
  useEffect(() => {
    const element = box.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) =>
      setSeen(Boolean(entry?.isIntersecting))
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!loaded || !seen || held) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = setTimeout(() => {
      const next = screens.findIndex(([, value]) => value === view) + 1
      setView(screens[next % screens.length]![1])
    }, EVERY)
    return () => clearTimeout(timer)
  }, [loaded, seen, held, view])
  // The frame is ours, so the dashboard changes screen without reloading.
  useEffect(() => {
    if (!loaded) return
    frame.current?.contentWindow?.history.replaceState(
      null,
      "",
      "?workspace=preview" + (view ? "&view=" + encodeURIComponent(view) : "")
    )
  }, [loaded, view])
  const phone = width < PHONE
  const inner = phone ? width : Math.max(1360, width)
  const height = phone ? 640 : 860
  const scale = width / inner || 1
  return (
    <div
      className="space-y-4"
      onPointerEnter={(event) => event.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
    >
      <div
        role="group"
        aria-label="Choose a screen"
        className="flex gap-2 overflow-x-auto p-1 sm:justify-center"
      >
        {screens.map(([label, value]) => (
          <button
            key={label}
            type="button"
            aria-pressed={view === value}
            onClick={() => setView(value)}
            className="screen-tab"
          >
            {label}
          </button>
        ))}
      </div>
      <div className="tilt">
        <Glow>
          <div className="p-1.5 sm:p-2">
            <div
              ref={box}
              className="relative overflow-hidden rounded-2xl"
              style={{ height: height * scale }}
            >
              {width > 0 && (
                // A picture to look at: it takes no clicks and no keyboard focus.
                <div inert>
                  <iframe
                    ref={frame}
                    onLoad={() => setLoaded(true)}
                    title="The TrueTeams dashboard with sample data"
                    src="/preview"
                    className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
                    style={{ width: inner, height, scale: String(scale) }}
                  />
                </div>
              )}
            </div>
          </div>
        </Glow>
      </div>
      <p className="muted-d text-center text-xs">
        This is the real TrueTeams dashboard, filled with sample people and work.
      </p>
    </div>
  )
}
