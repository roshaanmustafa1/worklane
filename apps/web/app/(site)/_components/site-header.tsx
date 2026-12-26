"use client"

import {
  ChevronRight,
  CircleHelp,
  CreditCard,
  LayoutGrid,
  ListOrdered,
  Menu,
  X,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { ThemeButton } from "./theme-button"

const links = [
  ["Features", "/home#features", LayoutGrid, "Everything in the platform"],
  ["How it works", "/home#how", ListOrdered, "Running in three steps"],
  ["Pricing", "/home#pricing", CreditCard, "Plans for every team size"],
  ["Questions", "/home#faq", CircleHelp, "Quick answers"],
] as const

/** Glides to a section of the page being read instead of jumping to it. */
function glide(event: MouseEvent) {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey)
    return
  const target = event.target as Element
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const behavior = still ? "auto" : "smooth"
  if (target.closest?.("[data-top]"))
    return window.scrollTo({ top: 0, behavior })
  const anchor = target.closest?.("a[href*='#']")
  if (!(anchor instanceof HTMLAnchorElement)) return
  const url = new URL(anchor.href)
  // The home page is also served at "/" to visitors who are signed out.
  const here =
    url.pathname === location.pathname ||
    (url.pathname === "/home" && location.pathname === "/")
  const section = here && document.getElementById(url.hash.slice(1))
  if (url.origin !== location.origin || !section) return
  event.preventDefault()
  section.scrollIntoView({ behavior })
  history.replaceState(null, "", url.hash)
}

export function SiteHeader({ brand }: { brand: React.ReactNode }) {
  const path = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [section, setSection] = useState("")
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    // Capture phase, so it runs before the router's own click handling.
    document.addEventListener("click", glide, true)
    return () => document.removeEventListener("click", glide, true)
  }, [])

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24)
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])

  // Marks the link of the section in the middle of the screen.
  useEffect(() => {
    const seen = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) seen.add(entry.target.id)
          else seen.delete(entry.target.id)
        setSection([...seen][0] ?? "")
      },
      { rootMargin: "-45% 0px -50% 0px" }
    )
    for (const id of ["features", "how", "pricing", "faq"]) {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    }
    return () => {
      observer.disconnect()
      setSection("")
    }
  }, [path])

  const current = (href: string) =>
    (path === "/pricing" && href.endsWith("#pricing")) ||
    (section !== "" && href.endsWith("#" + section))
  const items = links.map(([label, href]) => (
    <Link
      key={href}
      href={href}
      aria-current={current(href) ? "true" : undefined}
      className="nav-link"
      onClick={() => setMenu(false)}
    >
      {label}
    </Link>
  ))

  return (
    <header
      className="site-header"
      data-scrolled={scrolled || menu || undefined}
      data-open={menu || undefined}
      onKeyDown={(event) => event.key === "Escape" && setMenu(false)}
    >
      <div className="bar">
        <div className="flex items-center justify-between gap-2 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          {brand}
          <nav aria-label="Website" className="nav-pill max-lg:hidden!">
            {items}
          </nav>
          <div className="flex items-center justify-end gap-1.5">
            <ThemeButton />
            <Link href="/sign-in" className="nav-link max-sm:hidden!">
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="btn btn-light !min-h-10 !px-5 max-sm:!hidden"
            >
              Start free
            </Link>
            <button
              type="button"
              aria-label="Menu"
              aria-expanded={menu}
              aria-controls="site-menu"
              onClick={() => setMenu(!menu)}
              className="btn btn-glass !min-h-10 !w-10 !px-0 lg:!hidden"
            >
              {menu ? (
                <X className="size-4" aria-hidden />
              ) : (
                <Menu className="size-4" aria-hidden />
              )}
            </button>
          </div>
        </div>
        {menu && (
          <nav id="site-menu" aria-label="Website menu" className="menu-panel">
            {links.map(([label, href, Icon, hint], index) => (
              <Link
                key={href}
                href={href}
                aria-current={current(href) ? "true" : undefined}
                className="menu-row"
                style={{ animationDelay: index * 50 + "ms" }}
                onClick={() => setMenu(false)}
              >
                <span className="menu-icon">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="me-auto">
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="muted-d block text-xs">{hint}</span>
                </span>
                <ChevronRight className="muted-d size-4" aria-hidden />
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--line)] pt-3">
              <Link href="/sign-in" className="btn btn-glass">
                Sign in
              </Link>
              <Link href="/sign-up" className="btn btn-light">
                Start free
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  )
}
