import { deleteStorageRequestSchema } from "./schema"

export const storageRequestValidator = {
  deleteMany: (body: unknown) => deleteStorageRequestSchema.safeParse(body),
}
