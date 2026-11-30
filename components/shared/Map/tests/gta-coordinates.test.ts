import { existsSync } from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

import {
  PROPERTY_COORDINATE_MAX,
  PROPERTY_MAP_ZOOM_MAX,
  PROPERTY_MAP_ZOOM_MIN,
} from "@/features/properties/dto/schema"

import {
  GTA_MAX_BOUNDS,
  GTA_MAX_ZOOM,
  GTA_MIN_ZOOM,
  GTA_POSITION_ZOOM,
  GTA_ROXWOOD,
  GTA_TILE_BOUNDS,
  GTA_WORLD_CENTER,
  GTA_WORLD_ZOOM,
  toLatLng,
  toView,
} from "../gta-coordinates"

describe("toLatLng", () => {
  test("une position du jeu [x, y] devient [lat, lng] = [y, x]", () => {
    expect(toLatLng([-1265.42, -812.77])).toEqual([-812.77, -1265.42])
  })
})

describe("toView", () => {
  test("sans repère : la vue d'ensemble", () => {
    expect(toView([])).toEqual({
      kind: "center",
      center: GTA_WORLD_CENTER,
      zoom: GTA_WORLD_ZOOM,
    })
  })

  test("un repère seul : centré dessus, au zoom demandé ou par défaut", () => {
    expect(toView([[100, 200]])).toEqual({
      kind: "center",
      center: [200, 100],
      zoom: GTA_POSITION_ZOOM,
    })
    expect(toView([[100, 200]], 5)).toMatchObject({ zoom: 5 })
  })

  test("plusieurs repères : le cadre qui les contient tous", () => {
    expect(
      toView([
        [-1000, 300],
        [500, -2000],
        [200, 6000],
      ])
    ).toEqual({
      kind: "bounds",
      bounds: [
        [-2000, -1000],
        [6000, 500],
      ],
    })
  })
})

describe("les zooms", () => {
  test("tout zoom atteint sur la carte peut s'enregistrer avec un bien", () => {
    expect([GTA_MIN_ZOOM, GTA_MAX_ZOOM]).toEqual([
      PROPERTY_MAP_ZOOM_MIN,
      PROPERTY_MAP_ZOOM_MAX,
    ])
  })
})

describe("Roxwood", () => {
  const [[south, west], [north, east]] = GTA_ROXWOOD.bounds

  test("son image est servie par l'application", () => {
    expect(
      existsSync(path.join(process.cwd(), "public", GTA_ROXWOOD.url))
    ).toBe(true)
  })

  test("elle tient dans les limites de la carte : on peut s'y déplacer", () => {
    const [[maxSouth, maxWest], [maxNorth, maxEast]] = GTA_MAX_BOUNDS

    expect(south).toBeGreaterThanOrEqual(maxSouth)
    expect(west).toBeGreaterThanOrEqual(maxWest)
    expect(north).toBeLessThanOrEqual(maxNorth)
    expect(east).toBeLessThanOrEqual(maxEast)
  })

  test("un bien peut s'y placer : ses coordonnées passent la limite d'un bien", () => {
    for (const value of [south, west, north, east]) {
      expect(Math.abs(value)).toBeLessThanOrEqual(PROPERTY_COORDINATE_MAX)
    }
  })

  test("elle dépasse les tuiles au nord et à l'ouest : elles ne la contiennent pas", () => {
    const [[, tileWest], [tileNorth]] = GTA_TILE_BOUNDS

    expect(north).toBeGreaterThan(tileNorth)
    expect(west).toBeLessThan(tileWest)
  })
})
