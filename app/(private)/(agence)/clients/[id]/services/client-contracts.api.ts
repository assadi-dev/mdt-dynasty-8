import { ClientContractsMock } from "../mocks/client-contracts.mock"
import type { ListClientContractsDto } from "../types/contract"

// Les contrats d'un client viendront de la feature `sale-locations`, dont la route n'existe pas
// encore : la page lit des données fictives (`mocks/client-contracts.mock.ts`). Le jour du
// branchement, cette fonction appelle la route (comme `clients.api.ts`) et le dossier `mocks/`
// disparaît ; le hook et les composants ne changent pas. `signal` est réservé à cet appel.
export const fetchClientContractsApi = async (
  clientId: string,
  query: ListClientContractsDto,
  _signal?: AbortSignal
) => ClientContractsMock.list(clientId, query)
