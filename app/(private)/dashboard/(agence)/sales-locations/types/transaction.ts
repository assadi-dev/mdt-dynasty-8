import type { TransactionStatus } from "@/features/transactions/dto/schema"

// Ce que l'utilisateur connecté peut faire sur les locations et ventes, calculé côté serveur
// (`services/transactions.abilities.ts`) : la page masque les actions refusées, l'API refuse vraiment.
export type TransactionAbilities = {
  canRead: boolean
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}

// Les listes du panneau « Filtres » (maquette `L5HWkI`, plus le secteur), au format de l'API : `categoryId` est la
// catégorie du **bien** (un seul choix) ; les trois autres sont **à choix multiple** (l'un ou l'autre) :
// `transactionTypeIds` les types de la transaction (« Location LS »), `zoneIds` les secteurs de la **marge** de la
// transaction (`TRANSACTION_TYPE_NO_ZONE` : « Sans secteur ») et `statuses` les statuts. `null` (ou une liste vide) :
// pas de filtre.
export type TransactionFilters = {
  categoryId: string | null
  transactionTypeIds: string[]
  zoneIds: string[]
  statuses: TransactionStatus[]
}
