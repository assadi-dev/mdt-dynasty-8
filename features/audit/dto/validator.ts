import { activitySummaryPeriodSchema, listMyActivitiesSchema } from "./schema"

export const auditValidator = {
  validateListMyActivities: (data: unknown) =>
    listMyActivitiesSchema.safeParse(data),
  validateActivitySummary: (data: unknown) =>
    activitySummaryPeriodSchema.safeParse(data),
}
