import { publishGallerySchema } from "./schema"

export const galleryValidator = {
  validatePublish: (data: unknown) => publishGallerySchema.safeParse(data),
}
