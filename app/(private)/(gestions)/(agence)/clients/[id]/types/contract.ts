// Les contrats (locations et ventes) d'un client, tels que sa fiche les affiche. Ils viendront de
// la feature `sale-locations`, qui n'existe pas encore : en attendant, ce modèle est celui de la
// page (cf. `mocks/client-contracts.mock.ts`).

export const CONTRACT_KINDS = ["location", "sale"] as const
export type ContractKind = (typeof CONTRACT_KINDS)[number]

// « En cours » et « Signé » sont dans l'élan (pastille or) ; « Terminé » et « En attente » restent
// en retrait (pastille contourée), comme la maquette.
export const CONTRACT_STATUSES = [
  "inProgress",
  "signed",
  "done",
  "pending",
] as const
export type ContractStatus = (typeof CONTRACT_STATUSES)[number]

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

// Les onglets de la fiche : les deux premiers listent des contrats, les deux autres des fichiers
// (sans feature de stockage pour l'instant : ils affichent un état vide).
export const CLIENT_TABS = [
  "locations",
  "ventes",
  "mandat-perquisition",
  "prestige",
] as const
export type ClientTab = (typeof CLIENT_TABS)[number]
export const DEFAULT_CLIENT_TAB: ClientTab = "locations"
export const CLIENT_TAB_PARAM = "onglet"

// Le type de contrat que liste un onglet ; absent pour un onglet de fichiers.
export const TAB_CONTRACT_KIND = {
  locations: "location",
  ventes: "sale",
} as const satisfies Partial<Record<ClientTab, ContractKind>>

export type ListClientContractsDto = {
  kind: ContractKind
  search?: string
  page?: number
  pageSize?: number
}
