import { toPaginated } from "@/core/params"

import { ClientsMock } from "../../mocks/clients.mock"
import type {
  ClientContract,
  ContractStatus,
  ListClientContractsDto,
  PropertyCategory,
} from "../types/contract"

// Données fictives tant que les contrats ne viennent pas de la feature `sale-locations`. Ce dossier
// n'est importé que par `services/client-contracts.api.ts`. Le nombre de contrats d'un client est
// son `contractCount` (celui de sa carte dans la liste), pour que la fiche et la liste disent la
// même chose ; le reste se déduit de son numéro, sans hasard : la fiche est la même à chaque
// ouverture. Les premiers contrats du premier client reprennent la maquette (Appart Moyen, Villa
// Solaire, Duplex Riverside).

const PROPERTIES: [name: string, category: PropertyCategory][] = [
  ["Appart Moyen - Appart Moyen Vide", "apartment"],
  ["Villa Solaire - Suite Ouest", "villa"],
  ["Duplex Riverside", "duplex"],
  ["Loft Central - Étage 3", "loft"],
  ["Appart Haut - Vue Mer", "apartment"],
  ["Villa des Pins", "villa"],
  ["Loft Industriel - Dock 4", "loft"],
  ["Duplex Vinewood", "duplex"],
]
const AGENTS = ["Yetzin Solis", "Marco Dinapoli", "Owen Blake", "Priya Shah"]
const STATUSES: ContractStatus[] = ["inProgress", "done", "pending", "signed"]
const AMOUNTS = [40, 85, 62, 310, 120, 95, 150, 275]
// Un contrat sur quatre est une vente : un client de trois contrats ou moins n'a que des locations.
const SALE_EVERY = 4

// Le numéro d'un client fictif (`mock-client-007` → 7) ; 1 si l'id n'en a pas.
const clientNumber = (clientId: string) =>
  Number(/(\d+)$/.exec(clientId)?.[1] ?? 1)

function contractsOf(clientId: string, count: number): ClientContract[] {
  const n = clientNumber(clientId)
  return Array.from({ length: count }, (_, i) => {
    const at = n - 1 + i
    const [propertyName, propertyCategory] = PROPERTIES[at % PROPERTIES.length]
    // 19-09-2026 à 02:18 pour le premier contrat du premier client, puis de plus en plus loin.
    const date = new Date(2026, 8, 19 - (n - 1) * 2 - i * 37, 2 + (at % 12), 18)
    return {
      id: `${clientId}-contract-${i + 1}`,
      kind: i % SALE_EVERY === SALE_EVERY - 1 ? "sale" : "location",
      status: STATUSES[at % STATUSES.length],
      propertyName,
      propertyCategory,
      agentName: AGENTS[at % AGENTS.length],
      amount: AMOUNTS[at % AMOUNTS.length],
      date,
      keyNumber: String(1000 + ((n * 977 + i * 1531) % 9000)),
      invoiceRef:
        i % 2 === 0
          ? null
          : `INV-${String(100 + n * 31 + i * 7).padStart(4, "0")}`,
    }
  })
}

// Sans accent ni casse : « Étage » se retrouve par « etage ».
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

export const ClientContractsMock = {
  // Les contrats d'un type, du plus récent au plus ancien, filtrés par la recherche (le bien ou
  // l'employé) puis paginés. Un client inconnu lève `NotFound`, comme la fiche.
  async list(clientId: string, query: ListClientContractsDto) {
    const { contractCount } = await ClientsMock.get(clientId)
    const { kind, search = "", page = 1, pageSize = 5 } = query

    const words = normalize(search).split(/\s+/).filter(Boolean)
    const matching = contractsOf(clientId, contractCount ?? 0)
      .filter((contract) => contract.kind === kind)
      .filter((contract) => {
        const haystack = normalize(
          `${contract.propertyName} ${contract.agentName}`
        )
        return words.every((word) => haystack.includes(word))
      })
      .sort((a, b) => b.date.getTime() - a.date.getTime())

    const start = (page - 1) * pageSize
    return toPaginated(
      matching.slice(start, start + pageSize),
      matching.length,
      {
        page,
        pageSize,
      }
    )
  },
}
