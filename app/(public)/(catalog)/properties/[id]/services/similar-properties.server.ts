import { fetchSimilarPropertiesApi } from "./similar-properties.api"

// La lecture des biens similaires **côté serveur**, pour le préchargement de `page.tsx` : la section est (ou n'est pas)
// dans le HTML dès le premier rendu. Ce fichier n'est importé que par la page.
//
// **Mocké** : aujourd'hui la lecture est le mock (`fetchSimilarPropertiesApi`, qui ne fait aucun appel réseau). À la
// bascule vers l'API réelle, ce fichier appellera le service public (`PropertiesServicesImpl.catalogSimilar(id)`), comme
// `catalog-property.server.ts` — une URL relative ne se résout pas côté serveur (cf. `similar-properties.api.ts`).
export function loadSimilarProperties(id: string) {
  return fetchSimilarPropertiesApi(id)
}
