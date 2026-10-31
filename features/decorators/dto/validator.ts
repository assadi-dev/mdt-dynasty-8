import {
  createDecoratorSchema,
  decoratorIdSchema,
  deleteManyDecoratorsSchema,
  listDecoratorsSchema,
  updateDecoratorPhotoSchema,
  updateDecoratorSchema,
} from "./schema"

export const decoratorsValidator = {
  validateId: (data: unknown) => decoratorIdSchema.safeParse(data),
  validateCreate: (data: unknown) => createDecoratorSchema.safeParse(data),
  validateUpdate: (data: unknown) => updateDecoratorSchema.safeParse(data),
  validateUpdatePhoto: (data: unknown) =>
    updateDecoratorPhotoSchema.safeParse(data),
  validateList: (data: unknown) => listDecoratorsSchema.safeParse(data),
  validateDeleteMany: (data: unknown) =>
    deleteManyDecoratorsSchema.safeParse(data),
}
