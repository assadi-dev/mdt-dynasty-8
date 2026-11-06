import { z } from "zod"

import { CatalogPropertySchema } from "@/features/properties/dto/schema"

import { SimilarPropertiesMock } from "../mocks/similar-properties.mock"

// Les biens similaires d'un bien, pour la section « Biens similaires » de sa fiche : une liste (pas une page) de cartes
// du catalogue (`CatalogProperty`).
const SimilarPropertiesSchema = z.array(CatalogPropertySchema)

// **MOCKÉ** : la route n'existe pas encore, cette fonction lit `mocks/similar-properties.mock.ts` (qui exclut le bien
// courant et peut rendre une liste vide). La réponse passe déjà par le schéma de la feature.
//
// **Point de bascule** vers l'API réelle (ce fichier et `similar-properties.server.ts` seulement) :
// 1. côté feature : `PropertiesServicesImpl.catalogSimilar(id)`, **publique**, critère proposé (non tranché) : même
//    catégorie (`categoryId`), biens catalogués seulement (en ligne, non supprimés, avec une photo — la règle
//    `catalogued`), le bien courant exclu, `SIMILAR_PROPERTIES_LIMIT` (4) au plus ; route
//    `GET /api/v1/property/[id]/catalog/similar` ;
// 2. ici : remplacer l'appel au mock par
//    `fetch(\`/api/v1/property/${encodeURIComponent(id)}/catalog/similar\`, { signal })`, lever
//    `await readHttpError(response)` sur une réponse non `ok`, garder le `parse` ;
// 3. dans `similar-properties.server.ts` : appeler le service au lieu de cette fonction ; supprimer le mock.
export const fetchSimilarPropertiesApi = async (
  id: string,
  // Inutilisé tant que la lecture est mockée ; la requête réelle le passera à `fetch`.
  _signal?: AbortSignal
) => SimilarPropertiesSchema.parse(await SimilarPropertiesMock.collections(id))
