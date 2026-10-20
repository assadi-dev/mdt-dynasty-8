import { deleteStorageRequestSchema, saveMediaSchema } from "./schema"

export const storageRequestValidator = {
  deleteMany: (body: unknown) => deleteStorageRequestSchema.safeParse(body),
  saveMedia: (entries: unknown) => saveMediaSchema.safeParse(entries),
}
