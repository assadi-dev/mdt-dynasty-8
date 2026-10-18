import type { ORDER_DIRECTIONS } from "@/core/params"

// Les contrats (locations, ventes et prestiges) d'un client, tels que sa fiche les affiche. Ils
// viendront de la feature `sale-locations`, qui n'existe pas encore : en attendant, ce modèle est
// celui de la page (cf. `mocks/client-contracts.mock.ts`).

export const CONTRACT_KINDS = ["location", "sale", "prestige"] as const
export type ContractKind = (typeof CONTRACT_KINDS)[number]

// « En cours » et « Signé » sont dans l'élan (pastille or) ; « Terminé », « En attente » et
// « Annulé » restent en retrait (pastille contourée), comme la maquette.
export const CONTRACT_STATUSES = [
  "inProgress",
  "signed",
  "done",
  "pending",
  "cancelled",
] as const
export type ContractStatus = (typeof CONTRACT_STATUSES)[number]
// Les statuts du menu de filtre : « Signé » et « En attente » restent visibles sur les cartes, mais
// ne se filtrent pas (maquette : En cours, Terminé, Annulé).
export const CONTRACT_STATUS_FILTERS = [
  "inProgress",
  "done",
  "cancelled",
] as const satisfies readonly ContractStatus[]
export type ContractStatusFilter = (typeof CONTRACT_STATUS_FILTERS)[number]

export const PROPERTY_CATEGORIES = [
  "apartment",
  "villa",
  "loft",
  "duplex",
] as const
export type PropertyCategory = (typeof PROPERTY_CATEGORIES)[number]

export type ClientContract = {
  id: string
  kind: ContractKind
  status: ContractStatus
  propertyName: string
  propertyCategory: PropertyCategory
  // L'employé qui a conclu le contrat.
  agentName: string
  amount: number
  date: Date
  keyNumber: string
  // Absente tant que la facture n'est pas émise.
  invoiceRef: string | null
}

// Les deux vues de la fiche, dans l'URL (`?view=documents`) : les contrats du client, puis ses
// fichiers (sans feature de stockage pour l'instant : un état vide).
export const CLIENT_VIEWS = ["contracts", "documents"] as const
export type ClientView = (typeof CLIENT_VIEWS)[number]
export const DEFAULT_CLIENT_VIEW: ClientView = "contracts"

// `kind` et `status` absents : tous les types, tous les statuts. Le tri est celui de la date de
// création du contrat.
export type ListClientContractsDto = {
  kind?: ContractKind
  status?: ContractStatusFilter
  search?: string
  page?: number
  pageSize?: number
  orderDirection?: (typeof ORDER_DIRECTIONS)[number]
}
