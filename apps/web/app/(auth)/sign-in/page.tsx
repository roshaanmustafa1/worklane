import { AuthCard } from "@/features/auth/auth-card"
import { AuthForm } from "@/features/auth/auth-form"

export const metadata = { title: "Sign in | TrueTeams" }

export default function Page() {
  return (
    <AuthCard
      title="Welcome back"
      description="Sign in to reach your projects, tasks and team in one place."
      footer={{
        text: "New to TrueTeams?",
        href: "/sign-up",
        link: "Create an account",
      }}
    >
      <AuthForm mode="sign-in" />
    </AuthCard>
  )
}
