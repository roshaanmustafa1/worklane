import { AuthCard } from "@/features/auth/auth-card"
import { AuthForm } from "@/features/auth/auth-form"

export const metadata = { title: "Sign in | Worklane" }

export default function Page() {
  return (
    <AuthCard
      title="Sign in"
      description="Welcome back. Enter your details to continue."
      footer={{
        text: "New to Worklane?",
        href: "/sign-up",
        link: "Create an account",
      }}
    >
      <AuthForm mode="sign-in" />
    </AuthCard>
  )
}
