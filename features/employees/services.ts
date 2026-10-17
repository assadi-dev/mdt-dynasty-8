import { AccountsServicesImpl } from "@/features/accounts/services"
import { ValidationError } from "@/lib/errors"

import { employeesValidator } from "./dto/validator"
import type { EmployeesServices } from "./entities/services"
import { EmployeeProfileMock } from "./mocks/profile"

export const EmployeesServicesImpl: EmployeesServices = {
  async getMyProfile() {
    const currentUser = await AccountsServicesImpl.requireUser()
    return EmployeeProfileMock.get(currentUser)
  },

  async updateMyProfile(dto) {
    const result = employeesValidator.validateUpdateMyProfile(dto)
    if (!result.success) throw new ValidationError(result.error)
    const currentUser = await AccountsServicesImpl.requireUser()
    return EmployeeProfileMock.update(currentUser, result.data)
  },
}
