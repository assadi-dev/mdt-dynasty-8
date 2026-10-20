import { describe, expect, test } from "vitest"

import {
  GTA_POSITION_ZOOM,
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
