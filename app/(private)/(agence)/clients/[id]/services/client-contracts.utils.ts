import { CLIENT_CONTRACT } from "@/constants/client-contract"

import type { ClientContract } from "../types/contract"

const two = (value: number) => String(value).padStart(2, "0")

// « 19-09-2026 à 02:18 » : jour-mois-année et heure du fuseau local, comme la maquette.
export const toContractDate = (date: Date) =>
  `${two(date.getDate())}-${two(date.getMonth() + 1)}-${date.getFullYear()} ${CLIENT_CONTRACT.at} ${two(date.getHours())}:${two(date.getMinutes())}`

// « Yetzin Solis • Location LS » : l'employé et le type de contrat.
export const toContractMeta = ({
  agentName,
  kind,
}: Pick<ClientContract, "agentName" | "kind">) =>
  `${agentName} • ${CLIENT_CONTRACT.kind[kind]}`

// « Clé 4598 · Facture — » ou « Clé 7712 · Facture INV-0231 ».
export const toContractRefs = ({
  keyNumber,
  invoiceRef,
}: Pick<ClientContract, "keyNumber" | "invoiceRef">) =>
  `${CLIENT_CONTRACT.key} ${keyNumber} · ${CLIENT_CONTRACT.invoice} ${invoiceRef ?? CLIENT_CONTRACT.noInvoice}`

// Le montant, séparé par milliers à la française (« 1 250 »), sans devise : la maquette n'en montre pas.
export const toContractAmount = (amount: number) =>
  amount.toLocaleString("fr-FR")
