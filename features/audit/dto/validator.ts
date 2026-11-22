import {
  activitySummaryPeriodSchema,
  auditLogIdSchema,
  listAuditLogsSchema,
  listMyActivitiesSchema,
  recordAuditSchema,
} from "./schema"

export const auditValidator = {
  validateListMyActivities: (data: unknown) =>
    listMyActivitiesSchema.safeParse(data),
  validateActivitySummary: (data: unknown) =>
    activitySummaryPeriodSchema.safeParse(data),
  validateRecord: (data: unknown) => recordAuditSchema.safeParse(data),
  validateList: (data: unknown) => listAuditLogsSchema.safeParse(data),
  validateId: (data: unknown) => auditLogIdSchema.safeParse(data),
}
