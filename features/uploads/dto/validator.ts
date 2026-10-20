import { receiveUploadSchema } from "./schema"

export const uploadsValidator = {
  validateReceive: (data: unknown) => receiveUploadSchema.safeParse(data),
}
