import type { ListDecoratorsDto } from "@/features/decorators/dto/schema"

import { DecoratorsMock } from "../mocks/decorators.mock"

// Étape 1 (affichage) : les lectures renvoient les données fictives de `mocks/decorators.mock.ts`, de la même
// forme que l'API. Elles appelleront ensuite les routes `/api/v1/decorators` et `/api/v1/decorator/[id]`
// (`app/api/v1/(decorators)`), avec les écritures.

// Sans `query`, les valeurs par défaut de l'API : première page, 25 lignes, les plus récents d'abord.
// `signal` annulera la requête quand TanStack Query n'en aura plus besoin.
export const fetchDecoratorCollectionApi = async (
  query: ListDecoratorsDto = {},
  _signal?: AbortSignal
) => DecoratorsMock.list(query)

// La fiche d'un décorateur (panneau de détail) : NotFound s'il n'existe pas (ou plus).
export const fetchDecoratorApi = async (id: string, _signal?: AbortSignal) =>
  DecoratorsMock.get(id)
