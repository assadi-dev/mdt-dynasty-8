// La grille des `PropertyGalleryCard` et le gabarit de leurs cartes, **communs au catalogue complet (`/properties`) et à la
// Galerie de l'accueil** : les deux grilles restent identiques, elles se règlent ici, en un seul endroit.
//
// - **Colonnes** : deux dès le mobile, **trois dès `sm`**, puis **quatre dès `xl`** (313 px à 1440 de large, maquette
//   `cD4Ck` / `WMevK`), avec un écart resserré sous `sm`. Une rangée incomplète garde des cartes de la même taille : la
//   grille ne les étire pas, la fin de la rangée reste vide.
// - **Gabarit** : sous `xl`, une carte garde **le rapport du grand écran** (313 × 400) au lieu d'une hauteur fixe de 400 px
//   qui l'étirerait dans une colonne étroite ; dès `xl`, la hauteur fixe de la carte (`h-100`) reprend. `h-auto` /
//   `xl:h-100` écrasent celle de la carte et de son squelette.
// - **Largeur de la photo** (`sizes`) : la moitié de l'écran sous `sm`, un tiers jusqu'à `xl`, 313 px au-delà.
export const CARD_GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 xl:grid-cols-4"
export const CARD_FRAME = "h-auto aspect-313/400 xl:aspect-auto xl:h-100"
export const CARD_SIZES =
  "(min-width: 1280px) 313px, (min-width: 640px) 33vw, 50vw"
