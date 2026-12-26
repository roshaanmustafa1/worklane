import { AuthCard } from "@/features/auth/auth-card"
import { InvitationCard } from "@/features/auth/invitation-card"

export const metadata = { title: "Invitation | TrueTeams" }

export default function Page() {
  return (
    <AuthCard
      title="You have been invited"
      description="Join a workspace to work on its projects with your team."
      footer={{
        text: "Wrong account?",
        href: "/sign-in",
        link: "Sign in with another",
      }}
    >
      <InvitationCard />
    </AuthCard>
  )
}
