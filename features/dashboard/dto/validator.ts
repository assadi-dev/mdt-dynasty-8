import { dashboardKpisSchema } from "./schema"

export const dashboardValidator = {
  validateKpis: (data: unknown) => dashboardKpisSchema.safeParse(data),
}
