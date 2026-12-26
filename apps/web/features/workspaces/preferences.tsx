import { LanguageSwitcher } from "@/components/language-switcher"
import { ThemeSwitcher } from "@/components/theme-switcher"
import { connected } from "../api/client"
import { useWorkspace } from "../dashboard/context"
import { notificationKinds } from "../dashboard/modules"
import { PasswordCard } from "./password-card"
import { ProfileCard } from "./profile-card"
import { SettingsSection } from "./settings-section"
import { useTranslation } from "react-i18next"

const kindNames = {
  comments: "Comments",
  completions: "Completed and reopened tasks",
  updates: "Other task updates",
}

export function Preferences() {
  const { t } = useTranslation()
  const { data, save } = useWorkspace()
  const { preferences } = data
  return (
    <>
      <ProfileCard />
      {connected && <PasswordCard />}
      <SettingsSection
        title={t("Appearance")}
        description={t("How TrueTeams looks on this device.")}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm font-medium">
          {t("Color theme")}
          <ThemeSwitcher />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t p-5 text-sm font-medium">
          {t("Language")}
          <LanguageSwitcher />
        </div>
      </SettingsSection>
      <SettingsSection
        title={t("Notifications")}
        description={t("Choose what you want to hear about.")}
      >
        <fieldset className="divide-y text-sm">
          <legend className="sr-only">{t("Show notifications for")}</legend>
          {notificationKinds.map((kind) => (
            <label
              key={kind}
              className="flex cursor-pointer items-center justify-between gap-4 px-5 py-3.5 font-medium hover:bg-muted/50"
            >
              {t(kindNames[kind])}
              <input
                type="checkbox"
                role="switch"
                className="relative h-5 w-9 shrink-0 cursor-pointer appearance-none rounded-full bg-input/60 transition-colors before:absolute before:start-0.5 before:top-0.5 before:size-4 before:rounded-full before:bg-white before:shadow-sm before:transition-transform checked:bg-primary checked:before:translate-x-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rtl:checked:before:-translate-x-4"
                checked={!preferences.muted.includes(kind)}
                onChange={(event) =>
                  save({
                    type: "preferences",
                    preferences: {
                      ...preferences,
                      muted: event.target.checked
                        ? preferences.muted.filter((k) => k !== kind)
                        : [...preferences.muted, kind],
                    },
                  })
                }
              />
            </label>
          ))}
        </fieldset>
      </SettingsSection>
    </>
  )
}
