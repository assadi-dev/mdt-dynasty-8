import {
  SALE_LOCATION_STATUSES,
  type ListClientSaleLocationsDto,
  type SaleLocationStatus,
} from "@/features/sale-locations/dto/schema"
import {
  TRANSACTION_COMMERCIAL_MODES,
  type TransactionCommercialMode,
} from "@/features/transaction-types/dto/schema"

// Les contrats d'un client sont les locations et ventes (`sale-locations`) qui le nomment : la fiche les
// lit telles que l'API les rend (`SaleLocation`), sans modèle à elle.

// Le menu « Type de contrat » : une location (`rental`), une vente (`sale`), ou l'identifiant d'un type de
// bien (`property_types` : « Appartement », « Prestige Sud »…). C'est la valeur de `?kind=` dans l'URL ;
// `splitContractKind` (`services/client-contracts.utils.ts`) en tire le filtre de l'API.
export const CONTRACT_MODES = TRANSACTION_COMMERCIAL_MODES
export type ContractMode = TransactionCommercialMode
export type ContractKind = string

// Les cinq statuts des locations et ventes, tous proposés dans le menu « Statut du contrat ».
export const CONTRACT_STATUS_FILTERS = SALE_LOCATION_STATUSES
export type ContractStatusFilter = SaleLocationStatus

// Les deux vues de la fiche, dans l'URL (`?view=documents`) : les contrats du client, puis ses
// fichiers (sans feature de stockage pour l'instant : un état vide).
export const CLIENT_VIEWS = ["contracts", "documents"] as const
export type ClientView = (typeof CLIENT_VIEWS)[number]
export const DEFAULT_CLIENT_VIEW: ClientView = "contracts"

// Ce que la fiche demande à `GET /api/v1/client/[id]/sale-locations` : la recherche, le mode ou le type de
// bien, le statut, le tri par date de création et la page.
export type ListClientContractsDto = ListClientSaleLocationsDto
