import { z } from "zod"
import { nonEmptyStringSchema } from "@trueteams/validation"
import type { Result } from "@trueteams/types"

export const apiErrorSchema = z.object({
  code: nonEmptyStringSchema,
  message: nonEmptyStringSchema,
  requestId: z.string().optional(),
})

export type ApiError = z.infer<typeof apiErrorSchema>
export type ApiResult<T> = Result<T, ApiError>
