import Link from "next/link"
import { Layers } from "lucide-react"
import { ThemeSwitcher } from "@/components/theme-switcher"
import { ButtonExamples } from "@/components/design-system/button-examples"
import { ColorPalette } from "@/components/design-system/color-palette"
import { FeedbackExamples } from "@/components/design-system/feedback-examples"
import { FormExamples } from "@/components/design-system/form-examples"
import { LoadingExample } from "@/components/design-system/loading-example"
import { Typography } from "@/components/design-system/typography"

export const metadata = { title: "Design system | TrueTeams" }

export default function Page() {
  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
            <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Layers className="size-5" aria-hidden />
            </span>
            TrueTeams
          </div>
          <div className="flex items-center gap-3">
            <Link href="/" className="text-sm text-primary hover:underline">
              Dashboard
            </Link>
            <ThemeSwitcher />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-9 sm:px-8 sm:py-12">
        <div className="mb-8 space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Design system
          </h1>
          <p className="text-sm leading-6 text-muted-foreground sm:text-base">
            Explore TrueTeams’s colors, typography and interactive components.
          </p>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <ColorPalette />
          <Typography />
          <ButtonExamples />
          <FormExamples />
          <FeedbackExamples />
          <LoadingExample />
        </div>
      </main>
    </>
  )
}
