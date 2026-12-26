import { Backdrop } from "../_components/effects"
import { Plans } from "../_components/plans"

export const metadata = { title: "Pricing | TrueTeams" }

export default function Pricing() {
  return (
    <div className="hero -mt-20 px-4 pt-40 pb-24 sm:px-8 lg:px-12">
      <Backdrop />
      <div className="mx-auto max-w-7xl space-y-12">
        <h1 className="display text-center text-5xl sm:text-7xl">
          Start free, pay when your team grows
        </h1>
        <Plans />
      </div>
    </div>
  )
}
