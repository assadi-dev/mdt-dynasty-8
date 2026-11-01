import type { TransactionStatus } from "@/features/transactions/dto/schema"

// Ce que l'utilisateur connecté peut faire sur les locations et ventes, calculé côté serveur
// (`services/transactions.abilities.ts`) : la page masque les actions refusées, l'API refuse vraiment.
export type TransactionAbilities = {
  canRead: boolean
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}

// Les trois listes du panneau « Filtres » (maquette `L5HWkI`), au format de l'API : `categoryId` est la
// catégorie du **bien**, `transactionTypeId` le type de la transaction (« Location LS »). `null` : pas de filtre.
export type TransactionFilters = {
  categoryId: string | null
  transactionTypeId: string | null
  status: TransactionStatus | null
}
