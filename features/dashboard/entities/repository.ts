import type {
  EmployeesSqlInfer,
  PropertiesSqlInfer,
  TransactionStatsSqlInfer,
  TransactionTypesSqlInfer,
} from "@/db/schemas"

// De quelles transactions on parle : celles de toute l'agence (`dashboard:read-team-stats`), ou celles que
// l'employé a vendues lui-même. Un compte sans fiche employé n'a rien vendu (`sellerId` nul).
export type DashboardScope =
  { kind: "team" } | { kind: "own"; sellerId: string | null }

// Les contrats dont le début tombe dans la période : `from` inclus, `to` **exclu** (le lendemain du dernier jour
// demandé, à minuit). Une borne nulle ne limite pas.
export type DashboardPeriod = { from: Date | null; to: Date | null }

// Ce qu'il faut d'un contrat pour compter ses jours et son revenu.
export type ContractRow = Pick<
  TransactionStatsSqlInfer,
  | "transactionId"
  | "transactionTypeId"
  | "commercialMode"
  | "total"
  | "startedAt"
  | "endedAt"
  | "clientId"
  | "sellerId"
  | "propertyId"
>

export type TransactionTypeRow = Pick<
  TransactionTypesSqlInfer,
  "id" | "name" | "commercialMode" | "deletedAt"
>

// La fiche d'un vendeur : de quoi afficher son nom.
export type SellerRow = Pick<EmployeesSqlInfer, "id" | "firstName" | "lastName">

// Un bien et le nom de son type (« Appartement »), `null` pour un bien sans type.
export type PropertyRow = Pick<PropertiesSqlInfer, "id" | "name"> & {
  typeName: string | null
}

export interface IDashboardReadRepository {
  // Une ligne de suivi par contrat du périmètre dont le début (`startedAt`) tombe dans la période, supprimés
  // compris (leur revenu a couru jusqu'à la suppression).
  findContracts(
    scope: DashboardScope,
    period: DashboardPeriod
  ): Promise<ContractRow[]>
  // Tous les types de transaction, supprimés compris (un type supprimé garde le revenu qu'il a rapporté),
  // dans l'ordre d'affichage : création, puis nom.
  findTransactionTypes(): Promise<TransactionTypeRow[]>
  // Les fiches des vendeurs donnés, archivées comprises (le classement garde le nom de qui a vendu). Les
  // identifiants inconnus n'y figurent pas.
  findSellers(ids: string[]): Promise<SellerRow[]>
  // Les biens donnés avec le nom de leur type, supprimés compris (l'historique reste lisible).
  findProperties(ids: string[]): Promise<PropertyRow[]>
  // Les clients de l'agence, non supprimés : aujourd'hui, et tels qu'ils l'étaient à `since`.
  countClients(since: Date): Promise<{ total: number; atSince: number }>
}
