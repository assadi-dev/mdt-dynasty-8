import type { ListClientContractsDto } from "../types/contract"

// Clé de lecture des contrats d'un client. Une racine à part (et non sous `CLIENTS.detail`) : modifier
// le client n'a aucune raison de recharger ses contrats.
const root = (clientId: string) => ["client-contracts", clientId] as const

export const CLIENT_CONTRACTS = {
  collection: root,
  page: (clientId: string, query: ListClientContractsDto) =>
    [...root(clientId), query] as const,
} as const
