import type { CatalogProperty } from "@/features/properties/dto/schema"

// Le nombre de biens que la section « Biens similaires » montre : une rangée de la grille sur grand écran. La route en rend
// 5 (`CATALOG_SIMILAR_LIMIT`) : le cinquième est une réserve.
export const SIMILAR_PROPERTIES_DISPLAYED = 4

// Le nombre de cartes du carousel mobile (jusqu'à `sm`) : les 3 premières des 4 montrées ; la 4ᵉ n'apparaît qu'en grille.
export const SIMILAR_PROPERTIES_ON_MOBILE = 3

// Les cartes visibles à la fois dans le carousel mobile : **2**, comme dans la grille du catalogue (`/properties`, deux
// colonnes sous `sm`). Elles remplissent la largeur : avec 2 cartes ou moins, la rangée ne défile pas ; il faut les 3 pour
// qu'il y ait quelque chose à faire défiler (et donc des flèches).
export const SIMILAR_PROPERTIES_VISIBLE_ON_MOBILE = 2

// Les biens similaires **tels que la fiche les montre** : sans le bien courant, sans doublon (un bien n'apparaît qu'une
// fois, à sa première place), 4 au plus. Le serveur les écarte déjà ; ce filtre garantit la règle même si une liste périmée
// ou inattendue arrivait, et c'est après lui que la section décide de s'afficher (aucun bien : pas de section).
export function pickSimilarProperties(
  properties: CatalogProperty[],
  currentId: string
): CatalogProperty[] {
  const seen = new Set<string>([currentId])
  const picked: CatalogProperty[] = []
  for (const property of properties) {
    if (seen.has(property.id)) continue
    seen.add(property.id)
    picked.push(property)
    if (picked.length === SIMILAR_PROPERTIES_DISPLAYED) break
  }
  return picked
}
