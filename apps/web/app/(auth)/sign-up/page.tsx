import { AuthCard } from "@/features/auth/auth-card"
import { AuthForm } from "@/features/auth/auth-form"

export const metadata = { title: "Create account | TrueTeams" }

export default function Page() {
  return (
    <AuthCard
      title="Create an account"
      description="Set up your sign-in, then create or join a workspace and keep work moving."
      footer={{
        text: "Already have an account?",
        href: "/sign-in",
        link: "Sign in",
      }}
    >
      <AuthForm mode="sign-up" />
    </AuthCard>
  )
}
