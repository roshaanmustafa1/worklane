import { ThemeSwitcher } from "@/components/theme-switcher"
import { connected } from "../api/client"
import { useWorkspace } from "../dashboard/context"
import { notificationKinds } from "../dashboard/modules"
import { Card } from "../dashboard/shared"
import { RecordForm } from "../views/record-form"

const kindNames = {
  comments: "Comments",
  completions: "Completed and reopened tasks",
  updates: "Other task updates",
}

export function Preferences() {
  const { data, save } = useWorkspace()
  const { preferences } = data
  return (
    <>
      <section aria-label="Profile" className="space-y-2">
        <h2 className="font-semibold">Profile</h2>
        <RecordForm
          key={data.viewer.name}
          label="Profile"
          submitLabel="Save profile"
          fields={[
            {
              name: "displayName",
              label: connected ? "Your name" : "Display name in this workspace",
              maxLength: 60,
              required: true,
              value: data.viewer.name,
            },
          ]}
          toChange={(value) => ({
            type: "preferences",
            preferences: {
              ...preferences,
              displayName: value("displayName"),
            },
          })}
        />
      </section>
      <Card title="Appearance">
        <div className="border-t py-3">
          <ThemeSwitcher />
        </div>
      </Card>
      <Card title="Notifications">
        <fieldset className="space-y-2 border-t py-3 text-sm">
          <legend className="sr-only">Show notifications for</legend>
          {notificationKinds.map((kind) => (
            <label key={kind} className="flex gap-3">
              <input
                type="checkbox"
                className="size-4 accent-primary"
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
              {kindNames[kind]}
            </label>
          ))}
        </fieldset>
      </Card>
    </>
  )
}
