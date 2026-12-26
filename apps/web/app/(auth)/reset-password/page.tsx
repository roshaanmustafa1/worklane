import { AuthCard } from "@/features/auth/auth-card"
import { AuthForm } from "@/features/auth/auth-form"

export const metadata = { title: "Reset password | TrueTeams" }

export default function Page() {
  return (
    <AuthCard
      title="Choose a new password"
      description="You will use it the next time you sign in."
      footer={{
        text: "Link not working?",
        href: "/forgot-password",
        link: "Request a new one",
      }}
    >
      <AuthForm mode="reset" />
    </AuthCard>
  )
}
