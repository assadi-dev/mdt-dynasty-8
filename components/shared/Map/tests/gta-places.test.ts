import { beforeAll, describe, expect, test, vi } from "vitest"

import { GTA_AREAS_URL, GTA_STREETS_URL } from "../gta-coordinates"
import {
  findGtaAddress,
  findGtaPlaceName,
  type GtaPlaceCollection,
} from "../gta-places"

// Un carré de `size` centré sur `[x, y]`.
function square(name: string, [x, y]: [number, number], size: number) {
  const h = size / 2
  return {
    type: "Feature" as const,
    properties: { name },
    geometry: {
      type: "Polygon" as const,
      coordinates: [
        [
          [x - h, y - h],
          [x + h, y - h],
          [x + h, y + h],
          [x - h, y + h],
          [x - h, y - h],
        ] as [number, number][],
      ],
    },
  }
}

// Une autoroute qui couvre tout le quartier, et une petite rue dedans : comme dans la source.
const STREETS: GtaPlaceCollection = {
  type: "FeatureCollection",
  features: [
    square("Del Perro Fwy", [0, 0], 2000),
    square("Prosperity St", [100, 100], 200),
  ],
}
const AREAS: GtaPlaceCollection = {
  type: "FeatureCollection",
  features: [square("Del Perro", [0, 0], 3000)],
}

describe("findGtaPlaceName", () => {
  test("le plus petit polygone qui contient le point : la rue plutôt que l'autoroute", () => {
    expect(findGtaPlaceName(STREETS, [120, 80])).toBe("Prosperity St")
    expect(findGtaPlaceName(STREETS, [-500, -500])).toBe("Del Perro Fwy")
  })

  test("hors de tout polygone (en mer) : rien", () => {
    expect(findGtaPlaceName(STREETS, [5000, 5000])).toBeUndefined()
  })

  test("un polygone sans nom est ignoré", () => {
    const collection: GtaPlaceCollection = {
      type: "FeatureCollection",
      features: [{ ...square("", [0, 0], 10), properties: null }],
    }
    expect(findGtaPlaceName(collection, [0, 0])).toBeUndefined()
  })
})

describe("findGtaAddress", () => {
  const fetchMock = vi.fn(async (url: string) =>
    Response.json(url === GTA_STREETS_URL ? STREETS : AREAS)
  )
  beforeAll(() => {
    vi.stubGlobal("fetch", fetchMock)
  })

  test("« Rue, Quartier » ; les deux fichiers ne sont demandés qu'une fois", async () => {
    expect(await findGtaAddress([120, 80])).toBe("Prosperity St, Del Perro")
    expect(await findGtaAddress([-500, -500])).toBe("Del Perro Fwy, Del Perro")

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock).toHaveBeenCalledWith(GTA_STREETS_URL)
    expect(fetchMock).toHaveBeenCalledWith(GTA_AREAS_URL)
  })

  test("dans un quartier, hors de toute rue : le quartier seul", async () => {
    expect(await findGtaAddress([1400, 1400])).toBe("Del Perro")
  })

  test("nulle part : une adresse vide", async () => {
    expect(await findGtaAddress([9000, 9000])).toBe("")
  })
})
