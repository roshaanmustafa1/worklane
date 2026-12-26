import { Reveal } from "@/components/ui/reveal"
import { useState } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { useWorkspace } from "../dashboard/context"
import type { Note } from "../dashboard/modules"
import { canWrite } from "../dashboard/modules"
import { Card, Empty } from "../dashboard/shared"
import { TaskTime } from "../tasks/task-discussion"
import { RecordForm } from "./record-form"
import { useTranslation } from "react-i18next"

export function DocumentsView() {
  const { t } = useTranslation()
  const { data, save } = useWorkspace()
  const [query, setQuery] = useState("")
  const [project, setProject] = useState("")
  const [selected, setSelected] = useState("")
  // "": not editing; "new": a new document; otherwise the edited id.
  const [editing, setEditing] = useState("")
  const needle = query.trim().toLowerCase()
  const documents = data.documents.filter(
    (d) =>
      (!project || d.project === project) &&
      (d.title + " " + d.body).toLowerCase().includes(needle)
  )
  const current = data.documents.find((d) => d.id === selected)
  const projectName = (id: string) =>
    data.projects.find((p) => p.id === id)?.name ?? t("Workspace")
  function form(document?: Note) {
    return (
      <RecordForm
        key={document?.id ?? "new"}
        label={document ? t("Edit document") : t("New document")}
        submitLabel={t("Save document")}
        cancel={() => setEditing("")}
        done={() => setEditing("")}
        fields={[
          {
            name: "title",
            label: "Title",
            required: true,
            maxLength: 120,
            value: document?.title,
          },
          {
            name: "project",
            label: "Project",
            type: "select",
            value: document?.project ?? project,
            options: [
              { value: "", label: t("Whole workspace") },
              ...data.projects.map((p) => ({ value: p.id, label: p.name })),
            ],
          },
          {
            name: "body",
            label: "Text",
            type: "textarea",
            maxLength: 20000,
            value: document?.body,
          },
        ]}
        toChange={(value) => ({
          type: "save-document",
          ...(document ? { id: document.id } : {}),
          fields: {
            title: value("title"),
            body: value("body"),
            project: value("project"),
          },
        })}
      />
    )
  }
  function remove(document: Note) {
    if (
      !window.confirm(
        t('Delete the document "{{name}}"?', { name: document.title })
      )
    )
      return
    void save({ type: "remove", collection: "documents", id: document.id })
    setSelected("")
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {canWrite(data.viewer.role) && (
          <Button onClick={() => setEditing("new")}>
            <Plus aria-hidden />
            {t("New document")}
          </Button>
        )}
        <div className="min-w-44 flex-1">
          <Input
            type="search"
            aria-label={t("Search documents")}
            placeholder={t("Search documents")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select
          aria-label={t("Project")}
          value={project}
          onChange={(e) => setProject(e.target.value)}
        >
          <option value="">{t("All documents")}</option>
          {data.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </div>
      <Reveal open={editing === "new"}>{form()}</Reveal>
      {current &&
        (editing === current.id ? (
          form(current)
        ) : (
          <Card
            title={current.title}
            action={
              canWrite(data.viewer.role) && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(current.id)}
                  >
                    {t("Edit")}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => remove(current)}
                  >
                    {t("Delete")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelected("")}
                  >
                    {t("Close")}
                  </Button>
                </div>
              )
            }
          >
            <p className="border-t py-3 text-sm leading-6 wrap-anywhere whitespace-pre-wrap">
              {current.body || t("This document is empty.")}
            </p>
          </Card>
        ))}
      <Card title={t("Documents")}>
        <ul className="stagger">
          {documents.map((document) => (
            <li key={document.id} className="border-t py-3 text-sm">
              <button
                className="block cursor-pointer text-start font-medium wrap-anywhere hover:text-primary"
                aria-current={selected === document.id ? "true" : undefined}
                onClick={() => {
                  setSelected(document.id)
                  setEditing("")
                }}
              >
                {document.title}
              </button>
              <p className="text-xs text-muted-foreground">
                {projectName(document.project)} {t("· Updated")}{" "}
                <TaskTime time={document.updated} />
              </p>
            </li>
          ))}
        </ul>
        {!documents.length && (
          <Empty>
            {data.documents.length
              ? t("No documents match.")
              : t("No documents yet.")}
          </Empty>
        )}
      </Card>
    </>
  )
}
