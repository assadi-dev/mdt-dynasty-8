import z from "zod"

export const deleteStorageRequestSchema = z.object({
  keys: z.array(z.string()),
})

export type DeleteStorageRequestDto = z.infer<typeof deleteStorageRequestSchema>

export const saveMediaSchema = z.object({
  key: z.string(),
  file: z.instanceof(File),
  extension: z.string(),
})

export type SaveMediaDto = z.infer<typeof saveMediaSchema>
