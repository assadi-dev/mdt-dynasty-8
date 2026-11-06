import { describe, expect, test } from "vitest"

import type { FeaturedPropertyOption } from "@/features/featured-properties/dto/schema"

import {
  ALL_FILTER,
  featuredDraftReducer,
  filterOptions,
  hasChanges,
  shownOnSite,
  toDraftProperty,
  toPublishDto,
} from "../services/featured-properties.utils"
import type { FeaturedDraftProperty } from "../types/featured-properties"

const property = (
  id: string,
  changes: Partial<FeaturedDraftProperty> = {}
): FeaturedDraftProperty => ({
  id,
  name: `Bien ${id}`,
  tagline: "Accroche.",
  address: null,
  isFurnished: false,
  chestType: "none",
  chestCapacity: 0,
  coverUrl: `/api/v1/media?key=${id}`,
  isOnline: true,
  isAvailable: true,
  ...changes,
})

const option = (
  id: string,
  changes: Partial<FeaturedPropertyOption> = {}
): FeaturedPropertyOption => ({
  id,
  name: `Bien ${id}`,
  tagline: "Accroche.",
  address: null,
  isFurnished: false,
  chestType: "none",
  chestCapacity: 0,
  coverUrl: `/api/v1/media?key=${id}`,
  typeId: "maison",
  categoryId: "villas",
  isAvailable: true,
  ...changes,
})

const ids = (list: { id: string }[]) => list.map(({ id }) => id)
const draft = ["a", "b", "c"].map((id) => property(id))

describe("featuredDraftReducer", () => {
  test("ajoute à la suite, sans doublon", () => {
    const next = featuredDraftReducer(draft, {
      type: "add",
      property: property("d"),
    })
    expect(ids(next)).toEqual(["a", "b", "c", "d"])
    expect(
      featuredDraftReducer(draft, { type: "add", property: property("a") })
    ).toBe(draft)
  })

  test("refuse un sixième bien", () => {
    const full = ["a", "b", "c", "d", "e"].map((id) => property(id))
    expect(
      featuredDraftReducer(full, { type: "add", property: property("f") })
    ).toBe(full)
  })

  test("retirer le premier fait monter le second à la grande carte", () => {
    expect(
      ids(featuredDraftReducer(draft, { type: "remove", id: "a" }))
    ).toEqual(["b", "c"])
  })

  test("déplace d'un cran, sans sortir de la liste", () => {
    expect(
      ids(featuredDraftReducer(draft, { type: "move", id: "b", offset: -1 }))
    ).toEqual(["b", "a", "c"])
    expect(
      featuredDraftReducer(draft, { type: "move", id: "a", offset: -1 })
    ).toBe(draft)
    expect(
      featuredDraftReducer(draft, { type: "move", id: "c", offset: 1 })
    ).toBe(draft)
  })

  test("range dans l'ordre rendu par le glissement", () => {
    expect(
      ids(
        featuredDraftReducer(draft, { type: "reorder", ids: ["c", "a", "b"] })
      )
    ).toEqual(["c", "a", "b"])
  })
})

describe("hasChanges", () => {
  test("rien de changé, ni le contenu ni l'ordre", () => {
    expect(hasChanges(draft, [...draft])).toBe(false)
  })

  test("l'ordre seul compte comme une modification", () => {
    expect(hasChanges(draft, [draft[1], draft[0], draft[2]])).toBe(true)
  })

  test("un bien ajouté ou retiré aussi", () => {
    expect(hasChanges(draft, draft.slice(0, 2))).toBe(true)
    expect(hasChanges(draft.slice(0, 2), draft)).toBe(true)
  })
})

test("toPublishDto envoie les ids dans l'ordre", () => {
  expect(toPublishDto(draft)).toEqual({ propertyIds: ["a", "b", "c"] })
})

test("toDraftProperty marque en ligne un bien proposé", () => {
  expect(toDraftProperty(option("a", { isAvailable: false }))).toEqual(
    property("a", { isAvailable: false })
  )
})

describe("shownOnSite", () => {
  test("écarte un bien hors ligne ou sans photo, garde un bien indisponible", () => {
    expect(
      ids(
        shownOnSite([
          property("hors-ligne", { isOnline: false }),
          property("sans-photo", { coverUrl: null }),
          property("indisponible", { isAvailable: false }),
          property("b"),
        ])
      )
    ).toEqual(["indisponible", "b"])
  })
})

describe("filterOptions", () => {
  const options = [
    option("a", {
      name: "Hôtel Vasseur",
      categoryId: "villas",
      typeId: "maison",
    }),
    option("b", { name: "Loft Sud", categoryId: "villas", typeId: "loft" }),
    option("c", { name: "Duplex", categoryId: "bureaux", typeId: null }),
  ]
  const none = { categoryId: ALL_FILTER, typeId: ALL_FILTER, search: "" }

  test("sans filtre, tout est proposé, biens sans type compris", () => {
    expect(ids(filterOptions(options, none))).toEqual(["a", "b", "c"])
  })

  test("filtre par catégorie", () => {
    expect(
      ids(filterOptions(options, { ...none, categoryId: "bureaux" }))
    ).toEqual(["c"])
  })

  test("filtre par type, un bien sans type en sort", () => {
    expect(ids(filterOptions(options, { ...none, typeId: "loft" }))).toEqual([
      "b",
    ])
  })

  test("cherche sans casse ni accents", () => {
    expect(ids(filterOptions(options, { ...none, search: " hotel " }))).toEqual(
      ["a"]
    )
  })

  test("les filtres se cumulent", () => {
    expect(
      filterOptions(options, {
        categoryId: "bureaux",
        typeId: "maison",
        search: "",
      })
    ).toEqual([])
  })
})
