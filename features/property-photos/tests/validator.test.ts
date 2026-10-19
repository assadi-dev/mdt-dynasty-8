// @vitest-environment node
import { describe, expect, test } from "vitest"

import { PROPERTY_PHOTOS_MAX } from "../dto/schema"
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
  test("des médias, une couverture facultative", () => {
    expect(
      propertyPhotosValidator.validateAttach({
        mediaIds: ["a", "b"],
        coverMediaId: "b",
      })
    ).toMatchObject({
      success: true,
      data: { mediaIds: ["a", "b"], coverMediaId: "b" },
    })
    expect(
      propertyPhotosValidator.validateAttach({ mediaIds: ["a"] })
    ).toMatchObject({ success: true, data: { mediaIds: ["a"] } })
  })

  test("un média répété ne compte qu'une fois : le premier rang gagne", () => {
    const result = propertyPhotosValidator.validateAttach({
      mediaIds: ["a", "b", "a", "c", "b"],
    })
    expect(result.data?.mediaIds).toEqual(["a", "b", "c"])
  })

  test("refuse une liste vide, trop longue ou un identifiant vide", () => {
    for (const mediaIds of [
      [],
      Array.from(
        { length: PROPERTY_PHOTOS_MAX + 1 },
        (_, index) => `m-${index}`
      ),
      ["a", ""],
      "a",
    ]) {
      expect(propertyPhotosValidator.validateAttach({ mediaIds }).success).toBe(
        false
      )
    }
  })

  test("refuse une couverture vide", () => {
    expect(
      propertyPhotosValidator.validateAttach({
        mediaIds: ["a"],
        coverMediaId: "",
      }).success
    ).toBe(false)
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
