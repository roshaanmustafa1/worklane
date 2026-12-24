import type { NewFile } from "../dashboard/model"

export const FILE_LIMIT = 2 * 1024 * 1024
export const ACCEPTED =
  "image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"

export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? Math.max(1, Math.round(bytes / 1024)) + " KB"
    : (bytes / (1024 * 1024)).toFixed(1) + " MB"

/** The chosen files as they are saved; throws if one is empty or too large. */
export async function readFiles(list: FileList): Promise<NewFile[]> {
  const files = [...list]
  if (files.some((file) => !file.size || file.size > FILE_LIMIT))
    throw new Error("Each file must be 2 MB or smaller.")
  return Promise.all(
    files.map(
      (file) =>
        new Promise<NewFile>((resolve, reject) => {
          const reader = new FileReader()
          reader.onerror = () => reject(new Error("Could not read the file."))
          reader.onload = () =>
            resolve({
              name: file.name.slice(0, 200),
              type: file.type,
              size: file.size,
              url: String(reader.result),
            })
          reader.readAsDataURL(file)
        })
    )
  )
}
