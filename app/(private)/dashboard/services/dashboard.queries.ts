const ROOT = ["dashboard"] as const

export const DASHBOARD_STATS = {
  summary: [...ROOT, "summary"] as const,
  revenueByZone: (month: number) =>
    [...ROOT, "revenue-by-zone", month] as const,
} as const
