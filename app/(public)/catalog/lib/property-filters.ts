// Les filtres des biens que les visiteurs posent, communs à la Galerie de l'accueil (menu « Filtres », qui mène au
// catalogue) et au catalogue complet `/properties` (son panneau) : ce que les champs éditent avant « Valider », du
// texte, `""` pour « tous ». Les noms (`search`, `typeId`, `categoryId`, `isAvailable`) sont ceux du DTO de liste du
// catalogue (`listCatalogPropertiesSchema`) et de l'URL de `/properties`. `isAvailable` reste le texte de la query
// string (`"true"`, `"false"`), jamais un booléen.
export type PropertyAvailabilityFilter = "" | "true" | "false"

export type PropertyFiltersDraft = {
  search: string
  typeId: string
  categoryId: string
  isAvailable: PropertyAvailabilityFilter
}

export const EMPTY_PROPERTY_FILTERS: PropertyFiltersDraft = {
  search: "",
  typeId: "",
  categoryId: "",
  isAvailable: "",
}

// Une liste de choix de Base UI n'a pas de valeur vide : le choix « tous » porte cette valeur-ci, que le brouillon
// traduit en `""` (aucun filtre).
export const ALL_CHOICE = "all"

export const toChoice = (value: string) => value || ALL_CHOICE
export const fromChoice = (value: string) => (value === ALL_CHOICE ? "" : value)

const AVAILABILITY_VALUES: readonly PropertyAvailabilityFilter[] = [
  "",
  "true",
  "false",
]

// Le choix de la liste « Disponibilité » relu en filtre : une valeur inconnue ne filtre rien.
export const toAvailabilityFilter = (value: string): PropertyAvailabilityFilter =>
  AVAILABILITY_VALUES.find((known) => known === fromChoice(value)) ?? ""
