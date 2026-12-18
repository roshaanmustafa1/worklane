export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }
