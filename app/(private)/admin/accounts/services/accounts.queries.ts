import type { ListAccountsDto } from "@/features/accounts/dto/schema"

const COLLECTION = ["accounts", "collection"] as const

export const ACCOUNTS = {
  // Préfixe de toutes les pages de la liste : l'invalider après une mutation les recharge toutes.
  // Les mutations de la page Employés l'invalident aussi (un compte naît, change ou part avec sa fiche).
  collection: COLLECTION,
  collectionPage: (query: ListAccountsDto) =>
    [...COLLECTION, "page", query] as const,
} as const
