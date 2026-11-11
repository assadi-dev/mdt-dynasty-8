import { dashboardKpisSchema, dashboardRevenueByZoneSchema } from "./schema"

export const dashboardValidator = {
  validateKpis: (data: unknown) => dashboardKpisSchema.safeParse(data),
  validateRevenueByZone: (data: unknown) =>
    dashboardRevenueByZoneSchema.safeParse(data),
}
