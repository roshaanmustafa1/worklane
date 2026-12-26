import { SquareKanban } from "lucide-react"
import { Inter_Tight } from "next/font/google"
import Link from "next/link"
import { Sparks } from "./_components/effects"
import { SiteFooter } from "./_components/site-footer"
import { SiteHeader } from "./_components/site-header"
import "./site.css"

const display = Inter_Tight({ subsets: ["latin"], variable: "--font-display" })

function Brand() {
  return (
    <Link
      href="/home"
      className="flex items-center gap-2 rounded-full font-semibold"
    >
      <span className="grid size-8 place-items-center rounded-full bg-[var(--ink)] text-[var(--bg)]">
        <SquareKanban className="size-4" aria-hidden />
      </span>
      TrueTeams
    </Link>
  )
}

/** The public website around the app: what it is and what it costs. */
export default function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={"site min-h-svh " + display.variable}>
      <SiteHeader brand={<Brand />} />
      <main>
        <Sparks>{children}</Sparks>
      </main>
      <SiteFooter brand={<Brand />} />
    </div>
  )
}
