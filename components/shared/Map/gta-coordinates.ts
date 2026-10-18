// Coordonnées du monde de GTA V (celles du jeu : `GetEntityCoords` en FiveM, un trainer…) et leur
// passage dans l'espace de la carte Leaflet. Ce fichier ne charge pas Leaflet, qui a besoin de
// `window` : il reste importable côté serveur et dans les tests.

// Une position du jeu : `[x, y]`, l'axe `y` vers le nord.
export type GtaPosition = readonly [x: number, y: number]

// Une position Leaflet : `[lat, lng]`. Le repère de la carte reprend celui du jeu tel quel :
// `lat` = `y`, `lng` = `x` (cf. `createGtaCRS`).
export type GtaLatLng = [lat: number, lng: number]

// Calage des tuiles « atlas » sur les coordonnées du jeu : transformation affine (échelle puis
// décalage, en pixels au zoom 0) du rendu maître 8192 × 8192 repris par la plupart des cartes
// communautaires (logique publiée sous MIT par RiceaRaul/gta-v-map-leaflet). Si un repère tombe à
// côté d'un lieu connu, c'est ici que l'on corrige.
export const GTA_CRS_CONFIG = {
  centerX: 117.3,
  centerY: 172.8,
  scaleX: 0.02072,
  scaleY: 0.0205,
} as const

// Tuiles de la carte « atlas » (la maquette : « toujours en atlas, pas de satellite »), zooms 0 à 5.
// Provisoire : servies par GitHub Pages (VIRUXE/gtav-map-tiles), à héberger chez nous avant la
// production (`decisions/carte.md`).
export const GTA_TILE_URL =
  "https://viruxe.github.io/gtav-map-tiles/atlas/{z}/{x}-{y}.webp"
// Les noms des rues : 226 rues en polygones, en coordonnées du jeu (Foxxite/GTAV-Geo-Json). Dépôt
// sans licence : chargé en direct plutôt que copié chez nous, comme dans le POC (`decisions/carte.md`).
export const GTA_STREETS_URL =
  "https://raw.githubusercontent.com/Foxxite/GTAV-Geo-Json/main/street.geojson"
// Les quartiers (81 zones : Del Perro, Pillbox Hill…), même source : ils complètent l'adresse.
export const GTA_AREAS_URL =
  "https://raw.githubusercontent.com/Foxxite/GTAV-Geo-Json/main/area.geojson"
// En dessous de ce zoom, les noms encombreraient la vue.
export const GTA_STREETS_MIN_ZOOM = 3
export const GTA_MIN_ZOOM = 1
export const GTA_MAX_ZOOM = 5
// Zoom sur un repère seul : le quartier est lisible autour du bien.
export const GTA_POSITION_ZOOM = 4
// Zoom de la vue d'ensemble, sans repère.
export const GTA_WORLD_ZOOM = 2

// Les limites de la carte jouable, en coordonnées du jeu : `[[ySud, xOuest], [yNord, xEst]]`.
export const GTA_MAX_BOUNDS: [GtaLatLng, GtaLatLng] = [
  [-4000, -5500],
  [8000, 6000],
]
// Centre de la vue d'ensemble : le milieu de l'île, entre Los Santos et Paleto Bay.
export const GTA_WORLD_CENTER: GtaLatLng = [1500, 0]

export function toLatLng([x, y]: GtaPosition): GtaLatLng {
  return [y, x]
}

// Ce que montre une carte : son centre (position du jeu) et son zoom. Une vue enregistrée se
// réaffiche telle quelle (`viewport` de `GtaMap`).
export type GtaViewport = { center: GtaPosition; zoom: number }

// Ce que la carte montre pour des repères donnés : la vue d'ensemble sans repère, le quartier d'un
// repère seul, sinon le cadre qui les contient tous.
export type GtaView =
  | { kind: "center"; center: GtaLatLng; zoom: number }
  | { kind: "bounds"; bounds: [GtaLatLng, GtaLatLng] }

export function toView(
  positions: readonly GtaPosition[],
  zoom = GTA_POSITION_ZOOM
): GtaView {
  if (positions.length === 0) {
    return { kind: "center", center: GTA_WORLD_CENTER, zoom: GTA_WORLD_ZOOM }
  }
  if (positions.length === 1) {
    return { kind: "center", center: toLatLng(positions[0]), zoom }
  }
  const xs = positions.map(([x]) => x)
  const ys = positions.map(([, y]) => y)
  return {
    kind: "bounds",
    bounds: [
      [Math.min(...ys), Math.min(...xs)],
      [Math.max(...ys), Math.max(...xs)],
    ],
  }
}
