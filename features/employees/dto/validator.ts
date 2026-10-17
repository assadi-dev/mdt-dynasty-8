import { updateMyProfileSchema } from "./schema"

export const employeesValidator = {
  validateUpdateMyProfile: (data: unknown) =>
    updateMyProfileSchema.safeParse(data),
}
