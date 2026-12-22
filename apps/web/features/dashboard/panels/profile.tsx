import Link from "next/link"
import { ChevronRight, LogOut, Settings, SunMoon, X } from "lucide-react"
import { ThemeSwitcher } from "@/components/theme-switcher"
import { DialogClose } from "@/components/ui/dialog"
import { connected, signOut } from "../../api/client"
import { useWorkspace } from "../context"
import { roleName } from "../modules"
import { Avatar } from "../shared"

const row =
  "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm font-medium hover:bg-muted focus-visible:outline-ring"

export function Profile() {
  const { data, navigate } = useWorkspace()
  const { viewer } = data
  return (
    <div>
      <div className="relative h-20 bg-linear-to-r from-primary/80 to-primary/30">
        <DialogClose
          aria-label="Close dialog"
          className="absolute end-3 top-3 grid size-7 cursor-pointer place-items-center rounded-full bg-card/90 hover:bg-card focus-visible:outline-ring"
        >
          <X className="size-4" aria-hidden />
        </DialogClose>
      </div>
      <div className="flex flex-col items-center px-5 pb-4 text-center">
        <Avatar
          member={viewer}
          className="relative -mt-10 size-20 text-2xl shadow-raised ring-4 ring-popover"
        />
        <p className="mt-3 text-lg font-semibold tracking-tight wrap-anywhere">
          {viewer.name}
        </p>
        <p className="text-sm wrap-anywhere text-muted-foreground">
          {data.workspace.name}
        </p>
        <span className="mt-2 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
          {roleName(viewer.role)}
        </span>
      </div>
      <div className="border-t p-2">
        <button
          type="button"
          className={row}
          onClick={() => navigate("Settings")}
        >
          <Settings className="size-4 text-muted-foreground" aria-hidden />
          <span className="me-auto">Account settings</span>
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
        </button>
        <div className="flex items-center gap-3 px-3 py-1 text-sm font-medium">
          <SunMoon className="size-4 text-muted-foreground" aria-hidden />
          <span className="me-auto">Appearance</span>
          <ThemeSwitcher />
        </div>
      </div>
      <div className="border-t p-2">
        {connected ? (
          <button
            type="button"
            className={row + " text-destructive hover:bg-destructive/10"}
            onClick={() => signOut()}
          >
            <LogOut className="size-4" aria-hidden />
            Sign out
          </button>
        ) : (
          <Link href="/sign-in" className={row + " text-primary"}>
            <LogOut className="size-4" aria-hidden />
            Preview account screens
          </Link>
        )}
      </div>
    </div>
  )
}
