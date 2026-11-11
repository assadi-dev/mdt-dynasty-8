// Le gabarit d'une `PropertyGalleryCard` (et de son squelette) dans une grille **à deux colonnes dès le mobile** (le
// catalogue complet et la Galerie de l'accueil) : sous `sm`, la carte garde **le rapport du grand écran** (313 × 400,
// maquette `cD4Ck` / `WMevK`) au lieu d'une hauteur fixe de 400 px qui l'étirerait en colonne étroite ; dès `sm`, la
// hauteur fixe de la carte (`h-100`) reprend. `h-auto` / `sm:h-100` écrasent celle de la carte et de son squelette.
export const CARD_FRAME = "h-auto aspect-313/400 sm:aspect-auto sm:h-100"
