import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export const metadata = { title: "Page not found | Worklane" }

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center p-6 text-center">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          The page you asked for does not exist or has moved.
        </p>
        <Link href="/" className={buttonVariants()}>
          Go to the dashboard
        </Link>
      </div>
    </main>
  )
}
