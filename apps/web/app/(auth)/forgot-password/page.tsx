import { AuthCard } from "@/features/auth/auth-card"
import { AuthForm } from "@/features/auth/auth-form"

export const metadata = { title: "Forgot password | TrueTeams" }

export default function Page() {
  return (
    <AuthCard
      title="Forgot your password?"
      description="Enter your email to get a link for a new one."
      footer={{
        text: "Remembered it?",
        href: "/sign-in",
        link: "Back to sign in",
      }}
    >
      <AuthForm mode="forgot" />
    </AuthCard>
  )
}
