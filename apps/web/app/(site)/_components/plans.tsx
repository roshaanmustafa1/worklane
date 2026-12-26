"use client"

import { Check } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import Counter from "@/components/react-bits/counter"
import { Card } from "./effects"

// Sample plans. Change them here; no limits or payments are enforced yet.
// Prices are per member per month; yearly is ten months for twelve.
const plans = [
  {
    name: "Free",
    monthly: 0,
    yearly: 0,
    limit: 5,
    text: "For a small team getting organised.",
    features: ["Up to 5 members", "3 projects", "Boards, lists and calendar"],
    action: "Start free",
  },
  {
    name: "Pro",
    monthly: 6,
    yearly: 5,
    text: "For teams that ship every week.",
    features: [
      "Unlimited members",
      "Unlimited projects",
      "Time tracking and reports",
      "QA and documents",
    ],
    action: "Choose Pro",
    featured: true,
  },
  {
    name: "Business",
    monthly: 12,
    yearly: 10,
    text: "For companies with several teams.",
    features: ["Everything in Pro", "Priority support", "Pay by bank transfer"],
    action: "Choose Business",
  },
]

export function Plans() {
  const [yearly, setYearly] = useState(false)
  const [members, setMembers] = useState(8)
  return (
    <div className="space-y-10">
      <div className="flex flex-col items-center gap-6">
        <div role="group" aria-label="Billing period" className="billing">
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              aria-pressed={yearly === value}
              onClick={() => setYearly(value)}
            >
              {value ? "Yearly" : "Monthly"}
              {value && <span className="save">2 months free</span>}
            </button>
          ))}
        </div>
        <label className="w-full max-w-md space-y-3 text-center">
          <span className="block text-sm font-medium">
            Team size: <strong className="tabular-nums">{members}</strong>{" "}
            {members === 1 ? "member" : "members"}
          </span>
          <input
            type="range"
            min={1}
            max={100}
            value={members}
            onChange={(event) => setMembers(Number(event.target.value))}
            className="team-range"
          />
        </label>
      </div>
      <ul className="grid items-stretch gap-5 lg:grid-cols-3">
        {plans.map((plan) => {
          const price = yearly ? plan.yearly : plan.monthly
          const tooMany = plan.limit !== undefined && members > plan.limit
          return (
            <li
              key={plan.name}
              className={"plan" + (plan.featured ? " plan-featured" : "")}
            >
              {plan.featured && (
                <span className="plan-badge">Most popular</span>
              )}
              <Card className="h-full text-start">
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold">{plan.name}</h3>
                  <p className="muted-d text-sm">{plan.text}</p>
                  <p className="display flex items-end gap-2">
                    <span className="sr-only">${price}</span>
                    <span aria-hidden>
                      <Counter value={price} prefix="$" fontSize="3.5rem" />
                    </span>
                    <span className="muted-d pb-2 font-sans text-sm tracking-normal">
                      {price ? "per member, per month" : "forever"}
                    </span>
                  </p>
                  <p
                    className="rounded-2xl bg-[var(--soft)] px-4 py-3 text-sm"
                    aria-live="polite"
                  >
                    {tooMany ? (
                      <span className="muted-d">
                        Free is for up to {plan.limit} members.
                      </span>
                    ) : price ? (
                      <>
                        <strong>${price * members * (yearly ? 12 : 1)}</strong>{" "}
                        <span className="muted-d">
                          {yearly ? "a year" : "a month"} for your team
                        </span>
                      </>
                    ) : (
                      <span className="muted-d">No cost for your team.</span>
                    )}
                  </p>
                </div>
                <ul className="flex-1 space-y-3 border-t border-[var(--line)] pt-5 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-2.5">
                      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[var(--soft)] text-[var(--accent)]">
                        <Check className="size-3" aria-hidden />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/sign-up"
                  className={
                    "btn " + (plan.featured ? "btn-light" : "btn-glass")
                  }
                >
                  {plan.action}
                </Link>
              </Card>
            </li>
          )
        })}
      </ul>
      <p className="muted-d text-center text-sm">
        These are sample prices and may change. Online payment is not available
        yet, so creating an account costs nothing.
      </p>
    </div>
  )
}
