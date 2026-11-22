import type { ListAuditLogsDto } from "@/features/audit/dto/schema"

const COLLECTION = ["audit-logs", "collection"] as const

export const AUDIT_LOGS = {
  // Préfixe de toutes les pages de la liste. Le journal est en lecture seule : aucune mutation de la page ne l'invalide.
  collection: COLLECTION,
  collectionPage: (query: ListAuditLogsDto) =>
    [...COLLECTION, "page", query] as const,
  // Le détail d'une ligne, chargé à son ouverture : une ligne du journal ne change jamais.
  detail: (id: string) => ["audit-logs", "detail", id] as const,
} as const
