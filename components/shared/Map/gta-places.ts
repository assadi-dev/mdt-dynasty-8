import {
  GTA_AREAS_URL,
  GTA_STREETS_URL,
  type GtaPosition,
} from "./gta-coordinates"

// Les rues et les quartiers de Los Santos (Foxxite/GTAV-Geo-Json, sans licence : chargés en direct,
// `decisions/carte.md`), en polygones aux coordonnées du jeu, et ce qu'on en tire : le nom du lieu
// d'une position (« Prosperity St, Del Perro »). Ne charge pas Leaflet : utilisable partout.

type Ring = readonly (readonly [number, number])[]

export type GtaPlaceFeature = {
  type: "Feature"
  properties: { name?: string } | null
  geometry: { type: "Polygon"; coordinates: Ring[] }
}

export type GtaPlaceCollection = {
  type: "FeatureCollection"
  features: GtaPlaceFeature[]
}

// Une requête par fichier pour toute la session. Un échec n'empêche rien (pas de noms, pas d'adresse
// proposée) ; le prochain appel réessaie.
const cache = new Map<string, Promise<GtaPlaceCollection>>()

function load(url: string) {
  let pending = cache.get(url)
  if (!pending) {
    pending = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`${url} : ${response.status}`)
        return response.json() as Promise<GtaPlaceCollection>
      })
      .catch((error: unknown) => {
        cache.delete(url)
        throw error
      })
    cache.set(url, pending)
  }
  return pending
}

export const loadGtaStreets = () => load(GTA_STREETS_URL)
export const loadGtaAreas = () => load(GTA_AREAS_URL)

// Le point est-il dans le polygone (règle pair-impair) ?
function contains(ring: Ring, [x, y]: GtaPosition) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside
    }
  }
  return inside
}

function area(ring: Ring) {
  let sum = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    sum += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]
  }
  return Math.abs(sum) / 2
}

// Le nom du plus petit polygone qui contient le point. Les rues de la source sont des zones larges
// qui se chevauchent (une autoroute couvre des quartiers entiers) : la plus petite est la plus
// proche de la vraie rue. `undefined` hors de tout polygone (en mer, par exemple).
export function findGtaPlaceName(
  collection: GtaPlaceCollection,
  position: GtaPosition
) {
  let best: { name: string; area: number } | undefined
  for (const feature of collection.features) {
    const name = feature.properties?.name
    const ring = feature.geometry?.coordinates?.[0]
    if (!name || !ring || !contains(ring, position)) continue
    const size = area(ring)
    if (!best || size < best.area) best = { name, area: size }
  }
  return best?.name
}

// L'adresse proposée pour une position : « Rue, Quartier », ou ce qu'on en trouve. Vide si rien ne
// correspond. Approchée : la rue est une rue du coin, pas forcément celle du bâtiment, et il n'y a
// pas de numéro.
export async function findGtaAddress(position: GtaPosition) {
  const [streets, areas] = await Promise.all([loadGtaStreets(), loadGtaAreas()])
  return [
    findGtaPlaceName(streets, position),
    findGtaPlaceName(areas, position),
  ]
    .filter(Boolean)
    .join(", ")
}
