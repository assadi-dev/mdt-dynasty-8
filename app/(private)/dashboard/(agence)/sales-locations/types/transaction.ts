import type { Client } from "@/features/clients/dto/schema"
import type { Tax } from "@/features/taxes/dto/schema"
import type { TransactionStatus } from "@/features/transactions/dto/schema"
import type { TransactionType } from "@/features/transaction-types/dto/schema"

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

// Les choix du formulaire, réduits à ce qu'il affiche : une fiche chargée par les listes, ou, en modification, la
// copie que la transaction a enregistrée.
export type TransactionClientChoice = Pick<
  Client,
  "id" | "firstName" | "lastName"
> & { phone: string | null }

export type TransactionTypeChoice = Pick<
  TransactionType,
  "id" | "name" | "value" | "operator" | "commercialMode"
>

export type TaxChoice = Pick<
  Tax,
  "id" | "name" | "type" | "value" | "description"
>
