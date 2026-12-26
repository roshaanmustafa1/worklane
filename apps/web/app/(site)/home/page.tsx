import { Smartphone } from "lucide-react"
import Link from "next/link"
import { BlurText } from "../_components/blur-text"
import { Beams, Notes, TeamReel } from "../_components/hero-art"
import { Backdrop, Count } from "../_components/effects"
import { Faq } from "../_components/faq"
import { Features } from "../_components/features"
import { LivePreview } from "../_components/live-preview"
import { Plans } from "../_components/plans"
import { Steps } from "../_components/steps"

export const metadata = {
  title: "TrueTeams | The team management platform",
  description:
    "Projects, tasks, time tracking, QA, documents, reports and chat for your whole team in one platform.",
}

const roles = [
  "Product managers",
  "Developers",
  "Designers",
  "Testers",
  "Marketing",
  "Support",
  "Human resources",
  "Analysts",
]
// Facts about the product, not claims about customers.
const facts = [
  [8, "ways to see your work"],
  [14, "tools in one platform"],
  [4, "roles to control access"],
  [5, "languages built in"],
] as const
const wrap = "w-full px-4 sm:px-8 lg:px-12"
const title = "display text-center text-4xl sm:text-6xl"

export default function Home() {
  return (
    <>
      <section className="hero -mt-20 overflow-hidden pt-28 pb-16 text-center sm:pt-32">
        <Backdrop />
        <Beams />
        <div className={wrap + " space-y-5"}>
          <p className="shiny mx-auto flex w-fit items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--panel)] py-1.5 ps-2 pe-4 text-sm font-medium">
            <span className="rounded-full bg-[var(--brand)] px-2.5 py-0.5 text-xs font-semibold text-[var(--bg)]">
              All in one
            </span>
            Team management platform
          </p>
          <h1 className="display hero-title mx-auto">
            <BlurText text="One platform for your" />
            <TeamReel />
          </h1>
          <p className="muted-d mx-auto max-w-2xl text-lg sm:text-xl">
            Projects, tasks, deadlines, hours, testing, documents, reports and
            chat. Everyone sees the same work and knows what is next.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/sign-up" className="btn btn-light !min-h-13 !px-8">
              Start free
            </Link>
            <Link
              href="/home#features"
              className="btn btn-glass !min-h-13 !px-8"
            >
              Explore the platform
            </Link>
          </div>
        </div>
        <div className="relative mx-auto mt-10 w-full max-w-[90rem] px-2 sm:px-6">
          <LivePreview />
          <Notes />
        </div>
      </section>

      <div className="marquee py-8">
        <ul aria-label="Made for">
          {/* Listed twice so the loop has no gap. */}
          {[...roles, ...roles].map((role, index) => (
            <li
              key={index}
              className="pe-3"
              aria-hidden={index >= roles.length || undefined}
            >
              <span className="chip block">{role}</span>
            </li>
          ))}
        </ul>
      </div>

      <section className={wrap + " py-12"}>
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {facts.map(([count, label]) => (
            <div key={label} className="glass flex flex-col p-6">
              <dt className="muted-d order-2 text-sm">{label}</dt>
              <dd className="display order-1">
                <Count to={count} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        id="features"
        className={wrap + " scroll-mt-24 space-y-12 py-20"}
      >
        <h2 className={title + " mx-auto max-w-3xl"}>
          Everything your team needs, already connected
        </h2>
        <Features />
      </section>

      <section id="how" className={wrap + " scroll-mt-24 space-y-12 py-20"}>
        <div className="space-y-4 text-center">
          <h2 className={title}>Running in three steps</h2>
          <p className="muted-d mx-auto max-w-xl text-lg">
            From an empty screen to finished work, with nothing to install.
          </p>
        </div>
        <Steps />
      </section>

      <section className={wrap + " py-12"}>
        <div className="glass flex flex-wrap items-center gap-5 p-7 sm:p-10">
          <Smartphone className="size-10 text-[var(--accent)]" aria-hidden />
          <div className="me-auto space-y-1">
            <h2 className="display text-3xl">A mobile app is planned</h2>
            <p className="muted-d">
              Until then, TrueTeams runs in your phone&apos;s browser.
            </p>
          </div>
          <span className="chip">Coming later</span>
        </div>
      </section>

      <section
        id="pricing"
        className={wrap + " mx-auto max-w-7xl scroll-mt-24 space-y-12 py-20"}
      >
        <div className="space-y-4 text-center">
          <h2 className={title}>Simple pricing</h2>
          <p className="muted-d mx-auto max-w-xl text-lg">
            Pay per member. Move the slider to see what your team would pay.
          </p>
        </div>
        <Plans />
      </section>

      <section id="faq" className={wrap + " scroll-mt-24 py-20"}>
        <div className="mx-auto max-w-7xl">
          <Faq />
        </div>
      </section>

      <section className="hero px-4 py-28 text-center">
        <Backdrop />
        <div className="space-y-6">
          <h2 className={title + " mx-auto max-w-3xl"}>
            Put your next project on the board
          </h2>
          <Link href="/sign-up" className="btn btn-light">
            Start free
          </Link>
        </div>
      </section>
    </>
  )
}
