import { z } from "zod"

import { TRANSACTION_COMMERCIAL_MODES } from "@/features/transaction-types/dto/schema"

// Les indicateurs du tableau de bord, tels que la page les lit (`GET /api/v1/dashboard/kpis`). Montants en
// dollars, entiers ; les pourcentages sont des fractions (0.0144 = 1,44 %).

// La période, facultative : les contrats dont la date de début (`startedAt`) tombe entre `from` et `to`, jours
// compris (« 2026-11-01 » et « 2026-11-30 » couvrent tout novembre). Une borne absente n'en pose pas ; sans
// aucune, tous les contrats comptent. Des jours (`AAAA-MM-JJ`), pas des heures : lus à l'heure du serveur.
const DATE_PARAM = /^\d{4}-\d{2}-\d{2}$/

function dayParam(message: string) {
  return (
    z
      .string()
      .trim()
      .refine((value) => value === "" || DATE_PARAM.test(value), { message })
      .refine(
        (value) => {
          if (value === "") return true
          const [year, month, day] = value.split("-").map(Number)
          const date = new Date(year, month - 1, day)
          // « 2026-02-31 » n'existe pas : le jour se recale sur mars.
          return date.getMonth() === month - 1 && date.getDate() === day
        },
        { message }
      )
      // Une valeur vide (`?from=`) vaut « pas de borne ».
      .transform((value) => (value === "" ? undefined : value))
      .optional()
  )
}

export const dashboardKpisSchema = z
  .object({
    from: dayParam("La date de début doit être un jour au format AAAA-MM-JJ."),
    to: dayParam("La date de fin doit être un jour au format AAAA-MM-JJ."),
  })
  .refine(({ from, to }) => !from || !to || from <= to, {
    message: "La date de début ne peut pas suivre la date de fin.",
    path: ["from"],
  })

// Ce que l'appelant fournit (texte de la query string) et ce que le service valide.
export type DashboardKpisDto = z.input<typeof dashboardKpisSchema>
export type DashboardKpisQuery = z.output<typeof dashboardKpisSchema>

// Revenu total (cumulé jusqu'à maintenant, sur les contrats de la période), son évolution depuis le lundi de
// la semaine en cours, les locations et ventes conclues et les clients.
export const DashboardSummarySchema = z.object({
  revenue: z.object({
    total: z.number().int(),
    // Part du revenu gagné depuis `since` dans le revenu d'avant (0 quand il n'y en avait pas).
    deltaRate: z.number(),
    deltaAmount: z.number().int(),
    // Début de la période de comparaison, en ISO (« 2026-09-14 »).
    since: z.string(),
  }),
  // Locations et ventes conclues dans la période (toutes, sans période).
  rentals: z.number().int(),
  sales: z.number().int(),
  clients: z.object({
    total: z.number().int(),
    deltaRate: z.number(),
  }),
})

// Le chiffre d'affaires d'un type de transaction (« Location LS », « Ventes Blaine County »…) sur les contrats de
// la période.
export const TransactionTypeRevenueSchema = z.object({
  transactionTypeId: z.string(),
  name: z.string(),
  commercialMode: z.enum(TRANSACTION_COMMERCIAL_MODES),
  amount: z.number().int(),
})

export const RevenueByTransactionTypeSchema = z.object({
  // Tous les types, dans leur ordre d'affichage, y compris ceux qui n'ont rien rapporté.
  types: z.array(TransactionTypeRevenueSchema),
})

// Les contrats de la période qui ont commencé un jour de la semaine donné : `weekday` va de 0 (lundi) à 6
// (dimanche), jour de `startedAt` à l'heure du serveur. `rentalsAmount` et `salesAmount` sont ce que ces contrats
// ont rapporté jusqu'à maintenant (même calcul que le revenu total : les loyers cumulés des locations, le prix des
// ventes), en dollars.
export const WeekdayActivitySchema = z.object({
  weekday: z.number().int().min(0).max(6),
  rentals: z.number().int(),
  sales: z.number().int(),
  rentalsAmount: z.number().int(),
  salesAmount: z.number().int(),
})

// Un vendeur du classement : ses contrats de la période (locations, ventes) et le revenu qu'ils ont rapporté.
export const TopContributorSchema = z.object({
  employeeId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  rentals: z.number().int(),
  sales: z.number().int(),
  amount: z.number().int(),
})

// Une opération récente : le bien, le type de transaction (« Location LS »), le type de bien (« Appartement », `null`
// pour un bien sans type), son total et le moment où elle a commencé.
export const LatestTransactionSchema = z.object({
  transactionId: z.string(),
  propertyName: z.string(),
  propertyTypeName: z.string().nullable(),
  transactionTypeName: z.string(),
  commercialMode: z.enum(TRANSACTION_COMMERCIAL_MODES),
  total: z.number().int(),
  startedAt: z.coerce.date(),
})

export const DashboardKpisSchema = z.object({
  summary: DashboardSummarySchema,
  revenueByTransactionType: RevenueByTransactionTypeSchema,
  // Toujours sept entrées, du lundi au dimanche.
  activityByWeekday: z.array(WeekdayActivitySchema).length(7),
  // Du plus gros revenu au plus petit, au plus `TOP_CONTRIBUTORS_LIMIT` vendeurs.
  topContributors: z.array(TopContributorSchema),
  // Les plus récentes d'abord, au plus `LATEST_TRANSACTIONS_LIMIT`.
  latestTransactions: z.array(LatestTransactionSchema),
})

export const TOP_CONTRIBUTORS_LIMIT = 10
export const LATEST_TRANSACTIONS_LIMIT = 10

export type DashboardSummary = z.infer<typeof DashboardSummarySchema>
export type TransactionTypeRevenue = z.infer<
  typeof TransactionTypeRevenueSchema
>
export type RevenueByTransactionType = z.infer<
  typeof RevenueByTransactionTypeSchema
>
export type WeekdayActivity = z.infer<typeof WeekdayActivitySchema>
export type TopContributor = z.infer<typeof TopContributorSchema>
export type LatestTransaction = z.infer<typeof LatestTransactionSchema>
export type DashboardKpis = z.infer<typeof DashboardKpisSchema>
