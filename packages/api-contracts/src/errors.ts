import { z } from "zod"
import { nonEmptyStringSchema } from "@worklane/validation"
import type { Result } from "@worklane/types"

export const apiErrorSchema = z.object({
  code: nonEmptyStringSchema,
  message: nonEmptyStringSchema,
  requestId: z.string().optional(),
})

export type ApiError = z.infer<typeof apiErrorSchema>
export type ApiResult<T> = Result<T, ApiError>
