import { describe, expect, test } from "vitest"

import type { CatalogProperty } from "@/features/properties/dto/schema"

import {
  pickSimilarProperties,
  SIMILAR_PROPERTIES_DISPLAYED,
  SIMILAR_PROPERTIES_ON_MOBILE,
} from "../services/similar-properties.utils"

const property = (id: string): CatalogProperty => ({
  id,
  name: `Bien ${id}`,
  status: "available",
  coverUrl: null,
})

const ids = (properties: CatalogProperty[]) =>
  properties.map((current) => current.id)

describe("pickSimilarProperties", () => {
  test("la section montre 4 biens : un de moins que les 5 que la route rend", () => {
    expect(SIMILAR_PROPERTIES_DISPLAYED).toBe(4)

    const picked = pickSimilarProperties(
      ["a", "b", "c", "d", "e"].map(property),
      "courant"
    )

    expect(ids(picked)).toEqual(["a", "b", "c", "d"])
  })

  test("le carousel mobile a 3 cartes : les 3 premières des 4 montrées", () => {
    expect(SIMILAR_PROPERTIES_ON_MOBILE).toBe(3)
    expect(SIMILAR_PROPERTIES_ON_MOBILE).toBeLessThan(
      SIMILAR_PROPERTIES_DISPLAYED
    )
  })

  test("moins de 4 biens : tous sont gardés, dans l'ordre", () => {
    expect(
      ids(pickSimilarProperties(["a", "b"].map(property), "courant"))
    ).toEqual(["a", "b"])
  })

  test("le bien courant est écarté, où qu'il soit, et le cinquième bien prend sa place", () => {
    const picked = pickSimilarProperties(
      ["a", "courant", "b", "c", "d"].map(property),
      "courant"
    )

    expect(ids(picked)).toEqual(["a", "b", "c", "d"])
  })

  test("un bien présent deux fois n'est gardé qu'à sa première place", () => {
    const picked = pickSimilarProperties(
      ["a", "b", "a", "c", "b", "d"].map(property),
      "courant"
    )

    expect(ids(picked)).toEqual(["a", "b", "c", "d"])
  })

  test("aucun bien, ou le bien courant seul : une liste vide (la section est masquée)", () => {
    expect(pickSimilarProperties([], "courant")).toEqual([])
    expect(pickSimilarProperties([property("courant")], "courant")).toEqual([])
  })

  test("ne modifie pas la liste reçue", () => {
    const received = ["a", "courant", "b"].map(property)

    pickSimilarProperties(received, "courant")

    expect(ids(received)).toEqual(["a", "courant", "b"])
  })
})
