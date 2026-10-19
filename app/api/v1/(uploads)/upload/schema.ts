import z from "zod"

export const deleteStorageRequestSchema = z.object({
  keys: z.array(z.string()),
})

export type DeleteStorageRequestDto = z.infer<typeof deleteStorageRequestSchema>
