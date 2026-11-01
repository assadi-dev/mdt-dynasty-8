const ROOT = ["dashboard"] as const

export const DASHBOARD_STATS = {
  summary: [...ROOT, "summary"] as const,
  revenueByTransactionType: [...ROOT, "revenue-by-transaction-type"] as const,
} as const
