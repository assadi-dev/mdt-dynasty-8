import { readHttpError } from "@/core/http/http-errors"
import { PublicDecoratorsSchema } from "@/features/decorators/dto/schema"

import { SignaturesMock, USE_SIGNATURES_MOCK } from "../mocks/signatures.mock"

// `GET /api/v1/decorators/latest` : **publique** (aucune session), les derniers décorateurs inscrits (dix au plus, du
// plus récent au plus ancien), réduits à leur nom, leur style et leur photo — sans coordonnées. Tant que la route
// n'existe pas, `USE_SIGNATURES_MOCK` (vrai par défaut) la remplace par `mocks/signatures.mock.ts` ; les deux voies
// renvoient la même forme.
const LATEST_DECORATORS_URL = "/api/v1/decorators/latest"

// `signal` annule la requête quand TanStack Query n'en a plus besoin.
//
// Appelée aussi par `DecoratorsSection` (préchargement côté serveur) : sur le mock, cela marche tel quel ; sur la vraie
// route, l'URL relative ne se résout pas côté serveur, la section appellera alors directement
// `DecoratorsServicesImpl.latest()`.
export const fetchLatestDecoratorsApi = async (signal?: AbortSignal) => {
  if (USE_SIGNATURES_MOCK) return SignaturesMock.collections()
  const response = await fetch(LATEST_DECORATORS_URL, { signal })
  if (!response.ok) throw await readHttpError(response)
  return PublicDecoratorsSchema.parse(await response.json())
}
