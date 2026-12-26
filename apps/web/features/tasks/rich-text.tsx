import { Fragment, type ReactNode } from "react"

/** **bold**, _italic_ and web links. Text is only ever rendered as text. */
function inline(line: string): ReactNode {
  return line
    .split(/(\*\*[^*]+\*\*|\b_[^_]+_\b|https?:\/\/[^\s]+)/g)
    .map((part, index) => {
      if (/^\*\*[^*]+\*\*$/.test(part))
        return <strong key={index}>{part.slice(2, -2)}</strong>
      if (/^_[^_]+_$/.test(part))
        return <em key={index}>{part.slice(1, -1)}</em>
      if (/^https?:\/\//.test(part))
        return (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noreferrer"
            className="text-primary underline"
          >
            {part}
          </a>
        )
      return <Fragment key={index}>{part}</Fragment>
    })
}

/** A comment's text, with lines that start "- " shown as a list. */
export function RichText({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let list: ReactNode[] = []
  const closeList = () => {
    if (!list.length) return
    blocks.push(
      <ul key={blocks.length} className="list-disc ps-5">
        {list}
      </ul>
    )
    list = []
  }
  text.split("\n").forEach((line, index) => {
    if (line.startsWith("- "))
      list.push(<li key={index}>{inline(line.slice(2))}</li>)
    else {
      closeList()
      blocks.push(
        <p key={blocks.length} className="min-h-6 whitespace-pre-wrap">
          {inline(line)}
        </p>
      )
    }
  })
  closeList()
  return <div className="text-sm leading-6 wrap-anywhere">{blocks}</div>
}
