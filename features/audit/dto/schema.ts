import { z } from "zod"

// Catégories d'activité, dans l'ordre des filtres de « Mon profil ».
export const ACTIVITY_TYPES = [
  "sale",
  "rental",
  "property",
  "client",
  "account",
] as const

export const ACTIVITY_FILTERS = ["all", ...ACTIVITY_TYPES] as const

export const ACTIVITY_PERIODS = ["7d", "30d", "90d"] as const

export const ACTIVITIES_PAGE_SIZE = 8
const SEARCH_MAX_LENGTH = 100

export const ActivityTypeSchema = z.enum(ACTIVITY_TYPES)
export const ActivityFilterSchema = z.enum(ACTIVITY_FILTERS)
export const ActivityPeriodSchema = z.enum(ACTIVITY_PERIODS)

export type ActivityType = z.infer<typeof ActivityTypeSchema>
export type ActivityFilter = z.infer<typeof ActivityFilterSchema>
export type ActivityPeriod = z.infer<typeof ActivityPeriodSchema>

// Une action de l'utilisateur connecté (vente, bien ajouté, connexion…).
export const ActivitySchema = z.object({
  id: z.string(),
  type: ActivityTypeSchema,
  title: z.string(),
  description: z.string(),
  // Montant de l'opération ; `perMonth` pour un loyer.
  amount: z.object({ value: z.number(), perMonth: z.boolean() }).nullable(),
  occurredAt: z.date(),
})

export type Activity = z.infer<typeof ActivitySchema>

export const ActivityPageSchema = z.object({
  items: z.array(ActivitySchema),
  // Nombre d'activités qui correspondent aux filtres, toutes pages confondues.
  total: z.number().int(),
  // Décalage de la page suivante, null à la dernière.
  nextOffset: z.number().int().nullable(),
})

export type ActivityPage = z.infer<typeof ActivityPageSchema>

export const ACTIVITY_KPI_KEYS = [
  "sales",
  "rentals",
  "properties",
  "clients",
] as const

export const ActivitySummarySchema = z.object({
  period: ActivityPeriodSchema,
  kpis: z.array(
    z.object({
      key: z.enum(ACTIVITY_KPI_KEYS),
      value: z.number().int(),
      // Écart avec la période précédente de même durée.
      delta: z.number().int(),
    })
  ),
})

export type ActivitySummary = z.infer<typeof ActivitySummarySchema>

// Filtres de la liste. Les valeurs absentes prennent leur défaut.
export const listMyActivitiesSchema = z.object({
  type: ActivityFilterSchema.default("all"),
  search: z.string().trim().max(SEARCH_MAX_LENGTH).default(""),
  period: ActivityPeriodSchema.default("30d"),
  offset: z.number().int().min(0).default(0),
})

export type ListMyActivitiesDto = z.input<typeof listMyActivitiesSchema>

export const activitySummaryPeriodSchema = z.object({
  period: ActivityPeriodSchema.default("30d"),
})

export type ActivitySummaryDto = z.input<typeof activitySummaryPeriodSchema>
