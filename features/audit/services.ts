import { AccountsServicesImpl } from "@/features/accounts/services"
import { ValidationError } from "@/lib/errors"

import { auditValidator } from "./dto/validator"
import type { AuditServices } from "./entities/services"
import { ActivitiesMock } from "./mocks/activities"

export const AuditServicesImpl: AuditServices = {
  async listMyActivities(dto = {}) {
    const result = auditValidator.validateListMyActivities(dto)
    if (!result.success) throw new ValidationError(result.error)
    await AccountsServicesImpl.requireUser()
    return ActivitiesMock.list(result.data)
  },

  async getMyActivitySummary(dto = {}) {
    const result = auditValidator.validateActivitySummary(dto)
    if (!result.success) throw new ValidationError(result.error)
    await AccountsServicesImpl.requireUser()
    return ActivitiesMock.summary(result.data.period)
  },
}
