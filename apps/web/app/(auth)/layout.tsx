import { SquareKanban } from "lucide-react"
import Link from "next/link"
import { ThemeSwitcher } from "@/components/theme-switcher"
import Grainient from "@/components/react-bits/grainient"
import { connected } from "@/features/api/client"

const colors = ["#414141", "#03220f", "#001507", "#002b0f", "#013f17"]
const points = ["Boards and timelines", "Time tracking", "Documents", "QA"]
const art = "/auth/forest-timeline-transparent"

function Brand() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
      <span className="grid size-9 place-items-center rounded-xl bg-emerald-500 text-emerald-950">
        <SquareKanban className="size-5" aria-hidden />
      </span>
      Worklane
    </span>
  )
}

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="grid min-h-svh bg-card lg:grid-cols-2 dark:bg-background">
      <aside className="sticky top-0 hidden h-svh p-3 lg:block">
        <div className="relative flex size-full flex-col overflow-hidden rounded-3xl p-10 text-white">
          <div className="relative z-10">
            <Brand />
          </div>
          {/* The gradient underneath shows where WebGL2 is unavailable. */}
          <div
            aria-hidden
            className="absolute inset-0 bg-linear-to-br from-[#03220f] to-[#013f17]"
          >
            <Grainient
              colors={colors}
              angle={55}
              flow={0.8}
              silk={0.35}
              grainAmount={0.08}
              // The intro fades in from the first colour, a flat grey.
              intro={false}
            />
          </div>
          {/* The artwork has 15% of empty space above it, so it is pulled up
              by that much to leave its visible edge 100px from the top. */}
          {/* contents: the wrapper must not take a slot between logo and text. */}
          <picture className="contents">
            <source
              media="(prefers-reduced-motion: reduce)"
              srcSet={art + ".png"}
            />
            {/* next/image would drop the animation. */}
            <img
              src={art + ".gif"}
              alt=""
              width={800}
              height={1000}
              className="pointer-events-none absolute top-[100px] left-1/2 h-auto w-[min(94%,42rem,92svh)] max-w-none -translate-x-1/2 -translate-y-[15%]"
            />
          </picture>
          <div className="relative mt-auto max-w-md space-y-4">
            <p className="text-sm font-medium text-emerald-300">
              Project and team collaboration
            </p>
            <p className="text-3xl leading-tight font-semibold tracking-tight xl:text-4xl">
              Plan the work together, and see where it stands.
            </p>
            <p className="text-sm leading-6 text-white/70">
              Projects, tasks, deadlines and your team in one shared workspace.
            </p>
            <ul className="flex flex-wrap gap-2">
              {points.map((point) => (
                <li
                  key={point}
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium"
                >
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col p-6 sm:p-10">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="font-semibold">
            <span className="lg:hidden">
              <Brand />
            </span>
            {!connected && (
              <span className="hidden text-sm lg:inline">Open the demo</span>
            )}
          </Link>
          <span className="ms-auto">
            <ThemeSwitcher />
          </span>
        </header>
        <main className="m-auto w-full max-w-[27rem] py-10">{children}</main>
      </div>
    </div>
  )
}
