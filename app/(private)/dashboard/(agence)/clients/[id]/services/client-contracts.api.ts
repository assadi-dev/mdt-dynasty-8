import { readHttpError } from "@/core/http/http-errors"
import { TransactionCollectionSchema } from "@/features/transactions/dto/schema"
import { toQueryString } from "@/lib/query-string"

import { USE_CLIENTS_MOCK } from "../../mocks/clients.mock"
import { ClientContractsMock } from "../mocks/client-contracts.mock"
import type { ListClientContractsDto } from "../types/contract"

// Les contrats d'un client sont ses locations et ventes : `GET /api/v1/client/[id]/transactions`
// (`app/api/v1/(clients)`, `TransactionsServicesImpl.collectionsByClient`), qui demande `transaction:read`.
// Avec `NEXT_PUBLIC_USE_CLIENTS_MOCK=true` (et dans les tests), `USE_CLIENTS_MOCK` la remplace par des
// données fictives (`mocks/client-contracts.mock.ts`) : les clients du mock n'existent pas en base. Les deux
// voies renvoient la même forme. `signal` annule la requête quand TanStack Query n'en a plus besoin.
const itemUrl = (clientId: string) =>
  `/api/v1/client/${encodeURIComponent(clientId)}/transactions`

export const fetchClientContractsApi = async (
  clientId: string,
  query: ListClientContractsDto = {},
  signal?: AbortSignal
) => {
  if (USE_CLIENTS_MOCK) return ClientContractsMock.list(clientId, query)
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${itemUrl(clientId)}?${queryString}` : itemUrl(clientId),
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return TransactionCollectionSchema.parse(await response.json())
}
