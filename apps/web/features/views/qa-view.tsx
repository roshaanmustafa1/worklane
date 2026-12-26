import { Reveal } from "@/components/ui/reveal"
import { useState } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { useWorkspace } from "../dashboard/context"
import {
  canWrite,
  issueStatuses,
  severities,
  testResults,
  type Issue,
  type TestCase,
} from "../dashboard/modules"
import { Card, Empty } from "../dashboard/shared"
import { RecordForm, type Field } from "./record-form"
import { useTranslation } from "react-i18next"

export function QaView() {
  const { t: tr } = useTranslation()
  const { data, save, open } = useWorkspace()
  const [tab, setTab] = useState<"Issues" | "Test cases">("Issues")
  const [editing, setEditing] = useState("")
  const [status, setStatus] = useState("")
  const [severity, setSeverity] = useState("")
  const [result, setResult] = useState("")
  const writes = canWrite(data.viewer.role)
  const close = () => setEditing("")
  const projectOptions = [
    { value: "", label: tr("No project") },
    ...data.projects.map((p) => ({ value: p.id, label: p.name })),
  ]
  const projectName = (id: string) =>
    data.projects.find((p) => p.id === id)?.name ?? tr("No project")
  function remove(
    collection: "issues" | "testCases",
    id: string,
    name: string
  ) {
    if (window.confirm(tr('Delete "{{name}}"?', { name })))
      void save({ type: "remove", collection, id })
  }
  function issueForm(issue?: Issue) {
    const fields: Field[] = [
      {
        name: "title",
        label: "Title",
        required: true,
        maxLength: 120,
        value: issue?.title,
      },
      {
        name: "severity",
        label: "Severity",
        type: "select",
        options: severities,
        value: issue?.severity ?? "Medium",
      },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: issueStatuses,
        value: issue?.status ?? "Open",
      },
      {
        name: "owner",
        label: "Assignee",
        type: "select",
        options: data.members.map((m) => ({ value: m.id, label: m.name })),
        value: issue?.owner ?? data.viewer.id,
      },
      {
        name: "project",
        label: "Project",
        type: "select",
        options: projectOptions,
        value: issue?.project,
      },
      {
        name: "task",
        label: "Related task",
        type: "select",
        options: [
          { value: "", label: tr("None") },
          ...data.tasks.map((t) => ({ value: t.id, label: t.title })),
        ],
        value: issue?.task,
      },
      {
        name: "description",
        label: "Description",
        type: "textarea",
        maxLength: 5000,
        value: issue?.description,
      },
    ]
    return (
      <RecordForm
        key={issue?.id ?? "new"}
        label={issue ? tr("Edit issue") : tr("New issue")}
        submitLabel={tr("Save issue")}
        fields={fields}
        cancel={close}
        done={close}
        toChange={(value) => ({
          type: "save-issue",
          ...(issue ? { id: issue.id } : {}),
          fields: {
            title: value("title"),
            description: value("description"),
            severity:
              severities.find((s) => s === value("severity")) ?? "Medium",
            status: issueStatuses.find((s) => s === value("status")) ?? "Open",
            owner: value("owner"),
            project: value("project"),
            task: value("task"),
          },
        })}
      />
    )
  }
  function testForm(test?: TestCase) {
    return (
      <RecordForm
        key={test?.id ?? "new"}
        label={test ? tr("Edit test case") : tr("New test case")}
        submitLabel={tr("Save test case")}
        cancel={close}
        done={close}
        fields={[
          {
            name: "title",
            label: "Title",
            required: true,
            maxLength: 120,
            value: test?.title,
          },
          {
            name: "project",
            label: "Project",
            type: "select",
            options: projectOptions,
            value: test?.project,
          },
          {
            name: "steps",
            label: "Steps and expected result",
            type: "textarea",
            maxLength: 5000,
            value: test?.steps,
          },
        ]}
        toChange={(value) => ({
          type: "save-test",
          ...(test ? { id: test.id } : {}),
          fields: {
            title: value("title"),
            steps: value("steps"),
            project: value("project"),
          },
        })}
      />
    )
  }
  const issues = data.issues.filter(
    (i) =>
      (!status || i.status === status) && (!severity || i.severity === severity)
  )
  const tests = data.testCases.filter((t) => !result || t.result === result)
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full border bg-muted p-1">
          {(["Issues", "Test cases"] as const).map((name) => (
            <Button
              key={name}
              variant="ghost"
              size="sm"
              aria-pressed={tab === name}
              onClick={() => {
                setTab(name)
                close()
              }}
              className="aria-pressed:bg-card aria-pressed:shadow-xs"
            >
              {tr(name)}
            </Button>
          ))}
        </div>
        {writes && (
          <Button onClick={() => setEditing("new")}>
            <Plus aria-hidden />
            {tab === "Issues" ? tr("New issue") : tr("New test case")}
          </Button>
        )}
        {tab === "Issues" && (
          <>
            <Select
              aria-label={tr("Status")}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">{tr("All statuses")}</option>
              {issueStatuses.map((s) => (
                <option key={s} value={s}>
                  {tr(s)}
                </option>
              ))}
            </Select>
            <Select
              aria-label={tr("Severity")}
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
            >
              <option value="">{tr("All severities")}</option>
              {severities.map((s) => (
                <option key={s} value={s}>
                  {tr(s)}
                </option>
              ))}
            </Select>
          </>
        )}
        {tab === "Test cases" && (
          <Select
            aria-label={tr("Result")}
            value={result}
            onChange={(e) => setResult(e.target.value)}
          >
            <option value="">{tr("All results")}</option>
            {testResults.map((r) => (
              <option key={r} value={r}>
                {tr(r)}
              </option>
            ))}
          </Select>
        )}
      </div>
      <Reveal open={editing === "new"}>
        {tab === "Issues" ? issueForm() : testForm()}
      </Reveal>
      {tab === "Issues" ? (
        <Card
          title={tr("Issues")}
          className="motion-safe:animate-in motion-safe:duration-400 motion-safe:fade-in"
        >
          <ul className="stagger">
            {issues.map((issue) => {
              const task = data.tasks.find((t) => t.id === issue.task)
              return (
                <li key={issue.id} className="border-t py-3 text-sm">
                  {editing === issue.id ? (
                    issueForm(issue)
                  ) : (
                    <div className="space-y-1">
                      <p className="font-medium wrap-anywhere">{issue.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {tr(issue.severity)} · {tr(issue.status)} ·{" "}
                        {data.members.find((m) => m.id === issue.owner)?.name} ·{" "}
                        {projectName(issue.project)}
                      </p>
                      {issue.description && (
                        <p className="wrap-anywhere whitespace-pre-wrap">
                          {issue.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {task && (
                          <Button
                            variant="link"
                            size="xs"
                            onClick={() => open(task)}
                          >
                            {task.title}
                          </Button>
                        )}
                        {writes && (
                          <>
                            <Button
                              variant="ghost"
                              aria-label={tr("Edit {{name}}", {
                                name: issue.title,
                              })}
                              size="xs"
                              onClick={() => setEditing(issue.id)}
                            >
                              {tr("Edit")}
                            </Button>
                            <Button
                              variant="destructive"
                              aria-label={tr("Delete {{name}}", {
                                name: issue.title,
                              })}
                              size="xs"
                              onClick={() =>
                                remove("issues", issue.id, issue.title)
                              }
                            >
                              {tr("Delete")}
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {!issues.length && <Empty>{tr("No issues to show.")}</Empty>}
        </Card>
      ) : (
        <Card
          title={tr("Test cases")}
          action={
            <span className="text-xs text-muted-foreground">
              {tr("Results are recorded by hand")}
            </span>
          }
        >
          <ul className="stagger">
            {tests.map((test) => (
              <li key={test.id} className="border-t py-3 text-sm">
                {editing === test.id ? (
                  testForm(test)
                ) : (
                  <div className="space-y-2">
                    <p className="font-medium wrap-anywhere">{test.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {projectName(test.project)}
                    </p>
                    {test.steps && (
                      <p className="wrap-anywhere whitespace-pre-wrap">
                        {test.steps}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        aria-label={tr("Result of {{name}}", {
                          name: test.title,
                        })}
                        disabled={!writes}
                        value={test.result}
                        onChange={(e) => {
                          const next = testResults.find(
                            (r) => r === e.target.value
                          )
                          if (next)
                            void save({
                              type: "test-result",
                              id: test.id,
                              result: next,
                            })
                        }}
                      >
                        {testResults.map((r) => (
                          <option key={r} value={r}>
                            {tr(r)}
                          </option>
                        ))}
                      </Select>
                      {writes && (
                        <>
                          <Button
                            variant="ghost"
                            aria-label={tr("Edit {{name}}", {
                              name: test.title,
                            })}
                            size="xs"
                            onClick={() => setEditing(test.id)}
                          >
                            {tr("Edit")}
                          </Button>
                          <Button
                            variant="destructive"
                            aria-label={tr("Delete {{name}}", {
                              name: test.title,
                            })}
                            size="xs"
                            onClick={() =>
                              remove("testCases", test.id, test.title)
                            }
                          >
                            {tr("Delete")}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
          {!tests.length && <Empty>{tr("No test cases to show.")}</Empty>}
        </Card>
      )}
    </>
  )
}
