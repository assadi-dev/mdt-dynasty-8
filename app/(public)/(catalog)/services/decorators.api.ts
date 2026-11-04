import { readHttpError } from "@/core/http/http-errors"
import { PublicDecoratorsSchema } from "@/features/decorators/dto/schema"

import { SignaturesMock } from "../mocks/signatures.mock"

// `true` : la section « Les signatures » travaille sur des données fictives (`mocks/signatures.mock.ts`, huit
// portraits), sans appeler la route ni la base. **Par défaut, elle lit la base** : `GET /api/v1/decorators/latest` côté
// navigateur, `DecoratorsServicesImpl.latest()` côté serveur (`decorators.server.ts`). Utile pour juger huit cartes quand
// la base de dev n'a que deux décorateurs (`NEXT_PUBLIC_USE_SIGNATURES_MOCK=true`).
export const USE_SIGNATURES_MOCK =
  process.env.NEXT_PUBLIC_USE_SIGNATURES_MOCK === "true"

// `GET /api/v1/decorators/latest` : **publique** (aucune session ni permission), les 8 derniers décorateurs inscrits, du
// plus récent au plus ancien, réduits à leur nom, leur style et leur photo — sans coordonnées.
const LATEST_DECORATORS_URL = "/api/v1/decorators/latest"

// Appelée par le navigateur (`useFetchLatestDecorators`). `signal` annule la requête quand TanStack Query n'en a plus
// besoin. Avec le mock, la voie du réseau est celle du fichier : les deux renvoient la même forme.
export const fetchLatestDecoratorsApi = async (signal?: AbortSignal) => {
  if (USE_SIGNATURES_MOCK) return SignaturesMock.collections()
  const response = await fetch(LATEST_DECORATORS_URL, { signal })
  if (!response.ok) throw await readHttpError(response)
  return PublicDecoratorsSchema.parse(await response.json())
}
