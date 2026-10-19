// @vitest-environment node
import { describe, expect, test } from "vitest"

import { ONE_COVER_ONLY, PROPERTY_PHOTOS_MAX } from "../dto/schema"
import { propertyPhotosValidator } from "../dto/validator"

describe("validateId", () => {
  test("rogne l'identifiant d'un média", () => {
    expect(propertyPhotosValidator.validateId(" media-1 ")).toMatchObject({
      success: true,
      data: "media-1",
    })
  })

  test("refuse un identifiant vide", () => {
    const result = propertyPhotosValidator.validateId("  ")
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe("Photo introuvable.")
  })
})

describe("validateAttach", () => {
  test("des photos, dont une au plus marquée comme couverture", () => {
    expect(
      propertyPhotosValidator.validateAttach({
        photos: [{ id: "a" }, { id: "b", isCover: true }],
      })
    ).toMatchObject({
      success: true,
      data: { photos: [{ id: "a" }, { id: "b", isCover: true }] },
    })
    expect(
      propertyPhotosValidator.validateAttach({ photos: [{ id: "a" }] })
    ).toMatchObject({ success: true, data: { photos: [{ id: "a" }] } })
  })

  test("un média répété ne compte qu'une fois : le premier rang gagne, la couverture est gardée", () => {
    const result = propertyPhotosValidator.validateAttach({
      photos: [
        { id: "a" },
        { id: "b" },
        { id: "a", isCover: true },
        { id: "c" },
        { id: "b" },
      ],
    })
    expect(result.data?.photos.map((photo) => photo.id)).toEqual([
      "a",
      "b",
      "c",
    ])
    expect(result.data?.photos.filter((photo) => photo.isCover)).toEqual([
      { id: "a", isCover: true },
    ])
  })

  test("refuse une liste vide, trop longue ou un identifiant vide", () => {
    for (const photos of [
      [],
      Array.from({ length: PROPERTY_PHOTOS_MAX + 1 }, (_, index) => ({
        id: `m-${index}`,
      })),
      [{ id: "a" }, { id: "" }],
      "a",
    ]) {
      expect(propertyPhotosValidator.validateAttach({ photos }).success).toBe(
        false
      )
    }
  })

  test("refuse deux couvertures", () => {
    const result = propertyPhotosValidator.validateAttach({
      photos: [
        { id: "a", isCover: true },
        { id: "b", isCover: true },
      ],
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(ONE_COVER_ONLY)
  })
})

describe("validateReorder", () => {
  test("des ids dans l'ordre voulu", () => {
    expect(
      propertyPhotosValidator.validateReorder({ ids: ["b", "a"] })
    ).toMatchObject({ success: true, data: { ids: ["b", "a"] } })
  })

  test("refuse une liste vide ou sans `ids`", () => {
    expect(propertyPhotosValidator.validateReorder({ ids: [] }).success).toBe(
      false
    )
    expect(propertyPhotosValidator.validateReorder({}).success).toBe(false)
  })
})
