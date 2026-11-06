import { publishFeaturedPropertiesSchema } from "./schema"

export const featuredPropertiesValidator = {
  validatePublish: (data: unknown) =>
    publishFeaturedPropertiesSchema.safeParse(data),
}
