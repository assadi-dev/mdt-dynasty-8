import { CLIENT_CONTRACT } from "@/constants/client-contract"
import type { SaleLocation } from "@/features/sale-locations/dto/schema"
import { toFullName } from "@/lib/full-name"

import {
  CONTRACT_MODES,
  type ContractKind,
  type ContractMode,
  type ListClientContractsDto,
} from "../types/contract"

const two = (value: number) => String(value).padStart(2, "0")

// « 19-09-2026 à 02:18 » : jour-mois-année et heure du fuseau local, comme la maquette.
export const toContractDate = (date: Date) =>
  `${two(date.getDate())}-${two(date.getMonth() + 1)}-${date.getFullYear()} ${CLIENT_CONTRACT.at} ${two(date.getHours())}:${two(date.getMinutes())}`

// « Yetzin Solis • Location LS » : le vendeur, puis le type de transaction (son nom est copié dans la marge
// de la transaction : il survit à une modification du type).
export const toContractMeta = ({
  seller,
  margin,
}: Pick<SaleLocation, "seller" | "margin">) =>
  `${toFullName(seller)} • ${margin.name}`

// « 1 clé · n° 4598 · Facture — » ou « 2 clés · n° 7712 · Facture INV-0231 ».
export const toContractRefs = ({
  keyCount,
  keyNumber,
  invoiceNumber,
}: Pick<SaleLocation, "keyCount" | "keyNumber" | "invoiceNumber">) =>
  `${CLIENT_CONTRACT.keys(keyCount, keyNumber)} · ${CLIENT_CONTRACT.invoice} ${invoiceNumber ?? CLIENT_CONTRACT.noInvoice}`

export const isContractMode = (kind: ContractKind): kind is ContractMode =>
  (CONTRACT_MODES as readonly string[]).includes(kind)

// Le choix du menu « Type de contrat » (`?kind=`) devient le filtre de l'API : `rental` / `sale` filtrent par
// mode de commercialisation, toute autre valeur est l'identifiant d'un type de bien. Absent : pas de filtre.
export function splitContractKind(
  kind: ContractKind | null | undefined
): Pick<ListClientContractsDto, "commercialMode" | "propertyTypeId"> {
  if (!kind) return {}
  return isContractMode(kind)
    ? { commercialMode: kind }
    : { propertyTypeId: kind }
}
